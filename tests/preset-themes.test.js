const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
const design = require('../modules/lorefy-design-system.js');

const names = ['teal', 'violet', 'blue', 'orange', 'pink', 'ruby', 'coral', 'honey', 'olive', 'pine', 'lagoon', 'indigo', 'mocha', 'slate'];
const modes = names.flatMap(name => [name + '-light', name + '-dark']);
const lum = hex => { const c = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

test('all preset themes each have light and dark, and keep their name across mode switches', () => {
  assert.deepEqual(design.themes().map(t => t.id), names);
  for (const mode of modes) {
    assert.equal(design.normalizeMode(mode), mode);
    assert.ok(design.isPreset(mode) && design.isTinted(mode), mode);
    const [name, base] = mode.split('-');
    assert.equal(design.baseMode(mode), base);
    assert.equal(design.withBase(mode, base === 'light' ? 'dark' : 'light'), name + '-' + (base === 'light' ? 'dark' : 'light'));
  }
  assert.equal(design.normalizeMode('pink'), 'pink-light');
  assert.equal(design.normalizeMode('teal-dusk'), 'dark');
});

test('preset text, accent and filled actions stay readable', () => {
  for (const mode of modes) {
    const p = design.palette(mode), t = design.tokens(mode);
    for (const surface of [p.bg, p.card]) {
      assert.ok(ratio(p.text, surface) >= 4.5, mode + ' text');
      assert.ok(ratio(p.accent, surface) >= 4.5, mode + ' accent');
    }
    assert.ok(ratio(t['--ui-on-action-fill'], t['--ui-action-fill']) >= 4.5, mode + ' filled action');
    assert.match(t['--ui-page-wash'], /^radial-gradient\(/, mode + ' blooms');
  }
});

test('profile editor validates the username next to the field', () => {
  const app = fs.readFileSync('uploads/files/lorefy-app.js', 'utf8');
  assert.match(app, /"aria-invalid":!peHandleOk,"aria-describedby":"lf-pe-username-help"/);
  assert.match(app, /id:"lf-pe-username-help",className:"lf-pe-help"\+\(peHandleOk\?"":" is-error"\)/);
  const css = fs.readFileSync('styles/lorefy-soft-themes.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: reduce/);
  for (const file of ['index.html', 'sw.js']) assert.ok(fs.readFileSync(file, 'utf8').includes('styles/lorefy-soft-themes.css?v=20261213-settings-01'), file);
});

test('visitors see preset themes; unknown values still fall back to dark', async () => {
  const db = new PGlite();
  const owner = '11111111-1111-4111-8111-111111111111';
  try {
    await db.exec(`
      create schema auth; create schema private; create role anon; create role authenticated;
      create table public.profiles(id uuid primary key, is_private boolean default false);
      create table public.user_state(user_id uuid primary key, data jsonb);
      create function auth.uid() returns uuid language sql stable as $$select '${owner}'::uuid$$;
      create function private.reader_state_json(value text,fallback text) returns jsonb language sql immutable as $$select coalesce(value::jsonb,fallback::jsonb)$$;
      create function private.author_has_blocked_viewer(id uuid) returns boolean language sql stable as $$select false$$;
      create function private.reader_has_blocked_author(id uuid) returns boolean language sql stable as $$select false$$;
      insert into public.profiles values('${owner}',false);`);
    const original = fs.readFileSync('supabase/migrations/20261009122012_public_profile_appearance.sql', 'utf8');
    await db.exec(original.slice(0, original.indexOf('-- Batch search')));
    const migration = fs.readFileSync('supabase/migrations/20261205180000_preset_themes.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    const extension=fs.readFileSync('supabase/migrations/20261213120000_extended_preset_themes.sql','utf8');
    await db.exec(extension);
    await db.exec(extension);
    const theme = async value => {
      await db.query('insert into public.user_state values($1,$2::jsonb) on conflict (user_id) do update set data=excluded.data', [owner, JSON.stringify({ 'lorefy.ui.theme.v1': value })]);
      return (await db.query('select public.get_public_profile_appearance($1)->>\'theme\' as t', [owner])).rows[0].t;
    };
    for(const mode of modes)assert.equal(await theme(mode),mode);
    assert.equal(await theme('pink-light'), 'pink-light');
    assert.equal(await theme('pink'), 'pink');
    assert.equal(await theme('teal-dusk'), 'dark');
  } finally { await db.close(); }
});
