import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
function files(dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, out);
    else if (!p.endsWith(".b64")) out.push(p);
  }
  return out;
}
const all = files().map((p) => [p.slice(root.length), readFileSync(p, "utf8")]);

test("no secrets or private payment links in public repo", () => {
  const banned = [
    /bitpay\.co\.il\/app\/me\//i,
    /BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/,
    /gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}/,
    /AKIA[0-9A-Z]{16}/,
    /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
    /(password|secret|api[_-]?key|access[_-]?token)\s*[:=]\s*["'][^"']{4,}["']/i,
    /gsally1998/i,
    /054[- ]?200[- ]?4416/,
    /עוסק מספר [0-9]/,
  ];
  for (const [path, text] of all) {
    if (path === "tests/security.test.mjs") continue;
    for (const re of banned) assert.doesNotMatch(text, re, `${path} matches ${re}`);
  }
});

test("discreet admin entry at footer bottom (Sally 2026-12-22)", () => {
  for (const page of ["index.html","arabic-music.html","classical-music.html","knowledge.html","bagrut.html","harmony.html","piano-education.html","games.html","privacy.html","404.html"]) {
    const html = readFileSync(join(root, page), "utf8");
    assert.match(html, /class="admin-entry" href="(?:\/Sally-Music-Classes\/)?admin\.html" rel="nofollow"/, page);
    assert.ok(html.indexOf('class="admin-entry"') > html.indexOf("<footer"), page+" in footer");
    assert.ok(html.indexOf('class="admin-entry"') < html.indexOf("All rights reserved."), page+" above rights line");
  }
  const index = readFileSync(join(root, "index.html"), "utf8");
  const admin = readFileSync(join(root, "admin.html"), "utf8");
  assert.match(admin, /noindex,nofollow/);
});

test("no technical jargon in visible site/admin copy (Sally 2026-12-22)", () => {
  const pages=["index.html","arabic-music.html","classical-music.html","knowledge.html","bagrut.html","harmony.html","piano-education.html","games.html","privacy.html","404.html","admin.html"];
  const banned=/Supabase Auth|RLS|SETUP\.md|قاعدة البيانات|מסד הנתונים|private database|central registration|التسجيل المركزي|הרשמה המרכזית|jsDelivr|privacy-v2|hashed IP|عنوان IP|כתובת IP|permission denied/i;
  for(const page of pages) assert.doesNotMatch(readFileSync(join(root,page),"utf8"),banned,page);
  const adminJs=readFileSync(join(root,"js/admin.js"),"utf8");
  assert.doesNotMatch(adminJs,/esc\(error\.message\)|alert\(error\.message\)|terms_version|terms_sha256|signature_sha256|JSON\.stringify\(row\.agreement_fields/);
});

test("security release gate (Issue #6, 2026-12-23): shop display-only, publishable key only, no maps/env, local scripts", () => {
  const shop = readFileSync(join(root, "shop.html"), "utf8");
  assert.doesNotMatch(shop, /checkout|stripe|paypal|₪|\$\s?\d/i, "shop must not sell");
  assert.ok((shop.match(/disabled/g) || []).length >= 5, "all shop buttons disabled");
  const config = readFileSync(join(root, "js/config.js"), "utf8");
  assert.match(config, /sb_publishable_/, "only publishable key in public config");
  assert.doesNotMatch(config, /service_role|sb_secret_/, "no service/secret key in public config");
  for (const [path, text] of all) {
    assert.doesNotMatch(path, /\.map$|(^|\/)\.env/, `sensitive file ${path}`);
    if (path.endsWith(".html")) {
      assert.doesNotMatch(text, /<script[^>]+src="https:\/\//, `${path} third-party script`);
      assert.doesNotMatch(text, /sourceMappingURL/, path);
    }
  }
  const migrations = all.filter(([p]) => p.startsWith("supabase/migrations/")).map(([, t]) => t).join("\n");
  assert.ok((migrations.match(/enable row level security/gi) || []).length >= 10, "RLS enabled across tables");
  assert.match(migrations, /not_approved/, "server-side approval gate before payment");
});
