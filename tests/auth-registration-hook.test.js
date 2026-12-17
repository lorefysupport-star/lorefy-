const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');

test('the account creation hook trusts only Apple and Google provider metadata and is private to Auth', async t => {
  const migration = readFileSync('supabase/migrations/20261215050049_lorefy_restrict_public_signups_to_oauth.sql', 'utf8');
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec('create role anon; create role authenticated; create role service_role; create role supabase_auth_admin;');
  await db.exec(migration);
  const { rows } = await db.query(`
    select rolname from pg_roles
    where rolname in ('anon', 'authenticated', 'service_role', 'supabase_auth_admin')
      and has_function_privilege(rolname, 'public.lorefy_before_user_created(jsonb)', 'execute')
  `);
  assert.deepEqual(rows, [{ rolname: 'supabase_auth_admin' }]);
  await db.exec('set role supabase_auth_admin');
  async function check(user) {
    const result = await db.query('select public.lorefy_before_user_created($1::jsonb) as result', [JSON.stringify({ user })]);
    return result.rows[0].result;
  }
  for (const provider of ['google', 'apple']) {
    assert.deepEqual(await check({ app_metadata: { provider } }), {});
  }
  for (const user of [{}, { app_metadata: { provider: 'email' } }, { user_metadata: { provider: 'google' } }]) {
    assert.equal((await check(user)).error.http_code, 403);
  }
});
