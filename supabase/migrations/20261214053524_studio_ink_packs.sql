-- Capture existing wearers once, before switching prices. A zero-cost receipt
-- survives unequipping and uses spend_ink's existing duplicate protection.
do $legacy$
declare
  definition text := pg_get_functiondef('private.owns_decoration(uuid,text)'::regprocedure);
begin
  if strpos(definition,'l.amount<=0')>0 then return; end if;
  if strpos(definition,$match$l.reason='decoration' and l.ref=decoration and l.amount<0$match$)=0 then
    raise exception 'Review decoration ownership before migrating free packs';
  end if;
  lock table public.user_state in share row exclusive mode;
  alter table public.ink_ledger drop constraint ink_ledger_amount_check,
    add constraint ink_ledger_amount_check check (
      (amount<>0 and amount between -100000 and 100000) or
      (amount=0 and reason='decoration' and ref in ('crafted-dawn','crafted-dusk','crafted-garden','crafted-patchwork'))
    );
  insert into public.ink_ledger(user_id,reason,ref,amount)
    select distinct user_id,'decoration',art->>component,0
    from (select user_id,private.reader_state_json(data->>'lorefy.user.profileDecoration.v1','{}') art
          from public.user_state) worn
    cross join unnest(array['frame','page','effect','nameplate','theme']) component
    where art->>'ownerId'=user_id::text
      and art->>component in ('crafted-dawn','crafted-dusk','crafted-garden','crafted-patchwork')
    on conflict (user_id,reason,ref) do nothing;
  execute replace(definition,'l.amount<0','l.amount<=0');
end;
$legacy$;

-- The store now sells fourteen drawn packs for Ink, each at its own price. The four redrawn 'crafted-*' packs were free and
-- are sold too. The six older Studio packs are no longer sold (nobody had bought one).
-- create or replace keeps the existing grants: only the security-definer functions may call these.
create or replace function private.studio_price(decoration text)
returns integer language sql immutable set search_path = '' as $$
  select case decoration
    when 'studio-frost-stag' then 300
    when 'studio-snow-village' then 350
    when 'studio-snow-penguin' then 400
    when 'studio-mochi-cat' then 450
    when 'studio-bubble-axolotl' then 450
    when 'studio-berry-bear' then 500
    when 'studio-frog-hat' then 500
    when 'crafted-garden' then 550
    when 'crafted-patchwork' then 600
    when 'studio-mushroom-elf' then 600
    when 'crafted-dawn' then 650
    when 'crafted-dusk' then 750
    when 'studio-baby-dragon' then 800
    when 'studio-space-cat' then 900
  end;
$$;

-- Same guard as 20261205120000_studio_decorations, with one exception: app versions already installed still offer the four
-- crafted packs for free, so an unbought one is taken off instead of refusing the reader's whole sync.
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
      if previous->>component=chosen or chosen like 'crafted-%' then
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

-- Visitors see a sold pack only when its wearer bought it, so the four leave the list of packs shown to everyone.
do $migration$
declare
  definition text := pg_get_functiondef('public.get_public_profile_artwork(uuid)'::regprocedure);
  narrowed text := regexp_replace(definition, $old$,\s*'crafted-dawn','crafted-dusk','crafted-garden','crafted-patchwork'\)$old$, ')');
begin
  if strpos(definition,'crafted-dawn')=0 then return; end if;
  if strpos(narrowed,'crafted-dawn')>0
    or strpos(definition,'or private.owns_decoration(profile_ref,s.decoration->>item.key)')=0
    or strpos(definition,'auth.uid() is not null')=0
    or strpos(definition,'private.author_has_blocked_viewer')=0
    or strpos(definition,'private.reader_has_blocked_author')=0
    or strpos(definition,$guard$s.decoration->>'ownerId' = profile_ref::text$guard$)=0 then
    raise exception 'Artwork projection changed; review before selling the redrawn packs';
  end if;
  execute narrowed;
end;
$migration$;
