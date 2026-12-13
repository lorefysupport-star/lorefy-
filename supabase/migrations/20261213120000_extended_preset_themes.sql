-- Extend only the guarded public appearance allowlist.
do $migration$
declare
  definition text;
  old_case text := $old$theme in ('dark','light','pink') or theme ~ '^custom-(light|dark)-[0-9a-fA-F]{6}$' or theme ~ '^(teal|violet|blue|orange|pink)-(light|dark)$'$old$;
  new_case text := $new$theme in ('dark','light','pink') or theme ~ '^custom-(light|dark)-[0-9a-fA-F]{6}$' or theme ~ '^(teal|violet|blue|orange|pink|ruby|coral|honey|olive|pine|lagoon|indigo|mocha|slate)-(light|dark)$'$new$;
begin
  definition := pg_get_functiondef('public.get_public_profile_appearance(uuid)'::regprocedure);
  if strpos(definition,'auth.uid() is not null')=0
    or strpos(definition,'p.id=auth.uid()')=0
    or strpos(definition,'not p.is_private')=0
    or strpos(definition,'private.author_has_blocked_viewer')=0
    or strpos(definition,'private.reader_has_blocked_author')=0 then
    raise exception 'Appearance projection changed; review before enabling preset themes';
  end if;
  if strpos(definition,new_case)>0 then return; end if;
  if strpos(definition,old_case)=0 then
    raise exception 'Appearance projection changed; review before enabling preset themes';
  end if;
  execute replace(definition,old_case,new_case);
end;
$migration$;
