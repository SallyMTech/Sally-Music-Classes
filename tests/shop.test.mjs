import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('shop: concept catalog, exact logo, monochrome, all out of stock, no sales',()=>{
 const s=read('shop.html');
 for(const ok of ['T-shirt','Winter hoodie','Sweatshirt','Music manuscript notebook','Reusable water bottle','Out of stock','غير متوفر','אזל מהמלאי','white, black, gray','gov.il/he/pages/returns','concept mockups'])assert.ok(s.includes(ok),ok);
 assert.equal((s.match(/logo-img shop-logo/g)||[]).length,5);
 assert.equal((s.match(/button type="button" disabled/g)||[]).length,5);
 for(const bad of ['₪','checkout','Add to cart','burgundy merchandise'])assert.ok(!s.toLowerCase().includes(bad.toLowerCase()),bad);
 assert.ok(read('css/styles.css').includes('grayscale(1)'));
 for(const p of ['index.html','games.html','privacy.html','shop.html'])assert.ok(read(p).includes('href="shop.html"'),p);
});
test('copyright year 2027 only in visible footers',()=>{
 for(const p of ['index.html','shop.html','privacy.html','games.html']){assert.ok(!read(p).includes('© 2026'),p);assert.ok(read(p).includes('© 2027'),p)}
});
