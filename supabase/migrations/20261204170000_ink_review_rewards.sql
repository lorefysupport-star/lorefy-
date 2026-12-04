-- Owner decision 2026-12-04: Ink comes from writing reviews of works instead of reading chapters.
-- A review with at least 20 characters of text pays 5 Ink, once per work (deleting and rewriting pays nothing more),
-- at most 3 paid reviews a UTC day. The database pays it, so a client cannot claim it; chapter counts no longer pay.
alter table public.ink_ledger drop constraint ink_ledger_reason_check;
alter table public.ink_ledger add constraint ink_ledger_reason_check
  check (reason in ('reading','review','challenge','ad','freeze','grant'));

create function private.reward_review()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is null or new.work_id is null or char_length(btrim(coalesce(new.body, ''))) < 20 then return new; end if;
  -- Same per-reader lock as spend_ink and record_ad_reward, so the daily count cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended('ink:' || new.user_id::text, 0));
  if (select count(*) from public.ink_ledger where user_id = new.user_id and reason = 'review' and created_at >= date_trunc('day', now())) < 3 then
    -- work_id may be up to 200 characters; its md5 is a stable 32-character ref.
    insert into public.ink_ledger(user_id, reason, ref, amount) values (new.user_id, 'review', md5(new.work_id), 5)
    on conflict on constraint ink_ledger_user_id_reason_ref_key do nothing;
  end if;
  return new;
end; $$;
revoke all on function private.reward_review() from public, anon, authenticated;

-- After insert, and after an edit of the text: a rating saved first and written up later still pays once.
create trigger zz_reward_review after insert or update of body on public.reviews
  for each row execute function private.reward_review();

-- claim_ink no longer pays for chapters read; weekly challenges stay as they were.
create or replace function public.claim_ink(kind text, ref text, chapters integer default 0)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  challenge text;
  week date;
  reward integer;
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if kind <> 'challenge' then raise exception 'Unknown ink kind' using errcode = '22023'; end if;
  challenge := split_part(ref, ':', 1);
  begin week := split_part(ref, ':', 2)::date; exception when others then raise exception 'Invalid week' using errcode = '22023'; end;
  reward := case challenge when 'days3' then 15 when 'chapters15' then 20 when 'review' then 15 end;
  if reward is null or ref !~ '^[a-z0-9]+:\d{4}-\d{2}-\d{2}$' or week not between current_date - 7 and current_date + 1 then
    raise exception 'Invalid challenge' using errcode = '22023';
  end if;
  -- A shifted week start cannot claim the same challenge twice in one week.
  if exists (select 1 from public.ink_ledger l where l.user_id = me and l.reason = 'challenge'
      and split_part(l.ref, ':', 1) = challenge and split_part(l.ref, ':', 2)::date <> week
      and abs(split_part(l.ref, ':', 2)::date - week) < 7) then
    raise exception 'Already claimed this week' using errcode = '23505';
  end if;
  -- The week start is the reader's local date; a day of slack covers every time zone against UTC.
  if challenge = 'review' and not exists (
      select 1 from public.reviews r where r.user_id = me and r.created_at >= week - 1
      union all select 1 from public.chapter_reviews c where c.user_id = me and c.created_at >= week - 1) then
    raise exception 'No review this week' using errcode = '22023';
  end if;
  insert into public.ink_ledger(user_id, reason, ref, amount) values (me, 'challenge', ref, reward)
  on conflict on constraint ink_ledger_user_id_reason_ref_key do nothing;
  return private.ink_balance(me);
end; $$;

-- get_ink also reports today's paid reviews, so the store can show what is left.
create or replace function public.get_ink()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'balance', coalesce(sum(l.amount), 0),
    'freezes', coalesce(jsonb_agg(l.ref order by l.ref) filter (where l.reason = 'freeze'), '[]'::jsonb),
    'claimed', coalesce(jsonb_agg(l.reason || ':' || l.ref) filter (where l.reason = 'challenge' and l.created_at > now() - interval '14 days'), '[]'::jsonb),
    'ads_today', count(*) filter (where l.reason = 'ad' and l.created_at >= date_trunc('day', now())),
    'ads_limit', 5,
    'reviews_today', count(*) filter (where l.reason = 'review' and l.created_at >= date_trunc('day', now())),
    'reviews_limit', 3)
  from public.ink_ledger l where l.user_id = (select auth.uid());
$$;
revoke all on function public.get_ink(), public.claim_ink(text, text, integer) from public, anon;
grant execute on function public.get_ink(), public.claim_ink(text, text, integer) to authenticated;
