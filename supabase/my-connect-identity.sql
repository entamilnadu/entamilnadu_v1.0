-- Manual migration only. This table stores public peer identity material, never private keys.
create table if not exists public.connect_peer_identities(
 user_id uuid primary key references auth.users(id) on delete cascade,
 public_key text not null check(char_length(public_key) between 80 and 512),
 fingerprint text not null unique check(fingerprint ~ '^[a-f0-9]{64}$'),
 key_version smallint not null default 1 check(key_version between 1 and 32767),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.connect_peer_identities drop constraint if exists connect_peer_identities_key_version_check;
alter table public.connect_peer_identities add constraint connect_peer_identities_key_version_check check(key_version between 1 and 32767);
alter table public.connect_peer_identities enable row level security;
revoke all on public.connect_peer_identities from anon,authenticated;
grant select,insert,update,delete on public.connect_peer_identities to service_role;
comment on table public.connect_peer_identities is 'Server-registered public P-256 peer identity only. Private key is encrypted in the account vault and never stored here.';
