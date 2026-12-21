import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const css = readFileSync(new URL('../css/styles.css', import.meta.url), 'utf8');
const pages = readdirSync(new URL('../', import.meta.url)).filter(f => f.endsWith('.html'));

test('every page loads the trilingual classic font set', () => {
  assert.ok(pages.length >= 9);
  for (const page of pages) {
    const html = readFileSync(new URL('../' + page, import.meta.url), 'utf8');
    for (const family of ['Amiri', 'Cinzel', 'Cormorant+Garamond', 'Frank+Ruhl+Libre',
      'Heebo', 'Lora', 'Noto+Naskh+Arabic']) {
      assert.ok(html.includes('family=' + family), `${page} missing ${family}`);
    }
    assert.ok(html.includes('display=swap'), `${page} missing font-display swap`);
    assert.ok(html.includes('fonts.gstatic.com'), `${page} missing gstatic preconnect`);
  }
});

test('font stacks are classic and readable per language', () => {
  assert.match(css, /--font-body:"Lora","Noto Naskh Arabic","Heebo"/);
  assert.match(css, /--font-display:"Cormorant Garamond","Amiri","Frank Ruhl Libre"/);
  assert.match(css, /html\[lang="ar"\] body\{font-size:1\.09rem;line-height:1\.92\}/);
  assert.match(css, /html\[lang="he"\] h1/);
  assert.match(css, /"Frank Ruhl Libre","Cormorant Garamond"/);
});

test('no letter-spacing disconnects Arabic or Hebrew eyebrows', () => {
  assert.match(css, /html\[lang="ar"\] \.eyebrow,html\[lang="he"\] \.eyebrow\{\s*letter-spacing:0;text-transform:none/);
});
