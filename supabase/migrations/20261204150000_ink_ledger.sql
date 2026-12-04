-- Ink (حبر): the currency readers earn by reading, weekly challenges and, later, rewarded ads.
-- Every change is one ledger row and the balance is their sum. Readers can read their own rows only;
-- earning and spending go through the functions below, which decide every amount on the server.
-- Paid decorations stay on the separate App Store purchase ledger.
create table public.ink_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('reading','challenge','ad','freeze','grant')),
  ref text not null check (length(ref) between 1 and 80),
  amount integer not null check (amount <> 0 and amount between -100000 and 100000),
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref)
);
alter table public.ink_ledger enable row level security;
revoke all on public.ink_ledger from public, anon, authenticated;
grant select on public.ink_ledger to authenticated;
grant all on public.ink_ledger to service_role;
create policy "Own ink history" on public.ink_ledger for select to authenticated using ((select auth.uid()) = user_id);

create function private.ink_balance(owner uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select coalesce(sum(amount), 0)::integer from public.ink_ledger where user_id = owner;
$$;
revoke all on function private.ink_balance(uuid) from public, anon, authenticated;

-- Balance, frozen streak days and what was claimed in the last two weeks, for the signed-in reader.
create function public.get_ink()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'balance', coalesce(sum(l.amount), 0),
    'freezes', coalesce(jsonb_agg(l.ref order by l.ref) filter (where l.reason = 'freeze'), '[]'::jsonb),
    'claimed', coalesce(jsonb_agg(l.reason || ':' || l.ref) filter (where l.reason in ('reading','challenge') and l.created_at > now() - interval '14 days'), '[]'::jsonb))
  from public.ink_ledger l where l.user_id = (select auth.uid());
$$;

-- kind 'reading': ref is the reader's local date (YYYY-MM-DD), chapters the number read that day. 1 ink a chapter, at most 10 a day.
-- kind 'challenge': ref is '<challenge>:<week start date>'. One claim per challenge per week.
-- Reading counts come from the device; the daily and weekly caps bound what a forged count can earn.
create function public.claim_ink(kind text, ref text, chapters integer default 0)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  day date;
  challenge text;
  week date;
  reward integer;
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if kind = 'reading' then
    begin day := ref::date; exception when others then raise exception 'Invalid date' using errcode = '22023'; end;
    -- Two days back and one ahead cover every time zone and a late sync.
    if ref !~ '^\d{4}-\d{2}-\d{2}$' or day not between current_date - 2 and current_date + 1 then raise exception 'Invalid date' using errcode = '22023'; end if;
    reward := least(greatest(coalesce(chapters, 0), 0), 10);
    if reward > 0 then
      insert into public.ink_ledger(user_id, reason, ref, amount) values (me, 'reading', ref, reward)
      on conflict on constraint ink_ledger_user_id_reason_ref_key do update set amount = greatest(public.ink_ledger.amount, excluded.amount);
    end if;
  elsif kind = 'challenge' then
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
  else
    raise exception 'Unknown ink kind' using errcode = '22023';
  end if;
  return private.ink_balance(me);
end; $$;

-- item 'freeze': keeps the reading streak across one missed day in the last week. 30 ink; a day frozen twice is charged once.
create function public.spend_ink(item text, ref text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  day date;
  price integer := 30;
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if item <> 'freeze' then raise exception 'Unknown item' using errcode = '22023'; end if;
  begin day := ref::date; exception when others then raise exception 'Invalid date' using errcode = '22023'; end;
  if ref !~ '^\d{4}-\d{2}-\d{2}$' or day not between current_date - 7 and current_date then raise exception 'Invalid date' using errcode = '22023'; end if;
  -- One spend at a time per reader, so two taps cannot both pass the balance check.
  perform pg_advisory_xact_lock(hashtextextended('ink:' || me::text, 0));
  if exists (select 1 from public.ink_ledger where user_id = me and reason = 'freeze' and ink_ledger.ref = spend_ink.ref) then
    return private.ink_balance(me);
  end if;
  if private.ink_balance(me) < price then raise exception 'Not enough ink' using errcode = 'P0001'; end if;
  insert into public.ink_ledger(user_id, reason, ref, amount) values (me, 'freeze', ref, -price);
  return private.ink_balance(me);
end; $$;

revoke all on function public.get_ink(), public.claim_ink(text, text, integer), public.spend_ink(text, text) from public, anon;
grant execute on function public.get_ink(), public.claim_ink(text, text, integer), public.spend_ink(text, text) to authenticated;
