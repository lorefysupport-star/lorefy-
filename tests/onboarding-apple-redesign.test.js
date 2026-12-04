const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const auth = fs.readFileSync("auth/lorefy-auth.js", "utf8");
const css = fs.readFileSync("styles/lorefy-auth-flow.css", "utf8");
const flow = auth.slice(auth.indexOf("const OB_ICONS"), auth.indexOf("function ue("));

test("a seventh work is refused with a message instead of silently replacing the first", () => {
  assert.doesNotMatch(flow, /\.slice\(-6\)/);
  assert.match(flow, /if\(v\.length>=6\)return C\(a\.maxWorks\)/);
  for (const key of ["maxWorks", "picks", "noResults", "fiction", "nonfiction", "clear", "remove"]) {
    assert.equal((auth.match(new RegExp(`[,{]${key}:"`, "g")) || []).length, 2, `${key} exists in Arabic and English`);
  }
});

test("every onboarding choice exposes its state and works keep readable bidi titles", () => {
  assert.match(flow, /"aria-pressed":w,className:`lf-work/);
  assert.match(flow, /className:"lf-work-title",dir:"auto"/);
  assert.match(flow, /role:"progressbar"/);
  assert.match(flow, /className:"lf-error",role:"alert"/);
});

test("the redesign mirrors in Arabic and keeps a calm reduced-motion fallback", () => {
  assert.match(css, /\.lf-ob\[dir="rtl"\] \.lf-ob-back svg \{ transform: scaleX\(-1\); \}/);
  assert.match(css, /\.lf-ob\[dir="rtl"\] \.lf-ob-progress span \{ transform-origin: right; \}/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\.lf-auth \.lf-ob-step,[\s\S]*animation: lf-ob-fade 200ms ease both !important/);
  assert.doesNotMatch(css, /content: "Lorefy"/);
});
