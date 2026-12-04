-- Author likes and dislikes: one vote per reader per author (keyed by the client's authorKey).
-- The table is reachable only through these two functions; only totals and the caller's own vote leave the server.
create table if not exists public.author_votes (
  author_key text not null check (char_length(author_key) between 1 and 160),
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  updated_at timestamptz not null default now(),
  primary key (author_key, user_id)
);
create index if not exists author_votes_user_id_idx on public.author_votes(user_id);
alter table public.author_votes enable row level security;
revoke all on table public.author_votes from public, anon, authenticated;

create or replace function public.get_author_votes(author_ref text)
returns jsonb language sql stable security definer
set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'likes', count(*) filter (where vote = 1),
    'dislikes', count(*) filter (where vote = -1),
    'mine', coalesce(max(vote) filter (where user_id = auth.uid()), 0))
  from public.author_votes
  where auth.uid() is not null and author_key = left(btrim(coalesce(author_ref, '')), 160);
$$;
revoke all on function public.get_author_votes(text) from public, anon;
grant execute on function public.get_author_votes(text) to authenticated;

create or replace function public.set_author_vote(author_ref text, vote_value integer)
returns jsonb language plpgsql volatile security definer
set search_path = public, private, pg_temp as $$
declare
  uid uuid := auth.uid();
  ref text := left(btrim(coalesce(author_ref, '')), 160);
begin
  if uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if ref = '' or vote_value is null or vote_value not in (-1, 0, 1) then
    raise exception 'invalid_vote' using errcode = '22023';
  end if;
  perform private.consume_reaction_quota();
  if vote_value = 0 then
    delete from public.author_votes where author_key = ref and user_id = uid;
  else
    insert into public.author_votes(author_key, user_id, vote) values (ref, uid, vote_value)
    on conflict (author_key, user_id) do update set vote = excluded.vote, updated_at = now();
  end if;
  return public.get_author_votes(ref);
end;
$$;
revoke all on function public.set_author_vote(text, integer) from public, anon;
grant execute on function public.set_author_vote(text, integer) to authenticated;
