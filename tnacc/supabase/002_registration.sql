begin;
alter table tnacc.institutions add column if not exists applicant_id uuid references auth.users(id) on delete set null;
create unique index if not exists tnacc_one_application_per_user on tnacc.institutions(applicant_id);
create or replace function public.tnacc_register(p_name text,p_district text,p_email text,p_website text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if p_name is null or char_length(trim(p_name)) not between 2 and 200 or p_district is null or char_length(trim(p_district)) not between 2 and 100 or p_email is null or char_length(p_email)>254 or p_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or p_website is null or char_length(p_website)>500 or p_website !~ '^https://' then raise exception 'Invalid application'; end if;
 insert into tnacc.institutions(name,district,official_email,website,applicant_id) values(trim(p_name),trim(p_district),lower(trim(p_email)),p_website,auth.uid()) returning id into new_id;
 insert into tnacc.audit_events(actor_id,institution_id,event_type) values(auth.uid(),new_id,'application_submitted');
 return new_id;
end;
$$;
revoke all on function public.tnacc_register(text,text,text,text) from public,anon;
grant execute on function public.tnacc_register(text,text,text,text) to authenticated;
commit;
