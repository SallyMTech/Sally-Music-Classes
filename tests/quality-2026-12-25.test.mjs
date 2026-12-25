import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PUBLIC = ["index.html","arabic-music.html","classical-music.html","piano-education.html","knowledge.html","bagrut.html","games.html","shop.html","privacy.html"];
test("public pages carry canonical + og:url/locale + large twitter card", () => {
  for (const f of PUBLIC) { const h = read(f);
    assert.match(h, /rel="canonical" href="https:\/\/sallymtech\.github\.io\/Sally-Music-Classes\//, f);
    assert.match(h, /property="og:url"/, f);
    assert.match(h, /property="og:locale" content="ar_AR"/, f);
    assert.match(h, /name="twitter:card" content="summary_large_image"/, f);
    assert.match(h, /name="theme-color"/, f);
    assert.doesNotMatch(h, /ital,wght/, f + " font italics trimmed");
  }
});
test("watchdog never reveals the agreement before name+time are sent", () => {
  const h = read("index.html");
  assert.doesNotMatch(h, /agreementStep"\);if\(w\)[^<]*classList\.remove/);
  assert.match(h, /agreement stays hidden until name\+time/);
});
test("images load lazily and only when present; shareable ?lang=", () => {
  const s = read("js/site.js");
  assert.match(s, /IntersectionObserver/);
  assert.match(s, /if \(!r\.ok\)/);
  assert.match(s, /URLSearchParams\(location\.search\)\.get\("lang"\)/);
  assert.match(s, /sally-last-visit/);
  assert.match(s, /lesson-nav/);
});
test("listen prefs persist and continue-hub is not narration prose", () => {
  const s = read("js/listen.js");
  assert.match(s, /sally-listen-rate/);
  assert.match(s, /sally-listen-piano/);
  assert.match(s, /continue-hub/);
});
test("CI quality gate exists and test discovery cannot silently skip files", () => {
  assert.ok(existsSync(new URL("../.github/workflows/quality.yml", import.meta.url)));
  assert.match(read("package.json"), /node --test tests\/\*\.test\.mjs/);
});
