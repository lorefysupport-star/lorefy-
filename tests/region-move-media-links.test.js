const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('modules/lorefy-data-proxy.js','utf8');
const gateway='https://tutbvvpklyqtykqoacbz.supabase.co/functions/v1/lorefy-public';

test('cover links saved on the pre-move server are served by the current gateway',()=>{
 const window={LOREFY_RELEASE:{catalogProxyUrl:gateway},location:{href:'capacitor://localhost/',protocol:'capacitor:',hostname:'localhost'}};
 vm.runInNewContext(source,{window,URL});
 const cover='https://s4.anilist.co/file/a.jpg',query='?url='+encodeURIComponent(cover);
 assert.equal(window.LorefyDataProxy.mediaUrl('https://qsroxmltioxqozmykens.supabase.co/functions/v1/lorefy-public/media'+query),gateway+'/media'+query);
 assert.equal(window.LorefyDataProxy.mediaUrl(gateway+'/media'+query),gateway+'/media'+query);
 assert.equal(window.LorefyDataProxy.mediaUrl(cover),gateway+'/media'+query);
});
