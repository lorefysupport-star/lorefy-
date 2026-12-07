-- Review visibility in one query per row instead of three nested function calls.
-- Same rule as before (checked on production data: 0 differences over all viewer/review pairs):
-- the author has a profile, and either it is the viewer's own review or the review is public and the
-- profile is not private; and neither account has blocked the other.

create or replace function private.can_view_author_review(author uuid, review_is_public boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
      select 1 from public.profiles p
      where p.id = author and (author = auth.uid() or (review_is_public and not p.is_private))
    )
    and not exists (
      select 1 from public.profile_blocks b
      where (b.blocker_id = author and b.blocked_id = auth.uid())
         or (b.blocker_id = auth.uid() and b.blocked_id = author)
    );
$$;

revoke all on function private.can_view_author_review(uuid, boolean) from public, anon;
grant execute on function private.can_view_author_review(uuid, boolean) to authenticated;

-- Used by reactions, comments and RPCs that only have a review id. Inlined (not calling the function
-- above) because SECURITY DEFINER SQL functions are never inlined: each nested call costs per row.
create or replace function private.can_interact_with_review(review_ref uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.reviews r
    join public.profiles p on p.id = r.user_id
    where r.id = review_ref
      and (r.user_id = auth.uid() or (r.is_public and not p.is_private))
      and not exists (
        select 1 from public.profile_blocks b
        where (b.blocker_id = r.user_id and b.blocked_id = auth.uid())
           or (b.blocker_id = auth.uid() and b.blocked_id = r.user_id)
      )
  );
$$;

-- The reviews policy already has the row: no need to look the review up again by id.
drop policy if exists "Community reviews respect account blocks" on public.reviews;
create policy "Community reviews respect account blocks" on public.reviews
  for select to authenticated
  using (private.can_view_author_review(user_id, is_public));
