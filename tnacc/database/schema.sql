-- TNACC control-plane schema. Apply after the existing entamilnadu schema.
create extension if not exists pgcrypto;

create table if not exists public.tnacc_college_applications (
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
create index if not exists tnacc_applications_status_created_idx on public.tnacc_college_applications(status, created_at desc);
create index if not exists tnacc_applications_email_idx on public.tnacc_college_applications(lower(contact_email));
create unique index if not exists tnacc_pending_application_email_uq on public.tnacc_college_applications(lower(contact_email)) where status = 'pending';

create table if not exists public.tnacc_colleges (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.tnacc_college_applications(id),
  college_name text not null,
  district text not null,
  status text not null default 'active' check (status in ('active','suspended','withdrawn')),
  created_at timestamptz not null default now()
);

create table if not exists public.tnacc_user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('platform_admin','reviewer','college_admin')),
  college_id uuid references public.tnacc_colleges(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((role = 'college_admin' and college_id is not null) or (role <> 'college_admin' and college_id is null))
);
create unique index if not exists tnacc_user_platform_role_uq on public.tnacc_user_roles(user_id, role) where college_id is null;
create unique index if not exists tnacc_user_college_role_uq on public.tnacc_user_roles(user_id, role, college_id) where college_id is not null;
create index if not exists tnacc_user_roles_user_active_idx on public.tnacc_user_roles(user_id, is_active);

