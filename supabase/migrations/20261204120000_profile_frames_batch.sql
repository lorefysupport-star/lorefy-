-- Small avatars in feeds, comments and reader lists wear each reader's frame.
-- One call per screenful of readers (at most 50). Every id goes through get_public_profile_appearance,
-- so sign-in, private profiles, blocks in both directions and frame ownership are decided in one place.
create or replace function public.get_profile_frames(profile_refs uuid[])
returns jsonb language sql stable security invoker
set search_path = public, pg_temp as $$
  select coalesce(jsonb_object_agg(found.ref, found.frame), '{}'::jsonb)
  from (
    select ids.ref, public.get_public_profile_appearance(ids.ref)->'profile_decoration'->>'frame' frame
    from (select distinct ref from unnest(coalesce(profile_refs[1:50], '{}'::uuid[])) ref where ref is not null) ids
  ) found
  where found.frame is not null;
$$;
revoke all on function public.get_profile_frames(uuid[]) from public, anon;
grant execute on function public.get_profile_frames(uuid[]) to authenticated;
