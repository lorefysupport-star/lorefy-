const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let db;

test.before(async () => {
  db = new PGlite();
  // A stand-in for the real appearance projection: private readers are hidden, others show their saved frame.
  await db.exec(`
    create role anon; create role authenticated;
    create table public.readers(id uuid primary key, is_private boolean default false, frame text);
    create function public.get_public_profile_appearance(profile_ref uuid) returns jsonb language sql stable as $$
      select jsonb_build_object('profile_decoration', jsonb_build_object('frame', r.frame, 'page', null, 'effect', null))
      from public.readers r where r.id = profile_ref and not r.is_private
    $$;
  `);
  await db.exec(fs.readFileSync('supabase/migrations/20261204120000_profile_frames_batch.sql', 'utf8'));
  await db.exec(`insert into public.readers values ('${id(1)}', false, 'crafted-garden'), ('${id(2)}', true, 'crafted-moon'), ('${id(3)}', false, null)`);
  for (let n = 10; n < 70; n++) await db.exec(`insert into public.readers values ('${id(n)}', false, 'crafted-ink')`);
});
test.after(async () => db?.close());

const frames = async ids => (await db.query('select public.get_profile_frames($1::uuid[]) v', [ids])).rows[0].v;

test('batch frames come only from readers the appearance projection shows, with a frame set', async () => {
  assert.deepEqual(await frames([id(1), id(2), id(3), id(4), id(1)]), { [id(1)]: 'crafted-garden' });
});

test('empty or missing input returns an empty map, and one call covers at most 50 ids', async () => {
  assert.deepEqual(await frames([]), {});
  assert.deepEqual((await db.query('select public.get_profile_frames(null) v')).rows[0].v, {});
  const many = Array.from({ length: 60 }, (_, i) => id(10 + i));
  assert.equal(Object.keys(await frames(many)).length, 50);
});

test('anonymous callers cannot run it', () => {
  const sql = fs.readFileSync('supabase/migrations/20261204120000_profile_frames_batch.sql', 'utf8');
  assert.match(sql, /revoke all on function public\.get_profile_frames\(uuid\[\]\) from public, anon;/);
  assert.match(sql, /grant execute on function public\.get_profile_frames\(uuid\[\]\) to authenticated;/);
  assert.match(sql, /security invoker/);
});
