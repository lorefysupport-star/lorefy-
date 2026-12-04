-- Rewarded ads pay Ink. Only the admob-reward edge function (service role) can credit one, after it has
-- checked Google's signature on the server-side verification callback. 5 Ink an ad, at most 5 ads a UTC day.
create function public.record_ad_reward(reader uuid, transaction_ref text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from auth.users where id = reader) or transaction_ref !~ '^[A-Za-z0-9._-]{1,64}$' then return false; end if;
  -- Same per-reader lock as spend_ink, so the daily count cannot be raced.
  perform pg_advisory_xact_lock(hashtextextended('ink:' || reader::text, 0));
  if (select count(*) from public.ink_ledger where user_id = reader and reason = 'ad' and created_at >= date_trunc('day', now())) >= 5 then
    return false;
  end if;
  insert into public.ink_ledger(user_id, reason, ref, amount) values (reader, 'ad', transaction_ref, 5)
  on conflict on constraint ink_ledger_user_id_reason_ref_key do nothing;
  return found;
end; $$;
revoke all on function public.record_ad_reward(uuid, text) from public, anon, authenticated;
grant execute on function public.record_ad_reward(uuid, text) to service_role;

-- get_ink also says how many ads paid today, so the app can hide the button at the daily limit.
create or replace function public.get_ink()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'balance', coalesce(sum(l.amount), 0),
    'freezes', coalesce(jsonb_agg(l.ref order by l.ref) filter (where l.reason = 'freeze'), '[]'::jsonb),
    'claimed', coalesce(jsonb_agg(l.reason || ':' || l.ref) filter (where l.reason in ('reading','challenge') and l.created_at > now() - interval '14 days'), '[]'::jsonb),
    'ads_today', count(*) filter (where l.reason = 'ad' and l.created_at >= date_trunc('day', now())),
    'ads_limit', 5)
  from public.ink_ledger l where l.user_id = (select auth.uid());
$$;
revoke all on function public.get_ink() from public, anon;
grant execute on function public.get_ink() to authenticated;
