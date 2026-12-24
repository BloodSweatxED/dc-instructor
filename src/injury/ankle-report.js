// Reads an ankle X-ray report in the browser. Nothing is sent anywhere.
//
// The patient view may say "no broken bones", so this leans the safe way:
// bones are 'clear' only when a fracture is mentioned and every mention is
// plainly ruled out. Anything else is 'check' and the clinician decides.

import { findings, mentions, sentences, sideOf } from './report-tools.js';

const BONE = /\b(?:fractur\w*|fx|avuls\w*|cortical (?:break|disruption|irregularity)|osteochondral|bone fragment|ossific fragment|loose body)\b/gi;
const JOINT = /\b(?:widen\w*|disrupt\w*|dislocat\w*|sublux\w*|diastasis|asymmetr\w*|incongruen\w*|malalign\w*|talar (?:tilt|shift))\b/gi;
const SWELLING = /\b(?:swelling|swollen|edema)\b/gi;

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
