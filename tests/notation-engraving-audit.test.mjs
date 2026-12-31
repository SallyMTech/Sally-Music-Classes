import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
const js = fs.readFileSync(new URL('../js/harmony.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../harmony.html', import.meta.url), 'utf8');
const snippet = (from, to) => js.slice(js.indexOf(from), js.indexOf(to));
const api = runInNewContext(snippet('  function columnDurations(', '  function scheduleGroups(') +
  snippet('  var SHARP_SPELL', '  function highlightColumn(') +
  '\n({columnDurations, tieCommonTone, spellNote, parseSpell, notationSVG});', {lang: () => 'en'});
const values = (n, meter, pickup = 0) => {
  const plan = api.columnDurations(n, meter, pickup);
  return Array.from(plan.durs, v => v * plan.quarterPerBeat);
};
const count = (svg, pattern) => (svg.match(pattern) || []).length;

test('denominators and compound beat grouping produce correct written durations', () => {
  assert.deepEqual(values(4, '2/2'), [2,2,2,2]);
  assert.deepEqual(values(4, '12/8'), [1.5,1.5,1.5,1.5]);
  assert.deepEqual(values(5, '12/8'), [1.5,1.5,1.5,1.5,6]);
  assert.deepEqual(values(5, '3/8'), [.5,.5,.5,.5,1]);
  assert.deepEqual(values(4, '3/2'), [2,2,2,6]);
  assert.deepEqual(values(3, '4/4'), [1,1,2]);
  const cut = api.notationSVG([[60],[62],[64],[65]], {}, '', '2/2');
  assert.equal(count(cut, /notation-note-open/g), 4);
  const compound = api.notationSVG([[60],[62],[64],[65]], {}, '', '12/8');
  assert.equal(count(compound, /notation-dot/g),4);
  assert.equal(count(compound, /notation-note-open/g),0);
  const eighths = api.notationSVG([[60],[62],[64],[65],[67]], {}, '', '3/8');
  assert.equal(count(eighths, /notation-flag/g),4);
});
test('signature-aware spelling, explicit chromatic override and natural', () => {
  assert.equal(api.spellNote(70, {}, 0, ['Bb']).letter,'B');
  assert.equal(api.spellNote(70, {}, 0, ['Bb']).acc,'♭');
  assert.equal(api.spellNote(70, {70:'A#'}, 0, ['Bb']).letter,'A');
  assert.equal(api.spellNote(71, {71:'Bn'}, 0, ['Bb']).acc,'');
  assert.equal(api.spellNote(60, {}, 0, ['B#']).octave,3);
  const svg = api.notationSVG([[71],[71]], {71:'Bn'}, 'Bb', '2/4');
  assert.equal(count(svg, />♮<\/text>/g),1);
});
test('accidental on one staff cannot cancel an accidental in another', () => {
  const svg = api.notationSVG([[71,66,59,48],[71,67,66,48]], {}, '', '2/4');
  // F#4 is first in treble, then in bass; each staff requires its own sharp.
  assert.equal(count(svg, />♯<\/text>/g),2);
});
test('same written pitch tied over a barline needs no repeated accidental', () => {
  const svg = api.notationSVG([[60,48],[61,48],[61,50],[62,50]], {}, '', '2/4');
  assert.equal(count(svg, />♯<\/text>/g),1);
});
test('all existing listening buttons use representable written note values and preserve pitches', () => {
  const buttons = [...html.matchAll(/<button[^>]*data-(?:notation-)?play="([^"]*)"[^>]*>/g)];
  assert.ok(buttons.length >= 300);
  for (const [tag,raw] of buttons) {
    const time = tag.match(/data-time="([^"]+)"/)?.[1];
    const key = tag.match(/data-key="([^"]+)"/)?.[1] || '';
    const change = tag.match(/data-key-change="([^"]+)"/)?.[1];
    const pickup = Number(tag.match(/data-pickup="([^"]+)"/)?.[1] || 0);
    const overrides = api.parseSpell(tag.match(/data-spell="([^"]+)"/)?.[1] || '');
    const groups = raw.split(';').map(g => g.split(',').map(Number));
    const plan = api.columnDurations(groups.length,time,pickup);
    const durations = Array.from(plan.durs, d => d*plan.quarterPerBeat);
    for (const duration of durations) assert.ok([.5,.75,1,1.5,2,3,4,6].includes(duration), time+' '+duration);
    const pcs = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    for (let i=0;i<groups.length;i++) for (const midi of groups[i]) {
      const signs = change && i>=Number(change.split(':')[0]) ? change.split(':')[1] : key;
      const n = api.spellNote(midi,overrides,i,(signs||'').split(',').filter(Boolean));
      assert.equal((n.octave+1)*12+pcs[n.letter]+(n.acc==='♭'?-1:n.acc==='♯'?1:0),midi);
    }
  }
});


