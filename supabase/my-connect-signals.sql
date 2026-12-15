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
 acknowledged_at timestamptz,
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
alter table public.connect_peer_signals add column if not exists acknowledged_at timestamptz;
create index if not exists connect_peer_signals_recipient_expiry_idx on public.connect_peer_signals(to_user_id,expires_at);
create index if not exists connect_peer_signals_pending_idx on public.connect_peer_signals(to_user_id,expires_at) where acknowledged_at is null;
revoke update on table public.connect_peer_signals from service_role;
grant update(acknowledged_at) on table public.connect_peer_signals to service_role;

-- Serialize concurrent admissions per recipient and enforce the inbox ceiling in PostgreSQL.
create or replace function public.enforce_connect_peer_signal_capacity()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
declare pending_count bigint;
begin
 -- The database, not the caller's clock, owns the queue timestamp and maximum lifetime.
 new.created_at := clock_timestamp();
 if new.expires_at <= new.created_at then
  raise exception 'peer signal expiry must be in the future' using errcode='22023';
 end if;
 new.expires_at := least(new.expires_at, new.created_at + interval '2 minutes');
 perform pg_advisory_xact_lock(hashtextextended(new.to_user_id::text, 0));
 select count(*) into pending_count from public.connect_peer_signals where to_user_id=new.to_user_id and acknowledged_at is null and expires_at>clock_timestamp();
 if pending_count>=50 then raise exception 'recipient inbox capacity reached' using errcode='P0001'; end if;
 return new;
end;
$$;
revoke all on function public.enforce_connect_peer_signal_capacity() from public, anon, authenticated;
drop trigger if exists connect_peer_signals_capacity on public.connect_peer_signals;
create trigger connect_peer_signals_capacity before insert on public.connect_peer_signals for each row execute function public.enforce_connect_peer_signal_capacity();
