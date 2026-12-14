const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const read = file => fs.readFileSync('supabase/migrations/' + file, 'utf8');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const DRAGON = 'studio-baby-dragon';
let db;

test.before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role; create schema auth; create schema private;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema public, auth to authenticated;
    create table public.reviews(id serial primary key, user_id uuid, work_id text, body text, created_at timestamptz default now(), unique(user_id, work_id));
    create table public.chapter_reviews(id serial primary key, user_id uuid, created_at timestamptz default now());
    create table public.profiles(id uuid primary key, is_private boolean default false);
    create table public.user_state(user_id uuid primary key, data jsonb);
    create table public.profile_blocks(blocker_id uuid, blocked_id uuid);
    create table public.decoration_products(product_id text primary key, decoration_id text);
    create table public.decoration_purchases(product_id text, user_id uuid, environment text, status text);
    create function private.reader_state_json(value text, fallback text) returns jsonb language sql immutable as $$select coalesce(value::jsonb, fallback::jsonb)$$;
    create function private.author_has_blocked_viewer(id uuid) returns boolean language sql stable as $$select exists(select 1 from public.profile_blocks where blocker_id=id and blocked_id=auth.uid())$$;
    create function private.reader_has_blocked_author(id uuid) returns boolean language sql stable as $$select exists(select 1 from public.profile_blocks where blocker_id=auth.uid() and blocked_id=id)$$;
    create function private.owns_decoration(profile_ref uuid, decoration text) returns boolean language sql stable as $$select false$$;
  `);
  for (const file of ['20261204150000_ink_ledger.sql', '20261204160000_ink_ad_rewards.sql', '20261204170000_ink_review_rewards.sql']) await db.exec(read(file));
  const purchases = read('20261010212411_decoration_purchases.sql');
  await db.exec(purchases.slice(purchases.indexOf('CREATE OR REPLACE FUNCTION public.get_public_profile_artwork')) + ';');
  await db.exec(read('20261102190000_halloween_profile_artwork.sql'));
  await db.exec(read('20261104184233_crafted_profile_artwork.sql'));
  await db.exec(read('20261205120000_studio_decorations.sql'));
  await db.exec(`create trigger guard_paid_decorations before insert or update of data on public.user_state for each row execute function private.guard_paid_decorations();
    insert into auth.users values ('${A}'), ('${B}'); insert into public.profiles values ('${A}'), ('${B}');`);
  await choose(A, 'crafted-garden');
  const upgrade = read('20261214053524_studio_ink_packs.sql');
  await db.exec(upgrade);
  assert.equal((await artwork(B,A)).profile_decoration.frame, 'crafted-garden');
  await choose(A, null);
  await choose(A, 'crafted-garden');
  assert.equal(await spend(A,'decoration','crafted-garden'), 0);
  assert.equal((await artwork(B,A)).profile_decoration.theme, 'crafted-garden');
  await db.exec(upgrade);
  assert.equal((await db.query('select count(*)::int n from public.ink_ledger')).rows[0].n, 1);
  await assert.rejects(grant(B,0), /ink_ledger_amount_check/);
});
test.after(async () => db?.close());
test.beforeEach(async () => db.exec(`reset role; truncate public.ink_ledger, public.user_state;`));

async function as(user, sql, params) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${user}', false);`);
  try { return (await db.query(sql, params)).rows[0]; } finally { await db.exec('reset role'); }
}
const grant = (user, amount) => db.query(`insert into public.ink_ledger(user_id, reason, ref, amount) values ($1, 'grant', gen_random_uuid()::text, $2)`, [user, amount]);
const spend = (user, item, ref) => as(user, 'select public.spend_ink($1, $2) v', [item, ref]).then(r => r.v);
const choose = (user, pack) => db.query('insert into public.user_state values ($1, $2::jsonb) on conflict (user_id) do update set data = excluded.data',
  [user, JSON.stringify({ 'lorefy.user.profileDecoration.v1': JSON.stringify({ ownerId: user, frame: pack, page: pack, effect: pack, nameplate: pack, theme: pack }) })]);
const artwork = (viewer, profile) => as(viewer, 'select public.get_public_profile_artwork($1) v', [profile]).then(r => r.v);

