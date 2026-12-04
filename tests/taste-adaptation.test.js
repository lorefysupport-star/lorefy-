const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("uploads/files/lorefy-app.js", "utf8");
const DAY = 864e5;

function tasteEngine(works) {
  const start = app.indexOf("GENRE_TERMS=");
  const end = start + app.slice(start).search(/,\s*diversifyRankedWorks=/);
  const scope = {
    STATUS_READING: "reading", STATUS_DONE: "done", STATUS_WISHLIST: "wish", STATUS_PAUSED: "paused", STATUS_DROPPED: "dropped",
    workById: id => works[id] || null,
    arGenreOf: () => "",
    normalizeProgress: () => ({ chapter: 0, page: 0 }),
    window: { LorefyCatalogData: { workLanguage: () => "en" } }
  };
  vm.runInNewContext("const " + app.slice(start, end) + ";this.build=buildTasteProfile;this.recency=tasteRecency;", scope);
  return scope;
}

test("what the reader follows now outweighs what they finished long ago", () => {
  const works = {
    old: { id: "old", type: "Manga", auth: "A", genres: ["Romance"] },
    now: { id: "now", type: "Novel", auth: "B", genres: ["Mystery"] }
  };
  const { build } = tasteEngine(works);
  const now = Date.now();
  const profile = build({}, { old: "done", now: "done" }, { lastActive: { old: now - 400 * DAY, now: now - 2 * DAY } });
  assert.ok(profile.types.novel > profile.types.manga * 1.8, "recent format dominates");
  assert.ok(profile.genres.mystery > profile.genres.romance * 1.8, "recent genre dominates");
});

test("onboarding choices stay the base: they never decay, and undated history keeps full weight", () => {
  const { build, recency } = tasteEngine({ w: { id: "w", type: "Manhwa", auth: "C", genres: [] } });
  const profile = build({ formats: ["Novel"], genres: ["Mystery"] }, { w: "done" }, {});
  assert.equal(profile.types.novel, 70);
  assert.equal(profile.types.manhwa, 58);
  assert.equal(recency(undefined), 1);
  assert.ok(recency(Date.now() - 1000 * DAY) >= 0.45);
});

test("Home and Explore share one ranking that applies feedback and recent activity", () => {
  const body = app.slice(app.indexOf("function personalizedWorks"), app.indexOf("PERSONALIZED_CACHE.has(L)"));
  assert.match(body, /feedback:a\.feedback\|\|window\.LorefyProductTools\?\.core\?\.recommendations\?\.getFeedback\?\.\(\)/);
  assert.match(body, /lastActive:a\.lastActive\|\|diaryLastActive\(\)/);
  assert.match(body, /Object\.entries\(a\.lastActive\)\.sort\(\)/, "cache key changes with new activity");
  assert.match(app, /function diaryLastActive\(\)\{[^}]*lorefy\.user\.readingDiary\.v1/);
});

test("a format followed in the last 60 days earns the same boost as an onboarding format", () => {
  const body = app.slice(app.indexOf("function personalizedWorks"), app.indexOf("PERSONALIZED_CACHE.set"));
  assert.match(body, /activeTypes=new Set\(Object\.entries\(l\|\|\{\}\)\.filter\(\(\[id,s\]\)=>s!==STATUS_PAUSED&&s!==STATUS_DROPPED&&Date\.now\(\)-\(a\.lastActive\[id\]\|\|0\)<60\*864e5\)/);
  assert.match(body, /\(p\.includes\(b\.type\)\|\|activeTypes\.has\(b\.type\)\)&&\(\$\+=500\)/);
  // A capped type affinity keeps one busy format from erasing the onboarding formats.
  assert.match(body, /\$\+=Math\.min\(140,D\.types\[b\._tasteType\|\|normTasteKey\(b\.type\)\]\|\|0\)\*1\.15/);
});
