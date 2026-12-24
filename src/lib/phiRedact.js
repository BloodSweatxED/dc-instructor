// HIPAA Safe Harbor (45 CFR 164.514(b)) — client-side first-pass redactor.
// Returns { scrubbed, redactions }. Original strings stay client-side only.

const COMMON_MEDICAL_BIGRAM_WHITELIST = new Set([
  'Chief Complaint', 'Past Medical', 'Family History', 'Social History',
  'Review Systems', 'Physical Exam', 'Vital Signs', 'Chest Pain', 'Abdominal Pain',
  'Shortness Breath', 'Right Lower', 'Left Lower', 'Right Upper', 'Left Upper',
  'Emergency Department', 'Discharge Instructions', 'Return Precautions',
  'Mental Status', 'Heart Rate', 'Blood Pressure', 'Body Mass',
]);

const PATTERNS = [
  { type: 'SSN', re: /\b\d{3}-\d{2}-\d{4}\b/g },
  { type: 'PHONE', re: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g },
  { type: 'EMAIL', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { type: 'URL', re: /\bhttps?:\/\/\S+/g },
  { type: 'DOB', re: /\b(?:DOB|D\.O\.B\.?|born)[\s:]*\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/gi },
  { type: 'DATE', re: /\b\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}\b/g },
  { type: 'DATE', re: /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi },
  { type: 'DATE', re: /\b\d{1,2}[-\s](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[-\s,]+\d{2,4}\b/gi },
  { type: 'DATE_ISO', re: /\b\d{4}-\d{2}-\d{2}\b/g },
  { type: 'MRN', re: /\b(?:MRN|MR#|Med\s*Rec(?:ord)?#?|Patient\s*ID|Acct#?)[\s:#]*([A-Z0-9-]{5,15})\b/gi },
  { type: 'MRN', re: /\b(?:Accession|Acc|Account|Encounter|Visit|CSN|FIN|HAR|Order|Case)(?:\s*(?:Number|No\.?|ID))?\s*[:#][\s:#]*(?=[A-Z-]*\d)[A-Z0-9-]{5,20}\b/gi },
  { type: 'AGE>89', re: /\b(9[0-9]|1[0-9]{2})\s*(?:yo|y\/o|year[-\s]?old|years?\s*old)\b/gi },
  { type: 'ADDR', re: /\b\d{1,6}\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){0,3}\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Ct|Court|Pl|Place|Way|Pkwy|Parkway)\.?\b/g },
  { type: 'ZIP', re: /\b\d{5}(?:-\d{4})?\b/g },
];

// A capitalized word that can be part of a name: Smith, O'Brien, McDonald, García, Smith-Jones.
const CAP = String.raw`(?:(?:Mc|Mac|De|La|O['’]|D['’])?\p{Lu}\p{Ll}{1,15}(?:-\p{Lu}\p{Ll}{1,15})?)`;
const NAME_BIGRAM = new RegExp(String.raw`(^|[^\p{L}\d])(${CAP})\s+(${CAP})(?!\p{L})`, 'gu');

// Names the pair rule cannot see, found by what is written around them: a label
// ("Patient: DOE, JANE"), a title ("Dr. Lee"), or a credential ("J Doe, MD").
// No lookbehind here: Safari before 16.4 cannot load a file that uses it.
const ci = (words) => words.replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`);
const START = String.raw`(?:^|[^\p{L}\d])`;
const END = String.raw`(?![\p{L}\d])`;
// Words that follow a name in a header, or that mean no name was given.
const NOT_A_NAME = `(?!(?:${ci('male|female|sex|age|dob|mrn|md|none|unknown|unavailable|pending|see|not|self|patient|and|or|the|who|is|was|has|in|on|at|to|for|with')})${END})`;
const ANY = String.raw`${NOT_A_NAME}(?:\p{L}\.|\p{L}[\p{L}'’-]*(?!\p{L}))(?!\s*:)`;
const UPPER = String.raw`${NOT_A_NAME}(?:\p{Lu}\.|\p{Lu}[\p{L}'’-]*(?!\p{L}))(?!\s*:)`;
const more = (word, min, max) => `(?:,?[ ]${word}){${min},${max}}`;
// "Name:" is always followed by a name, so capitals do not matter. A long run is
// a sentence, so only its first two words are taken.
const LABELLED = String.raw`${ANY}${more(ANY, 0, 3)}(?=[ \t]*(?:$|[\n\r\t,;|(\[]|\d|[ ]{2}))|${ANY}${more(ANY, 0, 1)}`;
const STAFF = ci('(?:ordering|referring|attending|requesting|consulting|primary care|interpreting|reading|admitting|treating) (?:provider|physician|doctor|md|clinician|radiologist)|radiologist|physician|provider|referring|attending|technologist|sonographer|resident|surgeon|pcp');
const DID = ci('(?:signed|dictated|read|interpreted|transcribed|ordered|referred|approved|verified|authored|finalized|performed|reviewed) by');
const IMAGING = String.raw`${ci('brain|head|neck|spine|cervical|thoracic|lumbar|abdomen|pelvis|knee|shoulder|hip|ankle|wrist|elbow|foot|hand|imaging|scan|study')}|(?:${ci('angio|venogra|urogra|enterogra')})\p{L}*`;
const NOT_TITLED = `(?!(?:${IMAGING}|${ci('contin|office|visit|appointment|appt|note|order|orders|said|told|gave|wants|advised|recommends|recommended|will|if|about|before|after|today|tomorrow|soon')})${END})`;
const STATE = `(?!(?:${ci('alert|awake|stable|ambulatory|well|comfortable|calm|denies|reports|states|appears|feels|presents|resting|sleeping|intubated|sedated|afebrile|discharged|admitted')})${END})`;
const NAMES_IN_CONTEXT = [
  `(${START}(?:Dr|DR|dr|Mrs|mrs)\\.?[ ]+)${NOT_TITLED}${ANY}(?:[ ]${CAP}){0,2}`,
  `(${START}(?:Mr|Ms|Miss|Mx)\\.?[ ]+)${NOT_TITLED}${UPPER}(?:[ ]${CAP}){0,2}`,
  `((?:${START}${ci('(?:patient|pt|first|last|middle|full|legal)(?:[\'’]s)? name')}|(?:^[ \\t]*|[ ]{2}|[;,.][ ])${ci('name')})\\s*[:=]\\s*)(?:${LABELLED})`,
  `(${START}${ci('(?:patient|pt)')}\\s*:\\s*)${STATE}${UPPER}${more(UPPER, 1, 3)}`,
  `(${START}(?:${STAFF})\\s*:\\s*)${UPPER}${more(UPPER, 0, 3)}`,
  `(${START}(?:${DID})\\s*:?\\s*)${UPPER}${more(UPPER, 0, 3)}`,
  // Dictated in lowercase. "mr" and "ms" are also a scan, a valve, and a disease, so an age must follow.
  `(${START}(?:mr|ms|miss)\\.?[ ]+)${NOT_TITLED}${ANY}(?:[ ]${ANY}){0,2}(?=,?[ ]+(?:\\[AGE|\\d{1,3}[ -]?(?:yo|y/o|yr|year|m|f)${END}))`,
  `(${START})${UPPER}(?:[ ]${UPPER}){0,3}(?=,[ ]?(?:MD|M\\.D\\.|DO(?![ ]NOT)|PA-C|NP|RN|APRN|FNP|MBBS)(?!\\p{L}))`,
].map((source) => new RegExp(source, 'gmu'));

// In a CT report, "Left Ureter" looks like a name. A pair is kept only when both
// words are on this list, so "Emma Stone" is still removed.
export const URINARY_WORDS = new Set(`Abdomen Abdominal Acute Bilateral Bladder Calculi Calculus Collecting Distal Findings Hydronephrosis
Hydroureter Impression Intrarenal Junction Kidney Kidneys Large Left Lower Mid Middle Mild Moderate No Nonobstructing Obstructing Pelvic Pelvis
Perinephric Pole Proximal Punctate Pyelonephritis Renal Right Severe Small Stone Stones Stranding System The There Upper Ureter Ureteral Ureters
Ureteropelvic Ureterovesical Urinary Urolithiasis Nephrolithiasis`.split(/\s+/));

export function redactPHI(input, { keep } = {}) {
  if (!input) return { scrubbed: '', redactions: [] };
  let text = input;
  const redactions = [];

  // Apply pattern-based redaction
  for (const { type, re } of PATTERNS) {
    text = text.replace(re, (match) => {
      redactions.push({ type, original: match });
      return `[${type}]`;
    });
  }

  for (const re of NAMES_IN_CONTEXT) {
    text = text.replace(re, (match, before) => {
      const name = match.slice(before.length);
      if (/^dr\.?$/i.test(name.trim())) return match; // "Provider: Dr. Lee" is handled by its title
      redactions.push({ type: 'NAME', original: name });
      return `${before}[NAME]`;
    });
  }

  // Heuristic: capitalized name bigrams not on the medical whitelist
  text = text.replace(NAME_BIGRAM, (match, before, a, b) => {
    if (COMMON_MEDICAL_BIGRAM_WHITELIST.has(`${a} ${b}`)) return match;
    if (keep?.has(a) && keep.has(b)) return match;
    // Skip if both words are very common medical terms (single-word allowlist subset)
    const allowSingles = ['Patient', 'Doctor', 'Nurse', 'Admit', 'Discharge', 'Emergency', 'Hospital'];
    if (allowSingles.includes(a) || allowSingles.includes(b)) return match;
    redactions.push({ type: 'NAME', original: match.slice(before.length) });
    return `${before}[NAME]`;
  });

  return { scrubbed: text, redactions };
}

export function summarizeRedactions(redactions) {
  const counts = {};
  for (const r of redactions) counts[r.type] = (counts[r.type] || 0) + 1;
  return Object.entries(counts).map(([type, n]) => ({ type, count: n }));
}
