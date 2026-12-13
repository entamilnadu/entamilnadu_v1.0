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
