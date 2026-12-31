import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const admin=read("admin.html"),js=read("js/admin.js"),index=read("index.html");

test("admin has a set-password form for invite/recovery links",()=>{
 assert.match(admin,/id="setPasswordCard"/);
 assert.match(admin,/id="setPasswordForm"/);
 assert.match(admin,/id="newPassword"[^>]*autocomplete="new-password"/);
 assert.match(admin,/id="confirmPassword"[^>]*autocomplete="new-password"/);
});

test("admin captures recovery/invite hash before Supabase consumes it",()=>{
 const capture=js.indexOf("authLinkType"),client=js.indexOf("import(\"./supabase-client.js\")");
 assert.ok(capture>-1&&client>-1&&capture<client);
 assert.match(js,/\["recovery","invite"\]\.includes\(authLinkType\)/);
 assert.match(js,/PASSWORD_RECOVERY/);
});

test("password is set via Supabase updateUser, dashboard gated until then",()=>{
 assert.match(js,/sb\.auth\.updateUser\(\{password:pw\}\)/);
 assert.match(js,/if\(!authLinkMode\)show\(\);/);
 assert.match(js,/history\.replaceState\(null,"",location\.pathname\)/);
});

test("homepage forwards recovery/invite hashes to admin.html",()=>{
 const fwd=index.indexOf('location.replace("admin.html"+location.hash)')>-1
   ?index.indexOf('location.replace("admin.html"+location.hash)')
   :index.indexOf('location.replace("admin.html"+h)');
 const booking=index.indexOf("js/booking.js");
 assert.ok(fwd>-1&&booking>-1&&fwd<booking);
 assert.match(index,/type=\(recovery\|invite\)/);
});
