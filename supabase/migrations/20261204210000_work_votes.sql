-- Work likes and dislikes: one vote per reader per work (keyed by the catalog work id).
-- The table is reachable only through these two functions; only totals and the caller's own vote leave the server.
create table if not exists public.work_votes (
  work_id text not null check (char_length(work_id) between 1 and 200),
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  updated_at timestamptz not null default now(),
  primary key (work_id, user_id)
);
create index if not exists work_votes_user_id_idx on public.work_votes(user_id);
alter table public.work_votes enable row level security;
revoke all on table public.work_votes from public, anon, authenticated;

create or replace function public.get_work_votes(work_ref text)
returns jsonb language sql stable security definer
set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'likes', count(*) filter (where vote = 1),
    'dislikes', count(*) filter (where vote = -1),
    'mine', coalesce(max(vote) filter (where user_id = auth.uid()), 0))
  from public.work_votes
  where auth.uid() is not null and work_id = left(btrim(coalesce(work_ref, '')), 200);
$$;
revoke all on function public.get_work_votes(text) from public, anon;
grant execute on function public.get_work_votes(text) to authenticated;

create or replace function public.set_work_vote(work_ref text, vote_value integer)
returns jsonb language plpgsql volatile security definer
set search_path = public, private, pg_temp as $$
declare
  uid uuid := auth.uid();
  ref text := left(btrim(coalesce(work_ref, '')), 200);
begin
  if uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if ref = '' or vote_value is null or vote_value not in (-1, 0, 1) then
    raise exception 'invalid_vote' using errcode = '22023';
  end if;
  perform private.consume_reaction_quota();
  if vote_value = 0 then
    delete from public.work_votes where work_id = ref and user_id = uid;
  else
    insert into public.work_votes(work_id, user_id, vote) values (ref, uid, vote_value)
    on conflict (work_id, user_id) do update set vote = excluded.vote, updated_at = now();
  end if;
  return public.get_work_votes(ref);
end;
$$;
revoke all on function public.set_work_vote(text, integer) from public, anon;
grant execute on function public.set_work_vote(text, integer) to authenticated;
