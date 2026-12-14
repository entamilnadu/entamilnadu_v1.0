-- Manual migration only. Short-lived signed signaling envelopes; no message history.
create table if not exists public.connect_peer_signals(
 id uuid primary key default gen_random_uuid(),
 from_user_id uuid not null references auth.users(id) on delete cascade,
 to_user_id uuid not null references auth.users(id) on delete cascade,
 sequence bigint not null check(sequence>0),
 nonce text not null check(nonce ~ '^[A-Za-z0-9+/]{22}==$'),
 envelope jsonb not null check(jsonb_typeof(envelope)='object'),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 constraint connect_peer_signals_not_self check(from_user_id<>to_user_id),
 constraint connect_peer_signals_sender_sequence unique(from_user_id,sequence),
 constraint connect_peer_signals_sender_nonce unique(from_user_id,nonce)
);
create index if not exists connect_peer_signals_inbox_idx on public.connect_peer_signals(to_user_id,created_at);
create index if not exists connect_peer_signals_expiry_idx on public.connect_peer_signals(expires_at);
alter table public.connect_peer_signals enable row level security;
revoke all on public.connect_peer_signals from anon,authenticated;
grant select,insert,delete on public.connect_peer_signals to service_role;
comment on table public.connect_peer_signals is 'Two-minute, signed My Connect signaling envelopes only. Not a chat/history store. Service-role API access only.';
-- Supports bounded recipient-inbox admission checks without scanning all pending envelopes.
create index if not exists connect_peer_signals_recipient_expiry_idx on public.connect_peer_signals(to_user_id,expires_at);
