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
