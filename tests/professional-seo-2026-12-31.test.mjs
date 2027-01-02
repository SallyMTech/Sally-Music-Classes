import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('homepage carries professional structured data and language alternates',()=>{
  const s=read('index.html');
  for(const lang of ['ar','en','he','x-default'])
    assert.ok(s.includes(`hreflang="${lang}"`),`hreflang ${lang}`);
  const m=s.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(m,'JSON-LD present');
  const data=JSON.parse(m[1]);
  const types=data['@graph'].map(x=>x['@type']);
  assert.deepEqual(types,['MusicSchool','WebSite','FAQPage']);
  const school=data['@graph'][0];
  assert.equal(school.name,'Sally Music Classes');
  assert.equal(school.founder.name,'Sally Gharzuzi');
  assert.ok(school.sameAs.some(u=>u.includes('instagram.com/sally_music_classes')));
  assert.ok(school.sameAs.some(u=>u.includes('linkedin.com/in/sally-gharzuzi')));
  assert.equal(data['@graph'][2].mainEntity.length,4);
  for(const q of data['@graph'][2].mainEntity)
    assert.ok(s.includes(q.name),`FAQ question visible on page: ${q.name}`);
});
test('every public footer has one consistent contact row; focus ring visible',()=>{
  const pages=['index.html','arabic-music.html','classical-music.html','piano-education.html','knowledge.html','harmony.html','bagrut.html','games.html','privacy.html','shop.html'];
  for(const f of pages){
    const s=read(f);
    assert.equal((s.match(/footer-contact/g)||[]).length,1,f+' one contact row');
    for(const link of ['instagram.com/sally_music_classes','mailto:sallyghcontact@gmail.com','linkedin.com/in/sally-gharzuzi-67b698233'])
      assert.ok(s.includes(link),`${f} missing ${link}`);
    assert.ok(s.indexOf('footer-contact')<s.lastIndexOf('© 2027 Sally Gharzuzi — Sally Music Classes. All rights reserved.'),f+' contact above final line');
  }
  assert.ok(!read('css/styles.css').includes('.page-hero :focus-visible'),'pale focus ring must not sit on cream page-hero');
  assert.equal((read('piano-education.html').match(/aria-current="page"/g)||[]).length,1,'one aria-current');
});
