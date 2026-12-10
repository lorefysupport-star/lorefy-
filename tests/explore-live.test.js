const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

const api=fs.readFileSync('modules/lorefy-api-catalog.js','utf8'),explore=fs.readFileSync('modules/lorefy-explore-studio.js','utf8');

test('Explore lists rank by the sources\' own live numbers and need real covers',()=>{
 assert.ok(api.includes('q += " cover_i:[1 TO *]";'),'Open Library lists only works with a cover');
 assert.ok(api.includes('params.set("sort", sort === "rating" ? "rating" : "trending");'));
 assert.ok(api.includes('if (sort === "rating") variables.minPop = 2000;'),'AniList top rated skips scores from a handful of readers');
 assert.match(api,/ratings_count:\[" \+ \(publisher \|\| type === TYPES\.comics \? 10 : 25\)/);
 assert.match(explore,/function realCover\(work\)/);
 assert.match(explore,/if \(sort === 'rating' && !\(ratingScore \? ratingScore\(work\) > 0/);
});

test('publisher pages page through the publisher\'s comics on Open Library',()=>{
 assert.match(explore,/exploreList\(\{publisher:PUBLISHER_NAMES\[entry\[0\]\]\|\|entry\[1\]\},'popular',page\)/);
 assert.match(api,/'publisher:"' \+ publisher\.replace/);
});

test('the bundled web novel shard holds no print novels',()=>{
 const shard=JSON.parse(fs.readFileSync('output/api-catalog/web-novel.json','utf8'));
 assert.equal(shard.works.length,0);
 assert.ok(api.includes('type === TYPES.webNovel ||'),'AniList novels are not relabelled as web novels');
});

test('no Open Library print novel is labelled a web novel in the bundled catalog',()=>{
 const vm=require('node:vm');let bad=0;
 for(const f of fs.readdirSync('uploads').filter(f=>/^lorefy-data-part\d+\.js$/.test(f))){
  const w={LorefyMangaData:[]};vm.runInNewContext(fs.readFileSync('uploads/'+f,'utf8'),{window:w});
  bad+=w.LorefyMangaData.filter(x=>x.type==='ويب نوفل'&&/^ol-/.test(x.id)).length;
 }
 assert.equal(bad,0);
});
