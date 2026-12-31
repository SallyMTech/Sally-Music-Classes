import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { validateRegistration, validateWaitlist } from "../js/logic.mjs";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");

// --- Practice tools: run the real file against a small DOM stub ---------
function practiceHarness(lang = "ar") {
  const freqs = [], timers = [], listeners = {};
  let now = 0;
  const el = (value = "") => ({
    value, textContent: "", style: {}, attrs: {}, handlers: {},
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.handlers[ev] = fn; },
    click() { this.handlers.click(); },
    querySelector() { return this.option; },
    option: null,
  });
  const els = {
    "#ptBpm": el("72"), "#ptBpmOut": el(), "#ptMetroBtn": el(),
    "#ptBeat": el(), "#ptTapBtn": el(), "#ptTapStatus": el(),
    "#ptMeter": el("0"), "#ptBeatCount": el(), "#ptClock": el(),
    "#ptTimerBtn": el(), "#ptTimerReset": el(),
    "#ptBpmDown": el(), "#ptBpmUp": el(),
  };
  els["#ptMeter"].option = el();
  const root = {
    innerHTML: "",
    querySelector: (s) => els[s],
    querySelectorAll: () => [],
  };
  const sandbox = {
    document: {
      documentElement: { lang },
      getElementById: (id) => (id === "practiceTools" ? root : null),
      addEventListener: (ev, fn) => { listeners[ev] = fn; },
      dispatchEvent() {},
    },
    window: {
      AudioContext: class {
        constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; }
        resume() {}
        createOscillator() {
          const o = { frequency: { value: 0 }, connect() {},
            start() { freqs.push(o.frequency.value); }, stop() {} };
          return o;
        }
        createGain() {
          return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
            connect() {} };
        }
      },
    },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    performance: { now: () => now },
    setTimeout: (fn) => { timers.push(fn); return timers.length; },
    clearTimeout() {}, setInterval: () => 1, clearInterval() {},
  };
  vm.runInNewContext(read("js/practice-tools.js"), sandbox);
  return { els, root, freqs, timers, listeners,
    tapAt(t) { now = t; els["#ptTapBtn"].click(); },
    stepMetro() { const fn = timers.shift(); if (fn) fn(); } };
}

test("tap tempo: taps set BPM, clamped to the slider range, stale taps reset", () => {
  const h = practiceHarness("en");
  h.tapAt(0);
  assert.match(h.els["#ptTapStatus"].textContent, /Tap again/);
  h.tapAt(500); h.tapAt(1000); h.tapAt(1500); // 500ms apart = 120 BPM
  assert.equal(h.els["#ptBpm"].value, "120");
  assert.match(h.els["#ptTapStatus"].textContent, /120 BPM/);
  // Very fast taps clamp to 160; a >2s pause starts a fresh sequence.
  const fast = practiceHarness("en");
  fast.tapAt(0); fast.tapAt(100); fast.tapAt(200);
  assert.equal(fast.els["#ptBpm"].value, "160");
  fast.tapAt(5000);
  assert.match(fast.els["#ptTapStatus"].textContent, /Tap again/);
  assert.equal(fast.els["#ptBpm"].value, "160", "one fresh tap changes nothing");
});

test("meter/accent: first beat of the bar is accented, default is no accent", () => {
  const h = practiceHarness("en");
  h.els["#ptMetroBtn"].click(); // start, meter still 0 (existing behaviour)
  h.stepMetro(); h.stepMetro();
  assert.deepEqual(h.freqs, [1568, 1568, 1568], "no accent by default");
  h.els["#ptMetroBtn"].click(); // stop
  h.els["#ptMeter"].value = "4";
  h.els["#ptMeter"].handlers.change();
  h.freqs.length = 0;
  h.els["#ptMetroBtn"].click();
  for (let i = 0; i < 4; i++) h.stepMetro();
  assert.deepEqual(h.freqs, [2093, 1568, 1568, 1568, 2093], "4/4 accent on beat 1");
  assert.equal(h.els["#ptBeatCount"].textContent, "1 / 4");
  h.els["#ptMetroBtn"].click(); // stop clears the count
  assert.equal(h.els["#ptBeatCount"].textContent, "");
});

