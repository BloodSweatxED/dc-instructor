import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readReport } from '../src/injury/ankle-report.js';

const bones = (s) => readReport(`Right ankle. ${s}`).bones;
const types = (s) => readReport(`Right ankle. ${s}`).alerts.map((a) => a.type);

test('reads a typical negative report', () => {
  const r = readReport(`EXAM: XR ANKLE RIGHT 3 VIEWS
INDICATION: Eversion injury, rule out fracture.
FINDINGS: No acute fracture or dislocation. The ankle mortise is intact. Soft tissue swelling over the medial malleolus.
IMPRESSION: No acute osseous abnormality. Medial soft tissue swelling.`);
  assert.deepEqual(r, { side: 'right', bones: 'clear', swelling: 'inner', alerts: [] });
});

test('bones are clear only when every fracture mention is ruled out', () => {
  for (const s of [
    'No fracture.', 'No acute fracture, dislocation, or effusion.', 'No evidence of fracture or avulsion.',
    'Negative for fracture.', 'Without fracture.', 'Fracture is not seen.', 'There is no acute displacement or fracture.',
  ]) assert.equal(bones(s), 'clear', s);
});

test('anything short of that needs a check', () => {
  for (const s of [
    'Nondisplaced fracture of the distal fibula.', 'Small avulsion off the medial malleolus.',
    'No dislocation. Fibular fracture.', 'No dislocation but there is a fracture.', 'No dislocation with fracture of the fibula.',
    'No tibial fracture, fibular fracture present.', 'No displaced fracture.', 'No definite fracture.', 'No new fracture.',
    'No other fracture.', 'No change in the fracture.', 'Occult fracture cannot be excluded.', 'Fracture is not excluded.',
    'A nondisplaced fracture cannot be entirely excluded.', 'No acute fracture. Old healed fracture of the fibula.',
    'Osteochondral lesion of the talar dome.', 'Weber B fx.', 'No swelling. Cortical irregularity of the malleolus.',
  ]) { assert.equal(bones(s), 'check', s); assert.ok(types(s).includes('bone'), s); }
});

test('a finding on its own line is not covered by the "no" above it', () => {
  assert.equal(bones('No dislocation\nFibular fracture'), 'check');
  assert.equal(bones('- No joint effusion\n- nondisplaced fracture of the medial malleolus'), 'check');
  assert.equal(bones('Fracture: None'), 'clear');
  assert.equal(bones('No acute fracture\nor dislocation'), 'clear');
});

test('no mention of a fracture is unknown, never clear', () => {
  assert.equal(bones('Soft tissue swelling.'), 'unknown');
  assert.equal(readReport('INDICATION: right ankle, no fracture suspected. FINDINGS: Swelling.').bones, 'unknown');
  assert.equal(readReport('  '), null);
});

test('flags an unstable joint, wrong body part, unclear side, and outer swelling', () => {
  assert.deepEqual(types('No fracture. Widening of the medial clear space.'), ['joint']);
  assert.deepEqual(types('No fracture. Talar shift is present.'), ['joint']);
  assert.deepEqual(types('No fracture. No widening of the mortise.'), []);
  assert.deepEqual(types('No fracture. Lateral soft tissue swelling.'), ['swelling']);
  assert.deepEqual(readReport('Right wrist. No fracture.').alerts.map((a) => a.type), ['region']);
  assert.deepEqual(types('Compared with the left. No fracture.'), ['side']);
});
