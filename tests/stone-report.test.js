import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkReading, findEmergencies } from '../src/injury/stone-report.js';
import { guessKind } from '../src/injury/kinds.js';
import { URINARY_WORDS, redactPHI } from '../src/lib/phiRedact.js';

const REPORT = `CT ABDOMEN AND PELVIS WITHOUT CONTRAST
FINDINGS:
RIGHT KIDNEY: No hydronephrosis. 0.3 cm nonobstructing stone in the lower pole.
LEFT KIDNEY: Mild left hydronephrosis. There is a 5 x 4 mm obstructing stone at the
left ureterovesical junction.
Lungs: 6 mm nodule in the right lower lobe. No aneurysm.`;
const read = (r) => checkReading({ stones: [], swelling: [], others: [], ...r }, REPORT);
const left = { side: 'left', location: 'uvj', size_mm: 5, quote: '5 x 4 mm obstructing stone at the left ureterovesical junction' };

test('a finding backed by the report is kept, across line breaks and in cm', () => {
  const r = read({
    stones: [left, { side: 'right', location: 'kidney_lower', size_mm: 3, quote: 'RIGHT KIDNEY: No hydronephrosis. 0.3 cm nonobstructing stone in the lower pole' }],
    swelling: [{ side: 'left', level: 'mild', quote: 'Mild left hydronephrosis' }, { side: 'right', level: 'none', quote: 'RIGHT KIDNEY: No hydronephrosis' }],
  });
  assert.deepEqual(r.stones.map(({ quote, ...s }) => s), [
    { side: 'left', where: 'uvj', size: 5, backedUp: true },
    { side: 'right', where: 'kidney_lower', size: 3, backedUp: false },
  ]);
  assert.equal(r.dropped, 0);
});

test('anything the report does not back up is dropped or left blank', () => {
  assert.deepEqual(read({ stones: [{ ...left, quote: '9 mm stone in the left ureter' }] }), { stones: [], others: [], dropped: 1 });
  assert.equal(read({ stones: [{ ...left, size_mm: 8 }] }).stones[0].size, null);
  assert.equal(read({ stones: [{ ...left, side: 'right' }] }).stones[0].side, null);
  assert.equal(read({ stones: [{ ...left, side: 'left', quote: '5 x 4 mm obstructing stone' }] }).stones[0].side, null);
  assert.equal(read({ stones: [{ ...left, location: 'unclear' }] }).stones[0].where, null);
  assert.equal(read({ stones: [{ ...left, location: 'constructor' }] }).stones[0].where, null);
  assert.equal(read({ stones: [left] }).stones[0].backedUp, null);
  assert.equal(read({ stones: [left], swelling: [{ side: 'left', level: 'severe', quote: 'Severe left hydronephrosis' }] }).stones[0].backedUp, null);
  for (const bad of [null, {}, { stones: 'x' }, { stones: [null, 3, {}] }]) assert.deepEqual(checkReading(bad, REPORT).stones, []);
});

test('other findings are marked urgent or for later', () => {
  const r = read({ others: [{ finding: 'Lung nodule', urgency: 'follow_up', quote: '6 mm nodule in the right lower lobe' }, { finding: 'Leak', urgency: 'urgent', quote: 'made up words' }] });
  assert.deepEqual(r.others, [{ finding: 'Lung nodule', urgent: false, quote: '6 mm nodule in the right lower lobe' }]);
});

test('emergencies are caught on this device, without the AI', () => {
  for (const s of [
    '4.8 cm abdominal aortic aneurysm.', 'Findings of acute appendicitis.', 'Solitary left kidney.', 'Status post right nephrectomy.', 'Perinephric abscess.',
    'Bilateral hydronephrosis.', 'Bilateral obstructing ureteral stones.', 'No hydronephrosis\nFree air under the diaphragm', 'Forniceal rupture.', 'Gravid uterus.',
    'Superimposed infection cannot be excluded.', 'Emphysematous pyelitis.', 'Single functioning right kidney.', 'Absent left kidney.', 'Left renal transplant.',
    'No aneurysm. Pyelonephritis is suspected.', 'Bilateral ureteral calculi.', 'No abscess but findings of pyelonephritis.',
  ]) assert.equal(findEmergencies(s).length > 0, true, s);
  for (const s of ['No aneurysm.', 'No appendicitis, diverticulitis, or free air.', 'No evidence of abscess, urinoma, or infection.', 'No bowel obstruction or perforation.', 'No bilateral hydronephrosis.', '4 mm left ureteral stone. Mild left hydronephrosis.', 'INDICATION: Rule out appendicitis. FINDINGS: 3 mm stone.', REPORT])
    assert.deepEqual(findEmergencies(s), [], s);
});

test('the pasted report picks the pictures', () => {
  assert.equal(guessKind(REPORT), 'stone');
  assert.equal(guessKind('XR ankle right. No fracture of the fibula. Mortise intact.'), 'ankle');
  assert.equal(guessKind('Transvaginal ultrasound. Endometrium 9 mm. No intrauterine pregnancy. No adnexal mass.'), 'pregnancy');
  assert.equal(guessKind(''), null);
  assert.equal(guessKind('Chest X-ray. Clear lungs.'), null);
});

test('removing names keeps the side of the stone', () => {
  const { scrubbed } = redactPHI('Emma Stone, MRN 1234567. Left Ureter: 4 mm stone. Right Kidney normal. Read by John Right on 12/01/2026.', { keep: URINARY_WORDS });
  assert.match(scrubbed, /Left Ureter: 4 mm stone\. Right Kidney normal/);
  assert.doesNotMatch(scrubbed, /Emma|John|1234567|12\/01/);
  assert.doesNotMatch(redactPHI('Left Ureter').scrubbed, /Left Ureter/);
});
