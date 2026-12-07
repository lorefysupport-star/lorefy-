// Copies every Storage bucket and file from the old Supabase project to the new one, keeping
// bucket settings, paths and content types. Keys come from the environment only:
//   OLD_URL, OLD_SERVICE_KEY, NEW_URL, NEW_SERVICE_KEY   (Dashboard > Settings > API keys)
// Usage: node tools/region-move/copy-storage.mjs        Safe to re-run: uploads overwrite.
const env = name => { const v = process.env[name]; if (!v) { console.error(`Missing ${name}`); process.exit(1); } return v; };
const OLD = { url: env('OLD_URL'), key: env('OLD_SERVICE_KEY') }, NEW = { url: env('NEW_URL'), key: env('NEW_SERVICE_KEY') };
// New-style secret keys (sb_secret_...) go in apikey only; legacy service_role JWTs also as Bearer.
const auth = p => p.key.startsWith('sb_') ? { apikey: p.key } : { authorization: `Bearer ${p.key}`, apikey: p.key };
const enc = path => path.split('/').map(encodeURIComponent).join('/');

async function call(p, path, init = {}) {
  const res = await fetch(`${p.url}/storage/v1/${path}`, { ...init, headers: { ...auth(p), ...init.headers } });
  if (!res.ok) throw new Error(`${init.method || 'GET'} ${path}: ${res.status} ${await res.text()}`);
  return res;
}

async function listAll(bucket, prefix = '') {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const items = await (await call(OLD, `object/list/${bucket}`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }) })).json();
    for (const item of items) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) files.push({ path, type: item.metadata?.mimetype, cache: item.metadata?.cacheControl });
      else files.push(...await listAll(bucket, path)); // a folder
    }
    if (items.length < 1000) return files;
  }
}

const buckets = await (await call(OLD, 'bucket')).json();
let copied = 0, failed = [];
for (const b of buckets) {
  const existing = await fetch(`${NEW.url}/storage/v1/bucket/${b.id}`, { headers: auth(NEW) });
  if (!existing.ok) await call(NEW, 'bucket', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: b.id, name: b.name, public: b.public, file_size_limit: b.file_size_limit, allowed_mime_types: b.allowed_mime_types }) });
  const files = await listAll(b.id);
  console.log(`${b.id}: ${files.length} files`);
  for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map(async f => {
    try {
      const body = Buffer.from(await (await call(OLD, `object/${b.id}/${enc(f.path)}`)).arrayBuffer());
      await call(NEW, `object/${b.id}/${enc(f.path)}`, { method: 'POST', body,
        headers: { 'content-type': f.type || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': f.cache || 'max-age=3600' } });
      copied++;
    } catch (e) { failed.push(`${b.id}/${f.path}: ${e.message}`); }
  }));
}
console.log(`copied ${copied}, failed ${failed.length}`);
failed.forEach(f => console.log('  ' + f));
console.log(failed.length ? 'STORAGE_COPY_INCOMPLETE' : 'STORAGE_COPY_OK');
process.exit(failed.length ? 1 : 0);
