// Shared tools for reading a pasted report in the browser. Nothing is sent.
//
// They lean the safe way: a finding counts as ruled out only when every mention
// of it plainly says so.

const HEADER = /\b(clinical (?:history|information|indication)|history|indications?|reason(?: for exam)?|technique|comparison|exam(?:ination)?|procedure|views?|findings?|impression|conclusion|results?)\s*:/gi;
// What was asked or done, not what was seen. "Rule out fracture" lives here.
const NOT_FINDINGS = /^(clinical|history|indication|reason|technique|comparison|exam|procedure|view)/i;

const NEGATION = /\b(?:no|without|negative for|absence of|not)\b(?!\s+(?:change|exclu|ruled))/gi;
// Words that end the reach of a "no", or make the "no" less than certain.
const BREAKS = /\b(?:but|however|although|except|aside from|other than|with(?! or)|displaced|nondisplaced|definite|definitive|obvious|gross|new|additional|other|significant)\b/i;
const RULED_OUT_AFTER = /^[^.;]{0,40}\b(?:is|are|was|were)\s+(?:not\s+(?:seen|identified|evident|present|visualized|demonstrated|appreciated)|absent)\b/i;
const NONE_AFTER = /^\s*:\s*(?:none|absent|negative|not (?:seen|identified|visualized|present))\b/i;
const UNSURE_AFTER = /^[^.;]{0,60}\b(?:cannot|can't|can not|not|could not)\s+(?:be\s+)?(?:entirely\s+|completely\s+)?(?:exclude|excluded|ruled out)\b/i;

export function findings(report) {
  const marks = [...report.matchAll(HEADER)];
  if (!marks.length) return report;
  let out = report.slice(0, marks[0].index);
  marks.forEach((m, i) => {
    if (NOT_FINDINGS.test(m[1])) return;
    out += `. ${report.slice(m.index + m[0].length, marks[i + 1]?.index)}`;
  });
  return out;
}

// A new line that opens like a new statement ends the one before it, period or
// not. Otherwise "No dislocation" would reach into the finding on the next line.
export const sentences = (text) => text.replace(/\s*\n\s*(?=[-*•\d]|[A-Z])/g, '. ').replace(/\s+/g, ' ').split(/[.;](?:\s|$)/).map((s) => s.trim()).filter(Boolean);

// Every mention of `re`, each marked as ruled out or not.
export function mentions(list, re, breaks = BREAKS) {
  const found = [];
  for (const s of list) {
    let from = 0;
    let previous = false;
    for (const m of s.matchAll(re)) {
      const before = s.slice(from, m.index);
      const after = s.slice(m.index + m[0].length);
      const last = [...before.matchAll(NEGATION)].at(-1);
      let ruledOut = last
        ? !breaks.test(before.slice(last.index + last[0].length))
        : previous && /^\s*,?\s*(?:or|nor)\b/i.test(before) && !breaks.test(before);
      if (RULED_OUT_AFTER.test(after) || NONE_AFTER.test(after)) ruledOut = true;
      if (UNSURE_AFTER.test(after)) ruledOut = false;
      found.push({ sentence: s, ruledOut });
      previous = ruledOut;
      from = m.index + m[0].length;
    }
  }
  return found;
}

export function sideOf(text) {
  const right = /\b(?:right|rt)\b/i.test(text);
  const left = /\b(?:left|lt)\b/i.test(text);
  if (right && left) return 'both';
  return right ? 'right' : left ? 'left' : null;
}