test("practice controls are JS-injected, trilingual, and Listen-excluded", () => {
  const src = read("js/practice-tools.js");
  const html = read("index.html");
  assert.ok(!html.includes("ptTapBtn") && !html.includes("ptMeter"),
    "no new static markup: Arabic narration text unchanged");
  assert.match(src, /class="continue-hub"/);
  assert.match(read("js/listen.js"), /continue-hub/,
    "listen.js skips .continue-hub dynamic controls");
  // Arabic/Hebrew musical terms carry English beside them.
  for (const s of ["انقروا مع النبضة (Tap Tempo)", "الوحدة الزمنية (Time Signature)",
      "بدون نبرة (No Accent)", "הקישו עם הפעמה (Tap Tempo)",
      "משקל (Time Signature)", "ללא הדגשה (No Accent)", "Tap tempo", "Time signature"])
    assert.ok(src.includes(s), s);
  for (const v of ['value="2">2/4', 'value="3">3/4', 'value="4">4/4', 'value="6">6/8'])
    assert.ok(src.includes(v), v);
  const he = practiceHarness("he");
  assert.match(he.els["#ptTapBtn"].textContent, /Tap Tempo/);
  assert.match(he.els["#ptMeter"].option.textContent, /No Accent/);
});

// --- Registration inline errors ------------------------------------------
function fieldErrors() {
  const src = read("js/booking.js");
  const block = src.slice(src.indexOf("const FIELD_ERRORS="),
    src.indexOf("let lastFieldErrors"));
  return new Function(block.replace("const FIELD_ERRORS=", "return ") + ";")();
}

test("every validation error code maps to a real field with trilingual plain wording", () => {
  const map = fieldErrors();
  const html = read("index.html");
  const codes = new Set([
    ...validateRegistration({ email: "not-an-email" }).errors,
    ...validateWaitlist({ email: "not-an-email" }).errors,
    ...validateRegistration({ studentIsMinor: true, signerRelationship: "self",
      agreementFields: { studentBirthDate: "2020-01-01", parentEmail: "bad",
        parentPhone2: "x" } }).errors,
  ]);
  codes.delete("termsVersion"); // internal version check, summary message covers it
  assert.ok(codes.size >= 25, "covered codes: " + codes.size);
  for (const code of codes) {
    assert.ok(map[code], "inline error for " + code);
    const [fieldId, ar, en, he] = map[code];
    assert.ok(html.includes(`id="${fieldId}"`), code + " -> real field " + fieldId);
    assert.match(ar, /[\u0621-\u064A]/, code + " Arabic wording");
    assert.match(en, /[A-Za-z]/, code + " English wording");
    assert.match(he, /[\u05D0-\u05EA]/, code + " Hebrew wording");
  }
});

test("inline errors: aria wiring, focus first field, clear on fix, dynamic only", () => {
  const src = read("js/booking.js");
  assert.match(src, /setAttribute\("aria-invalid","true"\)/);
  assert.match(src, /aria-describedby/);
  assert.match(src, /removeAttribute\("aria-invalid"\)/);
  assert.match(src, /compareDocumentPosition/, "focus the first field in page order");
  assert.match(src, /className="field-error continue-hub"/,
    "dynamic error text is Listen-excluded");
  assert.ok(!read("index.html").includes("field-error"),
    "no static error text added to the page");
  // Wired into step 1, the email/Instagram/share fallback, waitlist and submit.
  assert.ok((src.match(/showFieldErrors\(/g) || []).length >= 5);
  assert.match(src, /showFieldErrors\(stepErrors\)/);
  assert.match(src, /showFieldErrors\(v\.errors\)/);
  assert.match(src, /showFieldErrors\(wv\.errors\)/);
  // Fixing a field, choosing a slot, opening the agreement and drawing
  // the signature each clear their own message.
  assert.match(src, /\["input","change"\]/);
  assert.match(src, /clearFieldError\("slots"\)/);
  assert.match(src, /clearFieldError\("openAgreementBtn"\)/);
  assert.match(src, /clearFieldError\("signaturePad"\)/);
  // Language switch re-renders shown errors without stealing focus.
  assert.match(src, /showFieldErrors\(lastFieldErrors,\{focus:false\}\)/);
});

test("booking rules unchanged: gate, approval-before-Bit, drawn signature mandatory", () => {
  const src = read("js/booking.js");
  assert.match(src, /agreementStep"\)\.classList\.remove\("hidden"\)/);
  assert.match(src, /canShowBit\(st\)/);
  assert.match(src, /signatureStrokes\?pad\.toDataURL/);
  assert.match(read("js/logic.mjs"), /signatureStrokes\)>=1/);
  // No fabricated keyboard signature: typed text is never turned into
  // signature strokes/PNG on the pad.
  assert.match(src, /no keyboard "type your name" signature/);
  assert.doesNotMatch(src, /pad\.addEventListener\("keydown"/);
});
