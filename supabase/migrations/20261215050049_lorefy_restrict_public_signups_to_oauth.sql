-- Attach to Supabase Auth / Before User Created before enabling email sign-in.
-- Only server-owned provider metadata is trusted. This does not grant a session.
create function public.lorefy_before_user_created(event jsonb)
returns jsonb
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    when event #>> '{user,app_metadata,provider}' in ('apple', 'google')
      then '{}'::jsonb
    else '{"error":{"http_code":403,"message":"Use Google or Apple to create a Lorefy account."}}'::jsonb
  end;
$$;

revoke all on function public.lorefy_before_user_created(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.lorefy_before_user_created(jsonb) to supabase_auth_admin;
