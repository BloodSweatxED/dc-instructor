// Checks what the AI reader found in a CT report. The AI can misread, so nothing
// it says is used unless the report's own words back it up:
//   - every finding must quote the report exactly
//   - the size must be a number in that quote
//   - the side must be named in that quote
// What fails a check is left blank for the clinician to fill in.
import { findings, mentions, sentences, sideOf } from './report-tools.js';
import { PLACES } from './stone-words.js';

const flat = (s) => s.replace(/\s+/g, ' ').trim().toLowerCase();

// Sizes written in a line, in millimetres.
function sizesIn(text) {
  const found = [];
  for (const [, run, unit] of text.matchAll(/((?:\d*\.?\d+\s*(?:mm|cm)?\s*(?:x|×|by)\s*)*\d*\.?\d+)\s*-?\s*(mm|millimet\w+|cm|centimet\w+)\b/gi)) {
    for (const n of run.match(/\d*\.?\d+/g)) found.push(Number(n) * (/^c/i.test(unit) ? 10 : 1));
  }
  return found;
}

export function checkReading(reading, report) {
  const text = flat(report);
  const quoted = (x) => typeof x?.quote === 'string' && flat(x.quote).length > 3 && text.includes(flat(x.quote));
  const list = (x) => (Array.isArray(x) ? x : []);
  const sideIn = (x) => { const s = sideOf(x.quote); return s === x.side ? s : null; };

  const swelling = list(reading?.swelling).filter(quoted);
  const stones = list(reading?.stones).filter(quoted).map((s) => {
    const side = sideIn(s);
    const size = sizesIn(s.quote).some((mm) => Math.abs(mm - s.size_mm) < 0.05) ? s.size_mm : null;
    const level = side && swelling.find((w) => sideIn(w) === side)?.level;
    return { side, where: Object.hasOwn(PLACES, s.location) ? s.location : null, size, backedUp: level ? level !== 'none' : null, quote: s.quote.trim() };
  });
  const others = list(reading?.others).filter(quoted).map((o) => ({ finding: String(o.finding || ''), urgent: o.urgency === 'urgent', quote: o.quote.trim() }));
  const dropped = [reading?.stones, reading?.swelling, reading?.others].flatMap(list).filter((x) => !quoted(x)).length;
  return { stones, others, dropped };
}

// A second look for emergencies, on this device, that does not depend on the AI.
// One pattern per finding, so that one "no" can cover a whole list of them.
const EMERGENCY = [
  'aneurysm\\w*', 'dissection', 'ruptur\\w*', 'perforat\\w*', 'free (?:intraperitoneal )?air', 'pneumoperitoneum', 'portal venous gas', 'pneumatosis',
  'abscess\\w*', 'pyonephrosis', 'pyelonephritis', 'emphysematous', 'urosepsis', 'infect\\w*',
  'appendicitis', 'diverticulitis', 'cholecystitis', 'pancreatitis', 'torsion', 'volvulus', 'ischemi\\w*', '(?:bowel|intestinal) obstruction',
  '(?:solitary|single|transplant(?:ed)?|horseshoe|absent) (?:(?:functioning|native|right|left|pelvic) )*kidney', '(?:renal|kidney) transplant', 'nephrectomy', 'renal agenesis',
  'bilateral (?:\\w+ ){0,2}(?:hydro\\w*|obstruct\\w*|ureter\\w*)', 'urinoma', 'forniceal', 'extravasation', 'hematoma', 'hemoperitoneum', 'ectopic', 'gravid', 'pregnan\\w*',
].map((finding) => new RegExp(`\\b${finding}\\b`, 'gi'));

export function findEmergencies(report) {
  const list = sentences(findings(report));
  const quotes = EMERGENCY.flatMap((re) => mentions(list, re)).filter((m) => !m.ruledOut).map((m) => m.sentence);
  return [...new Set(quotes)];
}
