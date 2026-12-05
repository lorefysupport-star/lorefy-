-- Lorefy Studio: six animated decoration packs bought once with Ink (600 each). Two use layers painted by an image model.
-- A purchase is one negative 'decoration' row in the Ink ledger; that row is the ownership record.
-- Studio packs add two profile parts, nameplate and theme, next to frame, page and effect.

alter table public.ink_ledger drop constraint ink_ledger_reason_check;
alter table public.ink_ledger add constraint ink_ledger_reason_check
  check (reason in ('reading','review','challenge','ad','freeze','grant','decoration'));

-- The server decides every price; null means the id is not sold for Ink.
create function private.studio_price(decoration text)
returns integer language sql immutable set search_path = '' as $$
  select case when decoration in ('studio-ink-dragon','studio-celestial-library','studio-phoenix-ember','studio-aurora-crystal',
    'studio-moon-koi','studio-star-grimoire') then 600 end;
$$;
revoke all on function private.studio_price(text) from public, anon, authenticated;

-- item 'freeze': unchanged from 20261204150000_ink_ledger.
-- item 'decoration': ref is a Studio pack id. Bought once; a second tap returns the balance without charging.
create or replace function public.spend_ink(item text, ref text)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  day date;
  price integer;
begin
  if me is null then raise exception 'Sign in required' using errcode = '42501'; end if;
  if item = 'freeze' then
    price := 30;
    begin day := ref::date; exception when others then raise exception 'Invalid date' using errcode = '22023'; end;
    if ref !~ '^\d{4}-\d{2}-\d{2}$' or day not between current_date - 7 and current_date then raise exception 'Invalid date' using errcode = '22023'; end if;
  elsif item = 'decoration' then
    price := private.studio_price(ref);
    if price is null then raise exception 'Unknown decoration' using errcode = '22023'; end if;
  else
    raise exception 'Unknown item' using errcode = '22023';
  end if;
  -- One spend at a time per reader, so two taps cannot both pass the balance check.
  perform pg_advisory_xact_lock(hashtextextended('ink:' || me::text, 0));
  if exists (select 1 from public.ink_ledger where user_id = me and reason = item and ink_ledger.ref = spend_ink.ref) then
    return private.ink_balance(me);
  end if;
  if private.ink_balance(me) < price then raise exception 'Not enough ink' using errcode = 'P0001'; end if;
  insert into public.ink_ledger(user_id, reason, ref, amount) values (me, item, ref, -price);
  return private.ink_balance(me);
end; $$;
revoke all on function public.spend_ink(text, text) from public, anon;
grant execute on function public.spend_ink(text, text) to authenticated;

-- Same as 20261011181942_free_current_profile_bundles, plus packs bought with Ink.
create or replace function private.owns_decoration(profile_ref uuid, decoration text)
returns boolean language sql stable security definer set search_path='' as $$
  select decoration = any(array[
    'original-night-gaze','original-signal-drift','original-midnight-bloom',
    'original-crimson-current','original-maple-scout','original-twilight-den',
    'original-amber-drift','original-woodland-lantern','original-moon-fox',
    'original-ribbon-bunny','original-ember-tiger','original-mint-raccoon'
  ]::text[]) or exists (
    select 1 from public.decoration_products dp join public.decoration_purchases p using(product_id)
    where dp.decoration_id=decoration and p.user_id=profile_ref
      and p.environment='Production' and p.status='active'
  ) or exists (
    select 1 from public.ink_ledger l
    where l.user_id=profile_ref and l.reason='decoration' and l.ref=decoration and l.amount<0
  );
$$;
revoke all on function private.owns_decoration(uuid,text) from public,anon,authenticated;

-- Same guard as 20261010212411_decoration_purchases, over all five parts and also for Ink packs.
create or replace function private.guard_paid_decorations()
returns trigger language plpgsql security definer set search_path='' as $$
declare decoration jsonb; chosen text; component text; previous jsonb;
begin
  decoration=private.reader_state_json(new.data->>'lorefy.user.profileDecoration.v1','{}');
  if tg_op='UPDATE' then previous=private.reader_state_json(old.data->>'lorefy.user.profileDecoration.v1','{}'); end if;
  foreach component in array array['frame','page','effect','nameplate','theme'] loop
    chosen=decoration->>component;
    if (exists(select 1 from public.decoration_products where decoration_id=chosen) or private.studio_price(chosen) is not null)
      and not private.owns_decoration(new.user_id,chosen) then
      if previous->>component=chosen then
        -- A refunded existing decoration cannot block unrelated reading-state sync.
        decoration=jsonb_set(decoration,array[component],'null'::jsonb);
        new.data=jsonb_set(new.data,array['lorefy.user.profileDecoration.v1'],to_jsonb(decoration::text));
      else
        raise exception 'Verified decoration purchase required' using errcode='42501';
      end if;
    end if;
  end loop;
  return new;
end; $$;
revoke all on function private.guard_paid_decorations() from public,anon,authenticated;

-- Public artwork: project nameplate and theme too. Only the part lists change; authorization is checked first.
do $migration$
declare
  definition text;
  old_parts text := $old$unnest(array['frame','page','effect']) item(key)$old$;
  new_parts text := $new$unnest(array['frame','page','effect','nameplate','theme']) item(key)$new$;
  old_empty text := $old$jsonb_build_object('frame',null,'page',null,'effect',null)$old$;
  new_empty text := $new$jsonb_build_object('frame',null,'page',null,'effect',null,'nameplate',null,'theme',null)$new$;
begin
  definition := pg_get_functiondef('public.get_public_profile_artwork(uuid)'::regprocedure);
  if strpos(definition,new_parts)>0 then return; end if;
  if strpos(definition,old_parts)=0 or strpos(definition,old_empty)=0
    or strpos(definition,'or private.owns_decoration(profile_ref,s.decoration->>item.key)')=0
    or strpos(definition,'auth.uid() is not null')=0
    or strpos(definition,'private.author_has_blocked_viewer')=0
    or strpos(definition,'private.reader_has_blocked_author')=0
    or strpos(definition,$guard$s.decoration->>'ownerId' = profile_ref::text$guard$)=0 then
    raise exception 'Artwork projection changed; review before enabling studio parts';
  end if;
  execute replace(replace(definition,old_parts,new_parts),old_empty,new_empty);
end;
$migration$;
