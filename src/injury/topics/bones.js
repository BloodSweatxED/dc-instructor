// Broken bones, sprains, and strains. See common.js for how lines work.
// [CLINICIAN_REVIEW_NEEDED]: all wording, healing times, and warning signs.
import { CRUTCHES, DO, SAY, SIGN, SUPPORT, TITLE, WEIGHT, home, line, option, signs, some, t, tap, weightOption, xrayOption } from './common.js';

const ORTHO = 'https://orthoinfo.aaos.org/en/diseases--conditions/';
const MEDLINE = 'https://medlineplus.gov/ency/patientinstructions/';

// A broken bone runs the same screens every time.
function broken({ healthy, title, wrong = [SAY.bones], tag, base = {}, items, heal, back, bad }) {
  return [
    { id: 'healthy', title, say: [healthy], look: { skinFrom: 1, ...base } },
    { id: 'wrong', title: TITLE.wrong, say: wrong, tag, look: { view: 'close', ...base, ...bad } },
    home(items, { ...base, ...bad, sore: 0.4, puff: 2, wrap: 1 }),
    { id: 'heal', title: TITLE.heal, say: [SAY.knit, heal], look: { view: 'close', ...base, slow: true } },
    signs(back, { ...base, ...bad, halo: 1 }),
    tap(base, { view: 'close', ...base, ...bad }),
  ];
}
const BREAK = { crack: 1, sore: 0.8, puff: 5 };
const SIX = t('Most broken bones need 6 weeks or more to heal.', 'La mayoría de los huesos rotos necesita 6 semanas o más para sanar.');

/* ---------- foot and ankle ---------- */

const FOOT = { tibia: 1, fibula: 1, heel: 1, mid: 1, mt5: 1, toe1: 1, toes: 1, toe5: 1, front_strap: 1, low_strap: 1, straps: 1, achilles: 0.6, skin: 0.3 };
const ANKLE_WRAP = { from: [-86, 170, -36], to: [-94, 4, -6], r: 66, color: 0x24507a };
const BOOT = { from: [-88, 235, -38], to: [-94, -12, 20], r: 150, color: 0x39434c };
const SPLINT_LEG = { ...BOOT, color: 0xe9e4d6, soft: true };

