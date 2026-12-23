// Reads an ankle X-ray report in the browser. Nothing is sent anywhere.
//
// The patient view may say "no broken bones", so this leans the safe way:
// bones are 'clear' only when a fracture is mentioned and every mention is
// plainly ruled out. Anything else is 'check' and the clinician decides.

const HEADER = /\b(clinical (?:history|information|indication)|history|indications?|reason(?: for exam)?|technique|comparison|exam(?:ination)?|procedure|views?|findings?|impression|conclusion|results?)\s*:/gi;
// What was asked or done, not what was seen. "Rule out fracture" lives here.
const NOT_FINDINGS = /^(clinical|history|indication|reason|technique|comparison|exam|procedure|view)/i;

const BONE = /\b(?:fractur\w*|fx|avuls\w*|cortical (?:break|disruption|irregularity)|osteochondral|bone fragment|ossific fragment|loose body)\b/gi;
const JOINT = /\b(?:widen\w*|disrupt\w*|dislocat\w*|sublux\w*|diastasis|asymmetr\w*|incongruen\w*|malalign\w*|talar (?:tilt|shift))\b/gi;
const SWELLING = /\b(?:swelling|swollen|edema)\b/gi;

const NEGATION = /\b(?:no|without|negative for|absence of|not)\b(?!\s+(?:change|exclu|ruled))/gi;
// Words that end the reach of a "no", or make the "no" less than certain.
const BREAKS = /\b(?:but|however|although|except|aside from|other than|with(?! or)|displaced|nondisplaced|definite|definitive|obvious|gross|new|additional|other|significant)\b/i;
const RULED_OUT_AFTER = /^[^.;]{0,40}\b(?:is|are|was|were)\s+(?:not\s+(?:seen|identified|evident|present|visualized|demonstrated|appreciated)|absent)\b/i;
const UNSURE_AFTER = /^[^.;]{0,60}\b(?:cannot|can't|can not|not|could not)\s+(?:be\s+)?(?:entirely\s+|completely\s+)?(?:exclude|excluded|ruled out)\b/i;

function findings(report) {
  const marks = [...report.matchAll(HEADER)];
  if (!marks.length) return report;
  let out = report.slice(0, marks[0].index);
  marks.forEach((m, i) => {
    if (NOT_FINDINGS.test(m[1])) return;
    out += `. ${report.slice(m.index + m[0].length, marks[i + 1]?.index)}`;
  });
  return out;
}

const sentences = (text) => text.replace(/\s+/g, ' ').split(/[.;](?:\s|$)/).map((s) => s.trim()).filter(Boolean);

// Every mention of `re`, each marked as ruled out or not.
function mentions(list, re) {
  const found = [];
  for (const s of list) {
    let from = 0;
    let previous = false;
    for (const m of s.matchAll(re)) {
      const before = s.slice(from, m.index);
      const after = s.slice(m.index + m[0].length);
      const last = [...before.matchAll(NEGATION)].at(-1);
      let ruledOut = last
        ? !BREAKS.test(before.slice(last.index + last[0].length))
        : previous && /^\s*,?\s*(?:or|nor)\b/i.test(before) && !BREAKS.test(before);
      if (RULED_OUT_AFTER.test(after)) ruledOut = true;
      if (UNSURE_AFTER.test(after)) ruledOut = false;
      found.push({ sentence: s, ruledOut });
      previous = ruledOut;
      from = m.index + m[0].length;
    }
  }
  return found;
}

function sideOf(text) {
  const right = /\b(?:right|rt)\b/i.test(text);
  const left = /\b(?:left|lt)\b/i.test(text);
  if (right && left) return 'both';
  return right ? 'right' : left ? 'left' : null;
}

export function readReport(report) {
  if (!report.trim()) return null;
  const list = sentences(findings(report));
  const bone = mentions(list, BONE);
  const joint = mentions(list, JOINT);
  const swelling = mentions(list, SWELLING).filter((m) => !m.ruledOut);
  const swellingText = swelling.map((m) => m.sentence).join(' ');
  const inner = /\bmedial/i.test(swellingText);
  const outer = /\blateral/i.test(swellingText);

  const boneConcern = bone.find((m) => !m.ruledOut);
  const jointConcern = joint.find((m) => !m.ruledOut);
  const side = sideOf(report);

  const alerts = [];
  if (boneConcern) alerts.push({ type: 'bone', quote: boneConcern.sentence });
  if (jointConcern) alerts.push({ type: 'joint', quote: jointConcern.sentence });
  if (!/\bankle\b/i.test(report)) alerts.push({ type: 'region' });
  if (side === 'both') alerts.push({ type: 'side' });
  if (outer && !inner) alerts.push({ type: 'swelling', quote: swelling[0].sentence });

  return {
    side,
    bones: boneConcern ? 'check' : bone.length ? 'clear' : 'unknown',
    swelling: swelling.length ? (inner && outer ? 'both' : inner ? 'inner' : outer ? 'outer' : 'general') : null,
    alerts,
  };
}
