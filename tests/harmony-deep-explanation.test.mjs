import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../harmony.html", import.meta.url), "utf8");
const lessons = ["intervals","triads","satb","voiceleading","cadences","figured","nonchord","sevenths","secondary","modulation","mixture","neapolitan","augmented-sixth","sequences","phrase","enharmonic","large-form","key-scales-modes","rhythm-meter","counterpoint","tonic-dominant-elaboration","submediant-areas","predominant-sevenths","inversion-techniques","figuration","leading-tone-sevenths","added-dissonance","other-chromatic","chromatic-large","keyboard-reduction"];

test("each numbered harmony lesson includes a substantive trilingual deeper explanation", () => {
  for (const id of lessons) {
    const article = html.match(new RegExp('<article[^>]*id="lesson-' + id + '"[\\s\\S]*?<\\/article>'))?.[0];
    assert.ok(article, id);
    const deep = article.match(/data-en="Go deeper: how to analyse"[^>]*>[^<]*<\/h4>\s*<p data-ar="([^"]+)" data-en="([^"]+)" data-he="([^"]+)"/);
    assert.ok(deep, id + " missing expansion");
    for (const explanation of deep.slice(1)) assert.ok(explanation.length > 150, id + " explanation too short");
    assert.ok(article.indexOf('data-en="Go deeper: how to analyse"') < article.indexOf('class="lesson-terms"'), id + " explanation must precede terms");
  }
});

test("phrase and large-form guidance distinguish tonal plan from thematic form", () => {
  assert.ok(html.includes("Chord succession alone does not distinguish a period from a sentence"));
  assert.ok(html.includes("Returning to the initial key after another key does not alone prove ternary form"));
  assert.ok(html.includes("a contrasting B section in G major, then returns to section A"));
});
