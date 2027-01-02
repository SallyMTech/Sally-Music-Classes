import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('shop: concept catalog, exact logo, monochrome, all out of stock, no sales',()=>{
 const s=read('shop.html');
 for(const ok of ['T-shirt','Winter hoodie','Sweatshirt','Music manuscript notebook','Reusable water bottle','Unavailable','غير متوفر','אינו זמין','white, black, gray','المنتجات غير متوفرة حاليًا.','Products are currently unavailable.','המוצרים אינם זמינים כעת.'])assert.ok(s.includes(ok),ok);
 assert.equal((s.match(/class="shop-photo" data-b64-src="assets\/shop\//g)||[]).length,5);
 for(const img of ['tshirt','hoodie','sweatshirt','notebook','bottle'])assert.ok(fs.existsSync(new URL('../assets/shop/'+img+'.jpg.b64',import.meta.url)),img);
 assert.equal((s.match(/button type="button" disabled/g)||[]).length,5);
 for(const bad of ['gov.il','Shop information','معلومات عن المتجر','₪','checkout','Add to cart','burgundy merchandise','هاي صور واقعية لتصاميم تجريبية','These are realistic concept images','אלה תמונות הדמיה מציאותיות'])assert.ok(!s.toLowerCase().includes(bad.toLowerCase()),bad);
 assert.ok(read('css/styles.css').includes('.shop-photo'));
 for(const p of ['index.html','games.html','privacy.html','shop.html'])assert.ok(read(p).includes('href="shop.html"'),p);
});
test('copyright year 2027 only in visible footers',()=>{
 for(const p of ['index.html','shop.html','privacy.html','games.html']){assert.ok(!read(p).includes('© 2026'),p);assert.ok(read(p).includes('© 2027'),p)}
});
