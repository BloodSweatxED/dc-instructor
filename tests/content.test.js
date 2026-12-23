import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PICTURES, UI, allLines, clipName, spokenLines } from '../src/injury/content.js';

const spoken = (step) => spokenLines(step).map((s) => (/[.?!]$/.test(s) ? s : `${s}.`)).join(' ');

const syllables = (w) => Math.max(1, (w.toLowerCase().replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, '').match(/[aeiouy]+/g) || []).length);
function grade(text) { // Flesch-Kincaid
  const words = text.match(/[A-Za-z'-]+/g);
  const ends = text.match(/[.!?]/g).length;
  return 0.39 * (words.length / ends) + 11.8 * (words.reduce((n, w) => n + syllables(w), 0) / words.length) - 15.59;
}
const pictures = Object.entries(PICTURES);

test('English reads at or below 6th grade on every screen', () => {
  for (const [name, { buildSteps, everyOption }] of pictures) for (const o of everyOption) for (const s of buildSteps(o, 'en')) {
    const g = grade(spoken(s));
    assert.ok(g <= 6, `${name} ${s.id}: grade ${g.toFixed(1)}`);
  }
});

test('English and Spanish have the same screens and no missing words', () => {
  const keys = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
  assert.deepEqual(keys(UI.en), keys(UI.es));
  for (const [, { TEXT, buildSteps, everyOption }] of pictures) {
    assert.deepEqual(keys(TEXT.en), keys(TEXT.es));
    for (const o of everyOption) {
      const [en, es] = ['en', 'es'].map((lang) => buildSteps(o, lang));
      assert.deepEqual(en.map((s) => s.id), es.map((s) => s.id));
      for (const s of [...en, ...es]) assert.doesNotMatch(spoken(s) + JSON.stringify(s), /undefined/);
    }
  }
});

test('each screen has a picture for every line it lists', () => {
  const icons = readFileSync(new URL('../src/injury/icons.jsx', import.meta.url), 'utf8');
  for (const [, { buildSteps, everyOption }] of pictures) for (const o of everyOption) for (const s of buildSteps(o, 'en')) {
    for (const { icon } of s.items || s.choices || []) assert.match(icons, new RegExp(`^  ${icon}: <>`, 'm'), icon);
    if (s.signs) assert.equal(s.effects.length, s.items.length, s.id);
    if (s.quiz || s.choices) assert.ok(s.answers.yes && s.answers.no, s.id);
  }
});

test('stone words match the size, the place, and the swelling', () => {
  const { TEXT, buildSteps } = PICTURES.stone;
  const said = (o) => buildSteps({ side: 'left', where: 'uvj', size: null, backedUp: false, relax: false, ...o }, 'en').map(spoken).join(' ');
  const { chance, size } = TEXT.en;
  for (const [mm, odds] of [[2, 'small'], [5, 'small'], [5.5, 'medium'], [10, 'medium'], [10.5, 'large'], [30, 'large']]) {
    for (const k in chance) assert.equal(said({ size: mm }).includes(chance[k]), k === odds, `${mm} mm, ${k}`);
  }
  for (const line of [...Object.values(chance), ...Object.values(size)]) assert.ok(!said({}).includes(line), 'no size, no claim about size');
  assert.ok(said({ backedUp: true }).includes(TEXT.en.blocked));
  assert.ok(!said({}).includes(TEXT.en.blocked));
  assert.ok(!said({ where: 'kidney_lower' }).includes(TEXT.en.squeeze), 'a resting stone is not blamed for the pain');
  assert.doesNotMatch(said({}), /right (?:side|kidney)/, 'names only the hurt side');
  assert.ok(!said({}).includes(TEXT.en.relax));
  assert.ok(!said({ size: 14 }).includes(TEXT.en.out), 'a large stone is not promised to pass');
  assert.ok(!said({ where: 'bladder', backedUp: true, size: 14 }).includes(TEXT.en.blocked));
});

test('"no broken bones" appears only when the report rules a fracture out', () => {
  const { TEXT, buildSteps } = PICTURES.ankle;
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
