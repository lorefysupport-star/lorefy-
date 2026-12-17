const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('premium entitlement is never synchronized as ordinary user state', () => {
  const source = fs.readFileSync(path.join(root, 'backend/lorefy-backend.js'), 'utf8');
  const syncBlock = source.match(/var SYNC_KEYS = \[(.*?)\];/s);
  assert.ok(syncBlock, 'SYNC_KEYS block is missing');
  assert.doesNotMatch(syncBlock[1], /lorefy\.user\.premium\.v2/);
});

test('the entitlement migration is server-authoritative and RLS protected', () => {
  const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20260722000100_entitlements.sql'), 'utf8');
  assert.match(migration, /create table if not exists public\.entitlements/i);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /auth\.uid\(\)\s*=\s*user_id/i);
  assert.match(migration, /revoke\s+insert,\s*update,\s*delete\s+on\s+(?:table\s+)?public\.entitlements\s+from\s+authenticated/i);
  assert.match(migration, /provider_subscription_id/i);
  assert.match(migration, /expires_at/i);
});

test('account foundation migration protects profile, state, and media ownership', () => {
  const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20260722000000_account_foundation.sql'), 'utf8');
  assert.match(migration, /create table if not exists public\.profiles/i);
  assert.match(migration, /create table if not exists public\.user_state/i);
  assert.match(migration, /insert into storage\.buckets/i);
  assert.match(migration, /profile-media/i);
  assert.match(migration, /enable row level security/gi);
  assert.match(migration, /revoke all on table public\.profiles from anon/i);
  assert.match(migration, /revoke all on table public\.user_state from anon/i);
  assert.match(migration, /storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/i);
  assert.match(migration, /with check \(\(select auth\.uid\(\)\) = id\)/i);
  assert.match(migration, /with check \(\(select auth\.uid\(\)\) = user_id\)/i);
});
