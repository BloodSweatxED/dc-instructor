import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { APPROVED } from '../src/injury/approved.js';
import { catalog, findPictures } from '../src/injury/catalog.js';
import { spokenLines } from '../src/injury/content.js';
import { TOPICS, startOptions } from '../src/injury/topics/index.js';

const byId = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));
const said = (id, options, lang = 'en') => byId[id].buildSteps({ ...startOptions(byId[id]), side: 'left', ...options }, lang).flatMap(spokenLines);
const modelFile = (region) => new URL(`../public/models/body-${region}.glb`, import.meta.url);

// The part names stored in a model file.
function partsOf(region) {
  const file = readFileSync(modelFile(region));
  return new Set(JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))).nodes.map(({ name }) => name).filter(Boolean));
}

test('each topic has its model, its sources, a warning screen, and a check', () => {
  assert.equal(new Set(TOPICS.map(({ id }) => id)).size, TOPICS.length);
  for (const { id, region, sources, everyOption, buildSteps } of TOPICS) {
    assert.ok(region === 'skin' || existsSync(modelFile(region)), id);
    assert.ok(sources.length && sources.every((s) => s.startsWith('https://')), id);
    for (const o of everyOption) {
      const steps = buildSteps(o, 'en');
      assert.ok(steps.some((s) => s.id === 'return' && s.items.length >= 2), `${id}: warning signs`);
      assert.equal(steps.at(-1).id, 'check', id);
    }
  }
});

test('every part a topic shows or turns red is in its model', () => {
  for (const { id, region, picture, everyOption, buildSteps } of TOPICS.filter((topic) => topic.region !== 'skin')) {
    const model = partsOf(region);
    for (const o of everyOption) {
      const { base, tubes = {}, local = [], crack = [], move, fixed = [], wavy = [], narrow = [], pale = [], views = {} } = picture(o);
      const looks = buildSteps(o, 'en').flatMap((s) => [s.look, s.found?.look, ...(s.effects || [])]).filter(Boolean);
      const named = [base, ...looks.flatMap(({ alpha, hurt, swell }) => [alpha, hurt, swell])].flatMap((x) => Object.keys(x || {}));
      for (const part of [...named, ...local, ...crack.map((c) => c.part), ...(move?.parts || []), ...fixed, ...wavy, ...narrow, ...pale]) assert.ok(model.has(part) || part in tubes, `${id}: ${part}`);
      for (const look of looks) {
        assert.ok(!look.view || ['whole', 'close', ...Object.keys(views)].includes(look.view), `${id}: view ${look.view}`);
        for (const part of Object.keys(look.hurt || {})) assert.ok({ ...base, ...look.alpha }[part] > 0, `${id}: ${part} is red but hidden`);
      }
    }
  }
});

test('nothing is ruled out unless the clinician ticked it', () => {
  const noBreak = 'Your X-ray shows no broken bones.';
  for (const id of ['ankle_outer', 'shoulder_strain', 'knee_sprain']) {
    assert.ok(said(id, { clear: true }).includes(noBreak), id);
    assert.ok(!said(id, {}).includes(noBreak), id);
  }
  const heart = 'We did not see signs of a heart attack today.';
  assert.ok(said('chest_pain', { tests: ['ecg', 'trop'] }).includes(heart));
  for (const tests of [[], ['ecg'], ['trop'], ['xray', 'blood', 'ct', 'ecg']]) assert.ok(!said('chest_pain', { tests }).includes(heart), tests.join());
  for (const id of ['chest_pain', 'belly_pain', 'headache']) {
    assert.ok(!said(id, {}).some((s) => / looked OK$/.test(s)), `${id}: no tests by default`);
    assert.ok(said(id, { tests: ['blood'] }).includes('Tests can miss things early. Come back if you feel worse.'), id);
  }
  assert.ok(said('leg_clot', { clot: false }).includes('Your leg is swollen. We did not see a blood clot today.'));
  assert.ok(!said('leg_clot', { clot: false }).some((s) => /blood thinner/i.test(s)));
});

test('treatment lines match what was chosen', () => {
  const antibiotic = /take your antibiotic/i;
  const takes = (id, options) => said(id, options).some((s) => antibiotic.test(s));
  assert.ok(!takes('sore_throat', { germ: 'virus' }));
  assert.ok(takes('sore_throat', { germ: 'strep' }));
  assert.ok(!takes('ear_infection', { plan: 'none' }));
  assert.ok(!takes('abscess', { antibiotic: false }));
  assert.ok(!takes('diverticulitis', { antibiotic: false }));
  assert.ok(!said('abscess', { drained: false, packing: true }).some((s) => /small cut|gauze/.test(s)));
  assert.ok(!said('stitches', { closeWith: 'glue', days: '7' }).some((s) => /take them out/.test(s)));
  assert.ok(said('stitches', { closeWith: 'staples', days: '10' }).includes('Come back in 10 days so we can take them out'));
});

