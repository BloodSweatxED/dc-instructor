// Common medical complaints. See common.js for how lines work.
// These never name a cause the clinician did not pick, and always say that
// tests can miss things early.
// [CLINICIAN_REVIEW_NEEDED]: all wording, healing times, and warning signs.
import { DO, RIGHT, SAY, SIGN, TITLE, YES_NO, call911, checked, comeBack, home, line, option, pick, signs, some, t, tap, testOption } from './common.js';

/* ---------- chest ---------- */

const CHEST = { ribs: 0.22, rib: 0.22, breastbone: 0.22, spine: 0.5, heart: 1, vessels: 1, lungs: 0.42, airway: 0.8, food_tube: 0.9, stomach: 0.85, skin: 0.24 };
const chestCall = {
  back: line('chest', 'Your chest pain comes back and stays', 'El dolor de pecho vuelve y no se quita', { hurt: { heart: 1 } }),
  spread: line('armPain', 'Pain goes to your arm, jaw, or back', 'El dolor se va al brazo, la mandíbula o la espalda', { hurt: { heart: 1 } }),
};

const chestPain = {
  id: 'chest_pain', name: 'Chest pain', region: 'chest',
  match: /chest\b.*(?:pain|pressure|tight|discomfort)|\bACS\b|costochondritis|atypical chest|reflux|GERD|heartburn/i,
  sources: ['https://www.mskcc.org/cancer-care/patient-education/urgent-care-center-and-symptomatic-care-clinic-nursing-discharge-instructions-chest-pain', 'https://medlineplus.gov/ency/article/003079.htm'],
  options: [
    testOption('ecg', 'trop', 'xray', 'blood', 'ct'),
    option('cause', 'Likely cause', [['unknown', 'Not known'], ['muscle', 'Muscle or ribs'], ['acid', 'Acid reflux']]),
    option('smoke', 'Smokes', [[false, 'No'], [true, 'Yes']]),
  ],
  note: 'The line "no signs of a heart attack today" shows only when both the ECG and the troponin are ticked.',
  picture: () => ({
    base: CHEST, spot: [16, 1290, 60], spread: 60, close: 120,
    path: { lines: [[[62, 1190, 40], [30, 1215, 25], [6, 1235, 0], [1, 1290, -12], [2, 1360, -20], [2, 1440, -8]]], color: 0xf4c430, size: 3.6, count: 12, speed: 0.14, through: true },
  }),
  steps({ tests, cause, smoke }) {
    const causes = {
      unknown: [SAY.unknown, {}],
      muscle: [t('We think the pain is from your ribs and muscles.', 'Creemos que el dolor viene de las costillas y los músculos.'), { hurt: { ribs: 0.9, rib: 0.9, breastbone: 0.9 }, alpha: { ribs: 0.8, rib: 0.8, breastbone: 0.8 } }],
      acid: [t('We think acid is coming up from your stomach. It burns your food pipe.', 'Creemos que el ácido sube del estómago. Le quema el tubo de la comida.'), { hurt: { food_tube: 1, stomach: 0.5 }, flow: 1 }],
    }[cause];
    return some(
      { id: 'healthy', title: t('Inside your chest', 'Dentro de su pecho'), say: [t('Many parts sit close together in your chest.', 'Muchas partes están muy juntas en el pecho.')], look: { alpha: { skin: 0.4 }, skinFrom: 1 } },
      {
        id: 'can', title: TITLE.can, say: [t('Each of these parts can cause chest pain.', 'Cada una de estas partes puede causar dolor de pecho.')], signs: true, calm: true, look: {},
        items: [
          line('heart', 'Your heart', 'El corazón', { hurt: { heart: 1 } }), line('breath', 'Your lungs', 'Los pulmones', { hurt: { lungs: 0.9 } }),
          line('foodPipe', 'Your food pipe', 'El tubo de la comida', { hurt: { food_tube: 1, stomach: 0.6 } }), line('ribs', 'Your ribs and muscles', 'Las costillas y los músculos', { hurt: { ribs: 0.9, rib: 0.9, breastbone: 0.9 }, alpha: { ribs: 0.8, rib: 0.8, breastbone: 0.8 } }),
        ],
      },
      checked(tests, { halo: 0 }, some(tests.includes('ecg') && tests.includes('trop') && t('We did not see signs of a heart attack today.', 'Hoy no vimos señales de un ataque al corazón.'))),
      { id: 'cause', title: t('What we think', 'Qué creemos'), say: [causes[0]], look: causes[1] },
      home([cause === 'acid' && line('noFry', 'Eat small meals. Skip fried and spicy food.', 'Coma porciones pequeñas. Evite lo frito y lo picante.'), cause === 'acid' && line('bedUp', 'Do not lie down right after you eat', 'No se acueste justo después de comer'), cause === 'muscle' && DO.heat, line('sleep', 'Rest today and take it slow', 'Descanse hoy y vaya despacio'), smoke && line('noSmoke', 'Try to stop smoking. We can help.', 'Trate de dejar de fumar. Podemos ayudarle.'), DO.doctor], {}),
      signs([chestCall.back, SIGN.breath, chestCall.spread, line('sweat', 'You faint or break out in a sweat', 'Se desmaya o le da un sudor frío')], {}, TITLE.call),
      call911('Your chest pain comes back and stays.', 'El dolor de pecho vuelve y no se quita.', { hurt: { heart: 0.6 } }),
    );
  },
};

