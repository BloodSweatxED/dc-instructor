import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readReport } from '../src/injury/pregnancy-report.js';

const types = (s) => readReport(`Transvaginal ultrasound. Uterus is anteverted. ${s}`).alerts.map((a) => a.type);

test('a typical report with nothing seen yet needs no check', () => {
  assert.deepEqual(readReport(`EXAM: US OB TRANSVAGINAL
INDICATION: Positive pregnancy test. Rule out ectopic pregnancy. hCG 640.
FINDINGS:
Uterus: Anteverted, normal size. Endometrium measures 9 mm.
No intrauterine gestational sac, yolk sac, or fetal pole identified
Right ovary: 3.1 x 2.0 cm with a corpus luteum.
Left ovary: Normal.
No adnexal mass
Free fluid: None.
IMPRESSION: No intrauterine pregnancy identified. Pregnancy of unknown location. The differential includes early intrauterine pregnancy, failed pregnancy, and ectopic pregnancy.`),
  { womb: 'clear', outside: 'clear', fluid: 'clear', alerts: [] });
});

test('usual ways of saying nothing is seen', () => {
  for (const s of [
    'No definite intrauterine pregnancy.', 'No IUP.', 'No evidence of intrauterine pregnancy or ectopic pregnancy.', 'A gestational sac is not seen.',
    'No IUP is seen. Ectopic pregnancy cannot be excluded.', 'No IUP. Findings may represent early IUP, failed pregnancy, or ectopic pregnancy.',
    'No IUP. This may be too early to see an intrauterine pregnancy.', 'No gestational sac, adnexal mass, or free fluid.',
  ]) assert.deepEqual(types(s), [], s);
});

test('a pregnancy that may be in the womb is held', () => {
  for (const s of [
    'Single live intrauterine pregnancy.', 'Early intrauterine pregnancy at 5 weeks 3 days.', 'Gestational sac measuring 6 mm.', 'A yolk sac is present.',
    'Small intrauterine fluid collection, may represent an early gestational sac.', 'Probable early IUP.', 'Fetal cardiac activity 120 bpm.',
    'No fetal pole, but a yolk sac is seen.', 'No subchorionic hemorrhage\nGestational sac in the uterus',
  ]) assert.ok(types(s).includes('womb'), s);
});

test('a possible ectopic, mass, or fluid is held with its own words', () => {
  for (const s of [
    'No IUP. Right adnexal mass measuring 2 cm.', 'No IUP. Findings are suspicious for ectopic pregnancy.', 'No IUP. Echogenic ring in the left adnexa.',
    'No IUP. Complex extraovarian structure on the right.', 'No IUP with a right adnexal mass.', 'No IUP\nRight adnexal mass', 'No definite adnexal mass. No IUP.',
    'No IUP. Right tubal pregnancy.',
  ]) assert.ok(types(s).includes('outside'), s);
  for (const s of ['No IUP. Small free fluid.', 'No IUP. Moderate free pelvic fluid with echoes.', 'No IUP. Hemoperitoneum.', 'No IUP\nFree fluid: small']) assert.ok(types(s).includes('fluid'), s);
  assert.equal(readReport('Uterus normal. No IUP. Right adnexal mass measuring 2 cm.').alerts[0].quote, 'Right adnexal mass measuring 2 cm');
});

test('a report that is silent or about something else is held', () => {
  assert.deepEqual(types('Endometrium measures 9 mm.'), ['unsaid']);
  assert.ok(readReport('XR ankle. No fracture.').alerts.some((a) => a.type === 'region'));
  assert.equal(readReport('  '), null);
});
