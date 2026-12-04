const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const MIGRATION = 'supabase/migrations/20261204150000_ink_ledger.sql';
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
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
  `);
  await db.exec(fs.readFileSync(MIGRATION, 'utf8'));
  await db.exec(fs.readFileSync('supabase/migrations/20261204160000_ink_ad_rewards.sql', 'utf8'));
  await db.exec(fs.readFileSync('supabase/migrations/20261204170000_ink_review_rewards.sql', 'utf8'));
  await db.exec(`insert into auth.users values ('${A}'), ('${B}')`);
});
test.after(async () => db?.close());
test.beforeEach(async () => {
  await db.exec(`reset role; truncate public.ink_ledger, public.reviews, public.chapter_reviews;`);
});

// Runs one call as a signed-in reader, the way PostgREST does.
async function as(user, sql, params) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${user || ''}', false);`);
  try { return (await db.query(sql, params)).rows[0]; } finally { await db.exec('reset role'); }
}
const day = async n => (await db.query(`select to_char(current_date + $1::int, 'YYYY-MM-DD') d`, [n])).rows[0].d;
const claim = (user, kind, ref, chapters) => as(user, 'select public.claim_ink($1, $2, $3) v', [kind, ref, chapters]).then(r => r.v);
const spend = (user, ref) => as(user, `select public.spend_ink('freeze', $1) v`, [ref]).then(r => r.v);
const ink = user => as(user, 'select public.get_ink() v').then(r => r.v);

test('a written work review pays 5 ink once per work, at most 3 a day; chapters and short reviews pay nothing', async () => {
  const review = (user, work, body) => db.query('insert into public.reviews(user_id, work_id, body) values ($1, $2, $3) on conflict (user_id, work_id) do update set body = excluded.body', [user, work, body]);
  const long = 'A thoughtful review of this work.';
  await review(A, 'w1', long);
  assert.equal((await ink(A)).balance, 5);
  await review(A, 'w1', long + ' Edited.');
  await db.exec(`delete from public.reviews where work_id = 'w1'`);
  await review(A, 'w1', long);
  assert.equal((await ink(A)).balance, 5, 'editing or rewriting the same work pays once');
  await review(A, 'w2', 'Too short');
  assert.equal((await ink(A)).balance, 5, 'a rating or a few words pay nothing');
  await review(A, 'w2', long);
  await review(A, 'w3', long);
  await review(A, 'w4', long);
  const state = await ink(A);
  assert.equal(state.balance, 15, 'the fourth paid review of the day pays nothing');
  assert.equal(state.reviews_today, 3);
  assert.equal(state.reviews_limit, 3);
  await assert.rejects(claim(A, 'reading', await day(0), 5), /Unknown ink kind/);
  assert.equal((await ink(B)).balance, 0);
});

test('a weekly challenge pays once per week, even with a shifted week start', async () => {
  const week = await day(-2);
  assert.equal(await claim(A, 'challenge', `days3:${week}`), 15);
  assert.equal(await claim(A, 'challenge', `days3:${week}`), 15);
  await assert.rejects(claim(A, 'challenge', `days3:${await day(-1)}`), /Already claimed/);
  assert.equal(await claim(A, 'challenge', `chapters15:${week}`), 35);
  await assert.rejects(claim(A, 'challenge', `gold:${week}`), /Invalid challenge/);
  await assert.rejects(claim(A, 'challenge', `days3:${await day(-30)}`), /Invalid challenge/);
});

test('the review challenge needs a review written that week, with a day of time-zone slack', async () => {
  const week = await day(-1);
  await db.exec(`insert into public.reviews(user_id, created_at) values ('${A}', current_date - 3)`);
  await assert.rejects(claim(A, 'challenge', `review:${week}`), /No review/);
  // Saturday 01:00 in Riyadh is Friday 22:00 UTC: still this week's review.
  await db.exec(`insert into public.chapter_reviews(user_id, created_at) values ('${A}', current_date - 1 - interval '2 hours')`);
  assert.equal(await claim(A, 'challenge', `review:${week}`), 15);
});

test('a streak freeze costs 30 ink, is charged once per day and needs enough ink', async () => {
  const yesterday = await day(-1);
  await assert.rejects(spend(A, yesterday), /Not enough ink/);
  await claim(A, 'challenge', `chapters15:${await day(0)}`);
  await claim(A, 'challenge', `days3:${await day(0)}`);
  assert.equal(await spend(A, yesterday), 5);
  assert.equal(await spend(A, yesterday), 5);
  await assert.rejects(spend(A, await day(-9)), /Invalid date/);
  const state = await ink(A);
  assert.equal(state.balance, 5);
  assert.deepEqual(state.freezes, [yesterday]);
  assert.equal(state.claimed.length, 2);
});

test('readers see only their own ledger and cannot write it directly', async () => {
  await claim(A, 'challenge', `days3:${await day(0)}`);
  assert.equal((await as(B, 'select count(*)::int n from public.ink_ledger')).n, 0);
  await assert.rejects(as(A, `insert into public.ink_ledger(user_id, reason, ref, amount) values ('${A}', 'grant', 'x', 999)`), /permission denied/);
  await assert.rejects(as(A, `update public.ink_ledger set amount = 999`), /permission denied/);
  await assert.rejects(as(null, 'select public.claim_ink($1, $2, 3)', ['challenge', `days3:${await day(0)}`]), /Sign in required/);
  await db.exec(`set role anon`);
  await assert.rejects(db.query('select public.get_ink()'), /permission denied/);
  await db.exec('reset role');
});

test('ads pay 5 ink once per transaction, at most 5 a day, and only the service role can record them', async () => {
  const reward = ref => db.query('select public.record_ad_reward($1, $2) v', [A, ref]).then(r => r.rows[0].v);
  assert.equal(await reward('t1'), true);
  assert.equal(await reward('t1'), false, 'a retried callback pays once');
  for (const ref of ['t2', 't3', 't4', 't5']) assert.equal(await reward(ref), true);
  assert.equal(await reward('t6'), false, 'the sixth ad of the day pays nothing');
  assert.equal(await reward("bad ref'"), false);
  assert.equal((await db.query("select public.record_ad_reward('33333333-3333-4333-8333-333333333333', 't7') v")).rows[0].v, false, 'unknown reader');
  const state = await ink(A);
  assert.equal(state.balance, 25);
  assert.equal(state.ads_today, 5);
  assert.equal(state.ads_limit, 5);
  await assert.rejects(as(A, "select public.record_ad_reward($1, 't8')", [A]), /permission denied/);
});
