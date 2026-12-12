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
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,email,full_name) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing;return new;end; $$;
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
