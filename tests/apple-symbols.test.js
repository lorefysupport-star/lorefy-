const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('icons keep an Apple-style line weight and the selected tab shows a filled glyph', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const shim = html.slice(html.indexOf('NenIcons: wrap Lucide'), html.indexOf('Brand logo components'));
  const symbolStroke = new Function(shim.match(/function symbolStroke\(size\)\{[^\n]+\}/)[0] + '; return symbolStroke;')();
  assert.equal(symbolStroke(24), 1.5);
  assert.equal(symbolStroke(16), 2.25, '1.5 px drawn at 16 px');
  assert.equal(symbolStroke(48), 1.5, 'never thinner than Lucide’s 1.5 floor');
  for (const name of ['Home', 'Compass', 'BookOpen', 'User']) assert.ok(shim.includes('      ' + name + ": ['M"), name);
  assert.match(shim, /L\.createIcons = function/);
  assert.match(fs.readFileSync('uploads/files/lorefy-app.js', 'utf8'), /React\.createElement\(s,\{size:r\?22:24,strokeWidth:1\.7,filled:h\}\)/);
});
