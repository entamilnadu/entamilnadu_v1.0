-- Run in Supabase SQL editor before enabling central configuration.
create table if not exists public.platform_features (
 id integer primary key check (id=1),
 flags jsonb not null default '{}'::jsonb check (jsonb_typeof(flags)='object'),
 updated_at timestamptz not null default now()
);
alter table public.platform_features enable row level security;
revoke all on public.platform_features from anon, authenticated;
grant select, insert, update on public.platform_features to service_role;
insert into public.platform_features(id) values (1) on conflict (id) do nothing;
