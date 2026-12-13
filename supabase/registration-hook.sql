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
