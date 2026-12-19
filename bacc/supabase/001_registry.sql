-- Apply in Supabase SQL Editor as database owner. No public access.
begin;
create schema if not exists bacc;
revoke all on schema bacc from public, anon, authenticated;
grant usage on schema bacc to service_role;
create table if not exists bacc.institutions (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 200),
 district text not null check (char_length(district) between 2 and 100),
 official_email text not null check (char_length(official_email) between 3 and 254),
 website text,
 status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
 created_at timestamptz not null default now()
);
create table if not exists bacc.memberships (
 institution_id uuid not null references bacc.institutions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check (role in ('operator','institution_admin')),
 primary key (institution_id,user_id)
);
create table if not exists bacc.nodes (
 id uuid primary key default gen_random_uuid(),
 institution_id uuid not null references bacc.institutions(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 120),
 endpoint text not null check (endpoint like 'https://%' and char_length(endpoint)<=2048),
 status text not null default 'pending' check (status in ('pending','active','draining','suspended','revoked')),
 max_concurrency integer not null default 1 check (max_concurrency between 1 and 10000),
 last_heartbeat timestamptz,
 created_at timestamptz not null default now(),
 unique(institution_id,name)
);
create table if not exists bacc.models (
 node_id uuid not null references bacc.nodes(id) on delete cascade,
 model_id text not null check (char_length(model_id) between 1 and 200),
 license text not null,
 context_tokens integer check (context_tokens > 0),
 approved boolean not null default false,
 primary key(node_id,model_id)
);
create table if not exists bacc.audit_events (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 institution_id uuid references bacc.institutions(id) on delete set null,
 event_type text not null,
 created_at timestamptz not null default now()
);
create index if not exists bacc_nodes_institution_idx on bacc.nodes(institution_id);
create index if not exists bacc_nodes_health_idx on bacc.nodes(status,last_heartbeat);
create index if not exists bacc_members_user_idx on bacc.memberships(user_id);
alter table bacc.institutions enable row level security;
alter table bacc.memberships enable row level security;
alter table bacc.nodes enable row level security;
alter table bacc.models enable row level security;
alter table bacc.audit_events enable row level security;
revoke all on all tables in schema bacc from public, anon, authenticated;
grant select,insert,update,delete on bacc.institutions,bacc.memberships,bacc.nodes,bacc.models to service_role;
grant select,insert on bacc.audit_events to service_role;
grant usage,select on all sequences in schema bacc to service_role;
-- No browser policies: access only through future authorized server APIs.
-- Endpoint validation here is NOT SSRF protection; routing must independently validate DNS/IP and redirects.
-- Credentials are intentionally excluded; use a server-side secret store.
commit;
