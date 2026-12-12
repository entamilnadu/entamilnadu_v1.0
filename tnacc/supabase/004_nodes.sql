begin;
alter table tnacc.nodes add column if not exists gpu text not null default 'unspecified';
alter table tnacc.nodes add column if not exists vram_gb integer not null default 0 check(vram_gb between 0 and 100000);
create or replace function public.tnacc_node_register(p_institution uuid,p_name text,p_endpoint text,p_gpu text,p_vram integer,p_capacity integer,p_models jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare nid uuid; m jsonb;
begin
 if not exists(select 1 from tnacc.memberships x join tnacc.institutions i on i.id=x.institution_id where x.user_id=auth.uid() and x.institution_id=p_institution and i.status='approved') then raise exception 'Forbidden' using errcode='42501'; end if;
 perform 1 from tnacc.institutions where id=p_institution and status='approved' for update;
 if not found then raise exception 'Forbidden' using errcode='42501'; end if;
 if (select count(*) from tnacc.nodes where institution_id=p_institution)>=50 then raise exception 'Node limit'; end if;
 if p_name is null or char_length(trim(p_name)) not between 1 and 120 or p_endpoint is null or p_endpoint !~ '^https://[^[:space:]]+$' or char_length(p_endpoint)>2048 or p_gpu is null or char_length(p_gpu) not between 1 and 200 or p_vram is null or p_vram not between 0 and 100000 or p_capacity is null or p_capacity not between 1 and 10000 or p_models is null or jsonb_typeof(p_models)<>'array' then raise exception 'Invalid node'; end if;
 if jsonb_array_length(p_models) not between 1 and 20 then raise exception 'Invalid models'; end if;
 insert into tnacc.nodes(institution_id,name,endpoint,gpu,vram_gb,max_concurrency) values(p_institution,trim(p_name),p_endpoint,p_gpu,p_vram,p_capacity) returning id into nid;
 for m in select value from jsonb_array_elements(p_models) loop
 if coalesce(char_length(m->>'id'),0) not between 1 and 200 or coalesce(char_length(m->>'license'),0) not between 1 and 200 then raise exception 'Invalid model'; end if;
 insert into tnacc.models(node_id,model_id,license) values(nid,m->>'id',m->>'license');
 end loop;
 insert into tnacc.audit_events(actor_id,institution_id,event_type) values(auth.uid(),p_institution,'node_registered');
 return nid;
end; $$;
create or replace function public.tnacc_my_institutions()
returns table(id uuid,name text) language sql security definer set search_path='' as $$
 select i.id,i.name from tnacc.institutions i join tnacc.memberships m on m.institution_id=i.id where m.user_id=auth.uid() and i.status='approved';
$$;
revoke all on function public.tnacc_node_register(uuid,text,text,text,integer,integer,jsonb),public.tnacc_my_institutions() from public,anon;
grant execute on function public.tnacc_node_register(uuid,text,text,text,integer,integer,jsonb),public.tnacc_my_institutions() to authenticated;
commit;
