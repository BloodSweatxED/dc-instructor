import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { redactPHI, URINARY_WORDS } from '../src/lib/phiRedact.js';

// Every name, number, and date here is invented.
const clean = (text, options) => redactPHI(text, options).scrubbed;

test('names are removed however they are written', () => {
  for (const [text, want] of [
    ['Patient Name: TESTMAN, OSCAR   Accession: A7781204', 'Patient Name: [NAME]   [MRN]'],
    ['PATIENT: TESTMAN, OSCAR J MRN: 30984471', 'PATIENT: [NAME] [MRN]'],
    ['Patient: Testman, Oscar  Sex: M', 'Patient: [NAME]  Sex: M'],
    ['PATIENT: TESTMAN, OSCAR MALE 47', 'PATIENT: [NAME] MALE 47'],
    ['patient name: oscar testman\nfindings: normal', 'patient name: [NAME]\nfindings: normal'],
    ['Name: Gloria Fakename  MRN: 55120983', 'Name: [NAME]  [MRN]'],
    ['ct on mr harold fakeworth 93 yo m with flank pain', 'ct on mr [NAME] [AGE>89] m with flank pain'],
    ['mr fakeworth, 63 yo, fell', 'mr [NAME], 63 yo, fell'],
    ['Mr. Fakeworth is a 60-year-old', 'Mr. [NAME] is a 60-year-old'],
    ['Mrs. De La Cruz fell', 'Mrs. [NAME] fell'],
    ['seen by dr ramirez.', 'seen by dr [NAME].'],
    ['Discussed with Dr. Ramirez at 3:15 PM', 'Discussed with Dr. [NAME] at 3:15 PM'],
    ['Ordering provider: Dr. Lee', 'Ordering provider: Dr. [NAME]'],
    ["Referring: Sean O'Brien", 'Referring: [NAME]'],
    ['Radiologist: SAMPLE', 'Radiologist: [NAME]'],
    ['Electronically signed by JANE Q SAMPLE, MD', 'Electronically signed by [NAME], MD'],
    ['Report by J. Sample, MD', 'Report by [NAME], MD'],
    ['Ann McDonald called', '[NAME] called'],
    ['José García called', '[NAME] called'],
    ['Exam 04-Jul-2026', 'Exam [DATE]'],
    ['4 July 2026', '[DATE]'],
  ]) assert.equal(clean(text), want);
});

test('medical words are kept', () => {
  for (const text of [
    'MR brain without contrast', 'mr lumbar spine 63 yo', 'MR ABDOMEN AND PELVIS', 'ms contin 15 mg twice a day', 'MS Contin 15 mg', 'hx of ms 47 yo f',
    'Patient: Denies fever', 'Patient: 47 yo male with chest pain', 'Pt: Alert and oriented', 'patient: feels better, no fever',
    'Medication name: lisinopril 10 mg', 'mRS score 2', 'mild mr, moderate tr', 'IF FEVER, DO NOT WAIT', 'call the dr if worse', 'Dr. office will call',
    'Order: CT abdomen', 'Visit: follow up in 3 days', 'Case: discussed with surgery', 'Provider: none', 'Read by: pending', 'Referring: self',
    'Patient: Alert, Oriented', 'Pt: Ambulatory, steady gait', 'Dr. recommends rest', 'read by radiology as normal', 'Performed by nursing', 'MR cholangiopancreatography',
    'Take 1 tablet by mouth', 'Miss no doses', 'may 5 mg', 'FEVER, CHILLS, COUGH', 'LIVER: NORMAL', 'Accession: pending',
  ]) assert.equal(clean(text), text);
});

test('a CT report keeps every finding', () => {
  const findings = `FINDINGS:
Right kidney: 3 mm nonobstructing calculus in the lower pole. No Right Hydronephrosis.
Left Ureter: 0.6 cm obstructing calculus in the distal left ureter.
IMPRESSION:
1. Obstructing 6 mm calculus in the Distal Left Ureter with moderate left hydronephrosis.`;
  assert.equal(clean(`Patient Name: TESTMAN, OSCAR\n${findings}\nSigned by Dr. Alan Sample`, { keep: URINARY_WORDS }), `Patient Name: [NAME]\n${findings}\nSigned by Dr. [NAME]`);
});

test('a long note does not slow the page down', () => {
  const start = performance.now();
  clean(`${'Patient Name: AAAA BBBB CCCC DDDD EEEE '.repeat(400)}${'a'.repeat(20000)} ${'A'.repeat(20000)} ${'Mr '.repeat(3000)}`);
  assert.ok(performance.now() - start < 1500);
});

test('no lookbehind patterns: Safari before 16.4 cannot load them', () => {
  const files = readdirSync('src', { recursive: true }).filter((f) => /\.jsx?$/.test(f));
  assert.ok(files.length > 20);
  assert.deepEqual(files.filter((f) => /\(\?<[!=]/.test(readFileSync(`src/${f}`, 'utf8'))), []);
});
