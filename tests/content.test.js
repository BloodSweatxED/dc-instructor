import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { TEXT, allLines, buildSteps, clipName, spokenLines } from '../src/injury/content.js';

const spoken = (step) => spokenLines(step).map((s) => (/[.?!]$/.test(s) ? s : `${s}.`)).join(' ');

const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, '').match(/[aeiouy]+/g) || []).length);
function grade(text) { // Flesch-Kincaid
  const words = text.match(/[A-Za-z'-]+/g);
  const ends = text.match(/[.!?]/g).length;
  return 0.39 * (words.length / ends) + 11.8 * (words.reduce((n, w) => n + syllables(w), 0) / words.length) - 15.59;
}
const options = [];
for (const severity of ['off', 'mild', 'moderate', 'severe']) for (const weight of ['asTolerated', 'none']) options.push({ side: 'right', severity, weight, bonesClear: true });

test('English reads at or below 6th grade on every screen', () => {
  for (const o of options) for (const s of buildSteps(o, 'en')) {
    const g = grade(spoken(s));
    assert.ok(g <= 6, `${s.id}: grade ${g.toFixed(1)}`);
  }
});

test('English and Spanish have the same screens and no missing words', () => {
  const keys = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
  assert.deepEqual(keys(TEXT.en), keys(TEXT.es));
  for (const o of options) for (const lang of ['en', 'es']) {
    for (const s of buildSteps(o, lang)) assert.doesNotMatch(spoken(s), /undefined/);
  }
});

test('"no broken bones" appears only when the report rules a fracture out', () => {
  for (const lang of ['en', 'es']) {
    const all = (bonesClear) => buildSteps({ side: 'left', severity: 'off', weight: 'none', bonesClear }, lang).map(spoken).join(' ');
    assert.ok(all(true).includes(TEXT[lang].clear));
    assert.ok(!all(false).includes(TEXT[lang].clear));
  }
});

test('every line has a recording, and no recording is left over', () => {
  const files = readdirSync(new URL('../public/voice/', import.meta.url)).filter((f) => f.endsWith('.mp3')).sort();
  const wanted = ['en', 'es'].flatMap((lang) => allLines(lang).map((s) => `${clipName(lang, s)}.mp3`)).sort();
  assert.deepEqual(files, wanted, 'The wording changed. Run scripts/record-voice.py.');
});
