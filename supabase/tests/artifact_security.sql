-- Run as postgres on a disposable staging database after schema.sql.
-- All fixtures and changes are rolled back. Never run against production.
begin;
insert into auth.users(id,email) values
 ('f1000000-0000-4000-8000-000000000001','artifact-test-a@example.invalid'),
 ('f1000000-0000-4000-8000-000000000002','artifact-test-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000001',true);
insert into public.artifacts(user_id,id,name,content,updated_at) values
 (auth.uid(),'f2000000-0000-4000-8000-000000000001','தமிழ்.md','original','2025-01-01T00:00:00Z');
do $$
declare n integer;
begin
 update public.artifacts set content='new',updated_at='2025-01-02T00:00:00Z'
 where user_id=auth.uid() and id='f2000000-0000-4000-8000-000000000001' and updated_at='2025-01-01T00:00:00Z';
 get diagnostics n=row_count;
 if n<>1 then raise exception 'Owner revision update failed'; end if;
 update public.artifacts set content='stale' where user_id=auth.uid() and id='f2000000-0000-4000-8000-000000000001' and updated_at='2025-01-01T00:00:00Z';
 get diagnostics n=row_count;
 if n<>0 then raise exception 'Stale revision accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000002',true);
do $$
declare n integer;
begin
 if exists(select 1 from public.artifacts where user_id='f1000000-0000-4000-8000-000000000001') then raise exception 'Cross-account read'; end if;
 update public.artifacts set content='intrusion' where user_id='f1000000-0000-4000-8000-000000000001';
 get diagnostics n=row_count;
 if n<>0 then raise exception 'Cross-account update'; end if;
 delete from public.artifacts where user_id='f1000000-0000-4000-8000-000000000001';
 get diagnostics n=row_count;
 if n<>0 then raise exception 'Cross-account delete'; end if;
 begin
 insert into public.artifacts(user_id,id,name,content) values ('f1000000-0000-4000-8000-000000000001',gen_random_uuid(),'forged','forged');
 raise exception 'Cross-account insert accepted';
 exception when insufficient_privilege then null;
 end;
end $$;
insert into public.artifacts(user_id,id,name,content) values(auth.uid(),'f2000000-0000-4000-8000-000000000001','other.md','other');
reset role;
delete from auth.users where id='f1000000-0000-4000-8000-000000000001';
do $$ begin
 if exists(select 1 from public.artifacts where user_id='f1000000-0000-4000-8000-000000000001') then raise exception 'Cascade failed'; end if;
 if not exists(select 1 from public.artifacts where user_id='f1000000-0000-4000-8000-000000000002') then raise exception 'Other account lost'; end if;
end $$;
rollback;
