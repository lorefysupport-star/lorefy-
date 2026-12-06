// Repairs catalog text stored as UTF-8 bytes that were read back as Windows-1256 ("è€³و ¹" -> "耳根").
// Usage: node tools/repair-garbled-text.cjs [--write]   (without --write it only lists what it would change)
const fs = require('fs');
const path = require('path');

const cp1256 = new TextDecoder('windows-1256');
const byteOf = new Map();
for (let b = 0; b < 256; b++) { const c = cp1256.decode(new Uint8Array([b])); if (!byteOf.has(c)) byteOf.set(c, b); }
// Only scripts that cannot come from Windows-1256 count as a real repair; anything else stays as written.
const TARGET = /[぀-ヿ㐀-鿿가-힯︠-︯ʹ]/;

function repair(text) {
  const bytes = [];
  for (const ch of text) { if (!byteOf.has(ch)) return null; bytes.push(byteOf.get(ch)); }
  // A no-break space (0xA0) inside a character was later turned into a plain space, or trimmed off the end.
  let need = 0;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (need) { if (b === 0x20) bytes[i] = 0xA0; need--; }
    else if (b >= 0xF0) need = 3; else if (b >= 0xE0) need = 2; else if (b >= 0xC0) need = 1;
  }
  if (need === 1) bytes.push(0xA0);
  let out;
  try { out = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)); } catch { return null; }
  return out !== text && TARGET.test(out) ? out : null;
}

function run(write) {
  const dir = path.join(__dirname, '..', 'uploads');
  const changes = [];
  for (const name of fs.readdirSync(dir).filter(n => /^lorefy-data-part\d+\.js$/.test(n))) {
    const file = path.join(dir, name);
    const source = fs.readFileSync(file, 'utf8');
    // JSON string literals without escapes: the garbled text never contains quotes or backslashes.
    const next = source.replace(/"([^"\\\n]{2,200})"/g, (whole, text) => {
      const fixed = /[^\x00-\x7f]/.test(text) && repair(text);
      if (!fixed) return whole;
      changes.push({ part: name, from: text, to: fixed });
      return JSON.stringify(fixed);
    });
    if (write && next !== source) fs.writeFileSync(file, next);
  }
  return changes;
}

module.exports = { repair, run };
if (require.main === module) {
  const changes = run(process.argv.includes('--write'));
  for (const c of changes) console.log(c.part, JSON.stringify(c.from), '->', c.to);
  console.log(changes.length, 'strings', process.argv.includes('--write') ? 'repaired' : 'to repair (dry run)');
}
