-- Let visitors see the Flow, Stack and Mosaic library views. Same guarded replace as
-- 20261114221907_public_profile_showcase.sql: access, privacy and block checks must still be present.
do $migration$
declare
  definition text;
  old_case text := $old$library_view in ('spines','shelf','showcase')$old$;
  new_case text := $new$library_view in ('spines','shelf','showcase','flow','stack','mosaic')$new$;
begin
  definition := pg_get_functiondef('public.get_public_profile_appearance(uuid)'::regprocedure);
  if strpos(definition,'auth.uid() is not null')=0
    or strpos(definition,'p.id=auth.uid()')=0
    or strpos(definition,'not p.is_private')=0
    or strpos(definition,'private.author_has_blocked_viewer')=0
    or strpos(definition,'private.reader_has_blocked_author')=0 then
    raise exception 'Appearance projection changed; review before enabling the new library views';
  end if;
  if strpos(definition,new_case)>0 then return; end if;
  if strpos(definition,old_case)=0 then
    raise exception 'Appearance projection changed; review before enabling the new library views';
  end if;
  execute replace(definition,old_case,new_case);
end;
$migration$;
