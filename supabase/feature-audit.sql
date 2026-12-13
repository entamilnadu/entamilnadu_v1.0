-- Apply after feature-flags.sql.
create table if not exists public.platform_feature_audit (
 id bigint generated always as identity primary key,
 previous_flags jsonb not null,
 new_flags jsonb not null,
 changed_at timestamptz not null default now()
);
alter table public.platform_feature_audit enable row level security;
revoke all on public.platform_feature_audit from anon, authenticated;
grant select on public.platform_feature_audit to service_role;
create or replace function public.audit_platform_feature_change()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if old.flags is distinct from new.flags then
  insert into public.platform_feature_audit(previous_flags,new_flags)
  values(old.flags,new.flags);
 end if;
 return new;
end;
$$;
revoke all on function public.audit_platform_feature_change() from public;
drop trigger if exists platform_feature_audit_trigger on public.platform_features;
create trigger platform_feature_audit_trigger after update on public.platform_features
for each row execute function public.audit_platform_feature_change();
