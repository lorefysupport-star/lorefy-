-- Run on the OLD project; prints REVOKE/GRANT statements that give the new project exactly the old
-- privileges. Needed because the new project's default privileges grant anon/authenticated access to
-- every restored table and function, which pg_dump's ACL diff does not undo.
with objs as (
  select case c.relkind when 'S' then 'SEQUENCE' else 'TABLE' end kind, format('%I.%I', n.nspname, c.relname) name, c.relacl acl, c.relowner owner
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname in ('public', 'private', 'supabase_migrations') and c.relkind in ('r', 'v', 'S', 'm', 'p')
  union all
  select 'FUNCTION', format('%I.%I(%s)', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)), p.proacl, p.proowner
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prokind = 'f'
)
select format('REVOKE ALL ON %s %s FROM PUBLIC, anon, authenticated, service_role;', kind, name) from objs
union all
select format('GRANT %s ON %s %s TO %s;', string_agg(a.privilege_type, ', ' order by a.privilege_type), o.kind, o.name,
              case when a.grantee = 0 then 'PUBLIC' else quote_ident(r.rolname) end)
from objs o
cross join lateral aclexplode(coalesce(o.acl, acldefault((case o.kind when 'FUNCTION' then 'f' when 'SEQUENCE' then 's' else 'r' end)::"char", o.owner))) a
left join pg_roles r on r.oid = a.grantee
where a.grantee <> o.owner
group by o.kind, o.name, a.grantee, r.rolname;
