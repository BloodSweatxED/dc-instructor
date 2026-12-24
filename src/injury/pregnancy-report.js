// Reads a pelvic ultrasound report in the browser. Nothing is sent anywhere.
//
// These pictures are only for a pregnancy that cannot be seen yet. A report that
// may describe one, in the womb or outside it, or free fluid, needs a check first.
import { findings, mentions, sentences } from './report-tools.js';

const IUP = /\b(?:IUP|(?:intra-?uterine|viable|living|twin) (?:pregnancy|gestation))\b/gi;
const ECTOPIC = /\b(?:ectopic|(?:tubal|cornual|cervical|interstitial|scar) (?:pregnancy|gestation))\b/gi;
// Things seen, one pattern each, so one "no" can cover a whole list of them.
const SAC = [/\b(?:gestational|pseudo-?gestational) sac\b/gi, /\byolk sac\b/gi, /\b(?:fetal pole|embryo\w*|fetus)\b/gi, /\b(?:cardiac activity|heart ?beat|fetal heart)\b/gi, /\b(?:intra-?uterine|endometrial) (?:fluid )?collection\b/gi];
const MASS = [/\bmass(?:es)?\b/gi, /\b(?:tubal|echogenic|hyperechoic|adnexal) ring\b/gi, /\bextra-?ovarian\b/gi, /\badnexal (?:lesion|structure|cyst\w*)\b/gi];
const FLUID = [/\bfree (?:pelvic |intraperitoneal )?fluid\b/gi, /\bfluid in the (?:cul-de-sac|pelvis)\b/gi, /\b(?:hemoperitoneum|hematosalpinx|clot)\b/gi];

// "No definite sac" is still no sac, but "no definite mass" deserves a look.
const SOFT = /\b(?:but|however|although|except|aside from|other than|with(?! or)|new|additional|other)\b/i;
// A sentence that lists what it could be has not seen any of it.
const LIST = /\b(?:unknown location|differential|too early)\b|\b(?:cannot|can't|not)\s+(?:be\s+)?(?:\w+ly\s+)?exclud/i;
const onlyListed = (s) => !/\b\d+\s*(?:weeks?|wks?|w)\b/i.test(s)
  && (LIST.test(s) || (s.search(IUP) >= 0 && s.search(ECTOPIC) >= 0 && /\b(?:may|could|might|versus|vs)\b/i.test(s)));

export function readReport(report) {
  if (!report.trim()) return null;
  const list = sentences(findings(report));
  const seen = (patterns, breaks) => patterns.flatMap((re) => mentions(list, re, breaks));
  const named = (re) => mentions(list, re, SOFT).filter((m) => m.ruledOut || !onlyListed(m.sentence));

  const womb = [...seen(SAC, SOFT), ...named(IUP)];
  const outside = [...seen(MASS), ...named(ECTOPIC)];
  const fluid = seen(FLUID);
  const state = (all) => (all.some((m) => !m.ruledOut) ? 'check' : all.length ? 'clear' : 'unknown');

  const alerts = [];
  for (const [type, all] of [['womb', womb], ['outside', outside], ['fluid', fluid]]) {
    const concern = all.find((m) => !m.ruledOut);
    if (concern) alerts.push({ type, quote: concern.sentence });
  }
  if (!/\b(?:uter\w*|endometri\w*|adnex\w*|ovar\w*)\b/i.test(report)) alerts.push({ type: 'region' });
  else if (state(womb) === 'unknown') alerts.push({ type: 'unsaid' });

  return { womb: state(womb), outside: state(outside), fluid: state(fluid), alerts };
}
