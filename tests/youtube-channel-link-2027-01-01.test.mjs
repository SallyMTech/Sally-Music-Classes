import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pages = ['index.html','arabic-music.html','bagrut.html','classical-music.html','games.html','harmony.html','knowledge.html','piano-education.html','privacy.html','shop.html'];
for (const page of pages) {
  test(`${page} links the Sally Music Classes YouTube channel in the footer`, () => {
    const html = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
    assert.equal((html.match(/https:\/\/www\.youtube\.com\/@SallyMusicClasses/g) || []).length, 1);
    assert.ok(html.includes('data-ar="قناة يوتيوب (YouTube) Sally Music Classes"'));
    assert.ok(html.includes('data-en="YouTube Sally Music Classes"'));
    assert.ok(html.includes('data-he="ערוץ יוטיוב (YouTube) Sally Music Classes"'));
    assert.ok(html.indexOf('youtube.com/@SallyMusicClasses') < html.lastIndexOf('© 2027 Sally Gharzuzi — Sally Music Classes. All rights reserved.'));
  });
}
