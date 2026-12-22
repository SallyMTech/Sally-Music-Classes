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

test("admin login is not linked from the public homepage", () => {
  const index = readFileSync(join(root, "index.html"), "utf8");
  assert.doesNotMatch(index, /href="admin\.html"/);
  const admin = readFileSync(join(root, "admin.html"), "utf8");
  assert.match(admin, /noindex,nofollow/);
});