const TUBE_AIR = [
  [[0, 1475, 5], [0, 1420, 2], [0, 1360, -4], [-22, 1335, -12], [-50, 1310, -18], [-78, 1275, -20], [-96, 1235, -18]],
  [[0, 1475, 5], [0, 1420, 2], [0, 1360, -4], [26, 1332, -14], [54, 1305, -20], [80, 1272, -22], [98, 1235, -20]],
];
const asthma = {
  id: 'asthma', name: 'Asthma attack', region: 'chest',
  match: /asthma|wheez|reactive airway|bronchospasm/i,
  sources: ['https://medlineplus.gov/ency/article/000141.htm', 'https://medlineplus.gov/ency/patientinstructions/000062.htm'],
  options: [option('steroid', 'Steroid pills', YES_NO), option('daily', 'Daily controller', [[false, 'No'], [true, 'Yes']])],
  picture: () => ({
    base: { lungs: 0.26, airway: 1, tubes: 1, skin: 0.22 }, spot: [0, 1310, 0], spread: 60, close: 125, dir: [0, 0.05, 1], narrow: ['tubes'],
    path: { lines: TUBE_AIR, color: 0x8fd8ff, size: 3, count: 14, speed: 0.22, swing: true, through: true },
  }),
  steps({ steroid, daily }) {
    const bad = { narrow: 1.5, hurt: { tubes: 1 }, flow: 0.35 };
    const tag = { title: t('Air tubes', 'Tubos de aire'), at: [-50, 1310, -10] };
    return [
      { id: 'healthy', title: t('Your lungs', 'Sus pulmones'), say: [t('Air moves in and out through these tubes.', 'El aire entra y sale por estos tubos.')], tag, look: { flow: 1, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('The tubes got tight and puffy. The air could not get through.', 'Los tubos se apretaron y se hincharon. El aire no podía pasar.')], tag, look: { view: 'close', ...bad } },
      { id: 'fix', title: TITLE.did, say: [t('The medicine helps the tubes open up.', 'La medicina ayuda a abrir los tubos.')], look: { view: 'close', flow: 1, hurt: { tubes: 0.25 }, slow: true } },
      home([line('inhaler', 'Keep your quick inhaler with you', 'Lleve siempre su inhalador de rescate'), steroid && line('pills', 'Take the steroid pills until they are gone', 'Tome las pastillas de esteroides hasta terminarlas'), daily && line('clock', 'Use your daily inhaler each day, even when you feel well', 'Use su inhalador diario todos los días, aunque se sienta bien'), DO.noSmoke, DO.doctor], { flow: 1, hurt: { tubes: 0.2 } }),
      signs([line('inhaler', 'Your quick inhaler does not help', 'El inhalador de rescate no le ayuda'), line('breath', 'It is hard to talk or walk', 'Le cuesta hablar o caminar'), line('lips', 'Your lips turn blue or gray', 'Los labios se ponen azules o grises')], bad, TITLE.call),
      call911('Your quick inhaler does not help.', 'El inhalador de rescate no le ayuda.', bad),
    ];
  },
};

const highPressure = {
  id: 'high_bp', name: 'High blood pressure', region: 'chest',
  match: /high (?:blood pressure|bp)|hypertens|elevated (?:blood pressure|bp)|\bHTN\b/i,
  sources: ['https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings', 'https://www.acep.org/patient-care/clinical-policies/outpatient-management-asymptomatic-elevated-blood-pressure'],
  options: [option('pills', 'Blood pressure pills', [[false, 'Not today'], [true, 'Yes']])],
  picture: () => ({
    base: { ribs: 0.14, rib: 0.14, breastbone: 0.12, spine: 0.4, heart: 1, vessels: 0.8, aorta: 1, lungs: 0.16, skin: 0.26 }, spot: [16, 1330, 10], spread: 60, close: 135, wavy: ['aorta'],
    path: { lines: [[[15, 1322, 28], [2, 1362, 26], [4, 1392, 8], [16, 1385, -18], [18, 1340, -32], [14, 1260, -30], [6, 1160, -14], [3, 1060, -2], [2, 1035, 0]]], color: 0xffd0c4, size: 3.6, count: 20, speed: 0.24, through: true },
  }),
  steps({ pills }) {
    const bad = { hurt: { aorta: 0.9, heart: 0.4 }, swell: { aorta: 1.6 }, wave: 0.7, flow: 1 };
    const tag = { title: t('Blood vessel', 'Vaso sanguíneo'), at: [4, 1390, 10] };
    return [
      { id: 'healthy', title: t('Your heart', 'Su corazón'), say: [t('Your heart pumps blood through these tubes.', 'El corazón bombea la sangre por estos tubos.')], tag, look: { flow: 0.8, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('Your blood pushes too hard on the tubes.', 'La sangre empuja demasiado fuerte los tubos.')], tag, look: { view: 'close', ...bad } },
      { id: 'why', title: t('You may feel fine', 'Puede sentirse bien'), say: [t('But over time, it can hurt your heart, brain, and kidneys.', 'Pero con el tiempo, puede dañar el corazón, el cerebro y los riñones.')], look: bad },
      home([pills ? line('pills', 'Take your blood pressure pills each day', 'Tome sus pastillas para la presión todos los días') : null, line('cuff', 'Check your blood pressure at home', 'Mídase la presión en casa'), line('noSalt', 'Eat less salt', 'Coma menos sal'), line('walk', 'Walk most days', 'Camine casi todos los días'), DO.doctor], { flow: 0.8, hurt: { aorta: 0.2 }, slow: true }),
      signs([SIGN.chest, SIGN.breath, SIGN.stroke, line('eye', 'You cannot see or talk well', 'No puede ver o hablar bien')], bad, TITLE.call),
      pick(t('You feel fine. Do you still need to see your doctor?', 'Se siente bien. ¿Todavía necesita ver a su médico?'), line('doctor', 'Yes, I need to go', 'Sí, tengo que ir'), line('fine', 'No, I feel fine', 'No, me siento bien'), t('Yes. You cannot feel high blood pressure.', 'Sí. La presión alta no se siente.'), t('You still need to go. You cannot feel high blood pressure.', 'Aún tiene que ir. La presión alta no se siente.'), { flow: 0.8, hurt: { aorta: 0.5 } }),
    ];
  },
};

