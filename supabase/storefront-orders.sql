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
) then raise exception 'Invalid item or quantity.'; end if;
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