test('a choice that changes the message has no default', () => {
  for (const topic of TOPICS.filter(({ side }) => side)) assert.equal(startOptions(topic).side, null, topic.id);
  assert.equal(startOptions(byId.hernia).where, null);
  assert.equal(startOptions(byId.stitches).days, null);
});

test('a typed problem finds its picture', () => {
  const all = catalog(true);
  const expected = {
    chest_pain: ['chest pain', 'atypical chest pain', 'GERD'], belly_pain: ['abdominal pain', 'belly pain', 'RLQ pain'], headache: ['migraine', 'Headache'],
    cold_flu: ['URI', 'viral upper respiratory infection', 'influenza', 'COVID-19', 'cough'], stomach_bug: ['gastroenteritis', 'nausea and vomiting', 'N/V/D', 'vomiting and diarrhea'],
    asthma: ['asthma exacerbation'], dizzy: ['vertigo', 'syncope', 'dizziness'], sore_throat: ['sore throat', 'pharyngitis', 'strep'], ear_infection: ['otitis media', 'ear infection', 'ear pain'],
    uti: ['UTI', 'dysuria', 'pyelonephritis', 'cystitis'], rash: ['hives', 'rash', 'allergic reaction'], leg_clot: ['DVT', 'leg swelling'], high_bp: ['hypertension', 'high blood pressure', 'HTN'],
    ankle_outer: ['ankle sprain', 'twisted ankle'], broken_ankle: ['ankle fracture', 'broken ankle', 'distal fibula fracture'], broken_foot: ['metatarsal fracture', 'broken toe'], broken_wrist: ['wrist fracture', 'distal radius fracture', 'broken wrist'],
    broken_finger: ['finger fracture', 'broken thumb'], broken_collarbone: ['clavicle fracture', 'broken collarbone'], shoulder_strain: ['rotator cuff', 'shoulder pain'], shoulder_dislocation: ['shoulder dislocation', 'dislocated shoulder'],
    knee_sprain: ['knee sprain', 'knee pain'], back_strain: ['low back pain', 'back pain', 'lumbar strain'], sciatica: ['sciatica', 'herniated disc'], neck_strain: ['neck pain', 'whiplash', 'cervical strain'], rib_injury: ['rib fracture', 'broken rib'],
    gallstones: ['gallstones', 'cholelithiasis', 'biliary colic'], diverticulitis: ['diverticulitis'], constipation: ['constipation'], hernia: ['inguinal hernia'], abscess: ['abscess', 'boil', 'I&D'],
    stitches: ['laceration', 'laceration repair', 'stitches'], appendicitis: ['appendicitis'], stone: ['kidney stone', 'renal colic', 'nephrolithiasis'], pregnancy: ['pregnancy of unknown location'],
  };
  assert.deepEqual(Object.keys(expected).sort(), all.map(({ id }) => id).filter((id) => id !== 'ankle').sort());
  const missed = [];
  for (const [id, texts] of Object.entries(expected)) {
    for (const text of texts) {
      const found = findPictures(text, all).map((e) => e.id);
      if (!found.includes(id) || found.length > 3) missed.push(`${text}: wanted ${id}, got ${found.join() || 'nothing'}`);
    }
  }
  assert.deepEqual(missed, []);
  assert.deepEqual(findPictures('ankle sprain, no fracture', all).map((e) => e.id).filter((id) => id.startsWith('broken')), []);
  // Close, but the words would be wrong for them.
  for (const text of ['cellulitis', 'knee fracture', 'hiatal hernia', 'herniated', 'shingles', 'bell palsy', 'nosebleed', '', '  ']) assert.deepEqual(findPictures(text, all), [], text);
});

test('only approved pictures reach patients', () => {
  const ids = catalog(true).map(({ id }) => id);
  for (const id of APPROVED) assert.ok(ids.includes(id), id);
  assert.deepEqual(catalog(false).map(({ id }) => id).sort(), [...APPROVED].sort());
  assert.ok(catalog(true).filter(({ draft }) => !draft).every(({ id }) => APPROVED.includes(id)));
});
