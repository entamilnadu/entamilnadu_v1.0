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
