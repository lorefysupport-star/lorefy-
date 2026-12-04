-- Narrow public projection of an owner's Top authors (at most 4) and the owner's own rating of each.
-- Same visibility guards as get_public_profile_lists; no other rating or user_state key leaves the server.
create or replace function public.get_public_profile_top_authors(profile_ref uuid)
returns jsonb language sql stable security definer
set search_path = public, private, pg_temp as $$
  with snapshot as (
    select private.reader_state_json(us.data->>'lorefy.user.profileTopAuthors.v1','[]') top,
      private.reader_state_json(us.data->>'lorefy.user.authorRatings.v1','{}') ratings
    from public.profiles p left join public.user_state us on us.user_id=p.id
    where auth.uid() is not null and p.id=profile_ref
      and (p.id=auth.uid() or (not p.is_private
        and not private.author_has_blocked_viewer(p.id)
        and not private.reader_has_blocked_author(p.id)))
  ), authors as (
    select author, position, ratings from snapshot,
      jsonb_array_elements(case when jsonb_typeof(top)='array' then top else '[]'::jsonb end)
        with ordinality entry(author,position)
    where position<=4 and jsonb_typeof(author)='object'
      and length(btrim(author->>'key'))>0 and length(btrim(author->>'name'))>0
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'key',left(author->>'key',160), 'name',left(author->>'name',160),
    'image',case when author->>'image' ~* '^https://' then left(author->>'image',2000) else '' end,
    'score',case when jsonb_typeof(ratings)='object' and ratings->(author->>'key')->>'score' ~ '^[1-5]$'
      then (ratings->(author->>'key')->>'score')::int else 0 end
  ) order by position),'[]'::jsonb) from authors;
$$;
revoke all on function public.get_public_profile_top_authors(uuid) from public, anon;
grant execute on function public.get_public_profile_top_authors(uuid) to authenticated;
