-- Execute manually in Supabase before enabling Model Manager. Never run from public clients.
create table if not exists public.platform_approved_models (
 id text not null,
 revision text not null,
 runtime text not null check (runtime in ('wasm','webgpu')),
 bytes bigint not null check (bytes>0 and bytes<=67108864),
 sha256 text not null check (sha256 ~ '^[a-fA-F0-9]{64}$'),
 label text not null check (length(label) between 1 and 120),
 url text not null,
 approved boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key (id,revision)
);
alter table public.platform_approved_models enable row level security;
revoke all on public.platform_approved_models from anon, authenticated;
grant select, insert, update on public.platform_approved_models to service_role;
-- Initial catalogue deliberately empty. Each row still requires API-level manifest validation.
