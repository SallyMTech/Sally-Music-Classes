import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
const html=fs.readFileSync("harmony.html","utf8"),css=fs.readFileSync("css/styles.css","utf8");
test("39 section examples name composer and piece, professional explanation, no original-example wording",()=>{
 const blocks=[...html.matchAll(/<div class="classical-example section-game-added" data-example-source="([^"]+)">([\s\S]*?)<\/div>/g)];
 assert.equal(blocks.length,39);
 for(const [,source,body] of blocks){assert.match(source,/—/);assert.match(body,/data-notation-play=/);assert.match(body,/class="pd-source">[^<]*—/);
  for(const l of ["ar","en","he"]){const m=body.match(new RegExp(`data-${l}="([^"]{180,})"`));assert.ok(m&&m[1].length>180,l)}}
 assert.doesNotMatch(html,/مثال أصلي|original example|Original classical/i);
});
test("map circle fixed at bottom corner opposite music, map image only",()=>{
 assert.match(css,/\.harmony-map-btn\{position:fixed;top:auto;transform:none;[\s\S]*bottom:calc\(\.85rem \+ env\(safe-area-inset-bottom/);
 assert.match(html,/class="harmony-map-btn"[^>]*aria-label="[^"]+"[^>]*><span aria-hidden="true">🗺️<\/span><\/button>/);
});
