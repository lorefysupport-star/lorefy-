const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const auth = fs.readFileSync("auth/lorefy-auth.js", "utf8");
const css = fs.readFileSync("styles/lorefy-auth-flow.css", "utf8");
const flow = auth.slice(auth.indexOf("const OB_ICONS"), auth.indexOf("function ue("));

test("a seventh work is refused with a message instead of silently replacing the first", () => {
  assert.doesNotMatch(flow, /\.slice\(-6\)/);
  assert.match(flow, /if\(v\.length>=6\)return C\(a\.maxWorks\)/);
  for (const key of ["maxWorks", "picks", "noResults", "fiction", "nonfiction", "clear", "remove", "recoveryBody"]) {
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

test("a password-reset link opens the new-password form, not profile completion", () => {
  // index.html mounts the gate with startStep "recovery"; a session must not turn it into profile mode.
  assert.match(auth, /initialMode:n==="recovery"\?"recovery":t==="email"\?"signin":"signup"/);
  assert.match(auth, /\[t,a\]=f\(n==="recovery"\?n:i\?"profile":n\)/);
});

test("the gate's global inline styles no longer carry retired classes that the app reuses", () => {
  const styles = auth.slice(auth.indexOf("function Q("), auth.indexOf("`)}", auth.indexOf("function Q(")));
  assert.doesNotMatch(styles, /\.lf-(progress|head|genre|mark|sticky)\b/);
});