const ankleOuter = {
  id: 'ankle_outer', name: 'Ankle sprain, outer side', region: 'foot', side: true,
  match: /\bankle\b.*\b(?:sprain|twist|roll|injur|pain)|\b(?:sprain|twist|roll)\w*\b.*\bankle|inversion/i,
  sources: [`${ORTHO}sprained-ankle/`, `${ORTHO}sprains-strains-and-other-soft-tissue-injuries/`],
  options: [xrayOption, option('support', 'Support', [['brace', 'Brace'], ['boot', 'Boot'], ['none', 'None']]), option('crutches', 'Crutches', [[false, 'No'], [true, 'Yes']]), weightOption],
  picture: ({ support }) => ({
    base: FOOT, spot: [-99, 64, -40], spread: 27, dir: [-1, 0.1, 0.62], close: 66, tapR: 30,
    ice: { at: [-108, 66, -36], dir: [-1, 0.1, 0.25], size: 34 }, wrap: support === 'boot' ? BOOT : ANKLE_WRAP,
  }),
  steps({ clear, support, crutches, weight }) {
    const bad = { hurt: { front_strap: 1, low_strap: 1 }, swell: { front_strap: 3.2, low_strap: 2.6 }, sore: 0.7, puff: 7 };
    const tag = { title: t('The straps', 'Las bandas'), name: t('outer ankle ligaments', 'ligamentos externos del tobillo') };
    return [
      { id: 'healthy', title: t('Your ankle', 'Su tobillo'), say: [t('Straps on the outside hold your ankle steady.', 'Unas bandas en la parte de afuera mantienen firme el tobillo.')], tag, look: { skinFrom: 1, swell: { front_strap: 1.5, low_strap: 1.5 } } },
      { id: 'wrong', title: TITLE.wrong, say: some(t('Your foot rolled in. The straps stretched too far.', 'Su pie se dobló hacia adentro. Las bandas se estiraron demasiado.'), clear && SAY.noBreak), tag, look: { view: 'close', ...bad } },
      home([DO.iceTime, DO.footUp], { hurt: { front_strap: 0.3 }, sore: 0.2, puff: 2, ice: 1, slow: true }, [t('Ice helps with pain and swelling.', 'El hielo ayuda con el dolor y la hinchazón.')]),
      { ...home([SUPPORT[support], crutches && CRUTCHES, WEIGHT[weight]], { hurt: { front_strap: 0.3 }, sore: 0.1, wrap: support === 'none' ? 0 : 1 }, [t('A sprain can take weeks to heal.', 'Un esguince puede tardar semanas en sanar.')], TITLE.heal), id: 'heal' },
      signs([SIGN.toes, SIGN.worse, SIGN.calf], { ...bad, halo: 1 }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const brokenAnkle = {
  id: 'broken_ankle', name: 'Broken ankle', region: 'foot', side: true,
  match: /(?:brok\w*|fractur\w*|fx)\b.*\b(?:ankle|malleol|fibula)|(?:ankle|malleol\w*|fibula\w*)\b.*(?:brok\w*|fractur\w*|fx)/i,
  sources: [`${ORTHO}ankle-fractures-broken-ankle/`, `${MEDLINE}000548.htm`],
  options: [option('bone', 'Where', [['outer', 'Outer bone'], ['inner', 'Inner bone'], ['both', 'Both']]), option('support', 'Support', [['splint', 'Splint'], ['boot', 'Boot'], ['cast', 'Cast']]), option('weight', 'Weight bearing', [['none', 'None yet'], ['ok', 'As tolerated']]), option('crutches', 'Crutches', [[true, 'Yes'], [false, 'No']])],
  picture: ({ bone, support }) => ({
    base: FOOT, spread: bone === 'both' ? 36 : 24, local: ['fibula', 'tibia'],
    ...(bone === 'inner' ? { spot: [-56, 80, -38], dir: [1, 0.18, 0.55], views: { whole: { dir: [1, 0.22, 0.75], at: [-85, 92, 10], r: 150 } } } : { spot: bone === 'both' ? [-84, 80, -40] : [-108, 81, -47], dir: bone === 'both' ? [-0.45, 0.12, 1] : [-1, 0.16, 0.5] }), close: 66, tapR: 32,
    crack: some(bone !== 'inner' && { part: 'fibula', at: [-106, 82, -47], dir: [-0.2, -1, -0.45], shift: [-1.5, -1, -2] }, bone !== 'outer' && { part: 'tibia', at: [-61, 81, -39], dir: [1, -0.75, 0], r: 22, shift: [0, 0, 0] }),
    wrap: support === 'boot' ? BOOT : SPLINT_LEG,
  }),
  steps: ({ bone, support, weight, crutches }) => broken({
    title: t('Your ankle', 'Su tobillo'), healthy: t('Two leg bones meet your foot here.', 'Aquí, dos huesos de la pierna se unen al pie.'),
    wrong: [bone === 'both' ? t('Two bones are broken here. That is why it hurts and swells.', 'Hay dos huesos rotos aquí. Por eso le duele y se hincha.') : SAY.bones],
    tag: { title: t('Broken bone', 'Hueso roto') }, bad: { ...BREAK, hurt: { fibula: bone === 'inner' ? 0 : 0.7, tibia: bone === 'outer' ? 0 : 0.7 } },
    items: [SUPPORT[support], WEIGHT[weight], crutches && CRUTCHES, DO.footUp, DO.bone],
    heal: t('This takes 10 to 12 weeks for most people.', 'Esto tarda de 10 a 12 semanas para la mayoría de las personas.'),
    back: [SIGN.toes, SIGN.tight, SIGN.worse, SIGN.calf],
  }),
};

const FOOT_SPOTS = {
  outer: { part: 'mt5', at: [-116, 31, 0], dir: [-0.2, -0.2, 1] },
  middle: { part: 'mid', at: [-94, 47, 42], dir: [-0.1, -0.35, 1], r: 9 },
  little: { part: 'toe5', at: [-141, 15, 76], dir: [-0.15, -0.1, 1] },
  big: { part: 'toe1', at: [-81, 20, 107], dir: [0.1, -0.1, 1] },
};
const brokenFoot = {
  id: 'broken_foot', name: 'Broken foot or toe', region: 'foot', side: true,
  match: /(?:brok\w*|fractur\w*|fx)\b.*\b(?:foot|toe|metatars)|(?:foot|toe|metatars\w*)\b.*(?:brok\w*|fractur\w*|fx)|jones|stubbed/i,
  sources: [`${ORTHO}toe-and-forefoot-fractures`],
  options: [option('bone', 'Where', [['outer', 'Outer edge (5th metatarsal)'], ['middle', 'Middle of the foot'], ['little', 'Small toe'], ['big', 'Big toe']]), option('support', 'Support', [['boot', 'Boot or hard shoe'], ['splint', 'Splint'], ['cast', 'Cast']]), weightOption, option('crutches', 'Crutches', [[false, 'No'], [true, 'Yes']])],
  note: 'The picture shows one common spot. The real break may be nearby.',
  picture: ({ bone, support }) => ({
    base: { ...FOOT, skin: 0.26 }, spot: FOOT_SPOTS[bone].at, spread: 18, local: ['mt5', 'mid', 'toe5', 'toe1'], dir: [-0.75, 0.95, 0.55], close: 52, tapR: 24,
    views: { whole: { dir: [-0.8, 0.75, 0.7], at: [-95, 70, 25], r: 140 } },
    crack: [{ shift: [-0.8, 0, 1], ...FOOT_SPOTS[bone], ...(bone === 'middle' && { shift: null }) }], wrap: support === 'boot' ? BOOT : SPLINT_LEG,
  }),
  steps: ({ bone, support, weight, crutches }) => broken({
    title: t('Your foot', 'Su pie'), healthy: t('Your foot has many small bones.', 'Su pie tiene muchos huesos pequeños.'),
    tag: { title: t('Broken bone', 'Hueso roto') }, bad: { ...BREAK, hurt: { [FOOT_SPOTS[bone].part]: 0.7 } },
    items: [SUPPORT[support], WEIGHT[weight], crutches && CRUTCHES, DO.footUp, DO.iceTime, DO.bone],
    heal: t('This takes 6 to 8 weeks for most people.', 'Esto tarda de 6 a 8 semanas para la mayoría de las personas.'),
    back: [SIGN.toes, SIGN.tight, SIGN.worse, SIGN.calf],
  }),
};

/* ---------- hand and wrist ---------- */

const HAND = { radius: 1, ulna: 1, wrist: 1, scaphoid: 1, palm: 1, thumb: 1, index: 1, middle: 1, ring: 1, little: 1, skin: 0.3 };
const WRIST_WRAP = { from: [-252, 985, 6], to: [-276, 796, 34], r: 64, color: 0xe9e4d6, soft: true };

const brokenWrist = {
  id: 'broken_wrist', name: 'Broken wrist', region: 'hand', side: true,
  match: /(?:brok\w*|fractur\w*|fx)\b.*\b(?:wrist|radius|radial|scaphoid)|(?:wrist|radius|scaphoid|colles)\b.*(?:brok\w*|fractur\w*|fx)|colles|\bFOOSH\b/i,
  sources: [`${ORTHO}distal-radius-fractures-broken-wrist/`, `${ORTHO}scaphoid-fracture-of-the-wrist`],
  options: [option('bone', 'Where', [['radius', 'Distal radius'], ['scaphoid', 'Scaphoid'], ['maybe', 'Possible scaphoid']]), option('support', 'Support', [['handSplint', 'Splint'], ['handCast', 'Cast']])],
  picture: ({ bone }) => ({
    base: HAND, spot: bone === 'radius' ? [-272, 873, 14] : [-271, 855, 20], spread: 20, local: ['radius', 'scaphoid'], dir: [-0.2, 0.1, 1], close: 48, tapR: 24,
    crack: [bone === 'radius' ? { part: 'radius', at: [-272, 874, 14], dir: [0.08, -1, 0.15], shift: [0, 1, -2.5] } : { part: 'scaphoid', at: [-271, 855, 18], dir: [0.4, -1, 0.3], gap: 0.8 }],
    wrap: WRIST_WRAP,
  }),
  steps: ({ bone, support }) => broken({
    title: t('Your wrist', 'Su muñeca'), healthy: t('Your arm bones meet your hand here.', 'Aquí, los huesos del brazo se unen a la mano.'),
    wrong: bone === 'maybe'
      ? [t('This small bone may be broken. A new break can be hard to see on an X-ray.', 'Este hueso pequeño puede estar roto. Una rotura nueva puede ser difícil de ver en una radiografía.')]
      : [SAY.bones],
    tag: { title: bone === 'maybe' ? t('This bone', 'Este hueso') : t('Broken bone', 'Hueso roto') }, bad: { ...BREAK, crack: bone === 'maybe' ? 0 : 1, hurt: { [bone === 'radius' ? 'radius' : 'scaphoid']: bone === 'radius' ? 0.7 : 1 } },
    items: [SUPPORT[support], DO.handUp, line('rings', 'Take off your rings', 'Quítese los anillos'), DO.painPill, DO.bone],
    heal: bone === 'radius' ? t('Most casts stay on for 4 to 6 weeks.', 'La mayoría de los yesos se queda de 4 a 6 semanas.') : t('You may need a new X-ray to check it.', 'Puede necesitar otra radiografía para revisarlo.'),
    back: [SIGN.fingers, SIGN.handTight, SIGN.worse],
  }),
};

const FINGERS = {
  thumb: { tip: [-329, 780, 66], base: [-320, 801, 53] },
  index: { tip: [-318, 715, 79], middle: [-313, 727, 62], base: [-303, 753, 44] },
  middle: { tip: [-287, 706, 87], middle: [-284, 722, 69], base: [-279, 753, 48] },
  ring: { tip: [-259, 715, 87], middle: [-258, 728, 68], base: [-257, 758, 47] },
  little: { tip: [-231, 730, 76], middle: [-232, 744, 64], base: [-237, 769, 48] },
};
const brokenFinger = {
  id: 'broken_finger', name: 'Broken finger', region: 'hand', side: true,
  match: /(?:brok\w*|fractur\w*|fx|jammed)\b.*\b(?:finger|thumb|phalan)|(?:finger|thumb|phalan\w*)\b.*(?:brok\w*|fractur\w*|fx|jammed)/i,
  sources: [`${ORTHO}finger-fractures/`],
  options: [option('finger', 'Finger', [['thumb', 'Thumb'], ['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['little', 'Small']], 'index'), option('part', 'Where', [['tip', 'Tip'], ['middle', 'Middle'], ['base', 'Base']]), option('support', 'Support', [['handSplint', 'Splint'], ['tape', 'Buddy tape']])],
  picture({ finger, part }) {
    const bones = FINGERS[finger];
    const at = bones[part] || bones.base;
    const dir = bones.tip.map((n, i) => n - bones.base[i]);
    const far = finger === 'thumb' ? 1.1 : 0.4;
    const end = bones.tip.map((n, i) => n + dir[i] * far); const start = bones.base.map((n, i) => n - dir[i] * 0.05);
    return {
      base: { ...HAND, skin: 0.26 }, spot: at, spread: 13, local: [finger], dir: [-0.5, 0.25, 1], close: 38, tapR: 15,
      views: { whole: { dir: [-0.2, 0.05, 1], at: [-280, 765, 50], r: 95 } },
      crack: [{ part: finger, at, dir, r: 14, gap: 1, shift: [0.6, 0, 0.8] }], wrap: { from: start, to: end, r: finger === 'thumb' ? 17 : 13, color: 0xb9c7d2 },
    };
  },
  steps: ({ finger, support }) => broken({
    title: t('Your hand', 'Su mano'), healthy: t('Each finger has small bones that let it bend.', 'Cada dedo tiene huesos pequeños que le permiten doblarse.'),
    tag: { title: t('Broken bone', 'Hueso roto') }, bad: { ...BREAK, puff: 2.5, hurt: { [finger]: 0.7 } },
    items: [SUPPORT[support], DO.handUp, DO.iceTime, line('rings', 'Take off your rings', 'Quítese los anillos'), DO.bone],
    heal: t('This takes 3 to 4 weeks for most people. It may feel stiff at first.', 'Esto tarda de 3 a 4 semanas para la mayoría de las personas. Puede sentirse rígido al principio.'),
    back: [SIGN.fingers, support === 'handSplint' && line('armSplint', 'The splint feels too tight', 'La férula le aprieta mucho'), SIGN.worse],
  }),
};

/* ---------- shoulder ---------- */

const SHOULDER = { humerus: 1, scapula: 1, clavicle: 1, ribs: 0.55, joint: 1, skin: 0.28 };
const SHOULDER_ICE = { at: [-196, 1392, -16], dir: [-1, 0.45, 0.35], size: 46 };

const brokenCollarbone = {
  id: 'broken_collarbone', name: 'Broken collarbone', region: 'shoulder', side: true,
  match: /(?:brok\w*|fractur\w*|fx)\b.*\b(?:collar ?bone|clavic)|(?:collar ?bone|clavic\w*)\b/i,
  sources: [`${ORTHO}clavicle-fracture-broken-collarbone/`],
  options: [],
  picture: () => ({
    base: SHOULDER, spot: [-85, 1411, 6], spread: 28, local: ['clavicle'], dir: [-0.15, 0.35, 1], close: 78, tapR: 34,
    crack: [{ part: 'clavicle', at: [-85, 1410, 8], dir: [-1, 0.1, -0.45], shift: [3, -8, 1], gap: 2 }],
  }),
  steps: () => broken({
    title: t('Your shoulder', 'Su hombro'), healthy: t('Your collarbone holds your shoulder out to the side.', 'La clavícula sostiene el hombro hacia un lado.'),
    tag: { title: t('Collarbone', 'Clavícula') }, bad: { ...BREAK, hurt: { clavicle: 0.7 } },
    items: [SUPPORT.sling, DO.iceTime, DO.painPill, DO.noLift, DO.bone],
    heal: t('Most people get back to normal life in about 3 months.', 'La mayoría de las personas vuelve a su vida normal en unos 3 meses.'),
    back: [SIGN.fingers, line('skin', 'The bone pushes up hard under your skin', 'El hueso empuja fuerte debajo de la piel'), SIGN.breath, SIGN.worse],
  }),
};

const shoulderStrain = {
  id: 'shoulder_strain', name: 'Shoulder strain', region: 'shoulder', side: true,
  match: /shoulder\b.*\b(?:strain|sprain|pain|rotator|impinge)|(?:strain|sprain|rotator|pain)\w*\b.*\b(?:shoulder|cuff)|rotator cuff/i,
  sources: [`${ORTHO}shoulder-impingementrotator-cuff-tendinitis/`],
  options: [xrayOption, option('sling', 'Sling', [[false, 'No'], [true, 'Yes']])],
  picture: () => ({
    base: { ...SHOULDER, cuff: 1, cuff_rest: 0.9, deltoid: 0.14 }, spot: [-168, 1402, -32], spread: 34, local: [], dir: [-0.6, 0.6, 1], close: 82, tapR: 38, ice: SHOULDER_ICE,
  }),
  steps({ clear, sling }) {
    const bad = { hurt: { cuff: 1, cuff_rest: 0.25 }, swell: { cuff: 1.5 }, sore: 0.5, puff: 3 };
    const tag = { title: t('This muscle', 'Este músculo'), name: t('rotator cuff', 'manguito rotador') };
    return [
      { id: 'healthy', title: t('Your shoulder', 'Su hombro'), say: [t('These muscles help you lift your arm.', 'Estos músculos le ayudan a levantar el brazo.')], tag, look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: some(t('The muscle is stretched and sore. It hurts when you lift your arm.', 'El músculo está estirado y adolorido. Le duele al levantar el brazo.'), clear && SAY.noBreak), tag, look: { view: 'close', ...bad } },
      home([DO.iceTime, sling && SUPPORT.sling, line('armMove', 'Move your arm a little each day', 'Mueva el brazo un poco cada día'), DO.noLift, DO.doctor], { hurt: { cuff: 0.3 }, sore: 0.1, ice: 1, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('This can take weeks to months to heal.', 'Esto puede tardar de semanas a meses en sanar.')], look: { slow: true } },
      signs([SIGN.fingers, line('armWeak', 'You cannot lift your arm at all', 'No puede levantar el brazo para nada'), SIGN.fever, SIGN.chest], { ...bad, halo: 1 }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const shoulderDislocation = {
  id: 'shoulder_dislocation', name: 'Shoulder dislocation', region: 'shoulder', side: true,
  match: /(?:dislocat|out of (?:joint|socket|place))\w*.*shoulder|shoulder\b.*(?:dislocat|out of (?:joint|socket|place)|popped out)/i,
  sources: [`${MEDLINE}000524.htm`, `${ORTHO}dislocated-shoulder`],
  options: [],
  picture: () => ({
    base: { ...SHOULDER, deltoid: 0.1 }, spot: [-160, 1385, -26], spread: 34, dir: [-0.35, 0.1, 1], close: 92, tapR: 42,
    move: { parts: ['humerus'], by: [30, -36, 30] }, ice: SHOULDER_ICE,
  }),
  steps() {
    const out = { move: 1, sore: 0.6, puff: 3, hurt: { joint: 1 } };
    const tag = { title: t('Shoulder joint', 'La articulación') };
    return [
      { id: 'healthy', title: t('Your shoulder', 'Su hombro'), say: [t('Your arm bone is a ball. It sits in a small cup.', 'El hueso del brazo tiene una bola. Se apoya en una copa pequeña.')], tag, look: { skinFrom: 1 } },
      { id: 'wrong', title: t('What happened', 'Qué pasó'), say: [t('The ball came out of the cup.', 'La bola se salió de la copa.')], tag, look: { view: 'close', ...out } },
      { id: 'fixed', title: TITLE.did, say: [t('We put the ball back in the cup.', 'Pusimos la bola otra vez en la copa.'), t('The parts around it got stretched. They need time to heal.', 'Las partes de alrededor se estiraron. Necesitan tiempo para sanar.')], look: { view: 'close', slow: true, sore: 0.3, hurt: { joint: 0.7 } } },
      home([SUPPORT.sling, line('noReach', 'Do not lift your arm up high or out to the side', 'No levante el brazo muy alto ni hacia un lado'), DO.iceTime, DO.painPill, DO.bone], { hurt: { joint: 0.3 }, ice: 1 }),
      signs([line('jointOut', 'Your shoulder comes out again', 'El hombro se vuelve a salir', out), SIGN.fingers, line('armWeak', 'Your arm gets weak or numb', 'El brazo se pone débil o dormido'), SIGN.worse], { hurt: { joint: 0.7 }, sore: 0.5, halo: 1 }),
      tap({ view: 'whole' }, { view: 'close', hurt: { joint: 1 }, sore: 0.6 }),
    ];
  },
};

/* ---------- knee ---------- */

const KNEE = { femur: 1, tibia: 1, fibula: 1, kneecap: 1, acl: 1, pcl: 1, inner: 1, outer: 1, pads: 1, tendon: 0.8, skin: 0.28 };
const KNEE_SPOTS = {
  inner: { spot: [-40, 424, -24], dir: [0.75, 0.1, 1], parts: ['inner'] },
  outer: { spot: [-118, 432, -40], dir: [-1, 0.1, 0.7], parts: ['outer'] },
  deep: { spot: [-77, 441, -34], dir: [0.05, 0.05, 1], parts: ['acl'] },
  unsure: { spot: [-78, 436, -30], dir: [0.1, 0.05, 1], parts: ['inner', 'outer', 'acl', 'pads'] },
};
const kneeSprain = {
  id: 'knee_sprain', name: 'Knee sprain', region: 'knee', side: true,
  match: /^(?!.*(?:fractur|broken|\bfx\b)).*\b(?:knee|ACL|MCL|LCL|menisc\w*)\b/i,
  sources: [`${ORTHO}collateral-ligament-injuries/`, `${ORTHO}sprains-strains-and-other-soft-tissue-injuries/`],
  options: [option('where', 'Where', [['unsure', 'Not clear yet'], ['inner', 'Inner side'], ['outer', 'Outer side'], ['deep', 'Deep inside (ACL)']]), xrayOption, option('support', 'Support', [['kneeBrace', 'Brace'], ['none', 'None']]), option('crutches', 'Crutches', [[false, 'No'], [true, 'Yes']]), weightOption],
  picture({ where }) {
    const { spot, dir } = KNEE_SPOTS[where];
    const inside = where === 'deep' || where === 'unsure';
    return {
      base: { ...KNEE, ...(inside && { kneecap: 0.14, tendon: 0.12 }) }, spot, dir, tubes: { acl: { line: [[-69, 425, -23], [-73, 432, -28], [-80, 443, -36], [-86, 454, -42]], r: 3.8 } }, spread: inside ? 40 : 28, close: 72, tapR: inside ? 34 : 26,
      ice: { at: [-86, 442, 16], dir: [0, 0, 1], size: 48 }, wrap: { from: [-80, 545, -30], to: [-80, 325, -30], r: 100, color: 0x24507a },
    };
  },
  steps({ where, clear, support, crutches, weight }) {
    const parts = KNEE_SPOTS[where].parts;
    const all = (v) => Object.fromEntries(parts.map((p) => [p, v]));
    const deep = where === 'deep';
    const bad = { hurt: all(1), swell: all(deep || where === 'unsure' ? 0.5 : 1.4), sore: deep ? 0.35 : 0.6, puff: 7, ...(deep && { alpha: { femur: 0.3, kneecap: 0.08, tendon: 0.06, pads: 0.4 } }) };
    const tag = { title: where === 'unsure' ? t('The straps', 'Las bandas') : t('This strap', 'Esta banda'), name: t('knee ligament', 'ligamento de la rodilla') };
    return [
      { id: 'healthy', title: t('Your knee', 'Su rodilla'), say: [t('Straps hold your knee steady when you move.', 'Unas bandas mantienen firme la rodilla cuando se mueve.')], tag, look: { skinFrom: 1 } },
      {
        id: 'wrong', title: TITLE.wrong, tag, look: { view: 'close', ...bad },
        say: some(where === 'unsure' ? t('A strap got hurt. We cannot tell which one yet, because the knee is swollen.', 'Una banda se lastimó. Todavía no sabemos cuál, porque la rodilla está hinchada.') : t('This strap stretched too far. Now it is swollen and sore.', 'Esta banda se estiró demasiado. Ahora está hinchada y adolorida.'), clear && SAY.noBreak),
      },
      home([DO.iceTime, DO.legUp, DO.painPill], { hurt: all(0.3), sore: 0.2, puff: 2, ice: 1, slow: true }, [t('Ice helps with pain and swelling.', 'El hielo ayuda con el dolor y la hinchazón.')]),
      { ...home([SUPPORT[support], crutches && CRUTCHES, weight === 'none' ? line('noStep', 'Do not step on this leg yet', 'Todavía no apoye esta pierna') : line('step', 'Step only as much as feels OK', 'Apoye la pierna solo hasta donde lo tolere'), DO.bone], { hurt: all(0.3), wrap: support === 'none' ? 0 : 1 }, [t('A sprain can take weeks to heal.', 'Un esguince puede tardar semanas en sanar.')], TITLE.heal), id: 'heal' },
      signs([SIGN.toes, SIGN.calf, line('kneeLock', 'Your knee locks and will not bend', 'La rodilla se traba y no se dobla'), SIGN.fever], { ...bad, halo: 1 }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

/* ---------- back, neck, ribs ---------- */

const BACK = { spine: 1, pelvis: 1, discs: 1, disc: 1, legs: 0.85, skin: 0.3 };
const legsWeak = line('legWeak', 'Your legs get weak or numb', 'Las piernas se ponen débiles o dormidas');
const noControl = line('toilet', 'You cannot pee, or you leak pee or poop', 'No puede orinar, o se le sale la orina o las heces');
const wipe = line('numb', 'You feel numb where you wipe', 'Siente dormida la parte donde se limpia');

const backStrain = {
  id: 'back_strain', name: 'Low back strain', region: 'back',
  match: /\bback\b.*\b(?:pain|strain|sprain|spasm|hurt)|\b(?:pain|strain|sprain|spasm)\w*\b.*\bback\b|lumbago|low back|lumbar strain/i,
  sources: ['https://www.aafp.org/pubs/afp/issues/2012/0215/p343.html', 'https://www.ninds.nih.gov/Disorders/Patient-Caregiver-Education/Fact-Sheets/Low-Back-Pain-Fact-Sheet'],
  options: [],
  picture: () => ({
    base: { ...BACK, muscle: 0.92, spine: 0.95 }, spot: [0, 1010, -88], spread: 62, local: ['muscle'], dir: [-0.3, 0.15, -1], close: 135, tapR: 80,
    ice: { at: [0, 1005, -100], dir: [0, 0, -1], size: 62, warm: true },
  }),
  steps() {
    const bad = { hurt: { muscle: 1 }, swell: { muscle: 3 }, sore: 0.5 };
    return [
      { id: 'healthy', title: t('Your lower back', 'La parte baja de su espalda'), say: [t('Strong muscles hold your back up.', 'Unos músculos fuertes sostienen su espalda.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('These muscles are pulled and tight. That is why it hurts to move.', 'Estos músculos están estirados y tensos. Por eso le duele al moverse.')], tag: { title: t('Back muscles', 'Músculos de la espalda') }, look: { view: 'close', ...bad } },
      home([line('walk', 'Keep moving. Short walks help.', 'Siga moviéndose. Caminar un poco ayuda.'), DO.heat, DO.painPill, DO.noLift], { hurt: { muscle: 0.35 }, ice: 1, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('Most back pain gets better in a few weeks.', 'La mayoría de los dolores de espalda mejora en unas semanas.'), t('Moving helps more than staying in bed.', 'Moverse ayuda más que quedarse en la cama.')], look: { slow: true } },
      signs([legsWeak, noControl, wipe, SIGN.fever], { ...bad, view: 'whole', halo: 0 }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const NERVE_PATH = [[-14, 990, -24], [-20, 968, -26], [-30, 938, -29], [-44, 900, -39], [-54, 863, -62], [-72, 815, -54], [-79, 767, -37], [-76, 700, -28], [-74, 600, -33], [-80, 500, -46], [-84, 420, -62], [-88, 270, -50], [-84, 150, -60], [-70, 80, -62]];
const sciatica = {
  id: 'sciatica', name: 'Sciatica', region: 'back', side: true,
  match: /sciatic|radiculopath|(?:slipped|herniated|bulging) dis[ck]|back pain.*(?:down|leg)/i,
  sources: [`${ORTHO}sciatica`, `${ORTHO}herniated-disk-in-the-lower-back`],
  options: [],
  picture: () => ({
    base: { ...BACK, pelvis: 0.4, nerve: 1, roots: 1, legs: 0.6 }, spot: [-17, 996, -24], spread: 9, local: ['disc'], dir: [-0.75, 0.15, -1], close: 62, tapR: 38,
    path: { lines: [NERVE_PATH], color: 0xff5a3c, size: 4.2, count: 18, speed: 0.1, through: true },
    views: { whole: { dir: [-0.3, 0.1, -1], at: [-40, 660, -20], r: 420 } },
  }),
  steps() {
    const bad = { hurt: { disc: 1, nerve: 0.9 }, swell: { disc: 8, nerve: 0.5 } };
    const tag = { title: t('Nerve', 'Nervio'), name: t('sciatic nerve', 'nervio ciático'), at: [-78, 760, -37] };
    return [
      { id: 'healthy', title: t('Your back and leg', 'Su espalda y su pierna'), say: [t('A long nerve runs from your back down your leg.', 'Un nervio largo baja de la espalda por la pierna.')], tag, look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('A soft pad in your back is pushing on the nerve.', 'Una almohadilla blanda de la espalda empuja el nervio.')], tag: { title: t('Pad', 'Almohadilla'), name: t('disk', 'disco') }, look: { view: 'close', ...bad, alpha: { spine: 0.3, pelvis: 0.12, discs: 0.5 } } },
      { id: 'why', title: t('Why your leg hurts', 'Por qué le duele la pierna'), say: [t('The pain runs down the nerve, like a wire.', 'El dolor baja por el nervio, como por un cable.')], look: { ...bad, flow: 1 } },
      home([line('walk', 'Keep moving. Short walks help.', 'Siga moviéndose. Caminar un poco ayuda.'), DO.heat, DO.painPill, DO.noLift, DO.doctor], { hurt: { disc: 0.4, nerve: 0.4 }, swell: { disc: 4 }, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('Most people get better in weeks, with no surgery.', 'La mayoría de las personas mejora en semanas, sin cirugía.')], look: { slow: true } },
      signs([legsWeak, noControl, wipe, SIGN.fever], bad),
      tap({ view: 'whole' }, { view: 'close', ...bad }, t('Tap the place where the nerve gets pushed.', 'Toque el lugar donde algo empuja el nervio.')),
    ];
  },
};

const neckStrain = {
  id: 'neck_strain', name: 'Neck strain', region: 'neck',
  match: /\bneck\b.*\b(?:pain|strain|sprain|spasm|stiff|hurt)|\b(?:pain|strain|sprain|spasm)\w*\b.*\bneck\b|whiplash|cervical strain|torticollis/i,
  sources: [`${ORTHO}neck-sprain/`, 'https://medlineplus.gov/ency/article/003025.htm'],
  options: [xrayOption],
  picture: () => ({
    base: { skull: 1, spine: 1, discs: 1, muscle: 1, cape: 0.85, ribs: 0.8, skin: 0.28 }, spot: [0, 1475, -72], spread: 52, local: ['muscle', 'cape'], dir: [-0.6, 0.12, -1], close: 120, tapR: 70,
    views: { whole: { dir: [-0.8, 0.12, -1], at: [0, 1500, -10], r: 235 } },
    ice: { at: [0, 1470, -80], dir: [0, 0.15, -1], size: 44, warm: true },
  }),
  steps({ clear }) {
    const bad = { hurt: { muscle: 1, cape: 1 }, swell: { muscle: 1.5, cape: 1.5 }, sore: 0.5 };
    return [
      { id: 'healthy', title: t('Your neck', 'Su cuello'), say: [t('These muscles hold up your head.', 'Estos músculos sostienen su cabeza.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: some(t('The muscles are pulled and tight. That is why it hurts to turn your head.', 'Los músculos están estirados y tensos. Por eso le duele al girar la cabeza.'), clear && SAY.noBreak), tag: { title: t('Neck muscles', 'Músculos del cuello') }, look: { view: 'close', ...bad } },
      home([line('turnHead', 'Turn your head slowly, a few times a day', 'Gire la cabeza despacio, varias veces al día'), DO.heat, DO.painPill, DO.noLift], { hurt: { muscle: 0.3, cape: 0.3 }, ice: 1, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('It may feel worse the next day. Most people get better in a few weeks.', 'Puede sentirse peor al día siguiente. La mayoría de las personas mejora en unas semanas.')], look: { slow: true } },
      signs([line('armWeak', 'Your arm gets weak or numb', 'El brazo se pone débil o dormido'), line('legWeak', 'It gets hard to walk', 'Le cuesta caminar'), SIGN.neck, line('head', 'You get a very bad headache', 'Le da un dolor de cabeza muy fuerte')], { ...bad, view: 'whole' }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const rib = {
  id: 'rib_injury', name: 'Rib injury', region: 'chest', side: true,
  match: /\bribs?\b|chest wall (?:pain|injur|contus)/i,
  sources: [`${MEDLINE}000539.htm`, `${MEDLINE}000967.htm`],
  options: [option('broken', 'Rib', [[true, 'Broken'], [false, 'Bruised']])],
  picture: () => ({
    base: { ribs: 1, rib: 1, breastbone: 1, spine: 1, lungs: 0.55, skin: 0.26 }, spot: [-138, 1220, 10], spread: 30, local: ['rib', 'ribs'], dir: [-1, 0.12, 0.75], close: 72, tapR: 42,
    views: { whole: { dir: [-0.65, 0.1, 1], at: [-10, 1280, 0], r: 230 } },
    crack: [{ part: 'rib', at: [-138, 1221, 8], dir: [-0.08, -0.45, 1], shift: [-3, 2.5, 1], gap: 1.8 }],
    ice: { at: [-150, 1220, 10], dir: [-1, 0, 0.25], size: 44 },
  }),
  steps({ broken: yes }) {
    const bad = { crack: yes ? 1 : 0, hurt: { rib: 0.8, ribs: 0.25 }, sore: 0.7, puff: 3 };
    return some(
      { id: 'healthy', title: t('Your ribs', 'Sus costillas'), say: [t('Your ribs guard your lungs. They move with each breath.', 'Las costillas cuidan los pulmones. Se mueven cada vez que respira.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [yes ? t('This rib is broken. It hurts to breathe, cough, or move.', 'Esta costilla está rota. Le duele al respirar, toser o moverse.') : t('This rib is bruised. It hurts to breathe, cough, or move.', 'Esta costilla está golpeada. Le duele al respirar, toser o moverse.')], tag: { title: t('Rib', 'Costilla') }, look: { view: 'close', ...bad } },
      { id: 'breathe', title: t('Take deep breaths', 'Respire profundo'), say: [t('Small breaths can lead to a lung infection.', 'Respirar poco puede causar una infección en los pulmones.')], items: [line('lungsOpen', 'Take 10 slow, deep breaths each hour', 'Respire lento y profundo 10 veces cada hora'), line('hug', 'Hug a pillow when you cough', 'Abrace una almohada al toser'), line('noWrap', 'Do not wrap your chest', 'No se ponga una venda en el pecho')], look: { ...bad, sore: 0.3, swell: { lungs: 3 }, wave: 0 } },
      home([DO.painPill, DO.iceTime, DO.noLift, DO.doctor], { hurt: { rib: 0.3 }, crack: yes ? 1 : 0, ice: 1 }),
      { id: 'heal', title: TITLE.heal, say: [yes ? SIX : t('A bruised rib can hurt for a few weeks.', 'Una costilla golpeada puede doler unas semanas.')], look: { view: 'close', slow: true } },
      signs([SIGN.breath, SIGN.fever, line('bloodCough', 'You cough up blood', 'Tose sangre'), line('belly', 'Your belly hurts or gets hard', 'Le duele el abdomen o se pone duro')], { ...bad, halo: 1 }),
      tap({}, { view: 'close', ...bad }),
    );
  },
};

export default [ankleOuter, brokenAnkle, brokenFoot, brokenWrist, brokenFinger, brokenCollarbone, shoulderStrain, shoulderDislocation, kneeSprain, backStrain, sciatica, neckStrain, rib];