/* ---------- head ---------- */

const headache = {
  id: 'headache', name: 'Headache', region: 'head',
  match: /headache|migraine|head pain/i,
  sources: ['https://medlineplus.gov/ency/patientinstructions/000424.htm', 'https://medlineplus.gov/ency/article/003024.htm'],
  options: [testOption('exam', 'ct', 'blood')],
  picture: () => ({
    base: { skull: 1, jaw: 1, neck: 1, muscle: 0.82, arteries: 1, eyes: 1, ear: 0.4, skin: 0.26 }, spot: [-62, 1640, 30], spread: 60, close: 120, local: [], tapR: 60,
  }),
  steps({ tests }) {
    const bad = { hurt: { muscle: 0.85, arteries: 1 }, swell: { arteries: 0.5, muscle: 0.8 }, sore: 0.35 };
    return some(
      { id: 'healthy', title: t('Your head', 'Su cabeza'), say: [t('Muscles and blood vessels wrap around your head.', 'Unos músculos y vasos sanguíneos rodean su cabeza.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: t('Why it can hurt', 'Por qué puede doler'), say: [t('These parts can get tight and sore. That can cause a headache.', 'Estas partes pueden ponerse tensas y adoloridas. Eso puede causar dolor de cabeza.')], look: { ...bad } },
      checked(tests, { hurt: { muscle: 0.3 } }),
      home([line('dark', 'Rest in a dark, quiet room', 'Descanse en un cuarto oscuro y tranquilo'), DO.drink, DO.painPill, line('sleep', 'Eat and sleep at the same times each day', 'Coma y duerma a la misma hora todos los días'), DO.doctor], { hurt: { muscle: 0.25, arteries: 0.25 }, slow: true }),
      signs([line('head', 'It is the worst headache of your life', 'Es el peor dolor de cabeza de su vida'), SIGN.stroke, SIGN.neck, SIGN.confused], bad, TITLE.call),
      call911('You have a headache. Then one arm gets weak.', 'Tiene dolor de cabeza. Luego un brazo se pone débil.', bad),
    );
  },
};

const UP = (s) => [[s * 26, 1400, 0], [s * 30, 1445, 2], [s * 30, 1500, -2], [s * 26, 1560, -2], [s * 14, 1592, 8], [s * 20, 1630, 0], [s * 30, 1670, -10]];
const dizzy = {
  id: 'dizzy', name: 'Dizzy or fainted', region: 'head',
  match: /dizz|vertigo|light ?head|syncop|faint|passed out|\bBPPV\b/i,
  sources: ['https://medlineplus.gov/ency/article/007278.htm', 'https://medlineplus.gov/ency/article/000022.htm', 'https://medlineplus.gov/ency/patientinstructions/000745.htm', 'https://www.mayoclinic.org/diseases-conditions/vasovagal-syncope/symptoms-causes/syc-20350527'],
  options: [option('kind', 'What happened', [['faint', 'Fainted or almost fainted'], ['spin', 'Room spins (inner ear)']]), testOption('ecg', 'blood', 'exam', 'ct', 'urine')],
  picture: ({ kind }) => (kind === 'faint' ? {
    base: { brain: 1, stem: 1, carotids: 1, neck: 0.5, skin: 0.26, ear: 0.3 }, spot: [0, 1640, 20], spread: 60, close: 130, pale: ['brain', 'stem'], tapR: 70,
    path: { lines: [UP(-1), UP(1)], color: 0xff6a55, size: 2.8, count: 12, speed: 0.2, through: true },
  } : {
    base: { skull: 0.16, inner_ear: 1, ear: 0.6, canal: 0.4, eardrum: 0.9, ear_bones: 1, balance: 1, skin: 0.2 }, spot: [-37, 1583, -7], spread: 14, dir: [-0.75, 0.35, 1], close: 30, wavy: [], tapR: 14,
  }),
  steps({ kind, tests }) {
    if (kind === 'faint') {
      const bad = { pale: 1, flow: 0.25 };
      return some(
        { id: 'healthy', title: t('Your brain', 'Su cerebro'), say: [t('Your heart sends blood up to your brain.', 'El corazón manda sangre hacia el cerebro.')], look: { flow: 1, skinFrom: 1 } },
        { id: 'wrong', title: t('What happened', 'Qué pasó'), say: [t('For a short time, not enough blood got to your brain. So you felt faint.', 'Por un momento, no llegó suficiente sangre al cerebro. Por eso sintió que se desmayaba.')], look: bad },
        checked(tests, { flow: 1 }),
        home([line('stand', 'Sit first, then stand up slowly', 'Primero siéntese, luego párese despacio'), DO.drink, line('legsUp', 'Feel faint? Lie down and lift your legs.', '¿Siente que se desmaya? Acuéstese y levante las piernas.'), line('noDrive', 'Ask us when it is safe to drive', 'Pregúntenos cuándo es seguro manejar'), DO.doctor], { flow: 1 }),
        signs([line('faint', 'You faint again', 'Se desmaya otra vez'), SIGN.chest, line('heart', 'Your heart races or skips', 'El corazón late muy rápido o se salta latidos'), SIGN.stroke], bad, TITLE.call),
        pick(t('You feel faint. What do you do first?', 'Siente que se desmaya. ¿Qué hace primero?'), line('legsUp', 'Lie down and lift my legs', 'Acostarme y levantar las piernas'), line('stand', 'Get up and walk', 'Pararme y caminar'), t('Yes. That helps blood get to your brain.', 'Sí. Eso ayuda a que la sangre llegue al cerebro.'), t('Do not walk. Lie down and lift your legs.', 'No camine. Acuéstese y levante las piernas.'), { flow: 0.6, pale: 0.4 }),
      );
    }
    const bad = { hurt: { inner_ear: 1 }, halo: 0 };
    const tag = { title: t('Inner ear', 'Oído interno'), at: 'inner_ear' };
    return some(
      { id: 'healthy', title: t('Deep in your ear', 'Dentro de su oído'), say: [t('This tiny part tells you which way is up.', 'Esta parte pequeña le dice dónde es arriba.')], tag, look: { view: 'close' } },
      { id: 'wrong', title: TITLE.wrong, say: [t('It is sending the wrong signal. So it feels like the room spins.', 'Está mandando una señal equivocada. Por eso siente que el cuarto da vueltas.')], tag, look: { view: 'close', ...bad } },
      checked(tests, {}),
      home([line('sit', 'Sit down as soon as you feel dizzy', 'Siéntese en cuanto sienta mareo'), line('turnHead', 'Move your head slowly', 'Mueva la cabeza despacio'), line('noDrive', 'Do not drive while you feel dizzy', 'No maneje mientras sienta mareo'), DO.doctor], { hurt: { inner_ear: 0.4 } }),
      signs([SIGN.stroke, line('eye', 'You cannot see or talk well', 'No puede ver o hablar bien'), line('legWeak', 'You cannot walk on your own', 'No puede caminar sin ayuda'), line('head', 'You get a very bad headache', 'Le da un dolor de cabeza muy fuerte')], bad, TITLE.call),
      call911('The room spins. Then you cannot talk well.', 'El cuarto da vueltas. Luego no puede hablar bien.', bad),
    );
  },
};

const SIDE_VIEW = { dir: [-1, 0.06, 0.14] };
const THROAT = { nose: 1, sinus: 1, throat: 1, palate: 1, tongue: 1, flap: 1, windpipe: 0.9, food_tube: 0.8, neck: 0.4, skin: 0.24 };
const cold = {
  id: 'cold_flu', name: 'Cold or flu', region: 'head',
  match: /\b(?:cold|flu|influenza|URI|cough|congest\w*|COVID\w*|RSV|sinusitis|bronchitis|viral (?:illness|syndrome|infection))\b|upper respiratory|runny nose/i,
  sources: ['https://www.cdc.gov/common-cold/treatment', 'https://www.cdc.gov/flu/signs-symptoms/index.html', 'https://www.cdc.gov/common-cold/about/index.html'],
  options: [option('kind', 'Which', [['cold', 'Cold or other virus'], ['flu', 'Flu or COVID']]), option('antiviral', 'Antiviral pills', [[false, 'No'], [true, 'Yes']])],
  picture: () => ({ base: THROAT, spot: [-14, 1570, 60], spread: 40, ...SIDE_VIEW, close: 88, views: { whole: { dir: [-1, 0.06, 0.2], at: [0, 1560, 10], r: 150 } } }),
  steps({ antiviral }) {
    const bad = { hurt: { nose: 1, sinus: 0.8, throat: 0.9, palate: 0.6 }, swell: { nose: 1.2, throat: 0.8 } };
    return [
      { id: 'healthy', title: t('Your nose and throat', 'Su nariz y garganta'), say: [t('Air goes in your nose and down your throat.', 'El aire entra por la nariz y baja por la garganta.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('A virus made these parts sore and puffy.', 'Un virus irritó e hinchó estas partes.'), t('Antibiotics do not kill a virus.', 'Los antibióticos no matan los virus.')], look: { view: 'close', ...bad } },
      home([DO.rest, DO.drink, antiviral && line('pills', 'Take your virus medicine just as we told you', 'Tome su medicina contra el virus tal como le dijimos'), line('pill', 'Take fever medicine as the label says', 'Tome medicina para la fiebre como dice la etiqueta'), DO.hands, line('home', 'Stay home until your fever is gone for a day', 'Quédese en casa hasta pasar un día sin fiebre')], { hurt: { nose: 0.5, throat: 0.5 }, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('Most people feel better in about a week. The cough can last 2 weeks.', 'La mayoría de las personas mejora en una semana. La tos puede durar 2 semanas.')], look: { slow: true } },
      signs([SIGN.breath, SIGN.chest, SIGN.confused, line('fever', 'Your fever goes away, then comes back', 'La fiebre se va y luego regresa'), SIGN.noPee], bad),
      comeBack('You feel better. Then the fever comes back and it is hard to breathe.', 'Se siente mejor. Luego vuelve la fiebre y le cuesta respirar.', bad),
    ];
  },
};

const soreThroat = {
  id: 'sore_throat', name: 'Sore throat', region: 'head',
  match: /sore throat|pharyngitis|tonsil|\bstrep\b|throat pain/i,
  sources: ['https://www.cdc.gov/sore-throat/about/index.html', 'https://www.cdc.gov/group-a-strep/hcp/clinical-guidance/strep-throat.html', 'https://medlineplus.gov/ency/article/000986.htm'],
  options: [option('germ', 'Cause', [['virus', 'Virus'], ['strep', 'Strep']])],
  picture: () => ({ base: { ...THROAT, tonsils: 1, nose: 0.5, sinus: 0.4 }, spot: [-15, 1533, 21], spread: 22, ...SIDE_VIEW, close: 62, tapR: 26, views: { whole: { dir: [-1, 0.06, 0.2], at: [0, 1550, 10], r: 140 } } }),
  steps({ germ }) {
    const strep = germ === 'strep';
    const bad = { hurt: { throat: 0.9, tonsils: 1, palate: 0.6 }, swell: { tonsils: 2.4, throat: 0.6 }, halo: 0 };
    const tag = { title: t('Tonsils', 'Amígdalas') };
    return [
      { id: 'healthy', title: t('Your throat', 'Su garganta'), say: [t('Food and air go down your throat.', 'La comida y el aire bajan por la garganta.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('Your throat is red and swollen. That is why it hurts to swallow.', 'Su garganta está roja e hinchada. Por eso le duele al tragar.')], tag, look: { view: 'close', ...bad } },
      { id: 'why', title: t('What caused it', 'Qué lo causó'), say: strep ? [t('A germ called strep. Antibiotics kill this germ.', 'Un germen llamado estreptococo. Los antibióticos matan este germen.')] : [SAY.virus], look: { view: 'close', ...bad } },
      home([strep && DO.antibiotic, line('drink', 'Sip cool or warm drinks', 'Tome bebidas frías o tibias a sorbos'), DO.painPill, strep ? line('home', 'Stay home until your fever is gone and you have had a day of medicine', 'Quédese en casa hasta no tener fiebre y llevar un día con la medicina') : DO.hands], { hurt: { throat: 0.4, tonsils: 0.5 }, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [strep ? t('You should feel better in 2 days. Tell us if you do not.', 'Debe sentirse mejor en 2 días. Avísenos si no mejora.') : t('Most sore throats get better in about a week.', 'La mayoría de los dolores de garganta mejora en una semana.')], look: { slow: true } },
      signs([line('drool', 'You cannot swallow your spit', 'No puede tragar su saliva'), SIGN.breath, line('jaw', 'You cannot open your mouth all the way', 'No puede abrir bien la boca'), SIGN.neck], bad),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const EAR = { skull: 0.14, ear: 0.7, canal: 0.5, eardrum: 1, middle_ear: 0.4, ear_bones: 1, inner_ear: 1, ear_tube: 0.8, skin: 0.2 };
const ear = {
  id: 'ear_infection', name: 'Ear infection', region: 'head', side: true,
  match: /\bear\b|otitis|earache|swimmer/i,
  sources: ['https://www.cdc.gov/ear-infection/about/index.html', 'https://www.cdc.gov/antibiotic-use/media/pdfs/watchfulwaitingear-p.pdf', 'https://www.cdc.gov/healthy-swimming/prevention/preventing-swimmers-ear.html'],
  options: [option('where', 'Where', [['middle', 'Behind the eardrum'], ['canal', "Ear canal (swimmer's ear)"]]), option('plan', 'Antibiotic', [['now', 'Start now'], ['wait', 'Wait and see'], ['drops', 'Ear drops'], ['none', 'None']])],
  picture: ({ where }) => ({
    base: EAR, spot: where === 'middle' ? [-42, 1578, -1.5] : [-58, 1577, 0], spread: 9, dir: [-0.5, 0.3, 1], close: 27, tapR: 9,
    views: { whole: { dir: [-1, 0.1, 0.75], at: [-10, 1580, 0], r: 140 }, near: { dir: [-0.5, 0.3, 1], at: [-56, 1578, 0], r: 36 } },
  }),
  steps({ where, plan }) {
    const middle = where === 'middle';
    const bad = middle ? { hurt: { middle_ear: 1, eardrum: 0.9 }, swell: { middle_ear: 0.6, eardrum: 0.4 }, alpha: { middle_ear: 0.75 } } : { hurt: { canal: 1 }, swell: { canal: -1.2 } };
    const tag = middle ? { title: t('Eardrum', 'Tímpano') } : { title: t('Ear canal', 'Canal del oído') };
    return [
      { id: 'healthy', title: t('Your ear', 'Su oído'), say: [t('Sound goes in this tunnel and moves your eardrum.', 'El sonido entra por este túnel y mueve el tímpano.')], look: { view: 'near' } },
      { id: 'wrong', title: TITLE.wrong, say: [middle ? t('Fluid is stuck behind your eardrum. It pushes on the eardrum, and that hurts.', 'Hay líquido atrapado detrás del tímpano. Empuja el tímpano y eso duele.') : t('The skin in the tunnel is sore and swollen.', 'La piel del túnel está irritada e hinchada.')], tag, look: { view: 'close', ...bad } },
      home([
        plan === 'now' && DO.antibiotic, plan === 'wait' && line('twoDays', 'Wait 2 to 3 days. Start the antibiotic only if it is not better.', 'Espere de 2 a 3 días. Empiece el antibiótico solo si no mejora.'),
        plan === 'drops' && line('drops', 'Use the ear drops just as we told you', 'Use las gotas para el oído tal como le dijimos'), !middle && line('earDry', 'Keep water out of your ear', 'Que no le entre agua al oído'), line('noSwab', 'Do not put anything in your ear', 'No se meta nada en el oído'), DO.painPill,
      ], { hurt: { [middle ? 'middle_ear' : 'canal']: 0.5 }, view: 'near', slow: true }),
      { id: 'heal', title: TITLE.heal, say: some(plan === 'wait' && t('Many ear infections get better on their own.', 'Muchas infecciones de oído mejoran solas.'), t('You should feel better in 2 to 3 days.', 'Debe sentirse mejor en 2 o 3 días.')), look: { view: 'near', slow: true } },
      signs([line('earRed', 'It gets red or swollen behind your ear', 'Se pone rojo o hinchado detrás de la oreja'), SIGN.neck, line('face', 'One side of your face droops', 'Se le cae un lado de la cara'), line('dizzy', 'You get very dizzy', 'Se marea mucho')], { view: 'near', ...bad }),
      comeBack('It gets red and swollen behind your ear.', 'Se pone rojo e hinchado detrás de la oreja.', { view: 'near', ...bad }),
    ];
  },
};

/* ---------- belly ---------- */

const BELLY = { liver: 0.75, gallbladder: 1, stomach: 1, duodenum: 0.8, small_bowel: 0.95, pouch: 1, rising: 1, across: 1, falling: 1, bend: 1, end: 1, kidneys: 1, ureters: 1, bladder: 1, pelvis: 0.3, spine: 0.6, skin: 0.26 };
const COLON = (v) => ({ pouch: v, rising: v, across: v, falling: v, bend: v, end: v });

const bellyPain = {
  id: 'belly_pain', name: 'Belly pain', region: 'gut',
  match: /(?:abd\w*|belly|stomach|epigastric|flank|pelvic)\b.*(?:pain|ache|cramp)|\b[RL][LU]Q\b|\bgastritis\b/i,
  sources: ['https://medlineplus.gov/abdominalpain.html', 'https://medlineplus.gov/ency/article/001927.htm'],
  options: [testOption('blood', 'urine', 'ct', 'us', 'exam'), option('recheck', 'Recheck', [[false, 'With own doctor'], [true, 'Back here tomorrow']])],
  picture: () => ({ base: BELLY, spot: [0, 1020, 60], spread: 90, close: 150 }),
  steps({ tests, recheck }) {
    const all = { hurt: { small_bowel: 0.6 }, sore: 0.2 };
    return some(
      { id: 'healthy', title: t('Inside your belly', 'Dentro de su abdomen'), say: [t('Many parts sit close together in your belly.', 'Muchas partes están muy juntas en el abdomen.')], look: { skinFrom: 1 } },
      {
        id: 'can', title: TITLE.can, say: [t('Each of these parts can cause belly pain.', 'Cada una de estas partes puede causar dolor de abdomen.')], signs: true, calm: true, look: {},
        items: [
          line('stomach', 'Your stomach', 'El estómago', { hurt: { stomach: 1 } }), line('bowel', 'Your bowels', 'Los intestinos', { hurt: { small_bowel: 0.9, ...COLON(0.9) } }),
          line('gallbag', 'Your liver and gallbladder', 'El hígado y la vesícula', { hurt: { gallbladder: 1, liver: 0.7 } }), line('kidney', 'Your kidneys and bladder', 'Los riñones y la vejiga', { hurt: { kidneys: 1, ureters: 1, bladder: 1 }, alpha: { small_bowel: 0.12, liver: 0.25, stomach: 0.3, ...COLON(0.2) } }),
        ],
      },
      checked(tests, {}),
      { id: 'cause', title: t('What we think', 'Qué creemos'), say: [SAY.unknown, t('Belly pain often goes away on its own.', 'El dolor de abdomen muchas veces se quita solo.')], look: all },
      home([line('food', 'Start with small sips and plain food', 'Empiece con sorbos pequeños y comida simple'), DO.rest, recheck ? line('hospital', 'Come back tomorrow so we can check you again', 'Regrese mañana para revisarle otra vez') : DO.doctor], {}),
      signs([line('worse', 'The pain gets worse or stays in one spot', 'El dolor empeora o se queda en un solo lugar', { hurt: { pouch: 1, small_bowel: 0.5 } }), SIGN.vomit, SIGN.fever, SIGN.blood, SIGN.faint], all),
      comeBack('The pain moves to one spot and gets worse.', 'El dolor se va a un solo lugar y empeora.', { hurt: { pouch: 1 } }),
    );
  },
};

const stomachBug = {
  id: 'stomach_bug', name: 'Stomach bug', region: 'gut',
  match: /gastroenter|stomach (?:bug|flu|virus)|vomit|diarrh|nausea|food poison|norovirus|\bN\/?V(?:\/?D)?\b/i,
  sources: ['https://www.cdc.gov/norovirus/about/index.html', 'https://www.cdc.gov/norovirus/prevention/index.html'],
  options: [option('nausea', 'Nausea medicine', [[true, 'Yes'], [false, 'No']])],
  picture: () => ({ base: { ...BELLY, liver: 0.3, kidneys: 0.5, bladder: 0.6, ureters: 0.4 }, spot: [0, 1020, 60], spread: 90, close: 150, wavy: ['stomach', 'small_bowel', 'across', 'falling', 'bend', 'rising', 'pouch'] }),
  steps({ nausea }) {
    const bad = { hurt: { stomach: 1, small_bowel: 0.9 }, wave: 1.3 };
    return [
      { id: 'healthy', title: t('Your stomach and bowels', 'Su estómago e intestinos'), say: [t('Food goes down here. Your body takes in water along the way.', 'La comida baja por aquí. El cuerpo toma agua en el camino.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('A germ made your stomach and bowels sore. They push everything out fast.', 'Un germen irritó su estómago e intestinos. Sacan todo muy rápido.')], look: bad },
      { id: 'why', title: t('Your body loses water', 'Su cuerpo pierde agua'), say: [t('You need to put that water back.', 'Necesita reponer esa agua.')], items: [line('sip', 'Take small sips, all day long', 'Tome sorbos pequeños todo el día'), line('drink', 'Water, broth, or sports drinks are fine', 'Agua, caldo o bebidas deportivas están bien')], look: bad },
      home([nausea && line('pill', 'Take the nausea medicine as the label says', 'Tome la medicina para las náuseas como dice la etiqueta'), line('food', 'Eat plain food when you feel ready', 'Coma comida simple cuando tenga ganas'), line('wash', 'Wash your hands with soap and water', 'Lávese las manos con agua y jabón'), line('home', 'Do not cook for others until 2 days after you feel better', 'No cocine para otros hasta 2 días después de mejorar')], { hurt: { stomach: 0.4, small_bowel: 0.4 }, wave: 0.4, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('Most people get better in 1 to 3 days.', 'La mayoría de las personas mejora en 1 a 3 días.')], look: { slow: true } },
      signs([line('vomit', 'You cannot keep water down', 'No puede retener ni el agua'), line('dizzy', 'You feel very dizzy when you stand', 'Se marea mucho al pararse'), SIGN.noPee, SIGN.blood, SIGN.worse], bad),
      comeBack('You cannot keep water down.', 'No puede retener ni el agua.', bad),
    ];
  },
};

const PEE = { kidneys: 1, ureters: 1, bladder: 1, pelvis: 0.35, spine: 0.8, ribs: 0.2, skin: 0.28 };
const uti = {
  id: 'uti', name: 'Bladder or kidney infection', region: 'gut',
  match: /\bUTI\b|urinary tract|cystitis|bladder infection|pyelo|kidney infection|dysuria|burning (?:with|when) (?:urin|pee)/i,
  sources: ['https://www.cdc.gov/uti/about/index.html', 'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-infection-pyelonephritis/symptoms-causes'],
  options: [option('where', 'Where', [['bladder', 'Bladder'], ['kidney', 'Kidney']])],
  picture: ({ where }) => ({
    base: PEE, spot: where === 'kidney' ? [-69, 1098, -20] : [0, 857, 10], spread: 40, close: where === 'kidney' ? 90 : 72, tapR: where === 'kidney' ? 90 : 40,
    views: { whole: { dir: [0, 0.08, 1], at: [0, 990, 10], r: 200 } }, wavy: ['bladder'],
    path: { lines: [[[-52, 1085, -20], [-46, 1040, -14], [-40, 980, -12], [-42, 920, -34], [-22, 866, -20]], [[50, 1098, -18], [44, 1045, -12], [40, 980, -10], [42, 920, -34], [22, 866, -20]]], color: 0xf6d95b, size: 2.8, count: 10, speed: 0.12, through: true },
  }),
  steps({ where }) {
    const kidney = where === 'kidney';
    const bad = kidney ? { hurt: { kidneys: 1, ureters: 0.8, bladder: 0.7 }, swell: { kidneys: 2 } } : { hurt: { bladder: 1 }, swell: { bladder: 2 }, wave: 0.4 };
    const tag = kidney ? { title: t('Kidney', 'Riñón') } : { title: t('Bladder', 'Vejiga') };
    return [
      { id: 'healthy', title: t('Where pee is made', 'Dónde se forma la orina'), say: [t('Your kidneys make pee. Your bladder holds it.', 'Los riñones hacen la orina. La vejiga la guarda.')], look: { flow: 1, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [kidney ? t('Germs went up to your kidney. That is why your back or side hurts.', 'Los gérmenes subieron al riñón. Por eso le duele la espalda o el costado.') : t('Germs got into your bladder. That is why it burns when you pee.', 'Los gérmenes entraron a la vejiga. Por eso le arde al orinar.')], tag, look: { view: kidney ? 'whole' : 'close', ...bad } },
      home([DO.antibiotic, line('pills', 'Take all of it, even if you feel better', 'Tómelo todo, aunque se sienta mejor'), DO.drink, DO.painPill, DO.doctor], { flow: 1, hurt: { bladder: 0.35, kidneys: kidney ? 0.35 : 0 }, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('You should feel better in 2 to 3 days. Tell us if you do not.', 'Debe sentirse mejor en 2 o 3 días. Avísenos si no mejora.')], look: { flow: 1, slow: true } },
      signs([SIGN.fever, kidney ? SIGN.worse : line('backPain', 'Your back or side hurts', 'Le duele la espalda o el costado', { hurt: { kidneys: 1, bladder: 0.7 } }), line('vomit', 'You throw up your medicine', 'Vomita la medicina'), SIGN.confused], bad),
      comeBack('You get chills and throw up your medicine.', 'Le dan escalofríos y vomita la medicina.', bad),
    ];
  },
};

/* ---------- leg ---------- */

const VEIN = [[-60, 60, -62], [-64, 150, -59], [-69, 246, -47], [-78, 333, -50], [-81, 380, -64], [-84, 428, -71], [-81, 519, -29], [-72, 610, 8], [-65, 699, 36], [-43, 859, 49], [-26, 940, 10], [-14, 1030, 8], [-13, 1150, 20], [-13, 1255, 25]];
const legClot = {
  id: 'leg_clot', name: 'Leg swelling or clot', region: 'leg', side: true,
  match: /\bDVT\b|deep vein|leg\b.*(?:swell|clot|edema)|(?:swell\w*|clot|edema)\b.*\bleg|calf (?:pain|swell)/i,
  sources: ['https://medlineplus.gov/ency/patientinstructions/000027.htm', 'https://www.nhlbi.nih.gov/health/venous-thromboembolism/recovery', 'https://www.cdc.gov/cancer-survivors/patients/blood-clots.html'],
  options: [option('clot', 'Clot', [[true, 'Clot found'], [false, 'No clot seen']]), option('rescan', 'Repeat scan', [[false, 'No'], [true, 'In about a week']])],
  picture: ({ side }) => ({
    fixed: ['heart', 'lungs', 'up_vein'], tubes: { vein: { line: VEIN.slice(0, -2).map(([x, y, z]) => [side === 'left' && y > 1000 ? -x : x, y, z]), r: 5 } }, base: { bones: 0.42, calf: 0.16, vein: 1, up_vein: 1, heart: 1, lungs: 0.6, skin: 0.28 }, spot: [-83, 420, -66], spread: 95, dir: [-0.35, 0.08, -1], close: 105, tapR: 60,
    path: { lines: [VEIN.map(([x, y, z]) => [side === 'left' && y > 1000 ? -x : x, y, z])], color: 0x9fd0ff, size: 5, count: 26, speed: 0.07, through: true },
    plugs: [{ at: [-84, 424, -70], size: [8, 26, 8], color: 0x5a0d12, rough: 0.16 }],
    views: { whole: { dir: [-0.3, 0.06, -1], at: [-40, 640, -20], r: 660 }, leg: { dir: [-0.3, 0.06, -1], at: [-80, 330, -30], r: 330 } },
  }),
  steps({ clot, rescan }) {
    const bad = clot ? { plug: 1, sore: 0.45, puff: 9, flow: 0.2, hurt: { vein: 0.2 } } : { sore: 0.35, puff: 9, flow: 0.6 };
    const again = rescan && line('sound', 'Come back for one more scan in about a week', 'Regrese para otro ultrasonido en una semana');
    return some(
      { id: 'healthy', title: t('Your leg', 'Su pierna'), say: [t('This tube takes blood from your leg up to your heart.', 'Este tubo lleva la sangre de la pierna al corazón.')], tag: { title: t('Vein', 'Vena'), at: [-81, 519, -29] }, look: { flow: 1, skinFrom: 1 } },
      clot
        ? { id: 'wrong', title: TITLE.wrong, say: [t('A blood clot is stuck in the tube. Blood backs up, so your leg swells.', 'Un coágulo de sangre está atorado en el tubo. La sangre se acumula y la pierna se hincha.')], tag: { title: t('Blood clot', 'Coágulo') }, look: { view: 'close', ...bad } }
        : { id: 'wrong', title: TITLE.wrong, say: [t('Your leg is swollen. We did not see a blood clot today.', 'Su pierna está hinchada. Hoy no vimos un coágulo de sangre.')], look: { view: 'leg', ...bad } },
      clot && { id: 'why', title: t('What the medicine does', 'Qué hace la medicina'), say: [t('Blood thinners stop the clot from growing. Your body breaks it down over time.', 'Los anticoagulantes evitan que el coágulo crezca. Con el tiempo, el cuerpo lo deshace.')], look: { view: 'close', plug: 0.35, flow: 0.8, slow: true } },
      home(clot
        ? [line('pills', 'Take your blood thinner each day. Do not skip.', 'Tome su anticoagulante todos los días. No se salte ninguno.'), line('askPill', 'Ask us before you take any other pain pill', 'Pregúntenos antes de tomar otra pastilla para el dolor'), line('walk', 'Walk as much as feels OK', 'Camine hasta donde se sienta bien'), again, DO.doctor]
        : [DO.legUp, line('walk', 'Walk as much as feels OK', 'Camine hasta donde se sienta bien'), again, DO.doctor], { view: 'leg', ...bad, plug: clot ? 0.4 : 0, sore: 0.2, puff: 4, flow: 0.8, slow: true }),
      signs([
        line('chest', 'Your chest hurts or it is hard to breathe', 'Le duele el pecho o le cuesta respirar', { view: 'whole', hurt: { lungs: 0.9 } }), line('bloodCough', 'You cough up blood', 'Tose sangre', { view: 'whole', hurt: { lungs: 0.9 } }),
        ...(clot ? [line('hitHead', 'You fall and hit your head', 'Se cae y se golpea la cabeza', { view: 'whole' }), line('bleedStop', 'You bleed and it will not stop', 'Sangra y no se detiene', { view: 'whole' })] : [line('faint', 'You faint or almost faint', 'Se desmaya o casi se desmaya', { view: 'whole' })]),
      ], bad, TITLE.call),
      call911('Your chest hurts and it is hard to breathe.', 'Le duele el pecho y le cuesta respirar.', { ...bad, view: 'whole', hurt: { lungs: 0.8 } }),
    );
  },
};

/* ---------- skin ---------- */

const rash = {
  id: 'rash', name: 'Rash or hives', region: 'skin',
  match: /\brash|hives|urticaria|dermatitis|itch|allergic reaction|poison ivy|eczema/i,
  sources: ['https://medlineplus.gov/ency/article/000845.htm', 'https://www.aad.org/public/diseases/a-z/hives-self-care', 'https://www.aad.org/public/diseases/a-z/hives-overview'],
  options: [option('kind', 'Which', [['hives', 'Hives'], ['rash', 'Other rash']])],
  picture: ({ kind }) => ({ kind, spot: [0, 0, 6] }),
  steps({ kind }) {
    const hives = kind === 'hives';
    const bad = { bumps: 1, sore: 1 };
    return [
      { id: 'healthy', title: t('Your skin, up close', 'Su piel, de cerca'), say: [t('This is a small block of skin. You can see the layers inside.', 'Este es un pedazo pequeño de piel. Se ven las capas de adentro.')], look: {} },
      { id: 'wrong', title: TITLE.wrong, say: [hives ? t('Your body reacted to something. Fluid leaked out and made itchy bumps.', 'Su cuerpo reaccionó a algo. Salió líquido y se formaron ronchas que pican.') : t('Your skin is red and sore. Many things can cause a rash.', 'Su piel está roja e irritada. Muchas cosas pueden causar un sarpullido.')], look: { view: 'close', ...bad } },
      home([line('pill', 'Take your itch medicine as the label says', 'Tome su medicina para la picazón como dice la etiqueta'), line('cool', 'Put a cool, wet cloth on it', 'Póngase un paño frío y húmedo'), line('noScratch', 'Try not to scratch', 'Trate de no rascarse'), line('stop', 'Stay away from what may have caused it', 'Aléjese de lo que pudo causarlo')], { bumps: 0.4, sore: 0.4, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [hives ? t('One bump can fade in a day. New ones may come for days or weeks.', 'Una roncha puede quitarse en un día. Pueden salir más por días o semanas.') : t('See your doctor if it is not better in a week.', 'Vea a su médico si no mejora en una semana.')], look: { slow: true } },
      signs([line('lips', 'Your lips, tongue, or face swell', 'Se le hinchan los labios, la lengua o la cara'), line('breath', 'It is hard to breathe or swallow', 'Le cuesta respirar o tragar'), SIGN.faint], { view: 'top', ...bad }, TITLE.call),
      call911('Your tongue swells and it is hard to breathe.', 'Se le hincha la lengua y le cuesta respirar.', { view: 'top', ...bad }),
    ];
  },
};

export default [chestPain, bellyPain, headache, cold, stomachBug, asthma, dizzy, soreThroat, ear, uti, rash, legClot, highPressure];
