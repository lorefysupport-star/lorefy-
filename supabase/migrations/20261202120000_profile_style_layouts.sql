-- Add the card, cinema and minimal profile styles to the public layout whitelist.
-- Same pattern as 20261023193458_reader_profile_layout.sql; ownership and privacy checks stay intact.
do $migration$
declare
  definition text;
  old_case text := $old$case when s.profile_layout = '"reader"'::jsonb then 'reader' when s.profile_layout = '"immersive"'::jsonb then 'immersive' else 'normal' end$old$;
  new_case text := $new$case when s.profile_layout in ('"reader"'::jsonb,'"immersive"'::jsonb,'"card"'::jsonb,'"cinema"'::jsonb,'"minimal"'::jsonb) then s.profile_layout #>> '{}' else 'normal' end$new$;
begin
  definition := pg_get_functiondef('public.get_public_profile_artwork(uuid)'::regprocedure);
  if strpos(definition,new_case)>0 then return; end if;
  if strpos(definition,old_case)=0 then
    raise exception 'Artwork layout whitelist changed; review before applying profile styles';
  end if;
  execute replace(definition,old_case,new_case);
end;
$migration$;