test('a pack costs its own price once; a second tap is free and unknown packs are refused', async () => {
  await assert.rejects(spend(A, 'decoration', DRAGON), /Not enough ink/);
  await grant(A, 900);
  assert.equal(await spend(A, 'decoration', DRAGON), 100);
  assert.equal(await spend(A, 'decoration', DRAGON), 100, 'buying again charges nothing');
  await grant(A, 550);
  assert.equal(await spend(A, 'decoration', 'crafted-garden'), 100, 'the packs that used to be free are sold too');
  await assert.rejects(spend(A, 'decoration', 'studio-made-up'), /Unknown decoration/);
  await assert.rejects(spend(A, 'decoration', 'studio-ink-dragon'), /Unknown decoration/);
  const today = (await db.query(`select to_char(current_date, 'YYYY-MM-DD') d`)).rows[0].d;
  assert.equal(await spend(A, 'freeze', today), 70, 'streak freezes still cost 30');
  await assert.rejects(spend(A, 'gift', DRAGON), /Unknown item/);
});

test('the server sells every Studio pack the store shows, at the same price', async () => {
  for (const pack of require('../modules/lorefy-decoration-studio.js').packs)
    assert.equal((await db.query('select private.studio_price($1) v', [pack.id])).rows[0].v, pack.inkPrice, pack.id);
  for (const gone of ['studio-ink-dragon', 'crafted-witch', 'observatory'])
    assert.equal((await db.query('select private.studio_price($1) v', [gone])).rows[0].v, null, gone);
  await assert.rejects(as(A, "select private.studio_price('studio-mochi-cat')"), /permission denied/);
});

test('a once-free pack worn without buying comes off quietly and never blocks the rest of the sync', async () => {
  const nothing = { frame: null, page: null, effect: null, nameplate: null, theme: null }, id = 'crafted-dusk';
  await db.query('insert into public.user_state values ($1, $2::jsonb)', [A, JSON.stringify({ progress: 'kept', 'lorefy.user.profileDecoration.v1': JSON.stringify({ ownerId: A, frame: id, page: id }) })]);
  const { data } = (await db.query('select data from public.user_state where user_id = $1', [A])).rows[0];
  assert.equal(data.progress, 'kept');
  assert.equal(JSON.parse(data['lorefy.user.profileDecoration.v1']).frame, null);
  await db.exec('alter table public.user_state disable trigger guard_paid_decorations');
  try { await choose(B, id); } finally { await db.exec('alter table public.user_state enable trigger guard_paid_decorations'); }
  assert.deepEqual((await artwork(A, B)).profile_decoration, nothing, 'visitors do not see an unbought one');
  await grant(A, 750); await spend(A, 'decoration', id); await choose(A, id);
  assert.deepEqual((await artwork(B, A)).profile_decoration, { frame: id, page: id, effect: id, nameplate: id, theme: id });
});

test('every part of an unbought Studio pack is refused on save, and accepted after buying', async () => {
  await assert.rejects(choose(A, DRAGON), /Verified decoration purchase required/);
  await assert.rejects(db.query('insert into public.user_state values ($1, $2::jsonb)', [A, JSON.stringify({ 'lorefy.user.profileDecoration.v1': JSON.stringify({ ownerId: A, theme: DRAGON }) })]),
    /Verified decoration purchase required/, 'the theme alone is guarded too');
  await grant(A, 800);
  await spend(A, 'decoration', DRAGON);
  await choose(A, DRAGON);
  await assert.rejects(choose(B, DRAGON), /Verified decoration purchase required/, 'another reader\'s purchase does not count');
});

test('the public profile shows all five parts of a bought pack', async () => {
  await grant(A, 800);
  await spend(A, 'decoration', DRAGON);
  await choose(A, DRAGON);
  assert.deepEqual((await artwork(B, A)).profile_decoration, { frame: DRAGON, page: DRAGON, effect: DRAGON, nameplate: DRAGON, theme: DRAGON });
  await db.exec('alter table public.user_state disable trigger guard_paid_decorations');
  try { await choose(B, DRAGON); } finally { await db.exec('alter table public.user_state enable trigger guard_paid_decorations'); }
  assert.deepEqual((await artwork(A, B)).profile_decoration, { frame: null, page: null, effect: null, nameplate: null, theme: null }, 'a forged unbought pack is hidden');
  await db.exec(`insert into public.profile_blocks values ('${A}', '${B}')`);
  try { assert.equal(await artwork(B, A), null, 'blocking still hides artwork'); } finally { await db.exec('truncate public.profile_blocks'); }
});
