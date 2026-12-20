const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const settings=require('../modules/lorefy-notification-settings.js');

test('settings keep only the four known switches and default to on',()=>{
 assert.deepEqual(settings.clean({likes:false,extra:true,follows:'no'}),{likes:false,comments:true,mentions:true,follows:true});
});

test('the database lets each reader see and change only their own settings',()=>{
 const sql=fs.readFileSync('supabase/migrations/20261205180000_notification_push_settings.sql','utf8');
 assert.match(sql,/enable row level security/);
 assert.equal((sql.match(/user_id = \(select auth\.uid\(\)\)/g)||[]).length,4);
 assert.doesNotMatch(sql,/grant [^;]*delete/i);
});

test('the switch thumb follows reading direction and motion respects the reader',()=>{
 const css=fs.readFileSync('styles/lorefy-notification-settings.css','utf8');
 assert.match(css,/\.lf-ns-overlay\[dir='rtl'\] \.lf-ns-switch\[aria-checked='true'\]::after \{ transform: translateX\(-20px\); \}/);
 assert.match(css,/prefers-reduced-motion: reduce/);
 assert.doesNotMatch(css,/letter-spacing: (?!0)/);
});

test('switches open on the saved values without sliding and do not dim while saving',()=>{
 const src=fs.readFileSync('modules/lorefy-notification-settings.js','utf8'),css=fs.readFileSync('styles/lorefy-notification-settings.css','utf8');
 assert.match(src,/var s = toggle\(t\(spec\[1\], spec\[2\]\), cached\[key\],/);
 assert.match(src,/panel\.classList\.add\('is-ready'\)/);
 assert.match(css,/\.lf-ns-sheet\.is-settings:not\(\.is-ready\) \.lf-ns-switch, \.lf-ns-sheet\.is-settings:not\(\.is-ready\) \.lf-ns-switch::after \{ transition: none; \}/);
 assert.match(css,/\.lf-ns-switch\.is-saving:disabled \{ opacity: 1; \}/);
});
