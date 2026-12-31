import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const PUBLIC = ["index.html", "arabic-music.html", "classical-music.html",
  "piano-education.html", "knowledge.html", "bagrut.html", "games.html",
  "shop.html", "privacy.html", "404.html", "harmony.html"];

test("drawer search: trilingual, keyboard accessible, admin excluded", () => {
  const s = read("js/site.js");
  assert.match(s, /site-search continue-hub/);
  assert.match(s, /role", "combobox"/);
  assert.match(s, /role", "listbox"/);
  assert.match(s, /aria-activedescendant/);
  assert.match(s, /ArrowDown/); assert.match(s, /ArrowUp/);
  assert.match(s, /"Enter"/); assert.match(s, /"Escape"/);
  assert.match(s, /ابحثوا في الموقع/);
  assert.match(s, /Search the site/);
  assert.match(s, /חיפוש באתר/);
  // Admin never appears as a search result.
  assert.doesNotMatch(s, /\["admin\.html/);
  // Every harmony lesson/game on the page is findable from search.
  const harmony = read("harmony.html");
  const ids = [...harmony.matchAll(/<article[^>]*class="[^"]*lesson[^"]*"[^>]*id="([^"]+)"/g)]
    .map((m) => m[1]);
  assert.ok(ids.length >= 40, "harmony lessons found: " + ids.length);
  for (const id of ids) assert.ok(s.includes("harmony.html#" + id), id);
  // Key pages/sections are indexed in all three languages.
  for (const href of ["index.html#register", "arabic-music.html#maqam",
    "knowledge.html#glossary", "bagrut.html#recital", "games.html", "shop.html"])
    assert.ok(s.includes('"' + href + '"'), href);
  assert.match(s, /المقام \(Maqam\)/); // English beside musical terms
});

test("search cannot stale Arabic narration (Listen reader skips it)", () => {
  const listen = read("js/listen.js");
  // Reader only collects main sections/lessons/cards and skips controls
  // and .continue-hub containers; the drawer is appended to <body>.
  assert.match(listen, /main section, main article\.lesson, main \.knowledge-card/);
  assert.match(listen, /continue-hub/);
  assert.match(listen, /BUTTON: 1, INPUT: 1/);
  const s = read("js/site.js");
  assert.match(s, /document\.body\.appendChild\(drawer\)/);
  assert.match(s, /wrap\.className = "drawer-section site-search continue-hub"/);
});

test("search matching folds Arabic/Hebrew letter variants", () => {
  const s = read("js/site.js");
  const m = s.match(/function norm\(s\) \{[\s\S]*?\n  \}/);
  assert.ok(m, "norm() present");
  const norm = eval("(" + m[0].replace("function norm", "function") + ")");
  assert.equal(norm("المَقَام"), norm("المقام"));
  assert.equal(norm("إيقاع"), norm("ايقاع"));
  assert.equal(norm("שלום"), norm("שלומ"));
  assert.equal(norm("Cadence"), "cadence");
});

test("PWA: manifest, service worker strategies, safe registration", () => {
  const man = JSON.parse(read("manifest.webmanifest"));
  assert.match(man.name, /Sally Music Classes/);
  assert.equal(man.theme_color, "#5c1f2e");
  assert.equal(man.display, "standalone");
  assert.ok(man.icons.length >= 1);
  for (const icon of man.icons)
    assert.ok(existsSync(new URL("../" + icon.src, import.meta.url)), icon.src);
  const sw = read("sw.js");
  assert.match(sw, /Network-first for pages/);
  assert.match(sw, /Cache-first for static/);
  assert.match(sw, /admin\\\.html/);            // admin never cached
  assert.match(sw, /\\\.b64/);                  // recordings always fresh
  assert.doesNotMatch(sw, /"admin\.html"/);     // not precached
  const s = read("js/site.js");
  assert.match(s, /serviceWorker\.register\("sw\.js"\)/);
  assert.match(s, /admin\\\.html\$\/\.test\(location\.pathname\)\) return;/);
});

test("public heads: manifest + theme-color + share image", () => {
  for (const f of PUBLIC) {
    const h = read(f);
    assert.match(h, /rel="manifest" href="[^"]*manifest\.webmanifest"/, f);
    assert.match(h, /name="theme-color" content="#5c1f2e"/, f);
    assert.match(h, /property="og:image" content="https:\/\/sallymtech\.github\.io\/Sally-Music-Classes\/assets\/og-preview-20261231-1427.png"/, f);
    assert.match(h, /name="twitter:image" content="https:\/\/sallymtech\.github\.io\/Sally-Music-Classes\/assets\/og-preview-20261231-1427.png"/, f);
    assert.match(h, /property="og:image:secure_url" content="https:\/\/sallymtech\.github\.io\/Sally-Music-Classes\/assets\/og-preview-20261231-1427.png"/, f);
    assert.match(h, /property="og:image:type" content="image\/png"/, f);
    assert.match(h, /property="og:image:width" content="1200"/, f);
    assert.match(h, /property="og:image:height" content="630"/, f);
    assert.match(h, /property="og:image:alt" content="Sally Music Classes/, f);
    assert.match(h, /name="twitter:image:alt" content="Sally Music Classes/, f);
    assert.doesNotMatch(h, /og:image" content="[^"]+\.svg"/, f);
  }
});

test("share card: burgundy logo PNG for iOS/Instagram, no deleted phrases", () => {
  const og = readFileSync(new URL("../assets/og-preview-20261231-1427.png", import.meta.url));
  assert.deepEqual([...og.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(og.readUInt32BE(16), 1200);
  assert.equal(og.readUInt32BE(20), 630);
  const deleted = ["بيت " + "الموسيقى", "الموسيقى تُعلَّم " + "بابتسامة", "بالقلب " + "أولًا"];
  for (const phrase of deleted) {
    assert.ok(!og.includes(Buffer.from(phrase)), "og-preview-20261231-1427.png clean");
    assert.ok(!read("js/site.js").includes(phrase), "site.js clean");
    assert.ok(!read("manifest.webmanifest").includes(phrase), "manifest clean");
  }
});
