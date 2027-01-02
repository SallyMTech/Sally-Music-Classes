import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const pages=['index.html','games.html','harmony.html','knowledge.html','arabic-music.html','classical-music.html','piano-education.html','bagrut.html','privacy.html','admin.html','404.html'];
const scripts=['js/games.js','js/harmony.js','js/site.js','js/listen.js','js/booking.js','js/admin.js','js/practice-tools.js','js/background-music.js'];
test('Arabic copy is professional: no slang or harsh feedback labels',()=>{
  const all=[...pages,...scripts].map(read).join('\n');
  for(const bad of ['اكبسوا','بتقدروا','بيشرح الغلط','الحل الصح','بدون عقاب','شوفوا النوتة','شو نشوف','شو نسمع','كمّلوا من وين','عم نجهّز','مرة تانية','هاي الصفحة إلك','مش جاهزة','بيظهر زر Bit هون','زر Bit مش جاهز','لمين المعزوفة','ثلاثيات كبيرة وصغيرة','دو كبير','دو صغير'])
    assert.ok(!all.includes(bad),`slang/awkward Arabic must not return: ${bad}`);
  assert.ok(read('games.html').includes('ابدؤوا من الجزيرة الأولى. استمعوا إلى المثال الموسيقي، ثم تأمّلوا الخيارات واختاروا الإجابة.'));
  for(const f of ['js/games.js','js/harmony.js']){
    const s=read(f);
    assert.ok(s.includes('موضع الخطأ'),f+' mistake label');
    assert.ok(s.includes('الإجابة الصحيحة'),f+' correct label');
    assert.ok(s.includes('سبب الإجابة'),f+' why label');
  }
});
test('Arabic scale naming uses ماجور/مينور and shop stays plain',()=>{
  assert.ok(read('harmony.html').includes('دو ماجور'));
  assert.ok(read('shop.html').includes('المنتجات غير متوفرة حاليًا.'));
});
