const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');

// Sheets in index.html with media="not all" switch on when an element matching data-lf-when appears.
// Every rule in them must need such an element, or it would silently not apply on other screens.
const html = fs.readFileSync('index.html', 'utf8');
const deferred = [...html.matchAll(/<link rel="stylesheet" href="(styles\/[^"?]+)\?v=[^"]+" media="not all" data-lf-when="([^"]+)">/g)].map(m => ({ file: m[1], when: m[2].split(',') }));

function covered(token, when) {
  return when.some(w => w === token || (w.startsWith('[class*=') && token.startsWith('.') && token.includes(w.slice(8, -1))));
}
function tokens(s) { return [...s.matchAll(/[.#][a-zA-Z_][\w-]*/g)].map(m => m[0]); }
function partCovered(part, when) {
  // Tokens outside functional pseudos (and inside a single-argument :has) must all exist for the rule to match.
  let required = part, prev;
  do { prev = required; required = required.replace(/:has\(([^(),]*)\)/g, ' $1 ').replace(/:(is|where|not|has|nth-[\w-]+|dir|lang)\([^()]*\)/g, ''); } while (required !== prev);
  if (tokens(required).some(t => covered(t, when))) return true;
  // Or one :is()/:where()/:has() group whose every alternative needs a trigger.
  return [...part.matchAll(/:(?:is|where|has)\(([^()]*)\)/g)].some(g => g[1].split(',').every(alt => tokens(alt).some(t => covered(t, when))));
}

test('screen-only sheets are marked in index.html', () => {
  assert.ok(deferred.length >= 8, 'expected the screen-only sheets to stay deferred');
});

for (const { file, when } of deferred) test(file + ': every rule needs an element that switches the sheet on', () => {
  const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(-webkit-)?keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '');
  assert.doesNotMatch(css, /@(property|font-face)\b/, 'registrations must load with the page');
  // Nested rules inherit their parent's required trigger, including through media queries.
  const missing = [], stack = [false];
  for (const m of css.matchAll(/([^{};]*)\{|\}/g)) {
    if (m[0] === '}') { stack.pop(); continue; }
    const sel = m[1].trim();
    const inherited = stack.at(-1);
    if (sel.startsWith('@')) { stack.push(inherited); continue; }
    const uncovered = sel.split(/,(?![^(]*\))/).filter(part => !partCovered(part, when));
    if (!inherited) missing.push(...uncovered.map(part => part.trim()));
    stack.push(inherited || !uncovered.length);
  }
  assert.equal(stack.length, 1, 'balanced stylesheet');
  assert.deepEqual(missing, []);
});

test('deferred sheets do not set the order of shared cascade layers', () => {
  const sheets = [...html.matchAll(/href="(styles\/[^"?]+\.css)/g)].map(m => m[1]), first = {};
  for (const f of sheets) for (const m of fs.readFileSync(f, 'utf8').matchAll(/@layer\s+([\w\s,.-]+?)\s*[{;]/g)) for (const n of m[1].split(',').map(s => s.trim())) if (!(n in first)) first[n] = f;
  for (const { file } of deferred) for (const [layer, owner] of Object.entries(first)) if (owner === file) {
    const users = sheets.filter(f => f !== file && new RegExp('@layer[^{;]*\\b' + layer + '\\b').test(fs.readFileSync(f, 'utf8')));
    assert.deepEqual(users, [], layer + ' is first declared by a deferred sheet but used elsewhere');
  }
});

test('the continuity bootstrap switches screen sheets on', () => {
  assert.match(fs.readFileSync('modules/lorefy-interface-continuity.js', 'utf8'), /api\.segments\(root\); api\.screenSheets\(root\);/);
});

test('a deferred sheet switches on when its element is added, and class changes check only the element', () => {
  const { screenSheets } = require('../modules/lorefy-interface-continuity.js');
  const link = { media: 'not all', getAttribute: () => '.lf-auth' };
  let callback = null, disconnected = false, subtreeQueries = 0;
  const el = (cls, inner) => ({ nodeType: 1, matches: s => s.split(',').includes('.' + cls), querySelector: () => { subtreeQueries++; return inner || null; } });
  const doc = { querySelectorAll: () => [link], body: {}, querySelector: () => null };
  screenSheets({ document: doc, MutationObserver: function (cb) { callback = cb; this.observe = () => {}; this.disconnect = () => { disconnected = true; }; } });
  assert.equal(link.media, 'not all', 'no auth element yet');
  callback([{ type: 'attributes', target: el('lf-app', el('lf-auth')) }]);
  assert.equal(link.media, 'not all', 'a class change cannot add descendants');
  assert.equal(subtreeQueries, 0, 'class changes do not walk the subtree');
  callback([{ type: 'childList', addedNodes: [el('lf-page', el('lf-auth'))] }]);
  assert.equal(link.media, 'all');
  assert.equal(disconnected, true, 'the observer stops once every sheet is on');
});