test('repeated melody notes and complete chords are rearticulated; common tones and explicit respellings stay tied', () => {
  assert.equal(api.tieCommonTone([[60],[60]],1,0,{}),false);
  assert.equal(api.tieCommonTone([[60,64],[60,64]],1,0,{}),false);
  assert.equal(api.tieCommonTone([[60,64],[60,65]],1,0,{}),true);
  assert.equal(api.tieCommonTone([[61,65],[61,65]],1,0,{spell:{"0:61":"C#","1:61":"Db"}}),true);
  const repeated = api.notationSVG([[60],[60],[60],[64]], {}, '', '2/4');
  assert.equal(count(repeated, /<path d="M/g),0);
  const sustained = api.notationSVG([[60,64],[60,65]], {}, '', '2/4');
  assert.equal(count(sustained, /<path d="M/g),1);
  // A newly attacked altered pitch across a barline requires another sign.
  const repeatedSharp = api.notationSVG([[60],[61],[61],[62]], {}, '', '2/4');
  assert.equal(count(repeatedSharp, />♯<\/text>/g),2);
  assert.match(js,/tieCommonTone\(groups, i, v, opts\)/);
  assert.match(js,/tieCommonTone\(groups, i \+ hold, v, opts\)/);
});
test('slow and normal buttons share one figure only when notation inputs match', () => {
  const same = runInNewContext(snippet('  function sameNotation(', '  document.querySelectorAll("[data-play]') + '\nsameNotation;');
  const attr = values => ({ getAttribute: key => values[key] ?? null });
  const a = attr({'data-notation-play':'60;62','data-time':'2/4','data-key':'Bb'});
  assert.ok(same(a,attr({'data-notation-play':'60;62','data-time':'2/4','data-key':'Bb','data-notation-slow':'1'})));
  assert.ok(!same(a,attr({'data-notation-play':'60;62','data-time':'3/4','data-key':'Bb'})));
  assert.match(js,/slowButtons\.forEach/);
  assert.match(js,/wrap\.append\(document\.createTextNode\(" "\), slow\)/);
  assert.match(js,/playGroups\(current\.notes, e\.currentTarget,\s*\{ time: current\.time/);
});

test('all 30 sourced normal/slow pairs have identical engraving inputs', () => {
  const same = runInNewContext(snippet('  function sameNotation(', '  document.querySelectorAll("[data-play]') + '\nsameNotation;');
  const blocks = [...html.matchAll(/<div class="pd-example[^"]*"[^>]*>[\s\S]*?<\/div>/g)];
  assert.equal(blocks.length,30);
  for (const [block] of blocks) {
    const tags = [...block.matchAll(/<button[^>]*data-notation-play="[^"]+"[^>]*>/g)].map(m => m[0]);
    assert.equal(tags.length,2);
    const normal = tags.find(s => !s.includes('data-notation-slow'));
    const slow = tags.find(s => s.includes('data-notation-slow'));
    assert.ok(normal && slow);
    const fake = tag => ({getAttribute:key => tag.match(new RegExp(key+'="([^"]*)"'))?.[1] ?? null});
    assert.ok(same(fake(normal),fake(slow)), 'normal and slow must share one identical score');
  }
});
