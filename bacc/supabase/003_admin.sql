begin;
create table if not exists bacc.admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table bacc.admins enable row level security;
revoke all on bacc.admins from public,anon,authenticated;
create or replace function public.bacc_review_list()
returns table(id uuid,name text,district text,official_email text,website text,status text,created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from bacc.admins a where a.user_id=auth.uid()) then raise exception 'Forbidden' using errcode='42501'; end if;
 return query select i.id,i.name,i.district,i.official_email,i.website,i.status,i.created_at from bacc.institutions i order by i.created_at desc limit 200;
end; $$;
create or replace function public.bacc_review(p_id uuid,p_expected text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
declare applicant uuid;
begin
 if not exists(select 1 from bacc.admins a where a.user_id=auth.uid()) then raise exception 'Forbidden' using errcode='42501'; end if;
 if not coalesce((p_expected='pending' and p_status in ('approved','rejected')) or (p_expected='approved' and p_status='suspended') or (p_expected='suspended' and p_status='approved'),false) then raise exception 'Invalid transition'; end if;
 update bacc.institutions set status=p_status where id=p_id and status=p_expected returning applicant_id into applicant;
 if not found then raise exception 'Stale application' using errcode='40001'; end if;
 if p_status='approved' and applicant is not null then
 insert into bacc.memberships(institution_id,user_id,role) values(p_id,applicant,'institution_admin') on conflict do nothing;
 end if;
 if p_status='suspended' then update bacc.nodes set status='suspended' where institution_id=p_id and status in ('active','draining'); end if;
 insert into bacc.audit_events(actor_id,institution_id,event_type) values(auth.uid(),p_id,'institution_'||p_status);
end; $$;
revoke all on function public.bacc_review_list() from public,anon;
revoke all on function public.bacc_review(uuid,text,text) from public,anon;
grant execute on function public.bacc_review_list() to authenticated;
grant execute on function public.bacc_review(uuid,text,text) to authenticated;
-- Bootstrap administrators manually as database owner using verified auth.users UUIDs.
commit;