create table if not exists public.tnacc_nodes (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.tnacc_colleges(id) on delete cascade,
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
create index if not exists tnacc_nodes_college_status_idx on public.tnacc_nodes(college_id, status);
create index if not exists tnacc_nodes_health_idx on public.tnacc_nodes(last_seen_at desc);

create table if not exists public.tnacc_enrollment_tokens (
  id uuid primary key default gen_random_uuid(),
  college_id uuid not null references public.tnacc_colleges(id) on delete cascade,
  token_hash text not null unique,
  label text not null default '',
  created_by uuid not null references auth.users(id),
  expires_at timestamptz not null,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tnacc_enrollment_college_created_idx on public.tnacc_enrollment_tokens(college_id, created_at desc);

create table if not exists public.tnacc_node_configs (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.tnacc_nodes(id) on delete cascade,
  version integer not null check (version > 0),
  config_json jsonb not null,
  status text not null default 'active' check (status in ('active','superseded')),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique(node_id, version)
);
create unique index if not exists tnacc_one_active_config_per_node on public.tnacc_node_configs(node_id) where status = 'active';

create table if not exists public.tnacc_node_heartbeats (
  id bigint generated always as identity primary key,
  node_id uuid not null references public.tnacc_nodes(id) on delete cascade,
  health text not null check (health in ('healthy','degraded','error')),
  agent_version text,
  resources jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now()
);
create index if not exists tnacc_heartbeats_node_received_idx on public.tnacc_node_heartbeats(node_id, received_at desc);

create table if not exists public.tnacc_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  college_id uuid references public.tnacc_colleges(id) on delete set null,
  node_id uuid references public.tnacc_nodes(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- No browser role receives direct table access. Server routes enforce RBAC.
alter table public.tnacc_college_applications enable row level security;
alter table public.tnacc_colleges enable row level security;
alter table public.tnacc_user_roles enable row level security;
alter table public.tnacc_nodes enable row level security;
alter table public.tnacc_enrollment_tokens enable row level security;
alter table public.tnacc_node_configs enable row level security;
alter table public.tnacc_node_heartbeats enable row level security;
alter table public.tnacc_audit_logs enable row level security;

-- Atomic one-time enrollment token redemption. Only a hash is persisted.
create or replace function public.tnacc_redeem_enrollment_token(
  p_token_hash text, p_node_name text, p_hardware jsonb, p_capabilities jsonb, p_agent_token_hash text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare token_row public.tnacc_enrollment_tokens%rowtype; new_node_id uuid;
begin
  select t.* into token_row
  from public.tnacc_enrollment_tokens t
  join public.tnacc_colleges c on c.id = t.college_id and c.status = 'active'
  where t.token_hash = p_token_hash and t.used_at is null and t.revoked_at is null and t.expires_at > now()
  for update of t;
  if not found then raise exception 'Enrollment token is invalid, expired, revoked, or already used' using errcode = 'P0001'; end if;
  insert into public.tnacc_nodes(college_id,node_name,hardware,capabilities,agent_token_hash)
  values(token_row.college_id,p_node_name,coalesce(p_hardware,'{}'::jsonb),coalesce(p_capabilities,'{}'::jsonb),p_agent_token_hash)
  returning id into new_node_id;
  update public.tnacc_enrollment_tokens set used_at = now() where id = token_row.id;
  return jsonb_build_object('node_id',new_node_id,'college_id',token_row.college_id,'status','pending_approval');
end;
$$;

-- Review and create a college atomically. Existing contact accounts are linked as college admins.
create or replace function public.tnacc_review_college_application(
  p_application_id uuid, p_decision text, p_reviewer_id uuid, p_review_notes text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare application_row public.tnacc_college_applications%rowtype; new_college_id uuid; existing_user_id uuid;
begin
  if p_decision not in ('approved','rejected') then raise exception 'Decision must be approved or rejected'; end if;
  if not exists (select 1 from public.tnacc_user_roles where user_id=p_reviewer_id and role='platform_admin' and is_active=true) then
    raise exception 'Platform administrator role required' using errcode = '42501';
  end if;
  select * into application_row from public.tnacc_college_applications where id=p_application_id for update;
  if not found then raise exception 'Application not found' using errcode = 'P0002'; end if;
  if application_row.status <> 'pending' then raise exception 'Application has already been reviewed' using errcode = 'P0001'; end if;
  if p_decision = 'approved' then
    insert into public.tnacc_colleges(application_id,college_name,district)
    values(application_row.id,application_row.college_name,application_row.district) returning id into new_college_id;
    select id into existing_user_id from auth.users where lower(email)=lower(application_row.contact_email) limit 1;
    if existing_user_id is not null then
      insert into public.tnacc_user_roles(user_id,role,college_id,is_active)
      values(existing_user_id,'college_admin',new_college_id,true) on conflict do nothing;
    end if;
  end if;
  update public.tnacc_college_applications set status=p_decision,review_notes=coalesce(p_review_notes,''),
    reviewed_by=p_reviewer_id,reviewed_at=now() where id=p_application_id;
  insert into public.tnacc_audit_logs(actor_id,college_id,action,details)
  values(p_reviewer_id,new_college_id,'college_application.'||p_decision,jsonb_build_object('application_id',p_application_id));
  return jsonb_build_object('application_id',p_application_id,'status',p_decision,'college_id',new_college_id,
    'contact_user_linked',existing_user_id is not null);
end;
$$;

-- Publish a new desired-state revision under a node row lock and enforce college scope.
create or replace function public.tnacc_publish_node_config(p_node_id uuid,p_config jsonb,p_actor_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare node_row public.tnacc_nodes%rowtype; next_version integer; config_id uuid;
begin
  select * into node_row from public.tnacc_nodes where id=p_node_id for update;
  if not found then raise exception 'Node not found' using errcode = 'P0002'; end if;
  if node_row.status <> 'approved' then raise exception 'Only approved nodes can receive configuration' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.tnacc_user_roles r where r.user_id=p_actor_id and r.is_active=true
    and (r.role='platform_admin' or (r.role='college_admin' and r.college_id=node_row.college_id))) then
    raise exception 'Administrator permission required for this node' using errcode = '42501';
  end if;
  select coalesce(max(version),0)+1 into next_version from public.tnacc_node_configs where node_id=p_node_id;
  update public.tnacc_node_configs set status='superseded' where node_id=p_node_id and status='active';
  insert into public.tnacc_node_configs(node_id,version,config_json,status,updated_by)
  values(p_node_id,next_version,p_config,'active',p_actor_id) returning id into config_id;
  insert into public.tnacc_audit_logs(actor_id,college_id,node_id,action,details)
  values(p_actor_id,node_row.college_id,p_node_id,'node_config.published',jsonb_build_object('version',next_version,'config_id',config_id));
  return jsonb_build_object('id',config_id,'node_id',p_node_id,'version',next_version);
end;
$$;

revoke all on function public.tnacc_redeem_enrollment_token(text,text,jsonb,jsonb,text) from public,anon,authenticated;
revoke all on function public.tnacc_review_college_application(uuid,text,uuid,text) from public,anon,authenticated;
revoke all on function public.tnacc_publish_node_config(uuid,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.tnacc_redeem_enrollment_token(text,text,jsonb,jsonb,text) to service_role;
grant execute on function public.tnacc_review_college_application(uuid,text,uuid,text) to service_role;
grant execute on function public.tnacc_publish_node_config(uuid,jsonb,uuid) to service_role;
