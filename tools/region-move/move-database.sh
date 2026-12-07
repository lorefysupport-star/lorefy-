#!/bin/bash
# Copies the Lorefy database from the old Supabase project to the new one (run inside WSL Ubuntu,
# needs postgresql-client-17). Only the two database passwords are asked for, hidden, and passed
# through PGPASSWORD, so they never appear in files, history, chat or the connection address.
# Usage: bash move-database.sh [--rehearsal|--cutover]   (--rehearsal stops before writing to the new
# project; --cutover is the final copy: it replaces only the data of an already moved project)
set -euo pipefail
cd "$(dirname "$0")"
out="$HOME/lorefy-move"; mkdir -p "$out"; chmod 700 "$out"

NEW_REF=tutbvvpklyqtykqoacbz
OLD_DB_URL="postgresql://postgres.qsroxmltioxqozmykens@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"
NEW_DB_URL="postgresql://postgres.$NEW_REF@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"
[ -n "${OLD_PW:-}" ] || { read -rsp "Old project (Singapore) database password: " OLD_PW; echo; }
[ -n "${NEW_PW:-}" ] || { read -rsp "New project (Mumbai) database password: " NEW_PW; echo; }
old() { PGPASSWORD="$OLD_PW" "$@"; }
new() { PGPASSWORD="$NEW_PW" "$@"; }
old psql "$OLD_DB_URL" -Atc 'select 1' >/dev/null || { echo "Old password rejected"; exit 1; }
new psql "$NEW_DB_URL" -Atc 'select 1' >/dev/null || { echo "New password rejected"; exit 1; }

echo "1/5 Dumping schema (public, private, migration history)"
old pg_dump "$OLD_DB_URL" --schema-only --no-owner -n public -n private -n supabase_migrations \
  | sed -E 's/^CREATE SCHEMA ([a-z_]+);/CREATE SCHEMA IF NOT EXISTS \1;/' \
  | grep -v -e 'FOR ROLE supabase_admin' -e '^COMMENT ON SCHEMA public' > "$out/schema.sql"

echo "2/5 Dumping data"
# -t makes pg_dump ignore -n, so app data and auth users are two dumps.
old pg_dump "$OLD_DB_URL" --data-only --no-owner -n public -n private -n supabase_migrations > "$out/data-app.sql"
old pg_dump "$OLD_DB_URL" --data-only --no-owner -t auth.users -t auth.identities > "$out/data-auth.sql"
old psql "$OLD_DB_URL" -Atc "select 'users='||(select count(*) from auth.users)||' profiles='||(select count(*) from public.profiles)||' reviews='||(select count(*) from public.reviews)||' user_state='||(select count(*) from public.user_state)" | tee "$out/counts-old.txt"
ls -la "$out"

if [ "${1:-}" = "--rehearsal" ]; then echo "REHEARSAL_OK: dumps only, nothing written to the new project."; exit 0; fi

if [ "${1:-}" = "--cutover" ]; then
  echo "3/5 Final copy: replacing the new project's data, schema and grants stay (one transaction)"
  # Only safe while both schemas match; a newer migration on either side needs the full move instead.
  v_old=$(old psql "$OLD_DB_URL" -Atc 'select max(version) from supabase_migrations.schema_migrations')
  v_new=$(new psql "$NEW_DB_URL" -Atc 'select max(version) from supabase_migrations.schema_migrations')
  [ "$v_old" = "$v_new" ] || { echo "SCHEMA CHANGED (old $v_old, new $v_new): nothing written"; exit 1; }
  # Clearing auth.users also clears its auth.* children (sessions, tokens); no storage table points at it.
  new psql "$NEW_DB_URL" -v ON_ERROR_STOP=1 -q <<SQL
BEGIN;
SET session_replication_role = replica;
select 'truncate auth.users, auth.identities, ' || string_agg(format('%I.%I', schemaname, tablename), ', ') || ' cascade'
  from pg_tables where schemaname in ('public', 'private', 'supabase_migrations') \gexec
\i '$out/data-auth.sql'
\i '$out/data-app.sql'
COMMIT;
SQL
else
  echo "3/5 Restoring into the new project (one transaction: all or nothing)"
  # The new project's own history (one record: enabling pg_net) is replaced by the full old history.
  new psql "$NEW_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
    -c 'drop schema if exists supabase_migrations cascade' \
    -f "$out/schema.sql" -f extras.sql \
    -c 'SET session_replication_role = replica' \
    -f "$out/data-auth.sql" -f "$out/data-app.sql"
  # The new project's default privileges grant anon/authenticated everything; put back the old exact grants.
  old psql "$OLD_DB_URL" -At -f acl-from-old.sql | new psql "$NEW_DB_URL" --single-transaction -v ON_ERROR_STOP=1 -q
fi

echo "4/5 Push webhook secret and notification URL"
# The secret is made inside the database and never printed; the owner copies it from Dashboard > Vault
# into the function secret PUSH_WEBHOOK_SECRET. (psql -c does not expand :'vars', so stdin is used.)
new psql "$NEW_DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'lorefy_push_webhook_secret')
where not exists (select 1 from vault.secrets where name = 'lorefy_push_webhook_secret');
select replace(pg_get_functiondef('private.dispatch_notification_push'::regproc), 'qsroxmltioxqozmykens', 'tutbvvpklyqtykqoacbz') \gexec
SQL

echo "5/5 Comparing counts"
new psql "$NEW_DB_URL" -Atc "select 'users='||(select count(*) from auth.users)||' profiles='||(select count(*) from public.profiles)||' reviews='||(select count(*) from public.reviews)||' user_state='||(select count(*) from public.user_state)" | tee "$out/counts-new.txt"
if diff -q "$out/counts-old.txt" "$out/counts-new.txt" >/dev/null; then echo "DATABASE_MOVE_OK"; else echo "COUNTS DIFFER"; exit 1; fi
