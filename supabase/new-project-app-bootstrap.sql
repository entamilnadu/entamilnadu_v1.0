-- EnTamilNadu new-project application schema bootstrap
-- Generated from the repository SQL sources listed below.
-- IMPORTANT: This is the complete repository SQL bootstrap for a fresh target, not a project data migration. It does NOT copy source-project rows, Auth users, Storage objects, secrets, Edge Functions, Auth settings, or other project configuration.
-- Use only on a freshly created, empty target when initializing app schema. Do not run this instead of restoring the old project backup.
-- For a true project migration, use Supabase backup/restore via Dashboard/CLI first; then follow docs/SUPABASE-ACCOUNT-MIGRATION.md.
-- BACC choice: public.bacc_* (used by the app). Do NOT also apply bacc/supabase/001_registry.sql through 004_nodes.sql.
-- Includes the registration hook function but does not enable it in Supabase Auth; that dashboard setting is a separate, deliberate step.
-- My Desktop vault and private Our Shop/POS records are encrypted in browser IndexedDB; they do not use Supabase tables. Public storefront and customer orders are included below.
-- Includes app tables: profiles, tamil_tools, chat_threads, privacy_audit_events, artifacts, platform_features/audit, approved models, My Connect identities/signals, organizations/members, storefront/catalog/orders/events and the active public.bacc_* control plane.
-- Excludes test-only SQL (supabase/tests) and the unused alternate bacc.* schema (bacc/supabase/001-004); app code uses public.bacc_*.
-- Central platform feature flags are initialized empty/disabled; review and configure them before enabling gated features.

-- ============================================================================
-- BEGIN supabase/schema.sql
-- ============================================================================
-- entamilnadu.ai: apply in Supabase SQL editor
create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,email text,full_name text,preferred_register text not null default 'pechu' check(preferred_register in('pechu','senthamizh')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.tamil_tools(id uuid primary key default gen_random_uuid(),slug text unique not null,category text not null,title_ta text not null,title_en text not null,description text not null default '',prompt text not null,output_type text not null default 'document',created_at timestamptz not null default now());
create index if not exists tamil_tools_category_idx on public.tamil_tools(category);
create index if not exists tamil_tools_search_idx on public.tamil_tools using gin(to_tsvector('simple',title_ta||' '||title_en||' '||description));
create table if not exists public.chat_threads(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,title text not null default 'புதிய உரையாடல்',messages jsonb not null default '[]'::jsonb,is_saved boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists chat_threads_user_updated_idx on public.chat_threads(user_id,updated_at desc);
alter table public.profiles enable row level security;alter table public.tamil_tools enable row level security;alter table public.chat_threads enable row level security;
drop policy if exists profile_select_own on public.profiles;create policy profile_select_own on public.profiles for select using(auth.uid()=id);
drop policy if exists profile_update_own on public.profiles;create policy profile_update_own on public.profiles for update using(auth.uid()=id) with check(auth.uid()=id);
drop policy if exists tools_public_read on public.tamil_tools;create policy tools_public_read on public.tamil_tools for select using(true);
drop policy if exists threads_select_own on public.chat_threads;create policy threads_select_own on public.chat_threads for select using(auth.uid()=user_id);
drop policy if exists threads_insert_own on public.chat_threads;create policy threads_insert_own on public.chat_threads for insert with check(auth.uid()=user_id);
drop policy if exists threads_update_own on public.chat_threads;create policy threads_update_own on public.chat_threads for update using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists threads_delete_own on public.chat_threads;create policy threads_delete_own on public.chat_threads for delete using(auth.uid()=user_id);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles(id,email,full_name) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing;return new;end; $$;
drop trigger if exists on_auth_user_created on auth.users;create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
-- Server-written privacy audit events; no client policies are granted.
create table if not exists public.privacy_audit_events(id uuid primary key default gen_random_uuid(),actor_id uuid not null,event_type text not null check(event_type in ('account.delete_requested','account.deleted','chats.bulk_deleted')),metadata jsonb not null default '{}'::jsonb,created_at timestamptz not null default now());
create index if not exists privacy_audit_actor_created_idx on public.privacy_audit_events(actor_id,created_at desc);
alter table public.privacy_audit_events enable row level security;

-- Account-owned artifacts; composite key prevents cross-account ID collisions.
create table if not exists public.artifacts(
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 name text not null check(char_length(name) between 1 and 120),
 content text not null check(char_length(content)<=200000),
 versions jsonb not null default '[]'::jsonb check(jsonb_typeof(versions)='array' and jsonb_array_length(versions)<=10 and octet_length(versions::text)<=2000000),
 updated_at timestamptz not null default now(),
 primary key(user_id,id)
);
alter table public.artifacts enable row level security;
drop policy if exists artifacts_own on public.artifacts;
create policy artifacts_own on public.artifacts for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
create index if not exists artifacts_user_updated_idx on public.artifacts(user_id,updated_at desc);

-- END supabase/schema.sql

-- ============================================================================
-- BEGIN supabase/feature-flags.sql
-- ============================================================================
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

-- END supabase/feature-flags.sql

-- ============================================================================
-- BEGIN supabase/feature-audit.sql
-- ============================================================================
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

-- END supabase/feature-audit.sql

-- ============================================================================
-- BEGIN supabase/feature-security.sql
-- ============================================================================
-- Apply after schema.sql and feature-flags.sql.
-- Restrictive policies combine with existing ownership policies.
create or replace function public.platform_feature_enabled(feature text)
returns boolean language sql stable security definer set search_path = ''
as $$
 select coalesce((select flags -> feature = 'true'::jsonb from public.platform_features where id=1),false)
$$;
revoke all on function public.platform_feature_enabled(text) from public;
grant execute on function public.platform_feature_enabled(text) to authenticated;
drop policy if exists feature_gate_profiles on public.profiles;
create policy feature_gate_profiles on public.profiles as restrictive for all to authenticated
 using (public.platform_feature_enabled('login') and public.platform_feature_enabled('profiles'))
 with check (public.platform_feature_enabled('login') and public.platform_feature_enabled('profiles'));
drop policy if exists feature_gate_chats on public.chat_threads;
create policy feature_gate_chats on public.chat_threads as restrictive for all to authenticated
 using (public.platform_feature_enabled('login') and public.platform_feature_enabled('chatHistory') and public.platform_feature_enabled('cloudSync'))
 with check (public.platform_feature_enabled('login') and public.platform_feature_enabled('chatHistory') and public.platform_feature_enabled('cloudSync'));
drop policy if exists feature_gate_artifacts on public.artifacts;
create policy feature_gate_artifacts on public.artifacts as restrictive for all to authenticated
 using (public.platform_feature_enabled('login') and public.platform_feature_enabled('artifactLibrary') and public.platform_feature_enabled('cloudSync'))
 with check (public.platform_feature_enabled('login') and public.platform_feature_enabled('artifactLibrary') and public.platform_feature_enabled('cloudSync'));

-- Preserve existing bookmarks while preventing new bookmark changes when disabled.
create or replace function public.guard_chat_bookmarks()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
 if not public.platform_feature_enabled('bookmarks') then
  if TG_OP = 'INSERT' then
   if new.is_saved is true then raise exception 'Bookmarks disabled' using errcode='42501'; end if;
  elsif new.is_saved is distinct from old.is_saved then
   raise exception 'Bookmarks disabled' using errcode='42501';
  end if;
 end if;
 return new;
end;
$$;
revoke all on function public.guard_chat_bookmarks() from public;
drop trigger if exists guard_chat_bookmarks on public.chat_threads;
create trigger guard_chat_bookmarks before insert or update on public.chat_threads
for each row execute function public.guard_chat_bookmarks();

-- END supabase/feature-security.sql

-- ============================================================================
-- BEGIN supabase/registration-hook.sql
-- ============================================================================
-- Apply after feature-security.sql. Enable as Before User Created hook in Supabase Auth.
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
 if not (public.platform_feature_enabled('login') and public.platform_feature_enabled('registration')) then
  return jsonb_build_object('error',jsonb_build_object('http_code',403,'message','Registration disabled'));
 end if;
 return '{}'::jsonb;
end;
$$;
revoke all on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
-- END supabase/registration-hook.sql

-- ============================================================================
-- BEGIN supabase/model-catalogue.sql
-- ============================================================================
-- Execute manually in Supabase before enabling Model Manager. Never run from public clients.
create table if not exists public.platform_approved_models (
 id text not null,
 revision text not null,
 runtime text not null check (runtime in ('wasm','webgpu')),
 format text not null default 'artifact' check (format in ('artifact','wasm-abi-v1','gguf','onnx-byte-v1')),
 bytes bigint not null check ((format='onnx-byte-v1' and runtime='wasm' and bytes>0 and bytes<=67108864 and revision ~ '^[a-fA-F0-9]{40}$' and split_part(url,'/',7)=revision and right(url,5)='.onnx') or (format='artifact' and bytes>0 and bytes<=67108864) or (format='wasm-abi-v1' and runtime='wasm' and bytes>0 and bytes<=8388608) or (format='gguf' and runtime='wasm' and bytes>0 and bytes<=1073741824)),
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

-- Compatible with a previously applied W02 catalogue before wasm-abi-v1.
alter table public.platform_approved_models add column if not exists format text not null default 'artifact';
-- Defend against concurrent admin edits changing an already approved revision's bytes.
create or replace function public.guard_approved_model_revision()
returns trigger language plpgsql set search_path = ''
as $$
begin
 if (old.sha256,old.bytes,old.url,old.runtime,old.format,old.label) is distinct from
    (new.sha256,new.bytes,new.url,new.runtime,new.format,new.label) then
  raise exception 'Immutable model revision' using errcode = '23514';
 end if;
 return new;
end;
$$;
revoke all on function public.guard_approved_model_revision() from public;
drop trigger if exists guard_approved_model_revision on public.platform_approved_models;
create trigger guard_approved_model_revision before update on public.platform_approved_models
for each row execute function public.guard_approved_model_revision();

-- END supabase/model-catalogue.sql

-- ============================================================================
-- BEGIN supabase/model-catalogue-gguf.sql
-- ============================================================================
-- Manual migration: apply only after reviewing the current Supabase schema.
-- Existing model approvals remain unchanged; this widens the manifest format and byte ceiling.
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_format_check;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_bytes_check;
alter table public.platform_approved_models
 add constraint platform_approved_models_format_check
 check (format in ('artifact','wasm-abi-v1','gguf'));
alter table public.platform_approved_models
 add constraint platform_approved_models_bytes_check
 check (
  (format='artifact' and bytes>0 and bytes<=67108864) or
  (format='wasm-abi-v1' and runtime='wasm' and bytes>0 and bytes<=8388608) or
  (format='gguf' and runtime='wasm' and bytes>0 and bytes<=1073741824)
 );

-- END supabase/model-catalogue-gguf.sql

-- ============================================================================
-- BEGIN supabase/model-catalogue-onnx.sql
-- ============================================================================
-- Manual migration after model-catalogue-gguf.sql. Preserves approvals and RLS.
begin;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_format_check;
alter table public.platform_approved_models
 drop constraint if exists platform_approved_models_bytes_check;
alter table public.platform_approved_models
 add constraint platform_approved_models_format_check
 check (format in ('artifact','wasm-abi-v1','gguf','onnx-byte-v1'));
alter table public.platform_approved_models
 add constraint platform_approved_models_bytes_check
 check (
  (format='onnx-byte-v1' and runtime='wasm' and bytes>0 and bytes<=67108864 and revision ~ '^[a-fA-F0-9]{40}$' and split_part(url,'/',7)=revision and right(url,5)='.onnx') or (format='artifact' and bytes>0 and bytes<=67108864) or
  (format='wasm-abi-v1' and runtime='wasm' and bytes>0 and bytes<=8388608) or
  (format='gguf' and runtime='wasm' and bytes>0 and bytes<=1073741824)
 );

commit;

-- END supabase/model-catalogue-onnx.sql

-- ============================================================================
-- BEGIN supabase/my-connect-identity.sql
-- ============================================================================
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

-- END supabase/my-connect-identity.sql

-- ============================================================================
-- BEGIN supabase/my-connect-signals.sql
-- ============================================================================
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

-- END supabase/my-connect-signals.sql

-- ============================================================================
-- BEGIN supabase/storefront-orders.sql
-- ============================================================================
-- One2 storefront + order workflow for En Tamizhagam.
-- Apply manually in Supabase SQL editor. Buyer requests never imply payment.
create extension if not exists pgcrypto;
create table if not exists public.organizations(id uuid primary key default gen_random_uuid(),name text not null check(char_length(trim(name)) between 2 and 120),created_by uuid not null references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create index if not exists organizations_created_by_idx on public.organizations(created_by);
create table if not exists public.organization_members(organization_id uuid not null references public.organizations(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,role text not null check(role in('owner','admin','manager','member')),created_at timestamptz not null default now(),primary key(organization_id,user_id));
create index if not exists organization_members_user_idx on public.organization_members(user_id,organization_id);
create or replace function public.has_org_role(p_org_id uuid,p_roles text[]) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.organization_members m where m.organization_id=p_org_id and m.user_id=auth.uid() and m.role=any(p_roles)); $$;
revoke all on function public.has_org_role(uuid,text[]) from public; grant execute on function public.has_org_role(uuid,text[]) to authenticated;
create or replace function public.provision_default_organization() returns trigger language plpgsql security definer set search_path='' as $$
declare v_org_id uuid; v_name text;
begin
 if exists(select 1 from public.organization_members m where m.user_id=new.id) then return new; end if;
 v_name:=left(trim(coalesce(nullif(new.raw_user_meta_data->>'organization_name',''),nullif(new.raw_user_meta_data->>'full_name',''),nullif(split_part(coalesce(new.email,'My workspace'),'@',1),''),'My workspace'))||' workspace',120);
 if char_length(v_name)<2 then v_name:='My workspace'; end if;
 insert into public.organizations(name,created_by) values(v_name,new.id) returning id into v_org_id;
 insert into public.organization_members(organization_id,user_id,role) values(v_org_id,new.id,'owner'); return new;
end $$;
revoke all on function public.provision_default_organization() from public;
drop trigger if exists entamilnadu_default_organization on auth.users;
create trigger entamilnadu_default_organization after insert on auth.users for each row execute function public.provision_default_organization();
do $$ declare u record; v_org_id uuid; v_name text; begin
 for u in select a.id,a.email,a.raw_user_meta_data from auth.users a where not exists(select 1 from public.organization_members m where m.user_id=a.id) loop
  v_name:=left(trim(coalesce(nullif(u.raw_user_meta_data->>'organization_name',''),nullif(u.raw_user_meta_data->>'full_name',''),nullif(split_part(coalesce(u.email,'My workspace'),'@',1),''),'My workspace'))||' workspace',120);
  if char_length(v_name)<2 then v_name:='My workspace'; end if;
  insert into public.organizations(name,created_by) values(v_name,u.id) returning id into v_org_id;
  insert into public.organization_members(organization_id,user_id,role) values(v_org_id,u.id,'owner');
 end loop;
end $$;
alter table public.organizations enable row level security; alter table public.organization_members enable row level security;
drop policy if exists organizations_member_read on public.organizations;
create policy organizations_member_read on public.organizations for select to authenticated using(public.has_org_role(id,array['owner','admin','manager','member']));
drop policy if exists organization_members_self_read on public.organization_members;
create policy organization_members_self_read on public.organization_members for select to authenticated using(user_id=auth.uid() or public.has_org_role(organization_id,array['owner','admin']));
revoke all on public.organizations,public.organization_members from anon,authenticated; grant select on public.organizations,public.organization_members to authenticated;

create table if not exists public.storefront_profiles(id uuid primary key default gen_random_uuid(),organization_id uuid not null unique references public.organizations(id) on delete cascade,slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 48),display_name text not null check(char_length(trim(display_name)) between 2 and 120),description text not null default '' check(char_length(description)<=2000),city text not null default '' check(char_length(city)<=120),public_contact text check(public_contact is null or char_length(public_contact)<=80),is_published boolean not null default false,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.storefront_items(id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,name text not null check(char_length(trim(name)) between 2 and 160),description text not null default '' check(char_length(description)<=2000),item_type text not null default 'product' check(item_type in('product','service')),price_paise bigint not null check(price_paise between 0 and 90000000000000),currency_code text not null default 'INR' check(currency_code='INR'),is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index if not exists storefront_profiles_slug_idx on public.storefront_profiles(slug) where is_published;
create index if not exists storefront_items_org_active_idx on public.storefront_items(organization_id,is_active,created_at desc);
revoke all on public.storefront_profiles,public.storefront_items from public,anon,authenticated;
grant select on public.storefront_profiles,public.storefront_items to anon,authenticated;
grant insert,update,delete on public.storefront_profiles,public.storefront_items to authenticated;

create table if not exists public.storefront_orders(id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id) on delete cascade,storefront_slug text not null references public.storefront_profiles(slug) on update cascade,buyer_name text not null check(char_length(trim(buyer_name)) between 2 and 100),buyer_contact text not null check(char_length(trim(buyer_contact)) between 5 and 160 and buyer_contact !~ E'[\\r\\n]'),currency_code text not null default 'INR' check(currency_code='INR'),subtotal_paise bigint not null check(subtotal_paise between 0 and 9000000000000000),order_status text not null default 'received' check(order_status in('received','accepted','rejected','fulfilled','cancelled')),payment_status text not null default 'unpaid' check(payment_status in('unpaid','pending','paid','failed','refunded')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.storefront_order_items(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.storefront_orders(id) on delete cascade,catalog_item_id uuid not null references public.storefront_items(id) on delete restrict,item_name text not null,item_type text not null check(item_type in('product','service')),unit_price_paise bigint not null check(unit_price_paise between 0 and 90000000000000),quantity integer not null check(quantity between 1 and 99),line_total_paise bigint not null check(line_total_paise between 0 and 9000000000000000),created_at timestamptz not null default now());
create table if not exists public.storefront_order_events(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.storefront_orders(id) on delete cascade,organization_id uuid not null references public.organizations(id) on delete cascade,event_type text not null check(event_type in('order_received','status_changed')),previous_status text,new_status text not null check(new_status in('received','accepted','rejected','fulfilled','cancelled')),actor_user_id uuid references auth.users(id) on delete set null,created_at timestamptz not null default now());
create index if not exists storefront_orders_org_created_idx on public.storefront_orders(organization_id,created_at desc);
create index if not exists storefront_order_items_order_idx on public.storefront_order_items(order_id);
create index if not exists storefront_order_events_order_created_idx on public.storefront_order_events(order_id,created_at);
alter table public.storefront_profiles enable row level security; alter table public.storefront_items enable row level security;
alter table public.storefront_orders enable row level security; alter table public.storefront_orders force row level security;
alter table public.storefront_order_items enable row level security; alter table public.storefront_order_items force row level security;
alter table public.storefront_order_events enable row level security; alter table public.storefront_order_events force row level security;
drop policy if exists storefront_profiles_public_read on public.storefront_profiles;
create policy storefront_profiles_public_read on public.storefront_profiles for select to anon,authenticated using(is_published);
drop policy if exists storefront_profiles_member_read on public.storefront_profiles;
create policy storefront_profiles_member_read on public.storefront_profiles for select to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager','member']));
drop policy if exists storefront_profiles_manager_write on public.storefront_profiles;
create policy storefront_profiles_manager_write on public.storefront_profiles for all to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager'])) with check(public.has_org_role(organization_id,array['owner','admin','manager']));
drop policy if exists storefront_items_public_read on public.storefront_items;
create policy storefront_items_public_read on public.storefront_items for select to anon,authenticated using(is_active and exists(select 1 from public.storefront_profiles p where p.organization_id=storefront_items.organization_id and p.is_published));
drop policy if exists storefront_items_member_read on public.storefront_items;
create policy storefront_items_member_read on public.storefront_items for select to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager','member']));
drop policy if exists storefront_items_manager_write on public.storefront_items;
create policy storefront_items_manager_write on public.storefront_items for all to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager'])) with check(public.has_org_role(organization_id,array['owner','admin','manager']));
revoke all on public.storefront_orders,public.storefront_order_items,public.storefront_order_events from public,anon,authenticated;
grant select on public.storefront_orders,public.storefront_order_items,public.storefront_order_events to authenticated;
grant update(order_status,updated_at) on public.storefront_orders to authenticated;
drop policy if exists storefront_orders_member_read on public.storefront_orders;
create policy storefront_orders_member_read on public.storefront_orders for select to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager','member']));
drop policy if exists storefront_orders_manager_update on public.storefront_orders;
create policy storefront_orders_manager_update on public.storefront_orders for update to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager'])) with check(public.has_org_role(organization_id,array['owner','admin','manager']));
drop policy if exists storefront_order_items_member_read on public.storefront_order_items;
create policy storefront_order_items_member_read on public.storefront_order_items for select to authenticated using(exists(select 1 from public.storefront_orders o where o.id=storefront_order_items.order_id and public.has_org_role(o.organization_id,array['owner','admin','manager','member'])));
drop policy if exists storefront_order_events_member_read on public.storefront_order_events;
create policy storefront_order_events_member_read on public.storefront_order_events for select to authenticated using(public.has_org_role(organization_id,array['owner','admin','manager','member']));
create or replace function public.guard_storefront_order_status_transition() returns trigger language plpgsql set search_path='' as $$
begin
 if new.order_status is distinct from old.order_status and not (
  (old.order_status='received' and new.order_status in('accepted','rejected','cancelled')) or
  (old.order_status='accepted' and new.order_status in('fulfilled','cancelled'))
 ) then raise exception 'Invalid storefront order status transition.' using errcode='23514'; end if;
 return new;
end $$;
revoke all on function public.guard_storefront_order_status_transition() from public,anon,authenticated;
drop trigger if exists storefront_order_status_transition_guard on public.storefront_orders;
create trigger storefront_order_status_transition_guard before update of order_status on public.storefront_orders for each row execute function public.guard_storefront_order_status_transition();
create or replace function public.record_storefront_order_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then insert into public.storefront_order_events(order_id,organization_id,event_type,previous_status,new_status,actor_user_id) values(new.id,new.organization_id,'order_received',null,new.order_status,auth.uid());
 elsif new.order_status is distinct from old.order_status then insert into public.storefront_order_events(order_id,organization_id,event_type,previous_status,new_status,actor_user_id) values(new.id,new.organization_id,'status_changed',old.order_status,new.order_status,auth.uid()); end if; return new;
end $$;
revoke all on function public.record_storefront_order_event() from public;
drop trigger if exists storefront_order_event_insert on public.storefront_orders;
drop trigger if exists storefront_order_event_update on public.storefront_orders;
create trigger storefront_order_event_insert after insert on public.storefront_orders for each row execute function public.record_storefront_order_event();
create trigger storefront_order_event_update after update of order_status on public.storefront_orders for each row execute function public.record_storefront_order_event();

create or replace function public.create_storefront_order(p_slug text,p_buyer_name text,p_buyer_contact text,p_items jsonb)
returns table(order_id uuid,subtotal_paise bigint,currency_code text)
language plpgsql security definer set search_path='' as $$
declare v_store public.storefront_profiles%rowtype; v_order_id uuid; v_total bigint:=0; v_item record; v_count integer; v_line bigint;
begin
 if p_slug is null or char_length(p_slug) not between 3 and 48 or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Invalid storefront.'; end if;
 if p_buyer_name is null or char_length(trim(p_buyer_name)) not between 2 and 100 then raise exception 'Invalid buyer name.'; end if;
 if p_buyer_contact is null or char_length(trim(p_buyer_contact)) not between 5 and 160 or p_buyer_contact ~ E'[\\r\\n]' then raise exception 'Invalid buyer contact.'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invalid items.'; end if;
 v_count:=jsonb_array_length(p_items); if v_count<1 or v_count>20 then raise exception 'Order must contain 1 to 20 distinct items.'; end if;
 if exists(select 1 from jsonb_array_elements(p_items) e where jsonb_typeof(e)<>'object' or coalesce(e->>'itemId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or coalesce(e->>'quantity','') !~ '^[1-9][0-9]?') then raise exception 'Invalid item or quantity.'; end if;
 if (select count(distinct e->>'itemId') from jsonb_array_elements(p_items) e)<>v_count then raise exception 'Duplicate items.'; end if;
 select * into v_store from public.storefront_profiles p where p.slug=p_slug and p.is_published=true for share; if not found then raise exception 'Storefront unavailable.'; end if;
 insert into public.storefront_orders(organization_id,storefront_slug,buyer_name,buyer_contact,currency_code,subtotal_paise) values(v_store.organization_id,v_store.slug,trim(p_buyer_name),trim(p_buyer_contact),'INR',0) returning id into v_order_id;
 for v_item in select (e->>'itemId')::uuid as item_id,(e->>'quantity')::integer as qty from jsonb_array_elements(p_items) e loop
  insert into public.storefront_order_items(order_id,catalog_item_id,item_name,item_type,unit_price_paise,quantity,line_total_paise)
  select v_order_id,i.id,i.name,i.item_type,i.price_paise,v_item.qty,i.price_paise*v_item.qty from public.storefront_items i where i.id=v_item.item_id and i.organization_id=v_store.organization_id and i.is_active=true;
  if not found then raise exception 'Catalog item unavailable.'; end if;
  select i.price_paise*v_item.qty into v_line from public.storefront_items i where i.id=v_item.item_id and i.organization_id=v_store.organization_id;
  if v_total>9000000000000000-v_line then raise exception 'Order total exceeds supported limit.'; end if; v_total:=v_total+v_line;
 end loop;
 update public.storefront_orders set subtotal_paise=v_total,updated_at=now() where id=v_order_id;
 return query select v_order_id,v_total,'INR'::text;
end $$;
revoke all on function public.create_storefront_order(text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_storefront_order(text,text,text,jsonb) to service_role;
comment on table public.storefront_orders is 'Buyer order requests; received is not payment proof. payment_status remains unpaid until verified settlement.';
comment on table public.storefront_order_events is 'Append-only order status history; generated by database trigger only.';


-- Owner-controlled organization membership administration.
create or replace function public.manage_organization_member(
 p_organization_id uuid,p_target_user_id uuid,p_action text,p_role text default null
) returns void language plpgsql security definer set search_path='' as $$
declare v_target_role text;
begin
 if auth.uid() is null then raise exception 'Authentication required.'; end if;
 perform 1 from public.organizations o where o.id=p_organization_id for update;
 if not found then raise exception 'Organization not found.'; end if;
 if not public.has_org_role(p_organization_id,array['owner']) then raise exception 'Only an organization owner may manage membership.'; end if;
 select m.role into v_target_role from public.organization_members m where m.organization_id=p_organization_id and m.user_id=p_target_user_id for update;
 if not found then raise exception 'Organization member not found.'; end if;
 if v_target_role='owner' then raise exception 'The owner role cannot be changed or removed.'; end if;
 if p_action='set_role' then
  if p_role is null or p_role not in('admin','manager','member') then raise exception 'Invalid member role.'; end if;
  update public.organization_members set role=p_role where organization_id=p_organization_id and user_id=p_target_user_id;
 elsif p_action='remove' then
  if p_target_user_id=auth.uid() then raise exception 'Owners cannot remove themselves.'; end if;
  delete from public.organization_members where organization_id=p_organization_id and user_id=p_target_user_id;
 else raise exception 'Invalid membership action.';
 end if;
end $$;
revoke all on function public.manage_organization_member(uuid,uuid,text,text) from public,anon;
grant execute on function public.manage_organization_member(uuid,uuid,text,text) to authenticated;

-- END supabase/storefront-orders.sql

-- ============================================================================
-- BEGIN bacc/database/schema.sql
-- ============================================================================
-- BACC control-plane schema. Apply after the existing entamilnadu schema.
create extension if not exists pgcrypto;

create table if not exists public.bacc_college_applications (
  id uuid primary key default gen_random_uuid(),
  college_name text not null check (char_length(college_name) between 3 and 180),
  district text not null check (char_length(district) between 2 and 100),
  website text,
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_email text not null,
  contact_phone text,
  contribution_type text not null check (contribution_type in ('gpu_server','cpu_server','research','software','network_storage','other')),
  notes text not null default '' check (char_length(notes) <= 3000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  review_notes text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bacc_applications_status_created_idx on public.bacc_college_applications(status, created_at desc);
create index if not exists bacc_applications_email_idx on public.bacc_college_applications(lower(contact_email));
create unique index if not exists bacc_pending_application_email_uq on public.bacc_college_applications(lower(contact_email)) where status = 'pending';

create table if not exists public.bacc_colleges (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.bacc_college_applications(id),
  college_name text not null,
  district text not null,
  status text not null default 'active' check (status in ('active','suspended','withdrawn')),
  created_at timestamptz not null default now()
);

create table if not exists public.bacc_user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('platform_admin','reviewer','college_admin')),
  college_id uuid references public.bacc_colleges(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((role = 'college_admin' and college_id is not null) or (role <> 'college_admin' and college_id is null))
);
create unique index if not exists bacc_user_platform_role_uq on public.bacc_user_roles(user_id, role) where college_id is null;
create unique index if not exists bacc_user_college_role_uq on public.bacc_user_roles(user_id, role, college_id) where college_id is not null;
create index if not exists bacc_user_roles_user_active_idx on public.bacc_user_roles(user_id, is_active);

create table if not exists public.bacc_nodes (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.bacc_colleges(id) on delete cascade,
  node_name text not null check (char_length(node_name) between 2 and 100),
  status text not null default 'pending_approval' check (status in ('pending_approval','approved','disabled')),
  hardware jsonb not null default '{}'::jsonb,
  capabilities jsonb not null default '{}'::jsonb,
  agent_token_hash text not null,
  agent_version text,
  last_seen_at timestamptz,
  last_health text check (last_health in ('healthy','degraded','error')),
  last_resource_report jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(college_id, node_name)
);
create index if not exists bacc_nodes_college_status_idx on public.bacc_nodes(college_id, status);
create index if not exists bacc_nodes_health_idx on public.bacc_nodes(last_seen_at desc);

create table if not exists public.bacc_enrollment_tokens (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.bacc_colleges(id) on delete cascade,
  token_hash text not null unique,
  label text not null default '',
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bacc_enrollment_college_created_idx on public.bacc_enrollment_tokens(college_id, created_at desc);

create table if not exists public.bacc_node_configs (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.bacc_nodes(id) on delete cascade,
  version integer not null check (version > 0),
  config_json jsonb not null,
  status text not null default 'active' check (status in ('active','superseded')),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(node_id, version)
);
create unique index if not exists bacc_one_active_config_per_node on public.bacc_node_configs(node_id) where status = 'active';

create table if not exists public.bacc_node_heartbeats (
  id bigint generated always as identity primary key,
  node_id uuid not null references public.bacc_nodes(id) on delete cascade,
  health text not null check (health in ('healthy','degraded','error')),
  agent_version text,
  resources jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);
create index if not exists bacc_heartbeats_node_received_idx on public.bacc_node_heartbeats(node_id, received_at desc);

create table if not exists public.bacc_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  college_id uuid references public.bacc_colleges(id) on delete set null,
  node_id uuid references public.bacc_nodes(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- No browser role receives direct table access. Server routes enforce RBAC.
alter table public.bacc_college_applications enable row level security;
alter table public.bacc_colleges enable row level security;
alter table public.bacc_user_roles enable row level security;
alter table public.bacc_nodes enable row level security;
alter table public.bacc_enrollment_tokens enable row level security;
alter table public.bacc_node_configs enable row level security;
alter table public.bacc_node_heartbeats enable row level security;
alter table public.bacc_audit_logs enable row level security;

-- Atomic one-time enrollment token redemption. Only a hash is persisted.
create or replace function public.bacc_redeem_enrollment_token(
  p_token_hash text, p_node_name text, p_hardware jsonb, p_capabilities jsonb, p_agent_token_hash text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare token_row public.bacc_enrollment_tokens%rowtype; new_node_id uuid;
begin
  select t.* into token_row
  from public.bacc_enrollment_tokens t
  join public.bacc_colleges c on c.id = t.college_id and c.status = 'active'
  where t.token_hash = p_token_hash and t.used_at is null and t.revoked_at is null and t.expires_at > now()
  for update of t;
  if not found then raise exception 'Enrollment token is invalid, expired, revoked, or already used' using errcode = 'P0001'; end if;
  insert into public.bacc_nodes(college_id,node_name,hardware,capabilities,agent_token_hash)
  values(token_row.college_id,p_node_name,coalesce(p_hardware,'{}'::jsonb),coalesce(p_capabilities,'{}'::jsonb),p_agent_token_hash)
  returning id into new_node_id;
  update public.bacc_enrollment_tokens set used_at = now() where id = token_row.id;
  return jsonb_build_object('node_id',new_node_id,'college_id',token_row.college_id,'status','pending_approval');
end;
$$;

-- Review and create a college atomically. Existing contact accounts are linked as college admins.
create or replace function public.bacc_review_college_application(
  p_application_id uuid, p_decision text, p_reviewer_id uuid, p_review_notes text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare application_row public.bacc_college_applications%rowtype; new_college_id uuid; existing_user_id uuid;
begin
  if p_decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected'; end if;
  if not exists (select 1 from public.bacc_user_roles where user_id=p_reviewer_id and role='platform_admin' and is_active=true) then
    raise exception 'Platform administrator role required' using errcode = '42501';
  end if;
  select * into application_row from public.bacc_college_applications where id=p_application_id for update;
  if not found then raise exception 'Application not found' using errcode = 'P0002'; end if;
  if application_row.status <> 'pending' then raise exception 'Application has already been reviewed' using errcode = 'P0001'; end if;
  if p_decision = 'approved' then
    insert into public.bacc_colleges(application_id,college_name,district)
    values(application_row.id,application_row.college_name,application_row.district) returning id into new_college_id;
    select id into existing_user_id from auth.users where lower(email)=lower(application_row.contact_email) limit 1;
    if existing_user_id is not null then
      insert into public.bacc_user_roles(user_id,role,college_id,is_active)
      values(existing_user_id,'college_admin',new_college_id,true) on conflict do nothing;
    end if;
  end if;
  update public.bacc_college_applications set status=p_decision,review_notes=coalesce(p_review_notes,''),
    reviewed_by=p_reviewer_id,reviewed_at=now() where id=p_application_id;
  insert into public.bacc_audit_logs(actor_id,college_id,action,details)
  values(p_reviewer_id,new_college_id,'college_application.'||p_decision,jsonb_build_object('application_id',p_application_id));
  return jsonb_build_object('application_id',p_application_id,'status',p_decision,'college_id',new_college_id,
    'contact_user_linked',existing_user_id is not null);
end;
$$;

-- Publish a new desired-state revision under a node row lock and enforce college scope.
create or replace function public.bacc_publish_node_config(p_node_id uuid,p_config jsonb,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare node_row public.bacc_nodes%rowtype; next_version integer; config_id uuid;
begin
  select * into node_row from public.bacc_nodes where id=p_node_id for update;
  if not found then raise exception 'Node not found' using errcode = 'P0002'; end if;
  if node_row.status <> 'approved' then raise exception 'Only approved nodes can receive configuration' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.bacc_user_roles r where r.user_id=p_actor_id and r.is_active=true
    and (r.role='platform_admin' or (r.role='college_admin' and r.college_id=node_row.college_id))) then
    raise exception 'Administrator permission required for this node' using errcode = '42501';
  end if;
  select coalesce(max(version),0)+1 into next_version from public.bacc_node_configs where node_id=p_node_id;
  update public.bacc_node_configs set status='superseded' where node_id=p_node_id and status='active';
  insert into public.bacc_node_configs(node_id,version,config_json,status,updated_by)
  values(p_node_id,next_version,p_config,'active',p_actor_id) returning id into config_id;
  insert into public.bacc_audit_logs(actor_id,college_id,node_id,action,details)
  values(p_actor_id,node_row.college_id,p_node_id,'node_config.published',jsonb_build_object('version',next_version,'config_id',config_id));
  return jsonb_build_object('id',config_id,'node_id',p_node_id,'version',next_version);
end;
$$;

revoke all on function public.bacc_redeem_enrollment_token(text,text,jsonb,jsonb,text) from public,anon,authenticated;
revoke all on function public.bacc_review_college_application(uuid,text,uuid,text) from public,anon,authenticated;
revoke all on function public.bacc_publish_node_config(uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.bacc_redeem_enrollment_token(text,text,jsonb,jsonb,text) to service_role;
grant execute on function public.bacc_review_college_application(uuid,text,uuid,text) to service_role;
grant execute on function public.bacc_publish_node_config(uuid,jsonb,uuid) to service_role;

-- END bacc/database/schema.sql

-- ============================================================================
-- BEGIN supabase/seed_500_tools.sql
-- ============================================================================
-- Generated from lib/tools/catalog.ts. 540 distinct tools; rerun pnpm seed:tools after edits.
insert into public.tamil_tools(slug,category,title_ta,title_en,description,prompt,output_type) values
('writing-01','writing','கட்டுரை','Writing & Grammar: கட்டுரை','எழுத்து & இலக்கணம் பிரிவில் கட்டுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கட்டுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-02','writing','கவிதை','Writing & Grammar: கவிதை','எழுத்து & இலக்கணம் பிரிவில் கவிதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கவிதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-03','writing','சிறுகதை','Writing & Grammar: சிறுகதை','எழுத்து & இலக்கணம் பிரிவில் சிறுகதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிறுகதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-04','writing','செய்திக் கட்டுரை','Writing & Grammar: செய்திக் கட்டுரை','எழுத்து & இலக்கணம் பிரிவில் செய்திக் கட்டுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செய்திக் கட்டுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-05','writing','வலைப்பதிவு','Writing & Grammar: வலைப்பதிவு','எழுத்து & இலக்கணம் பிரிவில் வலைப்பதிவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வலைப்பதிவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-06','writing','சுருக்கம்','Writing & Grammar: சுருக்கம்','எழுத்து & இலக்கணம் பிரிவில் சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-07','writing','மறுஎழுத்து','Writing & Grammar: மறுஎழுத்து','எழுத்து & இலக்கணம் பிரிவில் மறுஎழுத்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மறுஎழுத்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-08','writing','எழுத்துப்பிழை திருத்தம்','Writing & Grammar: எழுத்துப்பிழை திருத்தம்','எழுத்து & இலக்கணம் பிரிவில் எழுத்துப்பிழை திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "எழுத்துப்பிழை திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-09','writing','இலக்கணத் திருத்தம்','Writing & Grammar: இலக்கணத் திருத்தம்','எழுத்து & இலக்கணம் பிரிவில் இலக்கணத் திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இலக்கணத் திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-10','writing','சந்தி திருத்தம்','Writing & Grammar: சந்தி திருத்தம்','எழுத்து & இலக்கணம் பிரிவில் சந்தி திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்தி திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-11','writing','சொல் விளக்கம்','Writing & Grammar: சொல் விளக்கம்','எழுத்து & இலக்கணம் பிரிவில் சொல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-12','writing','தலைப்பு உருவாக்கம்','Writing & Grammar: தலைப்பு உருவாக்கம்','எழுத்து & இலக்கணம் பிரிவில் தலைப்பு உருவாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தலைப்பு உருவாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-13','writing','அறிமுக உரை','Writing & Grammar: அறிமுக உரை','எழுத்து & இலக்கணம் பிரிவில் அறிமுக உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறிமுக உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-14','writing','முடிவுரை','Writing & Grammar: முடிவுரை','எழுத்து & இலக்கணம் பிரிவில் முடிவுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "முடிவுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-15','writing','வாழ்த்துச் செய்தி','Writing & Grammar: வாழ்த்துச் செய்தி','எழுத்து & இலக்கணம் பிரிவில் வாழ்த்துச் செய்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாழ்த்துச் செய்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-16','writing','அழைப்பிதழ்','Writing & Grammar: அழைப்பிதழ்','எழுத்து & இலக்கணம் பிரிவில் அழைப்பிதழ் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அழைப்பிதழ்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-17','writing','செந்தமிழ் மாற்றம்','Writing & Grammar: செந்தமிழ் மாற்றம்','எழுத்து & இலக்கணம் பிரிவில் செந்தமிழ் மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செந்தமிழ் மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-18','writing','பேச்சுத் தமிழ் மாற்றம்','Writing & Grammar: பேச்சுத் தமிழ் மாற்றம்','எழுத்து & இலக்கணம் பிரிவில் பேச்சுத் தமிழ் மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சுத் தமிழ் மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-19','writing','தமிழாக்கம்','Writing & Grammar: தமிழாக்கம்','எழுத்து & இலக்கணம் பிரிவில் தமிழாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-20','writing','மொழிபெயர்ப்பு','Writing & Grammar: மொழிபெயர்ப்பு','எழுத்து & இலக்கணம் பிரிவில் மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-21','writing','சொற்றொடர் மேம்பாடு','Writing & Grammar: சொற்றொடர் மேம்பாடு','எழுத்து & இலக்கணம் பிரிவில் சொற்றொடர் மேம்பாடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொற்றொடர் மேம்பாடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-22','writing','வாசிப்பு வினா','Writing & Grammar: வாசிப்பு வினா','எழுத்து & இலக்கணம் பிரிவில் வாசிப்பு வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாசிப்பு வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-23','writing','மேடைப் பேச்சு','Writing & Grammar: மேடைப் பேச்சு','எழுத்து & இலக்கணம் பிரிவில் மேடைப் பேச்சு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மேடைப் பேச்சு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-24','writing','விவாத உரை','Writing & Grammar: விவாத உரை','எழுத்து & இலக்கணம் பிரிவில் விவாத உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவாத உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-25','writing','நேர்காணல் பதில்','Writing & Grammar: நேர்காணல் பதில்','எழுத்து & இலக்கணம் பிரிவில் நேர்காணல் பதில் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நேர்காணல் பதில்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-26','writing','விண்ணப்பக் கடிதம்','Writing & Grammar: விண்ணப்பக் கடிதம்','எழுத்து & இலக்கணம் பிரிவில் விண்ணப்பக் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விண்ணப்பக் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-27','writing','மின்னஞ்சல்','Writing & Grammar: மின்னஞ்சல்','எழுத்து & இலக்கணம் பிரிவில் மின்னஞ்சல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மின்னஞ்சல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-28','writing','WhatsApp செய்தி','Writing & Grammar: WhatsApp செய்தி','எழுத்து & இலக்கணம் பிரிவில் WhatsApp செய்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "WhatsApp செய்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-29','writing','அறிவிப்பு','Writing & Grammar: அறிவிப்பு','எழுத்து & இலக்கணம் பிரிவில் அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-30','writing','அறிக்கை','Writing & Grammar: அறிக்கை','எழுத்து & இலக்கணம் பிரிவில் அறிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-31','writing','பாடல் கருத்து','Writing & Grammar: பாடல் கருத்து','எழுத்து & இலக்கணம் பிரிவில் பாடல் கருத்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாடல் கருத்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-32','writing','பழமொழி விளக்கம்','Writing & Grammar: பழமொழி விளக்கம்','எழுத்து & இலக்கணம் பிரிவில் பழமொழி விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பழமொழி விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-33','writing','உவமை உருவாக்கம்','Writing & Grammar: உவமை உருவாக்கம்','எழுத்து & இலக்கணம் பிரிவில் உவமை உருவாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உவமை உருவாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-34','writing','எதுகை மோனை','Writing & Grammar: எதுகை மோனை','எழுத்து & இலக்கணம் பிரிவில் எதுகை மோனை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "எதுகை மோனை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-35','writing','சொல் தேடல்','Writing & Grammar: சொல் தேடல்','எழுத்து & இலக்கணம் பிரிவில் சொல் தேடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல் தேடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-36','writing','பெயர் பரிந்துரை','Writing & Grammar: பெயர் பரிந்துரை','எழுத்து & இலக்கணம் பிரிவில் பெயர் பரிந்துரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பெயர் பரிந்துரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-37','writing','இருமொழி உரை','Writing & Grammar: இருமொழி உரை','எழுத்து & இலக்கணம் பிரிவில் இருமொழி உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இருமொழி உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-38','writing','பிழை விளக்கம்','Writing & Grammar: பிழை விளக்கம்','எழுத்து & இலக்கணம் பிரிவில் பிழை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிழை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-39','writing','சொல் பிரிப்பு','Writing & Grammar: சொல் பிரிப்பு','எழுத்து & இலக்கணம் பிரிவில் சொல் பிரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல் பிரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-40','writing','எளிய தமிழ்','Writing & Grammar: எளிய தமிழ்','எழுத்து & இலக்கணம் பிரிவில் எளிய தமிழ் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "எளிய தமிழ்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-41','writing','தொழில்நுட்ப தமிழ்','Writing & Grammar: தொழில்நுட்ப தமிழ்','எழுத்து & இலக்கணம் பிரிவில் தொழில்நுட்ப தமிழ் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில்நுட்ப தமிழ்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('writing-42','writing','வாசகர் கடிதம்','Writing & Grammar: வாசகர் கடிதம்','எழுத்து & இலக்கணம் பிரிவில் வாசகர் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாசகர் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('writing-43','writing','உரைநடை மாற்றம்','Writing & Grammar: உரைநடை மாற்றம்','எழுத்து & இலக்கணம் பிரிவில் உரைநடை மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உரைநடை மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('writing-44','writing','சொல்வளம் பயிற்சி','Writing & Grammar: சொல்வளம் பயிற்சி','எழுத்து & இலக்கணம் பிரிவில் சொல்வளம் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல்வளம் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('writing-45','writing','குறிப்புகள்','Writing & Grammar: குறிப்புகள்','எழுத்து & இலக்கணம் பிரிவில் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-01','government','முதல்வர் தனிப்பிரிவு மனு','Government & Petitions: முதல்வர் தனிப்பிரிவு மனு','அரசு & மனுக்கள் பிரிவில் முதல்வர் தனிப்பிரிவு மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "முதல்வர் தனிப்பிரிவு மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-02','government','RTI மனு','Government & Petitions: RTI மனு','அரசு & மனுக்கள் பிரிவில் RTI மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "RTI மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-03','government','மாவட்ட ஆட்சியர் மனு','Government & Petitions: மாவட்ட ஆட்சியர் மனு','அரசு & மனுக்கள் பிரிவில் மாவட்ட ஆட்சியர் மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மாவட்ட ஆட்சியர் மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-04','government','காவல் புகார்','Government & Petitions: காவல் புகார்','அரசு & மனுக்கள் பிரிவில் காவல் புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "காவல் புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-05','government','குடிநீர் புகார்','Government & Petitions: குடிநீர் புகார்','அரசு & மனுக்கள் பிரிவில் குடிநீர் புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடிநீர் புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-06','government','சாலை சீரமைப்பு மனு','Government & Petitions: சாலை சீரமைப்பு மனு','அரசு & மனுக்கள் பிரிவில் சாலை சீரமைப்பு மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சாலை சீரமைப்பு மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-07','government','மின்சார புகார்','Government & Petitions: மின்சார புகார்','அரசு & மனுக்கள் பிரிவில் மின்சார புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மின்சார புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-08','government','பட்டா கோரிக்கை','Government & Petitions: பட்டா கோரிக்கை','அரசு & மனுக்கள் பிரிவில் பட்டா கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பட்டா கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-09','government','சிட்டா விளக்கம்','Government & Petitions: சிட்டா விளக்கம்','அரசு & மனுக்கள் பிரிவில் சிட்டா விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிட்டா விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-10','government','வருமானச் சான்று வழிகாட்டி','Government & Petitions: வருமானச் சான்று வழிகாட்டி','அரசு & மனுக்கள் பிரிவில் வருமானச் சான்று வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வருமானச் சான்று வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-11','government','சாதிச் சான்று வழிகாட்டி','Government & Petitions: சாதிச் சான்று வழிகாட்டி','அரசு & மனுக்கள் பிரிவில் சாதிச் சான்று வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சாதிச் சான்று வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-12','government','இருப்பிடச் சான்று வழிகாட்டி','Government & Petitions: இருப்பிடச் சான்று வழிகாட்டி','அரசு & மனுக்கள் பிரிவில் இருப்பிடச் சான்று வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இருப்பிடச் சான்று வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-13','government','முதியோர் உதவித்தொகை','Government & Petitions: முதியோர் உதவித்தொகை','அரசு & மனுக்கள் பிரிவில் முதியோர் உதவித்தொகை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "முதியோர் உதவித்தொகை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-14','government','மகளிர் உரிமைத் திட்டம்','Government & Petitions: மகளிர் உரிமைத் திட்டம்','அரசு & மனுக்கள் பிரிவில் மகளிர் உரிமைத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மகளிர் உரிமைத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-15','government','விவசாய மானியம்','Government & Petitions: விவசாய மானியம்','அரசு & மனுக்கள் பிரிவில் விவசாய மானியம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாய மானியம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-16','government','வீட்டுவசதி திட்டம்','Government & Petitions: வீட்டுவசதி திட்டம்','அரசு & மனுக்கள் பிரிவில் வீட்டுவசதி திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீட்டுவசதி திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-17','government','மின் இணைப்பு கோரிக்கை','Government & Petitions: மின் இணைப்பு கோரிக்கை','அரசு & மனுக்கள் பிரிவில் மின் இணைப்பு கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மின் இணைப்பு கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-18','government','பிறப்புச் சான்று திருத்தம்','Government & Petitions: பிறப்புச் சான்று திருத்தம்','அரசு & மனுக்கள் பிரிவில் பிறப்புச் சான்று திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிறப்புச் சான்று திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-19','government','குடும்ப அட்டை திருத்தம்','Government & Petitions: குடும்ப அட்டை திருத்தம்','அரசு & மனுக்கள் பிரிவில் குடும்ப அட்டை திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடும்ப அட்டை திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-20','government','பெயர் மாற்ற மனு','Government & Petitions: பெயர் மாற்ற மனு','அரசு & மனுக்கள் பிரிவில் பெயர் மாற்ற மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பெயர் மாற்ற மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-21','government','நுகர்வோர் புகார்','Government & Petitions: நுகர்வோர் புகார்','அரசு & மனுக்கள் பிரிவில் நுகர்வோர் புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நுகர்வோர் புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-22','government','தொழிலாளர் மனு','Government & Petitions: தொழிலாளர் மனு','அரசு & மனுக்கள் பிரிவில் தொழிலாளர் மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழிலாளர் மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-23','government','ஓய்வூதிய கோரிக்கை','Government & Petitions: ஓய்வூதிய கோரிக்கை','அரசு & மனுக்கள் பிரிவில் ஓய்வூதிய கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஓய்வூதிய கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-24','government','நில அளவை கோரிக்கை','Government & Petitions: நில அளவை கோரிக்கை','அரசு & மனுக்கள் பிரிவில் நில அளவை கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நில அளவை கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-25','government','நில ஆவண விளக்கம்','Government & Petitions: நில ஆவண விளக்கம்','அரசு & மனுக்கள் பிரிவில் நில ஆவண விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நில ஆவண விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-26','government','கிராம சபை மனு','Government & Petitions: கிராம சபை மனு','அரசு & மனுக்கள் பிரிவில் கிராம சபை மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கிராம சபை மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-27','government','பேரூராட்சி மனு','Government & Petitions: பேரூராட்சி மனு','அரசு & மனுக்கள் பிரிவில் பேரூராட்சி மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேரூராட்சி மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-28','government','நகராட்சி மனு','Government & Petitions: நகராட்சி மனு','அரசு & மனுக்கள் பிரிவில் நகராட்சி மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நகராட்சி மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-29','government','ஊராட்சி மனு','Government & Petitions: ஊராட்சி மனு','அரசு & மனுக்கள் பிரிவில் ஊராட்சி மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஊராட்சி மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-30','government','பள்ளி சேர்க்கை மனு','Government & Petitions: பள்ளி சேர்க்கை மனு','அரசு & மனுக்கள் பிரிவில் பள்ளி சேர்க்கை மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பள்ளி சேர்க்கை மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-31','government','கல்லூரி உதவித்தொகை','Government & Petitions: கல்லூரி உதவித்தொகை','அரசு & மனுக்கள் பிரிவில் கல்லூரி உதவித்தொகை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கல்லூரி உதவித்தொகை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-32','government','போக்குவரத்து புகார்','Government & Petitions: போக்குவரத்து புகார்','அரசு & மனுக்கள் பிரிவில் போக்குவரத்து புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "போக்குவரத்து புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-33','government','சுகாதார புகார்','Government & Petitions: சுகாதார புகார்','அரசு & மனுக்கள் பிரிவில் சுகாதார புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சுகாதார புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-34','government','குப்பை அகற்ற மனு','Government & Petitions: குப்பை அகற்ற மனு','அரசு & மனுக்கள் பிரிவில் குப்பை அகற்ற மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குப்பை அகற்ற மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-35','government','தெருவிளக்கு புகார்','Government & Petitions: தெருவிளக்கு புகார்','அரசு & மனுக்கள் பிரிவில் தெருவிளக்கு புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தெருவிளக்கு புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-36','government','கட்டிட அனுமதி கடிதம்','Government & Petitions: கட்டிட அனுமதி கடிதம்','அரசு & மனுக்கள் பிரிவில் கட்டிட அனுமதி கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கட்டிட அனுமதி கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-37','government','சட்ட அறிவிப்பு வரைவு','Government & Petitions: சட்ட அறிவிப்பு வரைவு','அரசு & மனுக்கள் பிரிவில் சட்ட அறிவிப்பு வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட அறிவிப்பு வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-38','government','ஒப்பந்த சுருக்கம்','Government & Petitions: ஒப்பந்த சுருக்கம்','அரசு & மனுக்கள் பிரிவில் ஒப்பந்த சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒப்பந்த சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-39','government','அரசாணை சுருக்கம்','Government & Petitions: அரசாணை சுருக்கம்','அரசு & மனுக்கள் பிரிவில் அரசாணை சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அரசாணை சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-40','government','திட்டத் தகுதி வழிகாட்டி','Government & Petitions: திட்டத் தகுதி வழிகாட்டி','அரசு & மனுக்கள் பிரிவில் திட்டத் தகுதி வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திட்டத் தகுதி வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-41','government','ஆவண checklist','Government & Petitions: ஆவண checklist','அரசு & மனுக்கள் பிரிவில் ஆவண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('government-42','government','அலுவலகக் கடிதம்','Government & Petitions: அலுவலகக் கடிதம்','அரசு & மனுக்கள் பிரிவில் அலுவலகக் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அலுவலகக் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('government-43','government','மேல்முறையீட்டு மனு','Government & Petitions: மேல்முறையீட்டு மனு','அரசு & மனுக்கள் பிரிவில் மேல்முறையீட்டு மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மேல்முறையீட்டு மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('government-44','government','முறையீட்டு கடிதம்','Government & Petitions: முறையீட்டு கடிதம்','அரசு & மனுக்கள் பிரிவில் முறையீட்டு கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "முறையீட்டு கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('government-45','government','சான்றிதழ் கோரிக்கை','Government & Petitions: சான்றிதழ் கோரிக்கை','அரசு & மனுக்கள் பிரிவில் சான்றிதழ் கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சான்றிதழ் கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('education-01','education','Group 4 வினாடி வினா','TNPSC & Education: Group 4 வினாடி வினா','TNPSC & கல்வி பிரிவில் Group 4 வினாடி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Group 4 வினாடி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-02','education','Group 2 வினாடி வினா','TNPSC & Education: Group 2 வினாடி வினா','TNPSC & கல்வி பிரிவில் Group 2 வினாடி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Group 2 வினாடி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-03','education','Group 1 வினாடி வினா','TNPSC & Education: Group 1 வினாடி வினா','TNPSC & கல்வி பிரிவில் Group 1 வினாடி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Group 1 வினாடி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-04','education','VAO பயிற்சி','TNPSC & Education: VAO பயிற்சி','TNPSC & கல்வி பிரிவில் VAO பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "VAO பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-05','education','அலகு 8 குறிப்புகள்','TNPSC & Education: அலகு 8 குறிப்புகள்','TNPSC & கல்வி பிரிவில் அலகு 8 குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அலகு 8 குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-06','education','அலகு 9 குறிப்புகள்','TNPSC & Education: அலகு 9 குறிப்புகள்','TNPSC & கல்வி பிரிவில் அலகு 9 குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அலகு 9 குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-07','education','தமிழ் இலக்கணப் பயிற்சி','TNPSC & Education: தமிழ் இலக்கணப் பயிற்சி','TNPSC & கல்வி பிரிவில் தமிழ் இலக்கணப் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் இலக்கணப் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-08','education','சங்க இலக்கிய விளக்கம்','TNPSC & Education: சங்க இலக்கிய விளக்கம்','TNPSC & கல்வி பிரிவில் சங்க இலக்கிய விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சங்க இலக்கிய விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-09','education','திருக்குறள் விளக்கம்','TNPSC & Education: திருக்குறள் விளக்கம்','TNPSC & கல்வி பிரிவில் திருக்குறள் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திருக்குறள் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-10','education','புறநானூறு விளக்கம்','TNPSC & Education: புறநானூறு விளக்கம்','TNPSC & கல்வி பிரிவில் புறநானூறு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புறநானூறு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-11','education','சிலப்பதிகாரம் விளக்கம்','TNPSC & Education: சிலப்பதிகாரம் விளக்கம்','TNPSC & கல்வி பிரிவில் சிலப்பதிகாரம் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிலப்பதிகாரம் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-12','education','பத்துப்பாட்டு சுருக்கம்','TNPSC & Education: பத்துப்பாட்டு சுருக்கம்','TNPSC & கல்வி பிரிவில் பத்துப்பாட்டு சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பத்துப்பாட்டு சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-13','education','பள்ளி கட்டுரை','TNPSC & Education: பள்ளி கட்டுரை','TNPSC & கல்வி பிரிவில் பள்ளி கட்டுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பள்ளி கட்டுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-14','education','பாடச் சுருக்கம்','TNPSC & Education: பாடச் சுருக்கம்','TNPSC & கல்வி பிரிவில் பாடச் சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாடச் சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-15','education','அறிவியல் விளக்கம்','TNPSC & Education: அறிவியல் விளக்கம்','TNPSC & கல்வி பிரிவில் அறிவியல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறிவியல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-16','education','சமூக அறிவியல் விளக்கம்','TNPSC & Education: சமூக அறிவியல் விளக்கம்','TNPSC & கல்வி பிரிவில் சமூக அறிவியல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சமூக அறிவியல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-17','education','கணிதப் பயிற்சி','TNPSC & Education: கணிதப் பயிற்சி','TNPSC & கல்வி பிரிவில் கணிதப் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கணிதப் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-18','education','ஆங்கில இலக்கணம்','TNPSC & Education: ஆங்கில இலக்கணம்','TNPSC & கல்வி பிரிவில் ஆங்கில இலக்கணம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆங்கில இலக்கணம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-19','education','பத்தி வினா விடை','TNPSC & Education: பத்தி வினா விடை','TNPSC & கல்வி பிரிவில் பத்தி வினா விடை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பத்தி வினா விடை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-20','education','மாதிரி தேர்வு','TNPSC & Education: மாதிரி தேர்வு','TNPSC & கல்வி பிரிவில் மாதிரி தேர்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மாதிரி தேர்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-21','education','நடப்பு நிகழ்வுகள்','TNPSC & Education: நடப்பு நிகழ்வுகள்','TNPSC & கல்வி பிரிவில் நடப்பு நிகழ்வுகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நடப்பு நிகழ்வுகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-22','education','வரலாறு காலவரிசை','TNPSC & Education: வரலாறு காலவரிசை','TNPSC & கல்வி பிரிவில் வரலாறு காலவரிசை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வரலாறு காலவரிசை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-23','education','புவியியல் குறிப்புகள்','TNPSC & Education: புவியியல் குறிப்புகள்','TNPSC & கல்வி பிரிவில் புவியியல் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புவியியல் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-24','education','அரசியலமைப்பு விளக்கம்','TNPSC & Education: அரசியலமைப்பு விளக்கம்','TNPSC & கல்வி பிரிவில் அரசியலமைப்பு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அரசியலமைப்பு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-25','education','பொருளாதாரக் குறிப்புகள்','TNPSC & Education: பொருளாதாரக் குறிப்புகள்','TNPSC & கல்வி பிரிவில் பொருளாதாரக் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பொருளாதாரக் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-26','education','மனப்பாட அட்டைகள்','TNPSC & Education: மனப்பாட அட்டைகள்','TNPSC & கல்வி பிரிவில் மனப்பாட அட்டைகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மனப்பாட அட்டைகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-27','education','வினா வங்கி','TNPSC & Education: வினா வங்கி','TNPSC & கல்வி பிரிவில் வினா வங்கி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வினா வங்கி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-28','education','பாடத் திட்டம்','TNPSC & Education: பாடத் திட்டம்','TNPSC & கல்வி பிரிவில் பாடத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாடத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-29','education','ஆசிரியர் பணித்தாள்','TNPSC & Education: ஆசிரியர் பணித்தாள்','TNPSC & கல்வி பிரிவில் ஆசிரியர் பணித்தாள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆசிரியர் பணித்தாள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-30','education','கற்றல் இலக்கு','TNPSC & Education: கற்றல் இலக்கு','TNPSC & கல்வி பிரிவில் கற்றல் இலக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கற்றல் இலக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-31','education','வாய்மொழித் தேர்வு','TNPSC & Education: வாய்மொழித் தேர்வு','TNPSC & கல்வி பிரிவில் வாய்மொழித் தேர்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாய்மொழித் தேர்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-32','education','பேச்சுத் தமிழ் பயிற்சி','TNPSC & Education: பேச்சுத் தமிழ் பயிற்சி','TNPSC & கல்வி பிரிவில் பேச்சுத் தமிழ் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சுத் தமிழ் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-33','education','உச்சரிப்பு பயிற்சி','TNPSC & Education: உச்சரிப்பு பயிற்சி','TNPSC & கல்வி பிரிவில் உச்சரிப்பு பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உச்சரிப்பு பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-34','education','ஆங்கிலம் வழி தமிழ்','TNPSC & Education: ஆங்கிலம் வழி தமிழ்','TNPSC & கல்வி பிரிவில் ஆங்கிலம் வழி தமிழ் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆங்கிலம் வழி தமிழ்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-35','education','தமிழ் வழி ஆங்கிலம்','TNPSC & Education: தமிழ் வழி ஆங்கிலம்','TNPSC & கல்வி பிரிவில் தமிழ் வழி ஆங்கிலம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் வழி ஆங்கிலம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-36','education','குழந்தைக் கதை','TNPSC & Education: குழந்தைக் கதை','TNPSC & கல்வி பிரிவில் குழந்தைக் கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குழந்தைக் கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-37','education','வாசிப்பு பயிற்சி','TNPSC & Education: வாசிப்பு பயிற்சி','TNPSC & கல்வி பிரிவில் வாசிப்பு பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாசிப்பு பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-38','education','இலக்கிய ஒப்பீடு','TNPSC & Education: இலக்கிய ஒப்பீடு','TNPSC & கல்வி பிரிவில் இலக்கிய ஒப்பீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இலக்கிய ஒப்பீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-39','education','ஆசிரியர் மதிப்பீடு','TNPSC & Education: ஆசிரியர் மதிப்பீடு','TNPSC & கல்வி பிரிவில் ஆசிரியர் மதிப்பீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆசிரியர் மதிப்பீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-40','education','பாடநூல் வினாக்கள்','TNPSC & Education: பாடநூல் வினாக்கள்','TNPSC & கல்வி பிரிவில் பாடநூல் வினாக்கள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாடநூல் வினாக்கள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-41','education','தேர்வு உத்தி','TNPSC & Education: தேர்வு உத்தி','TNPSC & கல்வி பிரிவில் தேர்வு உத்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தேர்வு உத்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-42','education','நினைவுக் குறிப்பு','TNPSC & Education: நினைவுக் குறிப்பு','TNPSC & கல்வி பிரிவில் நினைவுக் குறிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நினைவுக் குறிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-43','education','பாட விளக்கப்படம்','TNPSC & Education: பாட விளக்கப்படம்','TNPSC & கல்வி பிரிவில் பாட விளக்கப்படம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாட விளக்கப்படம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-44','education','சொல்வளம் பயிற்சி','TNPSC & Education: சொல்வளம் பயிற்சி','TNPSC & கல்வி பிரிவில் சொல்வளம் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல்வளம் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('education-45','education','விடை விளக்கி','TNPSC & Education: விடை விளக்கி','TNPSC & கல்வி பிரிவில் விடை விளக்கி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விடை விளக்கி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-01','creator','YouTube ஸ்கிரிப்ட்','Creators & Business: YouTube ஸ்கிரிப்ட்','யூடியூப் & வணிகம் பிரிவில் YouTube ஸ்கிரிப்ட் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "YouTube ஸ்கிரிப்ட்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-02','creator','Shorts ஸ்கிரிப்ட்','Creators & Business: Shorts ஸ்கிரிப்ட்','யூடியூப் & வணிகம் பிரிவில் Shorts ஸ்கிரிப்ட் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Shorts ஸ்கிரிப்ட்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-03','creator','Reels ஹுக்','Creators & Business: Reels ஹுக்','யூடியூப் & வணிகம் பிரிவில் Reels ஹுக் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Reels ஹுக்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-04','creator','வீடியோ தலைப்பு','Creators & Business: வீடியோ தலைப்பு','யூடியூப் & வணிகம் பிரிவில் வீடியோ தலைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீடியோ தலைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-05','creator','வீடியோ விளக்கம்','Creators & Business: வீடியோ விளக்கம்','யூடியூப் & வணிகம் பிரிவில் வீடியோ விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீடியோ விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-06','creator','SEO குறிச்சொற்கள்','Creators & Business: SEO குறிச்சொற்கள்','யூடியூப் & வணிகம் பிரிவில் SEO குறிச்சொற்கள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "SEO குறிச்சொற்கள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-07','creator','சேனல் அறிமுகம்','Creators & Business: சேனல் அறிமுகம்','யூடியூப் & வணிகம் பிரிவில் சேனல் அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சேனல் அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-08','creator','Podcast உரை','Creators & Business: Podcast உரை','யூடியூப் & வணிகம் பிரிவில் Podcast உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Podcast உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-09','creator','விளம்பர வாசகம்','Creators & Business: விளம்பர வாசகம்','யூடியூப் & வணிகம் பிரிவில் விளம்பர வாசகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விளம்பர வாசகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-10','creator','Instagram caption','Creators & Business: Instagram caption','யூடியூப் & வணிகம் பிரிவில் Instagram caption பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Instagram caption" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-11','creator','Facebook பதிவு','Creators & Business: Facebook பதிவு','யூடியூப் & வணிகம் பிரிவில் Facebook பதிவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Facebook பதிவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-12','creator','WhatsApp விளம்பரம்','Creators & Business: WhatsApp விளம்பரம்','யூடியூப் & வணிகம் பிரிவில் WhatsApp விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "WhatsApp விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-13','creator','தயாரிப்பு விளக்கம்','Creators & Business: தயாரிப்பு விளக்கம்','யூடியூப் & வணிகம் பிரிவில் தயாரிப்பு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தயாரிப்பு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-14','creator','வணிக அறிமுகம்','Creators & Business: வணிக அறிமுகம்','யூடியூப் & வணிகம் பிரிவில் வணிக அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வணிக அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-15','creator','Google review பதில்','Creators & Business: Google review பதில்','யூடியூப் & வணிகம் பிரிவில் Google review பதில் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Google review பதில்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-16','creator','வாடிக்கையாளர் பதில்','Creators & Business: வாடிக்கையாளர் பதில்','யூடியூப் & வணிகம் பிரிவில் வாடிக்கையாளர் பதில் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் பதில்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-17','creator','விற்பனை மின்னஞ்சல்','Creators & Business: விற்பனை மின்னஞ்சல்','யூடியூப் & வணிகம் பிரிவில் விற்பனை மின்னஞ்சல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை மின்னஞ்சல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-18','creator','பின்தொடர் செய்தி','Creators & Business: பின்தொடர் செய்தி','யூடியூப் & வணிகம் பிரிவில் பின்தொடர் செய்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பின்தொடர் செய்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-19','creator','சலுகை அறிவிப்பு','Creators & Business: சலுகை அறிவிப்பு','யூடியூப் & வணிகம் பிரிவில் சலுகை அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சலுகை அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-20','creator','பிராண்ட் கதை','Creators & Business: பிராண்ட் கதை','யூடியூப் & வணிகம் பிரிவில் பிராண்ட் கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிராண்ட் கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-21','creator','தொழில் திட்டச் சுருக்கம்','Creators & Business: தொழில் திட்டச் சுருக்கம்','யூடியூப் & வணிகம் பிரிவில் தொழில் திட்டச் சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில் திட்டச் சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-22','creator','சந்தைப்படுத்தல் திட்டம்','Creators & Business: சந்தைப்படுத்தல் திட்டம்','யூடியூப் & வணிகம் பிரிவில் சந்தைப்படுத்தல் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்தைப்படுத்தல் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-23','creator','வாடிக்கையாளர் ஆய்வு','Creators & Business: வாடிக்கையாளர் ஆய்வு','யூடியூப் & வணிகம் பிரிவில் வாடிக்கையாளர் ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-24','creator','பொருள் பட்டியல் உரை','Creators & Business: பொருள் பட்டியல் உரை','யூடியூப் & வணிகம் பிரிவில் பொருள் பட்டியல் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பொருள் பட்டியல் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-25','creator','விலைப்பட்டியல் குறிப்பு','Creators & Business: விலைப்பட்டியல் குறிப்பு','யூடியூப் & வணிகம் பிரிவில் விலைப்பட்டியல் குறிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விலைப்பட்டியல் குறிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-26','creator','கடை அறிவிப்பு','Creators & Business: கடை அறிவிப்பு','யூடியூப் & வணிகம் பிரிவில் கடை அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கடை அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-27','creator','உணவக மெனு உரை','Creators & Business: உணவக மெனு உரை','யூடியூப் & வணிகம் பிரிவில் உணவக மெனு உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உணவக மெனு உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-28','creator','ரியல் எஸ்டேட் விளம்பரம்','Creators & Business: ரியல் எஸ்டேட் விளம்பரம்','யூடியூப் & வணிகம் பிரிவில் ரியல் எஸ்டேட் விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ரியல் எஸ்டேட் விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-29','creator','வேலைவாய்ப்பு அறிவிப்பு','Creators & Business: வேலைவாய்ப்பு அறிவிப்பு','யூடியூப் & வணிகம் பிரிவில் வேலைவாய்ப்பு அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வேலைவாய்ப்பு அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-30','creator','நிறுவனக் கொள்கை','Creators & Business: நிறுவனக் கொள்கை','யூடியூப் & வணிகம் பிரிவில் நிறுவனக் கொள்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நிறுவனக் கொள்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-31','creator','சந்திப்பு குறிப்புகள்','Creators & Business: சந்திப்பு குறிப்புகள்','யூடியூப் & வணிகம் பிரிவில் சந்திப்பு குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்திப்பு குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-32','creator','செயல்முறை வழிகாட்டி','Creators & Business: செயல்முறை வழிகாட்டி','யூடியூப் & வணிகம் பிரிவில் செயல்முறை வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செயல்முறை வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-33','creator','வணிக chatbot prompt','Creators & Business: வணிக chatbot prompt','யூடியூப் & வணிகம் பிரிவில் வணிக chatbot prompt பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வணிக chatbot prompt" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-34','creator','புகார் பதில்','Creators & Business: புகார் பதில்','யூடியூப் & வணிகம் பிரிவில் புகார் பதில் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புகார் பதில்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-35','creator','நன்றி செய்தி','Creators & Business: நன்றி செய்தி','யூடியூப் & வணிகம் பிரிவில் நன்றி செய்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நன்றி செய்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-36','creator','கருத்துக் கேட்பு','Creators & Business: கருத்துக் கேட்பு','யூடியூப் & வணிகம் பிரிவில் கருத்துக் கேட்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கருத்துக் கேட்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-37','creator','விழா விளம்பரம்','Creators & Business: விழா விளம்பரம்','யூடியூப் & வணிகம் பிரிவில் விழா விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விழா விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-38','creator','நிகழ்ச்சி தொகுப்புரை','Creators & Business: நிகழ்ச்சி தொகுப்புரை','யூடியூப் & வணிகம் பிரிவில் நிகழ்ச்சி தொகுப்புரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நிகழ்ச்சி தொகுப்புரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-39','creator','பிரசார உரை','Creators & Business: பிரசார உரை','யூடியூப் & வணிகம் பிரிவில் பிரசார உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிரசார உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-40','creator','போட்டி அறிவிப்பு','Creators & Business: போட்டி அறிவிப்பு','யூடியூப் & வணிகம் பிரிவில் போட்டி அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "போட்டி அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-41','creator','Influencer outreach','Creators & Business: Influencer outreach','யூடியூப் & வணிகம் பிரிவில் Influencer outreach பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Influencer outreach" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('creator-42','creator','தொழில் பெயர் யோசனை','Creators & Business: தொழில் பெயர் யோசனை','யூடியூப் & வணிகம் பிரிவில் தொழில் பெயர் யோசனை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில் பெயர் யோசனை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('creator-43','creator','லோகோ prompt','Creators & Business: லோகோ prompt','யூடியூப் & வணிகம் பிரிவில் லோகோ prompt பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "லோகோ prompt" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('creator-44','creator','மின்னஞ்சல் தலைப்பு','Creators & Business: மின்னஞ்சல் தலைப்பு','யூடியூப் & வணிகம் பிரிவில் மின்னஞ்சல் தலைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மின்னஞ்சல் தலைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('creator-45','creator','விற்பனை உரையாடல்','Creators & Business: விற்பனை உரையாடல்','யூடியூப் & வணிகம் பிரிவில் விற்பனை உரையாடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை உரையாடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-01','voice','தமிழ் குரல் வாசிப்பு','Voice & Audio: தமிழ் குரல் வாசிப்பு','குரல் & ஒலி பிரிவில் தமிழ் குரல் வாசிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் குரல் வாசிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-02','voice','செய்தி வாசிப்பு உரை','Voice & Audio: செய்தி வாசிப்பு உரை','குரல் & ஒலி பிரிவில் செய்தி வாசிப்பு உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செய்தி வாசிப்பு உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-03','voice','கதை சொல்லும் உரை','Voice & Audio: கதை சொல்லும் உரை','குரல் & ஒலி பிரிவில் கதை சொல்லும் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கதை சொல்லும் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-04','voice','YouTube voiceover','Voice & Audio: YouTube voiceover','குரல் & ஒலி பிரிவில் YouTube voiceover பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "YouTube voiceover" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-05','voice','குழந்தைகள் கதை குரல்','Voice & Audio: குழந்தைகள் கதை குரல்','குரல் & ஒலி பிரிவில் குழந்தைகள் கதை குரல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குழந்தைகள் கதை குரல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-06','voice','பேச்சு உரை மாற்றம்','Voice & Audio: பேச்சு உரை மாற்றம்','குரல் & ஒலி பிரிவில் பேச்சு உரை மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சு உரை மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-07','voice','ஒலிபெயர்ப்பு','Voice & Audio: ஒலிபெயர்ப்பு','குரல் & ஒலி பிரிவில் ஒலிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒலிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-08','voice','SRT வசன வரிகள்','Voice & Audio: SRT வசன வரிகள்','குரல் & ஒலி பிரிவில் SRT வசன வரிகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "SRT வசன வரிகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-09','voice','வீடியோ வசன உரை','Voice & Audio: வீடியோ வசன உரை','குரல் & ஒலி பிரிவில் வீடியோ வசன உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீடியோ வசன உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-10','voice','கூட்டக் குறிப்புகள்','Voice & Audio: கூட்டக் குறிப்புகள்','குரல் & ஒலி பிரிவில் கூட்டக் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கூட்டக் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-11','voice','Podcast அறிமுகம்','Voice & Audio: Podcast அறிமுகம்','குரல் & ஒலி பிரிவில் Podcast அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Podcast அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-12','voice','Podcast முடிவுரை','Voice & Audio: Podcast முடிவுரை','குரல் & ஒலி பிரிவில் Podcast முடிவுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Podcast முடிவுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-13','voice','IVR வரவேற்பு','Voice & Audio: IVR வரவேற்பு','குரல் & ஒலி பிரிவில் IVR வரவேற்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "IVR வரவேற்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-14','voice','அறிவிப்பு குரல் உரை','Voice & Audio: அறிவிப்பு குரல் உரை','குரல் & ஒலி பிரிவில் அறிவிப்பு குரல் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறிவிப்பு குரல் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-15','voice','உச்சரிப்பு பயிற்சி','Voice & Audio: உச்சரிப்பு பயிற்சி','குரல் & ஒலி பிரிவில் உச்சரிப்பு பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உச்சரிப்பு பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-16','voice','பேச்சுப் பயிற்சி','Voice & Audio: பேச்சுப் பயிற்சி','குரல் & ஒலி பிரிவில் பேச்சுப் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சுப் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-17','voice','குரல் வேக வழிகாட்டி','Voice & Audio: குரல் வேக வழிகாட்டி','குரல் & ஒலி பிரிவில் குரல் வேக வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குரல் வேக வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-18','voice','ஒலி சுருக்கம்','Voice & Audio: ஒலி சுருக்கம்','குரல் & ஒலி பிரிவில் ஒலி சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒலி சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-19','voice','நேர்காணல் transcription','Voice & Audio: நேர்காணல் transcription','குரல் & ஒலி பிரிவில் நேர்காணல் transcription பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நேர்காணல் transcription" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-20','voice','வகுப்பு transcription','Voice & Audio: வகுப்பு transcription','குரல் & ஒலி பிரிவில் வகுப்பு transcription பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வகுப்பு transcription" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-21','voice','சொல் நேரமிடல்','Voice & Audio: சொல் நேரமிடல்','குரல் & ஒலி பிரிவில் சொல் நேரமிடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொல் நேரமிடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-22','voice','வசன மொழிபெயர்ப்பு','Voice & Audio: வசன மொழிபெயர்ப்பு','குரல் & ஒலி பிரிவில் வசன மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வசன மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-23','voice','ஆடியோ அத்தியாய சுருக்கம்','Voice & Audio: ஆடியோ அத்தியாய சுருக்கம்','குரல் & ஒலி பிரிவில் ஆடியோ அத்தியாய சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆடியோ அத்தியாய சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-24','voice','குரல் உரை சீரமைப்பு','Voice & Audio: குரல் உரை சீரமைப்பு','குரல் & ஒலி பிரிவில் குரல் உரை சீரமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குரல் உரை சீரமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-25','voice','பேச்சாளர் குறிப்புகள்','Voice & Audio: பேச்சாளர் குறிப்புகள்','குரல் & ஒலி பிரிவில் பேச்சாளர் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சாளர் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-26','voice','வானொலி விளம்பரம்','Voice & Audio: வானொலி விளம்பரம்','குரல் & ஒலி பிரிவில் வானொலி விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வானொலி விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-27','voice','கோவில் அறிவிப்பு','Voice & Audio: கோவில் அறிவிப்பு','குரல் & ஒலி பிரிவில் கோவில் அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கோவில் அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-28','voice','பேருந்து அறிவிப்பு','Voice & Audio: பேருந்து அறிவிப்பு','குரல் & ஒலி பிரிவில் பேருந்து அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேருந்து அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-29','voice','பள்ளி அறிவிப்பு','Voice & Audio: பள்ளி அறிவிப்பு','குரல் & ஒலி பிரிவில் பள்ளி அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பள்ளி அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-30','voice','வணிக அழைப்பு உரை','Voice & Audio: வணிக அழைப்பு உரை','குரல் & ஒலி பிரிவில் வணிக அழைப்பு உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வணிக அழைப்பு உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-31','voice','வாடிக்கையாளர் அழைப்பு உரை','Voice & Audio: வாடிக்கையாளர் அழைப்பு உரை','குரல் & ஒலி பிரிவில் வாடிக்கையாளர் அழைப்பு உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் அழைப்பு உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-32','voice','வழிகாட்டி குரல்','Voice & Audio: வழிகாட்டி குரல்','குரல் & ஒலி பிரிவில் வழிகாட்டி குரல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வழிகாட்டி குரல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-33','voice','ஆடியோ புத்தக உரை','Voice & Audio: ஆடியோ புத்தக உரை','குரல் & ஒலி பிரிவில் ஆடியோ புத்தக உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆடியோ புத்தக உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-34','voice','கவிதை வாசிப்பு','Voice & Audio: கவிதை வாசிப்பு','குரல் & ஒலி பிரிவில் கவிதை வாசிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கவிதை வாசிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-35','voice','நாடக உரையாடல்','Voice & Audio: நாடக உரையாடல்','குரல் & ஒலி பிரிவில் நாடக உரையாடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நாடக உரையாடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-36','voice','டப்பிங் உரை','Voice & Audio: டப்பிங் உரை','குரல் & ஒலி பிரிவில் டப்பிங் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "டப்பிங் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-37','voice','உச்சரிப்பு குறிப்பு','Voice & Audio: உச்சரிப்பு குறிப்பு','குரல் & ஒலி பிரிவில் உச்சரிப்பு குறிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உச்சரிப்பு குறிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-38','voice','குரல் பதிவு checklist','Voice & Audio: குரல் பதிவு checklist','குரல் & ஒலி பிரிவில் குரல் பதிவு checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குரல் பதிவு checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-39','voice','ஒலி தரச் சரிபார்ப்பு','Voice & Audio: ஒலி தரச் சரிபார்ப்பு','குரல் & ஒலி பிரிவில் ஒலி தரச் சரிபார்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒலி தரச் சரிபார்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-40','voice','பேச்சு மொழி திருத்தம்','Voice & Audio: பேச்சு மொழி திருத்தம்','குரல் & ஒலி பிரிவில் பேச்சு மொழி திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேச்சு மொழி திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-41','voice','வாய்மொழி மொழிபெயர்ப்பு','Voice & Audio: வாய்மொழி மொழிபெயர்ப்பு','குரல் & ஒலி பிரிவில் வாய்மொழி மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாய்மொழி மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('voice-42','voice','சந்திப்பு சுருக்கம்','Voice & Audio: சந்திப்பு சுருக்கம்','குரல் & ஒலி பிரிவில் சந்திப்பு சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்திப்பு சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('voice-43','voice','வினா பதில் குரல்','Voice & Audio: வினா பதில் குரல்','குரல் & ஒலி பிரிவில் வினா பதில் குரல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வினா பதில் குரல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('voice-44','voice','தமிழ் dictation','Voice & Audio: தமிழ் dictation','குரல் & ஒலி பிரிவில் தமிழ் dictation பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் dictation" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('voice-45','voice','பயிற்சி உரையாடல்','Voice & Audio: பயிற்சி உரையாடல்','குரல் & ஒலி பிரிவில் பயிற்சி உரையாடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிற்சி உரையாடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('documents-01','documents','படத்திலிருந்து தமிழ் உரை','OCR & Documents: படத்திலிருந்து தமிழ் உரை','OCR & ஆவணங்கள் பிரிவில் படத்திலிருந்து தமிழ் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "படத்திலிருந்து தமிழ் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-02','documents','PDF உரை பிரித்தெடுத்தல்','OCR & Documents: PDF உரை பிரித்தெடுத்தல்','OCR & ஆவணங்கள் பிரிவில் PDF உரை பிரித்தெடுத்தல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "PDF உரை பிரித்தெடுத்தல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-03','documents','ஸ்கேன் ஆவண OCR','OCR & Documents: ஸ்கேன் ஆவண OCR','OCR & ஆவணங்கள் பிரிவில் ஸ்கேன் ஆவண OCR பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஸ்கேன் ஆவண OCR" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-04','documents','ஆவண சுருக்கம்','OCR & Documents: ஆவண சுருக்கம்','OCR & ஆவணங்கள் பிரிவில் ஆவண சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-05','documents','ஆவண மொழிபெயர்ப்பு','OCR & Documents: ஆவண மொழிபெயர்ப்பு','OCR & ஆவணங்கள் பிரிவில் ஆவண மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-06','documents','Unicode இயல்பாக்கம்','OCR & Documents: Unicode இயல்பாக்கம்','OCR & ஆவணங்கள் பிரிவில் Unicode இயல்பாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Unicode இயல்பாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-07','documents','Bamini மாற்றம்','OCR & Documents: Bamini மாற்றம்','OCR & ஆவணங்கள் பிரிவில் Bamini மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Bamini மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-08','documents','Vanavil மாற்ற வடிவமைப்பு','OCR & Documents: Vanavil மாற்ற வடிவமைப்பு','OCR & ஆவணங்கள் பிரிவில் Vanavil மாற்ற வடிவமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Vanavil மாற்ற வடிவமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-09','documents','TAB எழுத்துரு மாற்றம்','OCR & Documents: TAB எழுத்துரு மாற்றம்','OCR & ஆவணங்கள் பிரிவில் TAB எழுத்துரு மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "TAB எழுத்துரு மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-10','documents','TAM எழுத்துரு மாற்றம்','OCR & Documents: TAM எழுத்துரு மாற்றம்','OCR & ஆவணங்கள் பிரிவில் TAM எழுத்துரு மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "TAM எழுத்துரு மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-11','documents','Anjal மாற்ற வடிவமைப்பு','OCR & Documents: Anjal மாற்ற வடிவமைப்பு','OCR & ஆவணங்கள் பிரிவில் Anjal மாற்ற வடிவமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Anjal மாற்ற வடிவமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-12','documents','Word ஆவண வரைவு','OCR & Documents: Word ஆவண வரைவு','OCR & ஆவணங்கள் பிரிவில் Word ஆவண வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Word ஆவண வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-13','documents','Resume உருவாக்கம்','OCR & Documents: Resume உருவாக்கம்','OCR & ஆவணங்கள் பிரிவில் Resume உருவாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Resume உருவாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-14','documents','CV தமிழாக்கம்','OCR & Documents: CV தமிழாக்கம்','OCR & ஆவணங்கள் பிரிவில் CV தமிழாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "CV தமிழாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-15','documents','இருமொழி ஒப்பீடு','OCR & Documents: இருமொழி ஒப்பீடு','OCR & ஆவணங்கள் பிரிவில் இருமொழி ஒப்பீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இருமொழி ஒப்பீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-16','documents','ஒப்பந்த சுருக்கம்','OCR & Documents: ஒப்பந்த சுருக்கம்','OCR & ஆவணங்கள் பிரிவில் ஒப்பந்த சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒப்பந்த சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-17','documents','பட்டா ஆவண வாசிப்பு','OCR & Documents: பட்டா ஆவண வாசிப்பு','OCR & ஆவணங்கள் பிரிவில் பட்டா ஆவண வாசிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பட்டா ஆவண வாசிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-18','documents','சிட்டா ஆவண வாசிப்பு','OCR & Documents: சிட்டா ஆவண வாசிப்பு','OCR & ஆவணங்கள் பிரிவில் சிட்டா ஆவண வாசிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிட்டா ஆவண வாசிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-19','documents','EC ஆவண விளக்கம்','OCR & Documents: EC ஆவண விளக்கம்','OCR & ஆவணங்கள் பிரிவில் EC ஆவண விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "EC ஆவண விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-20','documents','பிறப்புச் சான்று OCR','OCR & Documents: பிறப்புச் சான்று OCR','OCR & ஆவணங்கள் பிரிவில் பிறப்புச் சான்று OCR பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிறப்புச் சான்று OCR" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-21','documents','கல்விச் சான்று OCR','OCR & Documents: கல்விச் சான்று OCR','OCR & ஆவணங்கள் பிரிவில் கல்விச் சான்று OCR பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கல்விச் சான்று OCR" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-22','documents','பழைய புத்தக OCR','OCR & Documents: பழைய புத்தக OCR','OCR & ஆவணங்கள் பிரிவில் பழைய புத்தக OCR பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பழைய புத்தக OCR" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-23','documents','செய்தித்தாள் OCR','OCR & Documents: செய்தித்தாள் OCR','OCR & ஆவணங்கள் பிரிவில் செய்தித்தாள் OCR பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செய்தித்தாள் OCR" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-24','documents','அட்டவணை உரை எடுப்பு','OCR & Documents: அட்டவணை உரை எடுப்பு','OCR & ஆவணங்கள் பிரிவில் அட்டவணை உரை எடுப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அட்டவணை உரை எடுப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-25','documents','பட உரை திருத்தம்','OCR & Documents: பட உரை திருத்தம்','OCR & ஆவணங்கள் பிரிவில் பட உரை திருத்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பட உரை திருத்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-26','documents','PDF பக்க சுருக்கம்','OCR & Documents: PDF பக்க சுருக்கம்','OCR & ஆவணங்கள் பிரிவில் PDF பக்க சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "PDF பக்க சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-27','documents','கோப்பு பெயர் பரிந்துரை','OCR & Documents: கோப்பு பெயர் பரிந்துரை','OCR & ஆவணங்கள் பிரிவில் கோப்பு பெயர் பரிந்துரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கோப்பு பெயர் பரிந்துரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-28','documents','ஆவண checklist','OCR & Documents: ஆவண checklist','OCR & ஆவணங்கள் பிரிவில் ஆவண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-29','documents','கடிதம் PDF உரை','OCR & Documents: கடிதம் PDF உரை','OCR & ஆவணங்கள் பிரிவில் கடிதம் PDF உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கடிதம் PDF உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-30','documents','படத்திலிருந்து அட்டவணை','OCR & Documents: படத்திலிருந்து அட்டவணை','OCR & ஆவணங்கள் பிரிவில் படத்திலிருந்து அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "படத்திலிருந்து அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-31','documents','Unicode சோதனை','OCR & Documents: Unicode சோதனை','OCR & ஆவணங்கள் பிரிவில் Unicode சோதனை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Unicode சோதனை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-32','documents','தமிழ் எழுத்து தேடல்','OCR & Documents: தமிழ் எழுத்து தேடல்','OCR & ஆவணங்கள் பிரிவில் தமிழ் எழுத்து தேடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் எழுத்து தேடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-33','documents','ஆவணத் தலைப்பு','OCR & Documents: ஆவணத் தலைப்பு','OCR & ஆவணங்கள் பிரிவில் ஆவணத் தலைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவணத் தலைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-34','documents','குறிப்பு பிரித்தெடுத்தல்','OCR & Documents: குறிப்பு பிரித்தெடுத்தல்','OCR & ஆவணங்கள் பிரிவில் குறிப்பு பிரித்தெடுத்தல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறிப்பு பிரித்தெடுத்தல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-35','documents','பட உரை மொழிபெயர்ப்பு','OCR & Documents: பட உரை மொழிபெயர்ப்பு','OCR & ஆவணங்கள் பிரிவில் பட உரை மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பட உரை மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-36','documents','கையெழுத்து OCR ஆய்வு','OCR & Documents: கையெழுத்து OCR ஆய்வு','OCR & ஆவணங்கள் பிரிவில் கையெழுத்து OCR ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கையெழுத்து OCR ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-37','documents','கோப்பு வகை வழிகாட்டி','OCR & Documents: கோப்பு வகை வழிகாட்டி','OCR & ஆவணங்கள் பிரிவில் கோப்பு வகை வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கோப்பு வகை வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-38','documents','ஆவண வடிவமைப்பு','OCR & Documents: ஆவண வடிவமைப்பு','OCR & ஆவணங்கள் பிரிவில் ஆவண வடிவமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண வடிவமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-39','documents','படத் தர வழிகாட்டி','OCR & Documents: படத் தர வழிகாட்டி','OCR & ஆவணங்கள் பிரிவில் படத் தர வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "படத் தர வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-40','documents','பல பக்க OCR திட்டம்','OCR & Documents: பல பக்க OCR திட்டம்','OCR & ஆவணங்கள் பிரிவில் பல பக்க OCR திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பல பக்க OCR திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-41','documents','சான்று ஆவண checklist','OCR & Documents: சான்று ஆவண checklist','OCR & ஆவணங்கள் பிரிவில் சான்று ஆவண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சான்று ஆவண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-42','documents','PDF வாசிப்பு உதவி','OCR & Documents: PDF வாசிப்பு உதவி','OCR & ஆவணங்கள் பிரிவில் PDF வாசிப்பு உதவி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "PDF வாசிப்பு உதவி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-43','documents','அச்சு உரை சீரமைப்பு','OCR & Documents: அச்சு உரை சீரமைப்பு','OCR & ஆவணங்கள் பிரிவில் அச்சு உரை சீரமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அச்சு உரை சீரமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-44','documents','encoding ஆய்வு','OCR & Documents: encoding ஆய்வு','OCR & ஆவணங்கள் பிரிவில் encoding ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "encoding ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('documents-45','documents','ஆவண ஒப்பீடு','OCR & Documents: ஆவண ஒப்பீடு','OCR & ஆவணங்கள் பிரிவில் ஆவண ஒப்பீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண ஒப்பீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-01','business','கடை தொடக்கத் திட்டம்','Small Business: கடை தொடக்கத் திட்டம்','சிறு வணிகம் பிரிவில் கடை தொடக்கத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கடை தொடக்கத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-02','business','MSME திட்ட வழிகாட்டி','Small Business: MSME திட்ட வழிகாட்டி','சிறு வணிகம் பிரிவில் MSME திட்ட வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "MSME திட்ட வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-03','business','Udyam பதிவு வழிகாட்டி','Small Business: Udyam பதிவு வழிகாட்டி','சிறு வணிகம் பிரிவில் Udyam பதிவு வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Udyam பதிவு வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-04','business','விலை நிர்ணயம்','Small Business: விலை நிர்ணயம்','சிறு வணிகம் பிரிவில் விலை நிர்ணயம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விலை நிர்ணயம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-05','business','லாபக் கணக்கீடு','Small Business: லாபக் கணக்கீடு','சிறு வணிகம் பிரிவில் லாபக் கணக்கீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "லாபக் கணக்கீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-06','business','செலவு பட்டியல்','Small Business: செலவு பட்டியல்','சிறு வணிகம் பிரிவில் செலவு பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செலவு பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-07','business','விற்பனை கணிப்பு','Small Business: விற்பனை கணிப்பு','சிறு வணிகம் பிரிவில் விற்பனை கணிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை கணிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-08','business','சரக்கு பட்டியல்','Small Business: சரக்கு பட்டியல்','சிறு வணிகம் பிரிவில் சரக்கு பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சரக்கு பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-09','business','ஆர்டர் உறுதிப்படுத்தல்','Small Business: ஆர்டர் உறுதிப்படுத்தல்','சிறு வணிகம் பிரிவில் ஆர்டர் உறுதிப்படுத்தல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆர்டர் உறுதிப்படுத்தல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-10','business','பணம் நினைவூட்டல்','Small Business: பணம் நினைவூட்டல்','சிறு வணிகம் பிரிவில் பணம் நினைவூட்டல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பணம் நினைவூட்டல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-11','business','கட்டண ரசீது உரை','Small Business: கட்டண ரசீது உரை','சிறு வணிகம் பிரிவில் கட்டண ரசீது உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கட்டண ரசீது உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-12','business','வாடிக்கையாளர் FAQ','Small Business: வாடிக்கையாளர் FAQ','சிறு வணிகம் பிரிவில் வாடிக்கையாளர் FAQ பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் FAQ" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-13','business','கடை திறப்பு அறிவிப்பு','Small Business: கடை திறப்பு அறிவிப்பு','சிறு வணிகம் பிரிவில் கடை திறப்பு அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கடை திறப்பு அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-14','business','விடுமுறை அறிவிப்பு','Small Business: விடுமுறை அறிவிப்பு','சிறு வணிகம் பிரிவில் விடுமுறை அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விடுமுறை அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-15','business','பொருள் விவர அட்டை','Small Business: பொருள் விவர அட்டை','சிறு வணிகம் பிரிவில் பொருள் விவர அட்டை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பொருள் விவர அட்டை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-16','business','சேவை ஒப்பந்தம்','Small Business: சேவை ஒப்பந்தம்','சிறு வணிகம் பிரிவில் சேவை ஒப்பந்தம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சேவை ஒப்பந்தம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-17','business','வாடகை கடிதம்','Small Business: வாடகை கடிதம்','சிறு வணிகம் பிரிவில் வாடகை கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடகை கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-18','business','விநியோகஸ்தர் மின்னஞ்சல்','Small Business: விநியோகஸ்தர் மின்னஞ்சல்','சிறு வணிகம் பிரிவில் விநியோகஸ்தர் மின்னஞ்சல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விநியோகஸ்தர் மின்னஞ்சல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-19','business','கொள்முதல் கோரிக்கை','Small Business: கொள்முதல் கோரிக்கை','சிறு வணிகம் பிரிவில் கொள்முதல் கோரிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கொள்முதல் கோரிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-20','business','வாடிக்கையாளர் கருத்து','Small Business: வாடிக்கையாளர் கருத்து','சிறு வணிகம் பிரிவில் வாடிக்கையாளர் கருத்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் கருத்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-21','business','தொழில் பெயர்','Small Business: தொழில் பெயர்','சிறு வணிகம் பிரிவில் தொழில் பெயர் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில் பெயர்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-22','business','சந்தை ஆய்வு','Small Business: சந்தை ஆய்வு','சிறு வணிகம் பிரிவில் சந்தை ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்தை ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-23','business','போட்டி ஆய்வு','Small Business: போட்டி ஆய்வு','சிறு வணிகம் பிரிவில் போட்டி ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "போட்டி ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-24','business','வணிக bio','Small Business: வணிக bio','சிறு வணிகம் பிரிவில் வணிக bio பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வணிக bio" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-25','business','சேவை விளக்கம்','Small Business: சேவை விளக்கம்','சிறு வணிகம் பிரிவில் சேவை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சேவை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-26','business','கடன் விண்ணப்ப வரைவு','Small Business: கடன் விண்ணப்ப வரைவு','சிறு வணிகம் பிரிவில் கடன் விண்ணப்ப வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கடன் விண்ணப்ப வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-27','business','வங்கி கடிதம்','Small Business: வங்கி கடிதம்','சிறு வணிகம் பிரிவில் வங்கி கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வங்கி கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-28','business','கணக்கு நினைவூட்டல்','Small Business: கணக்கு நினைவூட்டல்','சிறு வணிகம் பிரிவில் கணக்கு நினைவூட்டல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கணக்கு நினைவூட்டல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-29','business','மாதாந்திர அறிக்கை','Small Business: மாதாந்திர அறிக்கை','சிறு வணிகம் பிரிவில் மாதாந்திர அறிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மாதாந்திர அறிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-30','business','பணியாளர் அறிவிப்பு','Small Business: பணியாளர் அறிவிப்பு','சிறு வணிகம் பிரிவில் பணியாளர் அறிவிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பணியாளர் அறிவிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-31','business','வேலை விளக்கம்','Small Business: வேலை விளக்கம்','சிறு வணிகம் பிரிவில் வேலை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வேலை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-32','business','பயிற்சி கையேடு','Small Business: பயிற்சி கையேடு','சிறு வணிகம் பிரிவில் பயிற்சி கையேடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிற்சி கையேடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-33','business','விற்பனை இலக்கு','Small Business: விற்பனை இலக்கு','சிறு வணிகம் பிரிவில் விற்பனை இலக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை இலக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-34','business','தள்ளுபடி கணக்கு','Small Business: தள்ளுபடி கணக்கு','சிறு வணிகம் பிரிவில் தள்ளுபடி கணக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தள்ளுபடி கணக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-35','business','வாடிக்கையாளர் பிரிவு','Small Business: வாடிக்கையாளர் பிரிவு','சிறு வணிகம் பிரிவில் வாடிக்கையாளர் பிரிவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் பிரிவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-36','business','சேவை பட்டியல்','Small Business: சேவை பட்டியல்','சிறு வணிகம் பிரிவில் சேவை பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சேவை பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-37','business','தொழில் FAQ','Small Business: தொழில் FAQ','சிறு வணிகம் பிரிவில் தொழில் FAQ பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில் FAQ" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-38','business','உரிமம் checklist','Small Business: உரிமம் checklist','சிறு வணிகம் பிரிவில் உரிமம் checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உரிமம் checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-39','business','வணிக WhatsApp பதில்','Small Business: வணிக WhatsApp பதில்','சிறு வணிகம் பிரிவில் வணிக WhatsApp பதில் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வணிக WhatsApp பதில்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-40','business','புதிய பொருள் அறிமுகம்','Small Business: புதிய பொருள் அறிமுகம்','சிறு வணிகம் பிரிவில் புதிய பொருள் அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புதிய பொருள் அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-41','business','புகார் தீர்வு','Small Business: புகார் தீர்வு','சிறு வணிகம் பிரிவில் புகார் தீர்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புகார் தீர்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('business-42','business','விற்பனை உரையாடல்','Small Business: விற்பனை உரையாடல்','சிறு வணிகம் பிரிவில் விற்பனை உரையாடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை உரையாடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('business-43','business','சந்திப்பு agenda','Small Business: சந்திப்பு agenda','சிறு வணிகம் பிரிவில் சந்திப்பு agenda பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்திப்பு agenda" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('business-44','business','தரக் கட்டுப்பாடு','Small Business: தரக் கட்டுப்பாடு','சிறு வணிகம் பிரிவில் தரக் கட்டுப்பாடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தரக் கட்டுப்பாடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('business-45','business','சிறு வணிகத் திட்டம்','Small Business: சிறு வணிகத் திட்டம்','சிறு வணிகம் பிரிவில் சிறு வணிகத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிறு வணிகத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-01','agriculture','பயிர் பருவத் திட்டம்','Agriculture: பயிர் பருவத் திட்டம்','விவசாயம் பிரிவில் பயிர் பருவத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் பருவத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-02','agriculture','விதைத் தேர்வு வழிகாட்டி','Agriculture: விதைத் தேர்வு வழிகாட்டி','விவசாயம் பிரிவில் விதைத் தேர்வு வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விதைத் தேர்வு வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-03','agriculture','மண் பரிசோதனை விளக்கம்','Agriculture: மண் பரிசோதனை விளக்கம்','விவசாயம் பிரிவில் மண் பரிசோதனை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மண் பரிசோதனை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-04','agriculture','உரம் அட்டவணை','Agriculture: உரம் அட்டவணை','விவசாயம் பிரிவில் உரம் அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உரம் அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-05','agriculture','நீர் மேலாண்மை','Agriculture: நீர் மேலாண்மை','விவசாயம் பிரிவில் நீர் மேலாண்மை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நீர் மேலாண்மை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-06','agriculture','இயற்கை விவசாயம்','Agriculture: இயற்கை விவசாயம்','விவசாயம் பிரிவில் இயற்கை விவசாயம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இயற்கை விவசாயம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-07','agriculture','பூச்சி மேலாண்மை','Agriculture: பூச்சி மேலாண்மை','விவசாயம் பிரிவில் பூச்சி மேலாண்மை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பூச்சி மேலாண்மை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-08','agriculture','நோய் அறிகுறி விளக்கம்','Agriculture: நோய் அறிகுறி விளக்கம்','விவசாயம் பிரிவில் நோய் அறிகுறி விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நோய் அறிகுறி விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-09','agriculture','பயிர் மாற்றம்','Agriculture: பயிர் மாற்றம்','விவசாயம் பிரிவில் பயிர் மாற்றம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் மாற்றம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-10','agriculture','சந்தை விலை கணக்கு','Agriculture: சந்தை விலை கணக்கு','விவசாயம் பிரிவில் சந்தை விலை கணக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்தை விலை கணக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-11','agriculture','விவசாய மானிய மனு','Agriculture: விவசாய மானிய மனு','விவசாயம் பிரிவில் விவசாய மானிய மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாய மானிய மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-12','agriculture','உழவர் சந்தை விளம்பரம்','Agriculture: உழவர் சந்தை விளம்பரம்','விவசாயம் பிரிவில் உழவர் சந்தை விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உழவர் சந்தை விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-13','agriculture','பண்ணை செலவுக் கணக்கு','Agriculture: பண்ணை செலவுக் கணக்கு','விவசாயம் பிரிவில் பண்ணை செலவுக் கணக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பண்ணை செலவுக் கணக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-14','agriculture','அறுவடை checklist','Agriculture: அறுவடை checklist','விவசாயம் பிரிவில் அறுவடை checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அறுவடை checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-15','agriculture','கால்நடை பராமரிப்பு','Agriculture: கால்நடை பராமரிப்பு','விவசாயம் பிரிவில் கால்நடை பராமரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கால்நடை பராமரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-16','agriculture','பால் பண்ணைத் திட்டம்','Agriculture: பால் பண்ணைத் திட்டம்','விவசாயம் பிரிவில் பால் பண்ணைத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பால் பண்ணைத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-17','agriculture','மீன் வளர்ப்பு திட்டம்','Agriculture: மீன் வளர்ப்பு திட்டம்','விவசாயம் பிரிவில் மீன் வளர்ப்பு திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மீன் வளர்ப்பு திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-18','agriculture','தோட்டக்கலை வழிகாட்டி','Agriculture: தோட்டக்கலை வழிகாட்டி','விவசாயம் பிரிவில் தோட்டக்கலை வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தோட்டக்கலை வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-19','agriculture','விதைப்பு நாட்காட்டி','Agriculture: விதைப்பு நாட்காட்டி','விவசாயம் பிரிவில் விதைப்பு நாட்காட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விதைப்பு நாட்காட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-20','agriculture','பயிர் காப்பீடு விளக்கம்','Agriculture: பயிர் காப்பீடு விளக்கம்','விவசாயம் பிரிவில் பயிர் காப்பீடு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் காப்பீடு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-21','agriculture','விவசாயக் கடிதம்','Agriculture: விவசாயக் கடிதம்','விவசாயம் பிரிவில் விவசாயக் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாயக் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-22','agriculture','விற்பனை விளம்பரம்','Agriculture: விற்பனை விளம்பரம்','விவசாயம் பிரிவில் விற்பனை விளம்பரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை விளம்பரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-23','agriculture','கிடங்கு பட்டியல்','Agriculture: கிடங்கு பட்டியல்','விவசாயம் பிரிவில் கிடங்கு பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கிடங்கு பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-24','agriculture','உற்பத்தி கணிப்பு','Agriculture: உற்பத்தி கணிப்பு','விவசாயம் பிரிவில் உற்பத்தி கணிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உற்பத்தி கணிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-25','agriculture','நீர் சேமிப்பு திட்டம்','Agriculture: நீர் சேமிப்பு திட்டம்','விவசாயம் பிரிவில் நீர் சேமிப்பு திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நீர் சேமிப்பு திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-26','agriculture','சொட்டு நீர்ப்பாசனம்','Agriculture: சொட்டு நீர்ப்பாசனம்','விவசாயம் பிரிவில் சொட்டு நீர்ப்பாசனம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொட்டு நீர்ப்பாசனம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-27','agriculture','தொழிலாளர் அட்டவணை','Agriculture: தொழிலாளர் அட்டவணை','விவசாயம் பிரிவில் தொழிலாளர் அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழிலாளர் அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-28','agriculture','பயிர் பதிவு','Agriculture: பயிர் பதிவு','விவசாயம் பிரிவில் பயிர் பதிவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் பதிவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-29','agriculture','விவசாய செய்தி சுருக்கம்','Agriculture: விவசாய செய்தி சுருக்கம்','விவசாயம் பிரிவில் விவசாய செய்தி சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாய செய்தி சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-30','agriculture','வானிலைத் தயாரிப்பு','Agriculture: வானிலைத் தயாரிப்பு','விவசாயம் பிரிவில் வானிலைத் தயாரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வானிலைத் தயாரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-31','agriculture','மரக்கன்று பராமரிப்பு','Agriculture: மரக்கன்று பராமரிப்பு','விவசாயம் பிரிவில் மரக்கன்று பராமரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மரக்கன்று பராமரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-32','agriculture','உயிர் உரம் வழிகாட்டி','Agriculture: உயிர் உரம் வழிகாட்டி','விவசாயம் பிரிவில் உயிர் உரம் வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உயிர் உரம் வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-33','agriculture','பூச்சி அடையாள வினா','Agriculture: பூச்சி அடையாள வினா','விவசாயம் பிரிவில் பூச்சி அடையாள வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பூச்சி அடையாள வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-34','agriculture','பயிர் லாபக் கணக்கு','Agriculture: பயிர் லாபக் கணக்கு','விவசாயம் பிரிவில் பயிர் லாபக் கணக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் லாபக் கணக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-35','agriculture','கால்நடை தீவன அட்டவணை','Agriculture: கால்நடை தீவன அட்டவணை','விவசாயம் பிரிவில் கால்நடை தீவன அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கால்நடை தீவன அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-36','agriculture','பண்ணை பாதுகாப்பு','Agriculture: பண்ணை பாதுகாப்பு','விவசாயம் பிரிவில் பண்ணை பாதுகாப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பண்ணை பாதுகாப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-37','agriculture','விவசாய பயிற்சி வினா','Agriculture: விவசாய பயிற்சி வினா','விவசாயம் பிரிவில் விவசாய பயிற்சி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாய பயிற்சி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-38','agriculture','சந்தை விற்பனை திட்டம்','Agriculture: சந்தை விற்பனை திட்டம்','விவசாயம் பிரிவில் சந்தை விற்பனை திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சந்தை விற்பனை திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-39','agriculture','உற்பத்தியாளர் குழு கடிதம்','Agriculture: உற்பத்தியாளர் குழு கடிதம்','விவசாயம் பிரிவில் உற்பத்தியாளர் குழு கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உற்பத்தியாளர் குழு கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-40','agriculture','உபகரண பட்டியல்','Agriculture: உபகரண பட்டியல்','விவசாயம் பிரிவில் உபகரண பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உபகரண பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-41','agriculture','பயிர் அறிக்கை','Agriculture: பயிர் அறிக்கை','விவசாயம் பிரிவில் பயிர் அறிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயிர் அறிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('agriculture-42','agriculture','பண்ணை சுற்றுலா விளக்கம்','Agriculture: பண்ணை சுற்றுலா விளக்கம்','விவசாயம் பிரிவில் பண்ணை சுற்றுலா விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பண்ணை சுற்றுலா விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('agriculture-43','agriculture','விவசாயத் தொழில் திட்டம்','Agriculture: விவசாயத் தொழில் திட்டம்','விவசாயம் பிரிவில் விவசாயத் தொழில் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாயத் தொழில் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('agriculture-44','agriculture','மண் வள மேம்பாடு','Agriculture: மண் வள மேம்பாடு','விவசாயம் பிரிவில் மண் வள மேம்பாடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மண் வள மேம்பாடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('agriculture-45','agriculture','விவசாய FAQ','Agriculture: விவசாய FAQ','விவசாயம் பிரிவில் விவசாய FAQ பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விவசாய FAQ" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-01','legal','வாடகை ஒப்பந்த சுருக்கம்','Legal & Civic: வாடகை ஒப்பந்த சுருக்கம்','சட்டம் & குடிமை பிரிவில் வாடகை ஒப்பந்த சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடகை ஒப்பந்த சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-02','legal','சட்ட அறிவிப்பு வரைவு','Legal & Civic: சட்ட அறிவிப்பு வரைவு','சட்டம் & குடிமை பிரிவில் சட்ட அறிவிப்பு வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட அறிவிப்பு வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-03','legal','நுகர்வோர் உரிமை விளக்கம்','Legal & Civic: நுகர்வோர் உரிமை விளக்கம்','சட்டம் & குடிமை பிரிவில் நுகர்வோர் உரிமை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நுகர்வோர் உரிமை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-04','legal','தகவல் அறியும் உரிமை','Legal & Civic: தகவல் அறியும் உரிமை','சட்டம் & குடிமை பிரிவில் தகவல் அறியும் உரிமை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தகவல் அறியும் உரிமை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-05','legal','காவல் புகார் வடிவம்','Legal & Civic: காவல் புகார் வடிவம்','சட்டம் & குடிமை பிரிவில் காவல் புகார் வடிவம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "காவல் புகார் வடிவம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-06','legal','விபத்து அறிக்கை','Legal & Civic: விபத்து அறிக்கை','சட்டம் & குடிமை பிரிவில் விபத்து அறிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விபத்து அறிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-07','legal','வேலை ஒப்பந்த சுருக்கம்','Legal & Civic: வேலை ஒப்பந்த சுருக்கம்','சட்டம் & குடிமை பிரிவில் வேலை ஒப்பந்த சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வேலை ஒப்பந்த சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-08','legal','சேவை ஒப்பந்த வரைவு','Legal & Civic: சேவை ஒப்பந்த வரைவு','சட்டம் & குடிமை பிரிவில் சேவை ஒப்பந்த வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சேவை ஒப்பந்த வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-09','legal','விற்பனை ஒப்பந்த checklist','Legal & Civic: விற்பனை ஒப்பந்த checklist','சட்டம் & குடிமை பிரிவில் விற்பனை ஒப்பந்த checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விற்பனை ஒப்பந்த checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-10','legal','சொத்து ஆவண checklist','Legal & Civic: சொத்து ஆவண checklist','சட்டம் & குடிமை பிரிவில் சொத்து ஆவண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சொத்து ஆவண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-11','legal','குடும்ப சட்ட தகவல்','Legal & Civic: குடும்ப சட்ட தகவல்','சட்டம் & குடிமை பிரிவில் குடும்ப சட்ட தகவல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடும்ப சட்ட தகவல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-12','legal','மூத்தோர் உரிமை விளக்கம்','Legal & Civic: மூத்தோர் உரிமை விளக்கம்','சட்டம் & குடிமை பிரிவில் மூத்தோர் உரிமை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மூத்தோர் உரிமை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-13','legal','பெண்கள் பாதுகாப்பு வளங்கள்','Legal & Civic: பெண்கள் பாதுகாப்பு வளங்கள்','சட்டம் & குடிமை பிரிவில் பெண்கள் பாதுகாப்பு வளங்கள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பெண்கள் பாதுகாப்பு வளங்கள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-14','legal','சைபர் புகார் வழிகாட்டி','Legal & Civic: சைபர் புகார் வழிகாட்டி','சட்டம் & குடிமை பிரிவில் சைபர் புகார் வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சைபர் புகார் வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-15','legal','தொழிலாளர் உரிமை விளக்கம்','Legal & Civic: தொழிலாளர் உரிமை விளக்கம்','சட்டம் & குடிமை பிரிவில் தொழிலாளர் உரிமை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழிலாளர் உரிமை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-16','legal','காப்பீடு கோரிக்கை கடிதம்','Legal & Civic: காப்பீடு கோரிக்கை கடிதம்','சட்டம் & குடிமை பிரிவில் காப்பீடு கோரிக்கை கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "காப்பீடு கோரிக்கை கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-17','legal','வங்கி புகார் கடிதம்','Legal & Civic: வங்கி புகார் கடிதம்','சட்டம் & குடிமை பிரிவில் வங்கி புகார் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வங்கி புகார் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-18','legal','மருத்துவ புகார் வரைவு','Legal & Civic: மருத்துவ புகார் வரைவு','சட்டம் & குடிமை பிரிவில் மருத்துவ புகார் வரைவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மருத்துவ புகார் வரைவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-19','legal','கல்வி உரிமை விளக்கம்','Legal & Civic: கல்வி உரிமை விளக்கம்','சட்டம் & குடிமை பிரிவில் கல்வி உரிமை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கல்வி உரிமை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-20','legal','நில உரிமை ஆவணங்கள்','Legal & Civic: நில உரிமை ஆவணங்கள்','சட்டம் & குடிமை பிரிவில் நில உரிமை ஆவணங்கள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நில உரிமை ஆவணங்கள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-21','legal','சட்டச் சொல் விளக்கம்','Legal & Civic: சட்டச் சொல் விளக்கம்','சட்டம் & குடிமை பிரிவில் சட்டச் சொல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்டச் சொல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-22','legal','மனு checklist','Legal & Civic: மனு checklist','சட்டம் & குடிமை பிரிவில் மனு checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மனு checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-23','legal','மேல்முறையீட்டு கடிதம்','Legal & Civic: மேல்முறையீட்டு கடிதம்','சட்டம் & குடிமை பிரிவில் மேல்முறையீட்டு கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மேல்முறையீட்டு கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-24','legal','சட்ட ஆவண மொழிபெயர்ப்பு','Legal & Civic: சட்ட ஆவண மொழிபெயர்ப்பு','சட்டம் & குடிமை பிரிவில் சட்ட ஆவண மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட ஆவண மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-25','legal','ஒப்பந்த அபாயக் குறிப்புகள்','Legal & Civic: ஒப்பந்த அபாயக் குறிப்புகள்','சட்டம் & குடிமை பிரிவில் ஒப்பந்த அபாயக் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஒப்பந்த அபாயக் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-26','legal','குடிமக்கள் சேவை வழிகாட்டி','Legal & Civic: குடிமக்கள் சேவை வழிகாட்டி','சட்டம் & குடிமை பிரிவில் குடிமக்கள் சேவை வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடிமக்கள் சேவை வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-27','legal','உள்ளாட்சி புகார்','Legal & Civic: உள்ளாட்சி புகார்','சட்டம் & குடிமை பிரிவில் உள்ளாட்சி புகார் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உள்ளாட்சி புகார்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-28','legal','தகவல் கோரிக்கை கடிதம்','Legal & Civic: தகவல் கோரிக்கை கடிதம்','சட்டம் & குடிமை பிரிவில் தகவல் கோரிக்கை கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தகவல் கோரிக்கை கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-29','legal','அலுவலக முறையீடு','Legal & Civic: அலுவலக முறையீடு','சட்டம் & குடிமை பிரிவில் அலுவலக முறையீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அலுவலக முறையீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-30','legal','பொது நல மனு தகவல்','Legal & Civic: பொது நல மனு தகவல்','சட்டம் & குடிமை பிரிவில் பொது நல மனு தகவல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பொது நல மனு தகவல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-31','legal','சட்ட ஆலோசனை தயாரிப்பு','Legal & Civic: சட்ட ஆலோசனை தயாரிப்பு','சட்டம் & குடிமை பிரிவில் சட்ட ஆலோசனை தயாரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட ஆலோசனை தயாரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-32','legal','ஆவண சான்று பட்டியல்','Legal & Civic: ஆவண சான்று பட்டியல்','சட்டம் & குடிமை பிரிவில் ஆவண சான்று பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஆவண சான்று பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-33','legal','காவல் CSR விளக்கம்','Legal & Civic: காவல் CSR விளக்கம்','சட்டம் & குடிமை பிரிவில் காவல் CSR விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "காவல் CSR விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-34','legal','நில அளவை மனு','Legal & Civic: நில அளவை மனு','சட்டம் & குடிமை பிரிவில் நில அளவை மனு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நில அளவை மனு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-35','legal','சட்ட உரை எளிமைப்படுத்தல்','Legal & Civic: சட்ட உரை எளிமைப்படுத்தல்','சட்டம் & குடிமை பிரிவில் சட்ட உரை எளிமைப்படுத்தல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட உரை எளிமைப்படுத்தல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-36','legal','சட்ட காலவரிசை','Legal & Civic: சட்ட காலவரிசை','சட்டம் & குடிமை பிரிவில் சட்ட காலவரிசை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட காலவரிசை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-37','legal','சட்ட உரிமை FAQ','Legal & Civic: சட்ட உரிமை FAQ','சட்டம் & குடிமை பிரிவில் சட்ட உரிமை FAQ பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட உரிமை FAQ" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-38','legal','வழக்கு குறிப்புகள்','Legal & Civic: வழக்கு குறிப்புகள்','சட்டம் & குடிமை பிரிவில் வழக்கு குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வழக்கு குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-39','legal','சமரசக் கடிதம்','Legal & Civic: சமரசக் கடிதம்','சட்டம் & குடிமை பிரிவில் சமரசக் கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சமரசக் கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-40','legal','உரிமை விழிப்புணர்வு','Legal & Civic: உரிமை விழிப்புணர்வு','சட்டம் & குடிமை பிரிவில் உரிமை விழிப்புணர்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உரிமை விழிப்புணர்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-41','legal','குடிமை கடமை விளக்கம்','Legal & Civic: குடிமை கடமை விளக்கம்','சட்டம் & குடிமை பிரிவில் குடிமை கடமை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடிமை கடமை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('legal-42','legal','வாடிக்கையாளர் உரிமை','Legal & Civic: வாடிக்கையாளர் உரிமை','சட்டம் & குடிமை பிரிவில் வாடிக்கையாளர் உரிமை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாடிக்கையாளர் உரிமை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('legal-43','legal','தொழில் உரிமம் வழிகாட்டி','Legal & Civic: தொழில் உரிமம் வழிகாட்டி','சட்டம் & குடிமை பிரிவில் தொழில் உரிமம் வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில் உரிமம் வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('legal-44','legal','புகார் தொடர்ச்சி கடிதம்','Legal & Civic: புகார் தொடர்ச்சி கடிதம்','சட்டம் & குடிமை பிரிவில் புகார் தொடர்ச்சி கடிதம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "புகார் தொடர்ச்சி கடிதம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('legal-45','legal','சட்ட ஆவண சுருக்கம்','Legal & Civic: சட்ட ஆவண சுருக்கம்','சட்டம் & குடிமை பிரிவில் சட்ட ஆவண சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சட்ட ஆவண சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-01','culture','திருக்குறள் விளக்கம்','Tamil Culture: திருக்குறள் விளக்கம்','தமிழ் பண்பாடு பிரிவில் திருக்குறள் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திருக்குறள் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-02','culture','சங்கப் பாடல் விளக்கம்','Tamil Culture: சங்கப் பாடல் விளக்கம்','தமிழ் பண்பாடு பிரிவில் சங்கப் பாடல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சங்கப் பாடல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-03','culture','தமிழர் வரலாறு','Tamil Culture: தமிழர் வரலாறு','தமிழ் பண்பாடு பிரிவில் தமிழர் வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழர் வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-04','culture','தமிழ் மாத விழா','Tamil Culture: தமிழ் மாத விழா','தமிழ் பண்பாடு பிரிவில் தமிழ் மாத விழா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் மாத விழா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-05','culture','கோவில் வரலாறு','Tamil Culture: கோவில் வரலாறு','தமிழ் பண்பாடு பிரிவில் கோவில் வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கோவில் வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-06','culture','பாரம்பரிய உணவு கதை','Tamil Culture: பாரம்பரிய உணவு கதை','தமிழ் பண்பாடு பிரிவில் பாரம்பரிய உணவு கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாரம்பரிய உணவு கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-07','culture','நாட்டுப்புறக் கதை','Tamil Culture: நாட்டுப்புறக் கதை','தமிழ் பண்பாடு பிரிவில் நாட்டுப்புறக் கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நாட்டுப்புறக் கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-08','culture','பழமொழி விளக்கம்','Tamil Culture: பழமொழி விளக்கம்','தமிழ் பண்பாடு பிரிவில் பழமொழி விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பழமொழி விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-09','culture','தமிழ் பெயர் பரிந்துரை','Tamil Culture: தமிழ் பெயர் பரிந்துரை','தமிழ் பண்பாடு பிரிவில் தமிழ் பெயர் பரிந்துரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் பெயர் பரிந்துரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-10','culture','குழந்தைப் பெயர் பட்டியல்','Tamil Culture: குழந்தைப் பெயர் பட்டியல்','தமிழ் பண்பாடு பிரிவில் குழந்தைப் பெயர் பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குழந்தைப் பெயர் பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-11','culture','விழா வாழ்த்து','Tamil Culture: விழா வாழ்த்து','தமிழ் பண்பாடு பிரிவில் விழா வாழ்த்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விழா வாழ்த்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-12','culture','மரபுக் கலை அறிமுகம்','Tamil Culture: மரபுக் கலை அறிமுகம்','தமிழ் பண்பாடு பிரிவில் மரபுக் கலை அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மரபுக் கலை அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-13','culture','நாட்டுப்புறப் பாடல் ஆய்வு','Tamil Culture: நாட்டுப்புறப் பாடல் ஆய்வு','தமிழ் பண்பாடு பிரிவில் நாட்டுப்புறப் பாடல் ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நாட்டுப்புறப் பாடல் ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-14','culture','இலக்கிய காலவரிசை','Tamil Culture: இலக்கிய காலவரிசை','தமிழ் பண்பாடு பிரிவில் இலக்கிய காலவரிசை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இலக்கிய காலவரிசை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-15','culture','கவிஞர் அறிமுகம்','Tamil Culture: கவிஞர் அறிமுகம்','தமிழ் பண்பாடு பிரிவில் கவிஞர் அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கவிஞர் அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-16','culture','பாரதியார் கவிதை விளக்கம்','Tamil Culture: பாரதியார் கவிதை விளக்கம்','தமிழ் பண்பாடு பிரிவில் பாரதியார் கவிதை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாரதியார் கவிதை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-17','culture','அவ்வையார் நூல் விளக்கம்','Tamil Culture: அவ்வையார் நூல் விளக்கம்','தமிழ் பண்பாடு பிரிவில் அவ்வையார் நூல் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அவ்வையார் நூல் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-18','culture','கம்பராமாயணம் சுருக்கம்','Tamil Culture: கம்பராமாயணம் சுருக்கம்','தமிழ் பண்பாடு பிரிவில் கம்பராமாயணம் சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கம்பராமாயணம் சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-19','culture','சிலப்பதிகாரம் பாத்திரம்','Tamil Culture: சிலப்பதிகாரம் பாத்திரம்','தமிழ் பண்பாடு பிரிவில் சிலப்பதிகாரம் பாத்திரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சிலப்பதிகாரம் பாத்திரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-20','culture','மதுரை வரலாறு','Tamil Culture: மதுரை வரலாறு','தமிழ் பண்பாடு பிரிவில் மதுரை வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மதுரை வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-21','culture','சோழர் வரலாறு','Tamil Culture: சோழர் வரலாறு','தமிழ் பண்பாடு பிரிவில் சோழர் வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சோழர் வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-22','culture','பாண்டியர் வரலாறு','Tamil Culture: பாண்டியர் வரலாறு','தமிழ் பண்பாடு பிரிவில் பாண்டியர் வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாண்டியர் வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-23','culture','பல்லவர் வரலாறு','Tamil Culture: பல்லவர் வரலாறு','தமிழ் பண்பாடு பிரிவில் பல்லவர் வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பல்லவர் வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-24','culture','தமிழர் உணவு மரபு','Tamil Culture: தமிழர் உணவு மரபு','தமிழ் பண்பாடு பிரிவில் தமிழர் உணவு மரபு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழர் உணவு மரபு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-25','culture','கிராமிய விளையாட்டு','Tamil Culture: கிராமிய விளையாட்டு','தமிழ் பண்பாடு பிரிவில் கிராமிய விளையாட்டு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கிராமிய விளையாட்டு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-26','culture','மரபு மருத்துவத் தகவல்','Tamil Culture: மரபு மருத்துவத் தகவல்','தமிழ் பண்பாடு பிரிவில் மரபு மருத்துவத் தகவல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மரபு மருத்துவத் தகவல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-27','culture','பண்பாட்டு உரை','Tamil Culture: பண்பாட்டு உரை','தமிழ் பண்பாடு பிரிவில் பண்பாட்டு உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பண்பாட்டு உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-28','culture','திருமண மரபு விளக்கம்','Tamil Culture: திருமண மரபு விளக்கம்','தமிழ் பண்பாடு பிரிவில் திருமண மரபு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திருமண மரபு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-29','culture','குடும்ப மரபுக் கதை','Tamil Culture: குடும்ப மரபுக் கதை','தமிழ் பண்பாடு பிரிவில் குடும்ப மரபுக் கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடும்ப மரபுக் கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-30','culture','தமிழ் சொற்பிறப்பு','Tamil Culture: தமிழ் சொற்பிறப்பு','தமிழ் பண்பாடு பிரிவில் தமிழ் சொற்பிறப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் சொற்பிறப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-31','culture','இசைக் கருவி அறிமுகம்','Tamil Culture: இசைக் கருவி அறிமுகம்','தமிழ் பண்பாடு பிரிவில் இசைக் கருவி அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இசைக் கருவி அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-32','culture','நாட்டுப்புறக் கலை','Tamil Culture: நாட்டுப்புறக் கலை','தமிழ் பண்பாடு பிரிவில் நாட்டுப்புறக் கலை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நாட்டுப்புறக் கலை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-33','culture','தமிழ் புத்தக பரிந்துரை','Tamil Culture: தமிழ் புத்தக பரிந்துரை','தமிழ் பண்பாடு பிரிவில் தமிழ் புத்தக பரிந்துரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் புத்தக பரிந்துரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-34','culture','வாசிப்பு பட்டியல்','Tamil Culture: வாசிப்பு பட்டியல்','தமிழ் பண்பாடு பிரிவில் வாசிப்பு பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாசிப்பு பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-35','culture','இலக்கிய வினாடி வினா','Tamil Culture: இலக்கிய வினாடி வினா','தமிழ் பண்பாடு பிரிவில் இலக்கிய வினாடி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இலக்கிய வினாடி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-36','culture','திருக்குறள் வினா','Tamil Culture: திருக்குறள் வினா','தமிழ் பண்பாடு பிரிவில் திருக்குறள் வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திருக்குறள் வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-37','culture','வரலாற்று வினா','Tamil Culture: வரலாற்று வினா','தமிழ் பண்பாடு பிரிவில் வரலாற்று வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வரலாற்று வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-38','culture','பண்பாட்டு கட்டுரை','Tamil Culture: பண்பாட்டு கட்டுரை','தமிழ் பண்பாடு பிரிவில் பண்பாட்டு கட்டுரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பண்பாட்டு கட்டுரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-39','culture','மரபு பாதுகாப்பு திட்டம்','Tamil Culture: மரபு பாதுகாப்பு திட்டம்','தமிழ் பண்பாடு பிரிவில் மரபு பாதுகாப்பு திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மரபு பாதுகாப்பு திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-40','culture','தமிழ் நாள் உரை','Tamil Culture: தமிழ் நாள் உரை','தமிழ் பண்பாடு பிரிவில் தமிழ் நாள் உரை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ் நாள் உரை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-41','culture','மொழி பெருமை பதிவு','Tamil Culture: மொழி பெருமை பதிவு','தமிழ் பண்பாடு பிரிவில் மொழி பெருமை பதிவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மொழி பெருமை பதிவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('culture-42','culture','பாரம்பரிய விளையாட்டு விதி','Tamil Culture: பாரம்பரிய விளையாட்டு விதி','தமிழ் பண்பாடு பிரிவில் பாரம்பரிய விளையாட்டு விதி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாரம்பரிய விளையாட்டு விதி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('culture-43','culture','விழா நிகழ்ச்சி நிரல்','Tamil Culture: விழா நிகழ்ச்சி நிரல்','தமிழ் பண்பாடு பிரிவில் விழா நிகழ்ச்சி நிரல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விழா நிகழ்ச்சி நிரல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('culture-44','culture','பயண வரலாறு','Tamil Culture: பயண வரலாறு','தமிழ் பண்பாடு பிரிவில் பயண வரலாறு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயண வரலாறு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('culture-45','culture','மரபுக் குறிப்புகள்','Tamil Culture: மரபுக் குறிப்புகள்','தமிழ் பண்பாடு பிரிவில் மரபுக் குறிப்புகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மரபுக் குறிப்புகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('coding-01','coding','Python தமிழில் விளக்கம்','Coding & Technology: Python தமிழில் விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் Python தமிழில் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Python தமிழில் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-02','coding','JavaScript விளக்கம்','Coding & Technology: JavaScript விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் JavaScript விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "JavaScript விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-03','coding','HTML வழிகாட்டி','Coding & Technology: HTML வழிகாட்டி','குறியீடு & தொழில்நுட்பம் பிரிவில் HTML வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "HTML வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-04','coding','CSS வழிகாட்டி','Coding & Technology: CSS வழிகாட்டி','குறியீடு & தொழில்நுட்பம் பிரிவில் CSS வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "CSS வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-05','coding','SQL வினா','Coding & Technology: SQL வினா','குறியீடு & தொழில்நுட்பம் பிரிவில் SQL வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "SQL வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-06','coding','Excel சூத்திரம்','Coding & Technology: Excel சூத்திரம்','குறியீடு & தொழில்நுட்பம் பிரிவில் Excel சூத்திரம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Excel சூத்திரம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-07','coding','API விளக்கம்','Coding & Technology: API விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் API விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "API விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-08','coding','Git வழிகாட்டி','Coding & Technology: Git வழிகாட்டி','குறியீடு & தொழில்நுட்பம் பிரிவில் Git வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Git வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-09','coding','Next.js கருத்து','Coding & Technology: Next.js கருத்து','குறியீடு & தொழில்நுட்பம் பிரிவில் Next.js கருத்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Next.js கருத்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-10','coding','React கூறு விளக்கம்','Coding & Technology: React கூறு விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் React கூறு விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "React கூறு விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-11','coding','TypeScript வகைகள்','Coding & Technology: TypeScript வகைகள்','குறியீடு & தொழில்நுட்பம் பிரிவில் TypeScript வகைகள் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "TypeScript வகைகள்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-12','coding','குறியீடு பிழை விளக்கம்','Coding & Technology: குறியீடு பிழை விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் குறியீடு பிழை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறியீடு பிழை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-13','coding','Regex உருவாக்கம்','Coding & Technology: Regex உருவாக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் Regex உருவாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Regex உருவாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-14','coding','தரவுத்தள வடிவமைப்பு','Coding & Technology: தரவுத்தள வடிவமைப்பு','குறியீடு & தொழில்நுட்பம் பிரிவில் தரவுத்தள வடிவமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தரவுத்தள வடிவமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-15','coding','JSON விளக்கம்','Coding & Technology: JSON விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் JSON விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "JSON விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-16','coding','அல்காரிதம் பயிற்சி','Coding & Technology: அல்காரிதம் பயிற்சி','குறியீடு & தொழில்நுட்பம் பிரிவில் அல்காரிதம் பயிற்சி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அல்காரிதம் பயிற்சி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-17','coding','நிரலாக்க வினாடி வினா','Coding & Technology: நிரலாக்க வினாடி வினா','குறியீடு & தொழில்நுட்பம் பிரிவில் நிரலாக்க வினாடி வினா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நிரலாக்க வினாடி வினா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-18','coding','கணினி அடிப்படை','Coding & Technology: கணினி அடிப்படை','குறியீடு & தொழில்நுட்பம் பிரிவில் கணினி அடிப்படை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கணினி அடிப்படை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-19','coding','இணைய பாதுகாப்பு','Coding & Technology: இணைய பாதுகாப்பு','குறியீடு & தொழில்நுட்பம் பிரிவில் இணைய பாதுகாப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "இணைய பாதுகாப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-20','coding','AI கருத்து விளக்கம்','Coding & Technology: AI கருத்து விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் AI கருத்து விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "AI கருத்து விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-21','coding','Prompt மேம்படுத்தி','Coding & Technology: Prompt மேம்படுத்தி','குறியீடு & தொழில்நுட்பம் பிரிவில் Prompt மேம்படுத்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Prompt மேம்படுத்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-22','coding','தொழில்நுட்ப சொல் தமிழாக்கம்','Coding & Technology: தொழில்நுட்ப சொல் தமிழாக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் தொழில்நுட்ப சொல் தமிழாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில்நுட்ப சொல் தமிழாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-23','coding','குறியீடு ஆவணப்படுத்தல்','Coding & Technology: குறியீடு ஆவணப்படுத்தல்','குறியீடு & தொழில்நுட்பம் பிரிவில் குறியீடு ஆவணப்படுத்தல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறியீடு ஆவணப்படுத்தல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-24','coding','README உருவாக்கம்','Coding & Technology: README உருவாக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் README உருவாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "README உருவாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-25','coding','சோதனை வழக்கு','Coding & Technology: சோதனை வழக்கு','குறியீடு & தொழில்நுட்பம் பிரிவில் சோதனை வழக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சோதனை வழக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-26','coding','பிழை அறிக்கை','Coding & Technology: பிழை அறிக்கை','குறியீடு & தொழில்நுட்பம் பிரிவில் பிழை அறிக்கை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிழை அறிக்கை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-27','coding','திட்டத் திட்டமிடல்','Coding & Technology: திட்டத் திட்டமிடல்','குறியீடு & தொழில்நுட்பம் பிரிவில் திட்டத் திட்டமிடல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திட்டத் திட்டமிடல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-28','coding','GitHub issue','Coding & Technology: GitHub issue','குறியீடு & தொழில்நுட்பம் பிரிவில் GitHub issue பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "GitHub issue" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-29','coding','Pull request விளக்கம்','Coding & Technology: Pull request விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் Pull request விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Pull request விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-30','coding','CLI கட்டளை விளக்கம்','Coding & Technology: CLI கட்டளை விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் CLI கட்டளை விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "CLI கட்டளை விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-31','coding','Cloud கருத்து','Coding & Technology: Cloud கருத்து','குறியீடு & தொழில்நுட்பம் பிரிவில் Cloud கருத்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Cloud கருத்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-32','coding','Supabase வழிகாட்டி','Coding & Technology: Supabase வழிகாட்டி','குறியீடு & தொழில்நுட்பம் பிரிவில் Supabase வழிகாட்டி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Supabase வழிகாட்டி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-33','coding','Tailwind உதவி','Coding & Technology: Tailwind உதவி','குறியீடு & தொழில்நுட்பம் பிரிவில் Tailwind உதவி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "Tailwind உதவி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-34','coding','UI உரை தமிழாக்கம்','Coding & Technology: UI உரை தமிழாக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் UI உரை தமிழாக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "UI உரை தமிழாக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-35','coding','அணுகல்தன்மை checklist','Coding & Technology: அணுகல்தன்மை checklist','குறியீடு & தொழில்நுட்பம் பிரிவில் அணுகல்தன்மை checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "அணுகல்தன்மை checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-36','coding','செயல்திறன் ஆய்வு','Coding & Technology: செயல்திறன் ஆய்வு','குறியீடு & தொழில்நுட்பம் பிரிவில் செயல்திறன் ஆய்வு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செயல்திறன் ஆய்வு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-37','coding','தொழில்நுட்ப நேர்காணல்','Coding & Technology: தொழில்நுட்ப நேர்காணல்','குறியீடு & தொழில்நுட்பம் பிரிவில் தொழில்நுட்ப நேர்காணல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தொழில்நுட்ப நேர்காணல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-38','coding','கற்றல் பாதை','Coding & Technology: கற்றல் பாதை','குறியீடு & தொழில்நுட்பம் பிரிவில் கற்றல் பாதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கற்றல் பாதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-39','coding','குறியீடு சுருக்கம்','Coding & Technology: குறியீடு சுருக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் குறியீடு சுருக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறியீடு சுருக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-40','coding','குறியீடு மறுசீரமைப்பு','Coding & Technology: குறியீடு மறுசீரமைப்பு','குறியீடு & தொழில்நுட்பம் பிரிவில் குறியீடு மறுசீரமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குறியீடு மறுசீரமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-41','coding','SQL query விளக்கம்','Coding & Technology: SQL query விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் SQL query விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "SQL query விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-42','coding','தரவு கட்டமைப்பு','Coding & Technology: தரவு கட்டமைப்பு','குறியீடு & தொழில்நுட்பம் பிரிவில் தரவு கட்டமைப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தரவு கட்டமைப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-43','coding','நெட்வொர்க் விளக்கம்','Coding & Technology: நெட்வொர்க் விளக்கம்','குறியீடு & தொழில்நுட்பம் பிரிவில் நெட்வொர்க் விளக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நெட்வொர்க் விளக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-44','coding','பயன்பாட்டு பாதுகாப்பு','Coding & Technology: பயன்பாட்டு பாதுகாப்பு','குறியீடு & தொழில்நுட்பம் பிரிவில் பயன்பாட்டு பாதுகாப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயன்பாட்டு பாதுகாப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('coding-45','coding','திட்ட README','Coding & Technology: திட்ட README','குறியீடு & தொழில்நுட்பம் பிரிவில் திட்ட README பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திட்ட README" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-01','daily','வார உணவுத் திட்டம்','Daily Life & Travel: வார உணவுத் திட்டம்','அன்றாடம் & பயணம் பிரிவில் வார உணவுத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வார உணவுத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-02','daily','சமையல் செய்முறை','Daily Life & Travel: சமையல் செய்முறை','அன்றாடம் & பயணம் பிரிவில் சமையல் செய்முறை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "சமையல் செய்முறை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-03','daily','மீதமுள்ள பொருள் சமையல்','Daily Life & Travel: மீதமுள்ள பொருள் சமையல்','அன்றாடம் & பயணம் பிரிவில் மீதமுள்ள பொருள் சமையல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மீதமுள்ள பொருள் சமையல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-04','daily','செட்டிநாடு உணவு','Daily Life & Travel: செட்டிநாடு உணவு','அன்றாடம் & பயணம் பிரிவில் செட்டிநாடு உணவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செட்டிநாடு உணவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-05','daily','கொங்கு உணவு','Daily Life & Travel: கொங்கு உணவு','அன்றாடம் & பயணம் பிரிவில் கொங்கு உணவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கொங்கு உணவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-06','daily','மதுரை உணவு','Daily Life & Travel: மதுரை உணவு','அன்றாடம் & பயணம் பிரிவில் மதுரை உணவு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மதுரை உணவு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-07','daily','பயணத் திட்டம்','Daily Life & Travel: பயணத் திட்டம்','அன்றாடம் & பயணம் பிரிவில் பயணத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயணத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-08','daily','தமிழ்நாடு சுற்றுலா','Daily Life & Travel: தமிழ்நாடு சுற்றுலா','அன்றாடம் & பயணம் பிரிவில் தமிழ்நாடு சுற்றுலா பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தமிழ்நாடு சுற்றுலா" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-09','daily','ஊட்டி பயணத் திட்டம்','Daily Life & Travel: ஊட்டி பயணத் திட்டம்','அன்றாடம் & பயணம் பிரிவில் ஊட்டி பயணத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ஊட்டி பயணத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-10','daily','கொடைக்கானல் பயணத் திட்டம்','Daily Life & Travel: கொடைக்கானல் பயணத் திட்டம்','அன்றாடம் & பயணம் பிரிவில் கொடைக்கானல் பயணத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "கொடைக்கானல் பயணத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-11','daily','ராமேஸ்வரம் பயணம்','Daily Life & Travel: ராமேஸ்வரம் பயணம்','அன்றாடம் & பயணம் பிரிவில் ராமேஸ்வரம் பயணம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ராமேஸ்வரம் பயணம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-12','daily','தஞ்சாவூர் பயணம்','Daily Life & Travel: தஞ்சாவூர் பயணம்','அன்றாடம் & பயணம் பிரிவில் தஞ்சாவூர் பயணம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தஞ்சாவூர் பயணம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-13','daily','செலவு மதிப்பீடு','Daily Life & Travel: செலவு மதிப்பீடு','அன்றாடம் & பயணம் பிரிவில் செலவு மதிப்பீடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "செலவு மதிப்பீடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-14','daily','பயணப் பொதிப் பட்டியல்','Daily Life & Travel: பயணப் பொதிப் பட்டியல்','அன்றாடம் & பயணம் பிரிவில் பயணப் பொதிப் பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயணப் பொதிப் பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-15','daily','வார அட்டவணை','Daily Life & Travel: வார அட்டவணை','அன்றாடம் & பயணம் பிரிவில் வார அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வார அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-16','daily','நாள் திட்டம்','Daily Life & Travel: நாள் திட்டம்','அன்றாடம் & பயணம் பிரிவில் நாள் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நாள் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-17','daily','வீட்டு வேலை அட்டவணை','Daily Life & Travel: வீட்டு வேலை அட்டவணை','அன்றாடம் & பயணம் பிரிவில் வீட்டு வேலை அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீட்டு வேலை அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-18','daily','குடும்ப நிகழ்ச்சி திட்டம்','Daily Life & Travel: குடும்ப நிகழ்ச்சி திட்டம்','அன்றாடம் & பயணம் பிரிவில் குடும்ப நிகழ்ச்சி திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடும்ப நிகழ்ச்சி திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-19','daily','பிறந்தநாள் வாழ்த்து','Daily Life & Travel: பிறந்தநாள் வாழ்த்து','அன்றாடம் & பயணம் பிரிவில் பிறந்தநாள் வாழ்த்து பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பிறந்தநாள் வாழ்த்து" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-20','daily','திருமண checklist','Daily Life & Travel: திருமண checklist','அன்றாடம் & பயணம் பிரிவில் திருமண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "திருமண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-21','daily','வீட்டு பட்ஜெட்','Daily Life & Travel: வீட்டு பட்ஜெட்','அன்றாடம் & பயணம் பிரிவில் வீட்டு பட்ஜெட் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீட்டு பட்ஜெட்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-22','daily','மாத செலவு கணக்கு','Daily Life & Travel: மாத செலவு கணக்கு','அன்றாடம் & பயணம் பிரிவில் மாத செலவு கணக்கு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மாத செலவு கணக்கு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-23','daily','மளிகைப் பட்டியல்','Daily Life & Travel: மளிகைப் பட்டியல்','அன்றாடம் & பயணம் பிரிவில் மளிகைப் பட்டியல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மளிகைப் பட்டியல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-24','daily','உணவு தகவல்','Daily Life & Travel: உணவு தகவல்','அன்றாடம் & பயணம் பிரிவில் உணவு தகவல் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உணவு தகவல்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-25','daily','உடற்பயிற்சி அட்டவணை','Daily Life & Travel: உடற்பயிற்சி அட்டவணை','அன்றாடம் & பயணம் பிரிவில் உடற்பயிற்சி அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உடற்பயிற்சி அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-26','daily','படிப்பு அட்டவணை','Daily Life & Travel: படிப்பு அட்டவணை','அன்றாடம் & பயணம் பிரிவில் படிப்பு அட்டவணை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "படிப்பு அட்டவணை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-27','daily','நேர மேலாண்மை','Daily Life & Travel: நேர மேலாண்மை','அன்றாடம் & பயணம் பிரிவில் நேர மேலாண்மை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நேர மேலாண்மை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-28','daily','பரிசு யோசனை','Daily Life & Travel: பரிசு யோசனை','அன்றாடம் & பயணம் பிரிவில் பரிசு யோசனை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பரிசு யோசனை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-29','daily','விருந்தினர் வரவேற்பு','Daily Life & Travel: விருந்தினர் வரவேற்பு','அன்றாடம் & பயணம் பிரிவில் விருந்தினர் வரவேற்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விருந்தினர் வரவேற்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-30','daily','வீட்டு பராமரிப்பு','Daily Life & Travel: வீட்டு பராமரிப்பு','அன்றாடம் & பயணம் பிரிவில் வீட்டு பராமரிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீட்டு பராமரிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-31','daily','மின்சார சேமிப்பு','Daily Life & Travel: மின்சார சேமிப்பு','அன்றாடம் & பயணம் பிரிவில் மின்சார சேமிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "மின்சார சேமிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-32','daily','நீர் சேமிப்பு','Daily Life & Travel: நீர் சேமிப்பு','அன்றாடம் & பயணம் பிரிவில் நீர் சேமிப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நீர் சேமிப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-33','daily','தோட்டத் திட்டம்','Daily Life & Travel: தோட்டத் திட்டம்','அன்றாடம் & பயணம் பிரிவில் தோட்டத் திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "தோட்டத் திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-34','daily','குழந்தை கதை','Daily Life & Travel: குழந்தை கதை','அன்றாடம் & பயணம் பிரிவில் குழந்தை கதை பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குழந்தை கதை" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-35','daily','வாசிப்பு பழக்கம்','Daily Life & Travel: வாசிப்பு பழக்கம்','அன்றாடம் & பயணம் பிரிவில் வாசிப்பு பழக்கம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வாசிப்பு பழக்கம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-36','daily','குடும்ப WhatsApp செய்தி','Daily Life & Travel: குடும்ப WhatsApp செய்தி','அன்றாடம் & பயணம் பிரிவில் குடும்ப WhatsApp செய்தி பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "குடும்ப WhatsApp செய்தி" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-37','daily','நிகழ்ச்சி அழைப்பிதழ்','Daily Life & Travel: நிகழ்ச்சி அழைப்பிதழ்','அன்றாடம் & பயணம் பிரிவில் நிகழ்ச்சி அழைப்பிதழ் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "நிகழ்ச்சி அழைப்பிதழ்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-38','daily','பயண மொழிபெயர்ப்பு','Daily Life & Travel: பயண மொழிபெயர்ப்பு','அன்றாடம் & பயணம் பிரிவில் பயண மொழிபெயர்ப்பு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயண மொழிபெயர்ப்பு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-39','daily','விடுமுறை திட்டம்','Daily Life & Travel: விடுமுறை திட்டம்','அன்றாடம் & பயணம் பிரிவில் விடுமுறை திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "விடுமுறை திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-40','daily','பேருந்து பயண checklist','Daily Life & Travel: பேருந்து பயண checklist','அன்றாடம் & பயணம் பிரிவில் பேருந்து பயண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பேருந்து பயண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-41','daily','ரயில் பயண checklist','Daily Life & Travel: ரயில் பயண checklist','அன்றாடம் & பயணம் பிரிவில் ரயில் பயண checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "ரயில் பயண checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document'),
('daily-42','daily','உள்ளூர் உணவு அறிமுகம்','Daily Life & Travel: உள்ளூர் உணவு அறிமுகம்','அன்றாடம் & பயணம் பிரிவில் உள்ளூர் உணவு அறிமுகம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "உள்ளூர் உணவு அறிமுகம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','quiz'),
('daily-43','daily','பயணக் குறிப்பேடு','Daily Life & Travel: பயணக் குறிப்பேடு','அன்றாடம் & பயணம் பிரிவில் பயணக் குறிப்பேடு பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பயணக் குறிப்பேடு" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','conversation'),
('daily-44','daily','பாதுகாப்பு checklist','Daily Life & Travel: பாதுகாப்பு checklist','அன்றாடம் & பயணம் பிரிவில் பாதுகாப்பு checklist பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "பாதுகாப்பு checklist" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','converter'),
('daily-45','daily','வீட்டு விழா திட்டம்','Daily Life & Travel: வீட்டு விழா திட்டம்','அன்றாடம் & பயணம் பிரிவில் வீட்டு விழா திட்டம் பணிக்கான தமிழ் AI கருவி.','நீங்கள் entamilnadu.ai தமிழ் நிபுணர். "வீட்டு விழா திட்டம்" பணியை இயல்பான, பிழையற்ற தமிழில் நிறைவேற்றுங்கள். தேவையான இடங்களில் விளக்கங்களையும் வழங்குங்கள்.','document')
on conflict(slug) do update set category=excluded.category,title_ta=excluded.title_ta,title_en=excluded.title_en,description=excluded.description,prompt=excluded.prompt,output_type=excluded.output_type;

-- END supabase/seed_500_tools.sql
