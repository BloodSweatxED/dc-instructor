// Problems a surgeon may treat. See common.js for how lines work.
// [CLINICIAN_REVIEW_NEEDED]: all wording, healing times, and warning signs.
import { DO, SIGN, TITLE, comeBack, home, line, option, pick, signs, some, t, tap } from './common.js';

const NIDDK = 'https://www.niddk.nih.gov/health-information/digestive-diseases/';
const GUT = { liver: 0.35, stomach: 0.4, small_bowel: 0.22, pouch: 0.6, rising: 0.6, across: 0.6, falling: 0.6, bend: 0.6, end: 0.6, pelvis: 0.4, spine: 0.6, skin: 0.26 };

const gallstones = {
  id: 'gallstones', name: 'Gallstones', region: 'gut',
  match: /gall ?(?:stone|bladder)|biliary colic|cholelith|cholecyst/i,
  sources: [`${NIDDK}gallstones/symptoms-causes`, `${NIDDK}gallstones/treatment`],
  options: [option('surgeon', 'Surgeon visit', [[true, 'Yes'], [false, 'Own doctor first']])],
  picture: () => ({
    base: { ...GUT, liver: 0.3, stomach: 0.7, small_bowel: 0.12, across: 0.25, rising: 0.3, gallbladder: 0.42, ducts: 0.6, duodenum: 0.8, ribs: 0.2 }, spot: [-57, 1128, 55], spread: 30, dir: [-0.35, 0.1, 1], close: 58, tapR: 28, wavy: ['gallbladder'],
    plugs: [
      { at: [-58, 1118, 57], size: [6, 5.4, 6], color: 0xd9c27a, seed: 1 }, { at: [-68, 1119, 64], size: [4.6, 4.4, 4.6], color: 0xc9a955, seed: 2 }, { at: [-63, 1127, 62], size: [4.2, 4, 4.2], color: 0xe2d08e, seed: 3 },
      { at: [-52, 1131, 52], size: [4, 3.8, 4], color: 0xc9a955, seed: 4 }, { at: [-47, 1146, 43], size: [4.4, 4.2, 4.4], color: 0xd9c27a, seed: 5 },
    ],
  }),
  steps({ surgeon }) {
    const bad = { plug: 1, hurt: { gallbladder: 1 }, swell: { gallbladder: 1.4 }, wave: 0.35 };
    const tag = { title: t('Gallbladder', 'Vesícula') };
    return [
      { id: 'healthy', title: t('Your gallbladder', 'Su vesícula'), say: [t('This small bag helps your body break down fat.', 'Esta bolsita ayuda al cuerpo a digerir la grasa.')], tag, look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('Small stones formed in the bag.', 'Se formaron piedras pequeñas en la bolsita.')], tag: { title: t('Stones', 'Piedras') }, look: { view: 'close', plug: 1 } },
      { id: 'why', title: t('Why it hurts', 'Por qué duele'), say: [t('A stone can block the way out. The bag squeezes, and that hurts.', 'Una piedra puede tapar la salida. La bolsita se aprieta y eso duele.')], tag: { title: t('Stuck stone', 'Piedra atorada'), at: [-47, 1146, 43] }, look: { view: 'close', ...bad } },
      home([line('noFry', 'Eat less fried and fatty food', 'Coma menos comida frita y con grasa'), DO.painPill, surgeon ? DO.surgeon : DO.doctor], { plug: 1 }),
      signs([line('clock', 'The pain lasts more than a few hours', 'El dolor dura más de unas horas'), SIGN.fever, line('yellow', 'Your skin or eyes turn yellow', 'La piel o los ojos se ponen amarillos', { hurt: { ducts: 1, liver: 0.7, gallbladder: 1 } }), SIGN.vomit], bad),
      tap({ plug: 0 }, { view: 'close', ...bad }, t('Tap the place where the stones are.', 'Toque el lugar donde están las piedras.')),
    ];
  },
};

const diverticulitis = {
  id: 'diverticulitis', name: 'Diverticulitis', region: 'gut',
  match: /diverticul/i,
  sources: [`${NIDDK}diverticulosis-diverticulitis/treatment`, `${NIDDK}diverticulosis-diverticulitis/eating-diet-nutrition`],
  options: [option('antibiotic', 'Antibiotic', [[true, 'Yes'], [false, 'No']])],
  picture: () => ({
    base: { ...GUT, small_bowel: 0.12, bend: 1, falling: 1, end: 0.8, across: 0.8, rising: 0.7 }, spot: [68, 962, 58], spread: 26, local: ['bend'], close: 66, tapR: 34, dir: [0.3, 0.1, 1],
    plugs: [
      { at: [74, 966, 62], size: [8, 7.5, 8], color: 0xe0342a, seed: 1, rough: 0.05, gloss: true }, { at: [50, 948, 63], size: [5.5, 5, 5.5], color: 0xd99a86, seed: 2, rough: 0.05 },
      { at: [84, 992, 57], size: [5, 5, 5], color: 0xd99a86, seed: 3, rough: 0.05 }, { at: [96, 970, 42], size: [5, 5, 5], color: 0xd99a86, seed: 4, rough: 0.05 },
    ],
  }),
  steps({ antibiotic }) {
    const bad = { plug: 1, hurt: { bend: 0.9 }, swell: { bend: 1.5 }, sore: 0.3 };
    return [
      { id: 'healthy', title: t('Your large bowel', 'Su intestino grueso'), say: [t('This is the last part of your bowel. It holds poop.', 'Esta es la última parte del intestino. Guarda las heces.')], look: { skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('Small pouches formed in the wall. One of them got sore and swollen.', 'Se formaron bolsitas en la pared. Una de ellas se irritó y se hinchó.')], tag: { title: t('Sore pouch', 'Bolsita irritada') }, look: { view: 'close', ...bad } },
      home([antibiotic && DO.antibiotic, line('sip', 'Start with clear drinks like broth or juice', 'Empiece con líquidos claros, como caldo o jugo'), line('food', 'Add soft food as you feel better', 'Agregue comida suave cuando se sienta mejor'), DO.painPill, DO.doctor], { plug: 1, hurt: { bend: 0.4 }, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('You should feel better in 2 to 3 days. Tell us if you do not.', 'Debe sentirse mejor en 2 o 3 días. Avísenos si no mejora.'), t('Later, more fiber can help keep it away.', 'Más adelante, comer más fibra puede ayudar a que no regrese.')], look: { plug: 0.6, slow: true } },
      signs([SIGN.worse, SIGN.fever, SIGN.vomit, SIGN.blood], { ...bad, halo: 1 }),
      tap({}, { view: 'close', ...bad }),
    ];
  },
};

const STOOL = [[-88, 1000, 30], [-86, 1030, 25], [-84, 1060, 25], [-80, 1088, 30], [-60, 1094, 45], [-20, 1089, 62], [20, 1086, 64], [60, 1101, 42], [85, 1080, 12], [84, 1050, 14], [80, 1015, 34], [74, 985, 40], [58, 955, 42], [28, 925, 28], [5, 903, -20], [4, 878, -50], [0, 848, -52]];
const constipation = {
  id: 'constipation', name: 'Constipation', region: 'gut',
  match: /constipat|fecal impaction|(?:no|hard) (?:bowel movement|stool|poop)/i,
  sources: [`${NIDDK}constipation/treatment`, `${NIDDK}constipation/eating-diet-nutrition`, `${NIDDK}constipation/symptoms-causes`],
  options: [option('medicine', 'Medicine', [[true, 'Yes'], [false, 'No']])],
  picture: () => ({
    base: { ...GUT, pouch: 0.42, rising: 0.42, across: 0.42, falling: 0.42, bend: 0.42, end: 0.42, small_bowel: 0.1, liver: 0.15, stomach: 0.25 }, spot: [50, 950, 42], spread: 60, close: 110, tapR: 60, dir: [0.1, 0.08, 1],
    plugs: STOOL.slice(8).map((at, i) => ({ at, size: [13 + (i % 3), 12 + (i % 2) * 2, 13], color: 0x7a5230, seed: i + 1, rough: 0.14 })),
    path: { lines: [STOOL], color: 0xb98a55, size: 6, count: 22, speed: 0.05, through: true },
  }),
  steps({ medicine }) {
    const bad = { plug: 1, hurt: { bend: 0.6, falling: 0.5, end: 0.5 }, swell: { bend: 2, falling: 2 } };
    return [
      { id: 'healthy', title: t('Your large bowel', 'Su intestino grueso'), say: [t('Poop moves along this tube and out of your body.', 'Las heces avanzan por este tubo y salen del cuerpo.')], look: { flow: 1, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('The poop got dry and hard. Now it is stuck.', 'Las heces se pusieron secas y duras. Ahora están atoradas.')], tag: { title: t('Hard poop', 'Heces duras') }, look: { view: 'close', ...bad } },
      home([DO.drink, line('fiber', 'Eat more fruit, beans, and vegetables', 'Coma más frutas, frijoles y verduras'), line('walk', 'Walk each day', 'Camine todos los días'), medicine && line('pill', 'Take the medicine we gave you to soften the poop', 'Tome la medicina que le dimos para ablandar las heces'), line('toilet', 'Go when you feel the urge. Do not hold it.', 'Vaya al baño cuando sienta ganas. No se aguante.')], { flow: 0.6, plug: 0.5, slow: true }),
      { id: 'heal', title: TITLE.heal, say: [t('It may take a few days to get back to normal.', 'Puede tardar unos días en volver a la normalidad.')], look: { flow: 1, slow: true } },
      signs([SIGN.vomit, line('noGas', 'Your belly swells and you cannot pass gas', 'Se le hincha el abdomen y no puede sacar gases'), line('worse', 'You have bad belly pain that does not stop', 'Tiene un dolor fuerte de abdomen que no se quita'), line('blood', 'You see blood in your poop', 'Ve sangre en las heces')], bad),
      comeBack('Your belly swells and you keep throwing up.', 'Se le hincha el abdomen y no deja de vomitar.', bad),
    ];
  },
};

const hernia = {
  id: 'hernia', name: 'Hernia', region: 'gut',
  match: /^(?![\s\S]*hiatal)[\s\S]*hernia(?!ted)/i,
  sources: [`${NIDDK}inguinal-hernia`, 'https://medlineplus.gov/ency/article/000960.htm'],
  options: [option('where', 'Where', [['right', 'Right groin'], ['left', 'Left groin'], ['navel', 'Belly button']], null)],
  // The body is never mirrored here, or the liver would land on the wrong side.
  picture({ where }) {
    const groin = where !== 'navel';
    const s = where === 'left' ? 1 : -1;
    return {
      base: { ...GUT, small_bowel: 1, wall: 0.4, pelvis: 0.6, bend: 0.4, liver: 0.2 }, spot: groin ? [s * 48, 870, 86] : [0, 1012, 118], spread: 17, dir: [groin ? s * 0.55 : -0.55, 0.15, 1], close: 74, tapR: 30,
      plugs: [{ at: groin ? [s * 48, 872, 74] : [0, 1012, 106], size: groin ? [13, 12, 14] : [13, 12, 13], color: 0xe0a894, rough: 0.1, seed: 2 }],
    };
  },
  steps() {
    const bad = { plug: 1, puff: 13, sore: 0.55 };
    const bump = { title: t('The bump', 'El bulto'), name: t('hernia', 'hernia') };
    return [
      { id: 'healthy', title: t('Your belly wall', 'La pared de su abdomen'), say: [t('A wall of muscle holds your bowels in.', 'Una pared de músculo mantiene los intestinos adentro.')], look: { alpha: { wall: 0.8 }, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('There is a weak spot in the wall. Some bowel can push out and make a bump.', 'Hay un punto débil en la pared. Parte del intestino puede salirse y hacer un bulto.')], tag: bump, look: { view: 'close', ...bad } },
      home([DO.noLift, line('toilet', 'Do not push hard when you poop', 'No haga mucha fuerza al hacer del baño'), line('bed', 'Lie down when it hurts. The bump may go back in.', 'Acuéstese cuando le duela. El bulto puede volver a entrar.'), DO.surgeon], { plug: 0.6, puff: 6, sore: 0.2, slow: true }),
      signs([line('hard', 'The bump gets hard and will not go back in', 'El bulto se pone duro y no vuelve a entrar'), line('red', 'The bump turns red or dark', 'El bulto se pone rojo u oscuro', { sore: 1 }), SIGN.vomit, line('noGas', 'You cannot poop or pass gas', 'No puede hacer del baño ni sacar gases')], { ...bad, view: 'close', halo: 1 }),
      comeBack('The bump is hard, sore, and will not go back in.', 'El bulto está duro, duele y no vuelve a entrar.', { ...bad, view: 'close', sore: 1 }),
    ];
  },
};

const appendicitis = {
  id: 'appendicitis', name: 'Appendicitis', region: 'gut',
  match: /appendic|appendix/i,
  sources: [`${NIDDK}appendicitis/treatment`, 'https://pubmed.ncbi.nlm.nih.gov/33017106/', 'https://newsroom.uw.edu/news-releases/antibiotics-appendicitis-study-findings-finalized'],
  options: [option('plan', 'Plan', [['surgery', 'Surgery'], ['antibiotics', 'Antibiotics first']])],
  picture: () => ({
    base: { ...GUT, small_bowel: 0.14, pouch: 0.95, rising: 0.9, across: 0.5, appendix: 1 }, spot: [-50, 955, 34], spread: 30, dir: [-0.15, -0.05, 1], close: 56, tapR: 30,
    plugs: [{ at: [-68, 958, 30], size: [3.4, 3, 3.4], color: 0x7a5230, rough: 0.1 }],
  }),
  steps({ plan }) {
    const surgery = plan === 'surgery';
    const bad = { hurt: { appendix: 1 }, swell: { appendix: 3.6 }, sore: 0.4 };
    const tag = { title: t('Appendix', 'Apéndice') };
    return [
      { id: 'healthy', title: t('Your appendix', 'Su apéndice'), say: [t('This small tube hangs off your bowel.', 'Este tubito cuelga del intestino.')], tag, look: { swell: { appendix: 0.8 }, skinFrom: 1 } },
      { id: 'wrong', title: TITLE.wrong, say: [t('It got blocked and swollen. That is why your belly hurts.', 'Se tapó y se hinchó. Por eso le duele el abdomen.')], tag, look: { view: 'close', ...bad } },
      surgery
        ? { id: 'next', title: TITLE.next, say: [t('You need surgery to take it out. Your body works fine without it.', 'Necesita cirugía para sacarlo. El cuerpo funciona bien sin él.')], items: [line('noFood', 'Do not eat or drink until we say so', 'No coma ni beba hasta que le avisemos')], look: { view: 'close', alpha: { appendix: 0 }, slow: true } }
        : { id: 'next', title: TITLE.next, say: [t('We will treat it with antibiotics first.', 'Primero lo trataremos con antibióticos.'), t('It can come back. Some people still need surgery later.', 'Puede regresar. Algunas personas todavía necesitan cirugía después.')], look: { view: 'close', hurt: { appendix: 0.2 }, swell: { appendix: 1 }, slow: true } },
      ...(surgery ? [] : [home([DO.antibiotic, DO.painPill, DO.rest, DO.surgeon], { hurt: { appendix: 0.3 }, swell: { appendix: 1 } })]),
      signs([SIGN.worse, SIGN.fever, SIGN.vomit, line('belly', 'Your belly gets hard or swells', 'El abdomen se pone duro o se hincha')], { ...bad, halo: 1 }, surgery ? TITLE.tell : TITLE.back),
      tap({ swell: { appendix: 0.8 } }, { view: 'close', ...bad }),
    ];
  },
};

/* ---------- skin ---------- */

const press = line('press', 'It bleeds, and pressing for 10 minutes does not stop it', 'Sangra y no se detiene al presionar por 10 minutos');

const abscess = {
  id: 'abscess', name: 'Abscess', region: 'skin',
  match: /abscess|\bboil\b|furuncle|\bI ?& ?D\b|incision and drainage/i,
  sources: ['https://medlineplus.gov/ency/article/000863.htm'],
  options: [option('drained', 'Drained today', [[true, 'Yes'], [false, 'No']]), { ...option('packing', 'Packing left in', [[false, 'No'], [true, 'Yes']]), when: (o) => o.drained }, option('antibiotic', 'Antibiotic', [[false, 'No'], [true, 'Yes']])],
  picture: () => ({ kind: 'abscess', spot: [0, -12, 30] }),
  steps({ drained, packing, antibiotic }) {
    const bad = { bumps: 1, sore: 1, pus: 1 };
    const open = { bumps: 0.3, sore: 0.5, pus: 1, drain: 1, packing: packing ? 1 : 0 };
    const now = drained ? open : bad;
    return some(
      { id: 'healthy', title: t('Your skin, up close', 'Su piel, de cerca'), say: [t('This is a small block of skin. You can see the layers inside.', 'Este es un pedazo pequeño de piel. Se ven las capas de adentro.')], look: {} },
      { id: 'wrong', title: TITLE.wrong, say: [t('Germs got in. A pocket under your skin filled with pus.', 'Entraron gérmenes. Una bolsa debajo de la piel se llenó de pus.')], tag: { title: t('Pus', 'Pus') }, look: { view: 'close', ...bad } },
      drained && { id: 'fix', title: TITLE.did, say: some(t('We made a small cut to let the pus out.', 'Hicimos un corte pequeño para sacar el pus.'), packing && t('We left gauze inside so it keeps draining.', 'Dejamos una gasa adentro para que siga drenando.')), look: { view: 'close', ...open } },
      home([
        antibiotic && DO.antibiotic, line('heat', 'Put a warm, wet cloth on it a few times a day', 'Ponga un paño tibio y húmedo varias veces al día'), drained && line('bandage', 'Change the bandage each day', 'Cambie la venda todos los días'),
        line('noSqueeze', 'Do not squeeze it', 'No lo apriete'), packing && drained && line('hospital', 'Come back so we can check it and take out the gauze', 'Regrese para revisarlo y sacar la gasa'), DO.hands,
      ], { ...now, sore: 0.4, cover: drained ? 1 : 0, view: 'whole', slow: true }),
      signs([line('spread', 'The redness spreads', 'Lo rojo se extiende'), line('streak', 'You see a red line on your skin', 'Ve una línea roja en la piel', { streak: 1 }), SIGN.fever, line('worse', 'It swells or hurts more', 'Se hincha o le duele más')], { ...bad, view: 'top' }),
      comeBack('The redness spreads and you get a fever.', 'Lo rojo se extiende y le da fiebre.', { ...bad, view: 'top' }),
    );
  },
};

const NAMES = { stitches: t('stitches', 'puntos'), staples: t('staples', 'grapas') };
const stitches = {
  id: 'stitches', name: 'Cut: stitches, staples, or glue', region: 'skin',
  match: /lacerat|\bcut\b|stitch|suture|staple|skin glue|dermabond/i,
  sources: ['https://medlineplus.gov/ency/patientinstructions/000498.htm'],
  options: [option('closeWith', 'Closed with', [['stitches', 'Stitches'], ['staples', 'Staples'], ['glue', 'Glue']]), { ...option('days', 'Take them out in', [['5', '5 days'], ['7', '7 days'], ['10', '10 days'], ['14', '14 days'], ['self', 'They dissolve']], null), when: (o) => o.closeWith !== 'glue' }],
  picture: ({ closeWith }) => ({ kind: 'cut', closeWith, spot: [0, 0, 8], tapR: 16 }),
  steps({ closeWith, days }) {
    const glue = closeWith === 'glue';
    const shut = { closed: 1, sore: 0.25 };
    const did = {
      stitches: t('We cleaned the cut and closed it with stitches.', 'Limpiamos la herida y la cerramos con puntos.'),
      staples: t('We cleaned the cut and closed it with staples.', 'Limpiamos la herida y la cerramos con grapas.'),
      glue: t('We cleaned the cut and closed it with skin glue.', 'Limpiamos la herida y la cerramos con pegamento para la piel.'),
    }[closeWith];
    const out = glue ? line('noPick', 'Do not pick at the glue. It falls off on its own.', 'No se arranque el pegamento. Se cae solo.')
      : days === 'self' ? line('fine', 'The stitches go away on their own', 'Los puntos se quitan solos')
        : line('calendar', `Come back in ${days} days so we can take them out`, `Regrese en ${days} días para quitárselos`);
    return [
      { id: 'wrong', title: t('Your cut', 'Su herida'), say: [t('The cut went through your skin.', 'La herida atravesó la piel.')], look: { open: 1, sore: 0.6 } },
      { id: 'fix', title: TITLE.did, say: [did], ...(!glue && { tag: { title: { en: 'The ' + NAMES[closeWith].en, es: `${closeWith === 'staples' ? 'Las' : 'Los'} ${NAMES[closeWith].es}` } } }), look: { view: 'close', ...shut } },
      home([line('earDry', 'Keep it dry for the first day', 'Manténgala seca el primer día'), line('wash', 'After that, wash it gently with soap and water', 'Después, lávela con cuidado con agua y jabón'), glue ? line('noCream', 'Do not put cream on the glue', 'No ponga crema sobre el pegamento') : line('noSoak', 'Do not soak it in a tub or pool', 'No la sumerja en una tina o piscina'), out], { ...shut, cover: glue ? 0 : 1, view: 'whole' }),
      { id: 'heal', title: TITLE.heal, say: [t('New skin grows across the cut. The scar fades over months.', 'Crece piel nueva sobre la herida. La cicatriz se aclara con los meses.')], look: { view: 'close', closed: 0, sore: 0.08, slow: true } },
      signs([line('spread', 'It gets more red, swollen, or sore', 'Se pone más roja, hinchada o adolorida', { sore: 1, bumps: 1 }), line('pus', 'You see pus', 'Le sale pus', { sore: 1, bumps: 1 }), line('openCut', 'The cut opens up', 'La herida se abre', { open: 0.7, closed: 0 }), press, SIGN.fever], { ...shut, view: 'top' }),
      pick(t('Your cut gets red and pus comes out. What do you do?', 'La herida se pone roja y le sale pus. ¿Qué hace?'), line('hospital', 'Come back here', 'Regresar aquí'), line('sleep', 'Wait and see', 'Esperar a ver'), t('Yes. Come back right away, day or night.', 'Sí. Regrese de inmediato, de día o de noche.'), t('Do not wait. Come back right away.', 'No espere. Regrese de inmediato.'), { ...shut, sore: 1, bumps: 1 }),
    ];
  },
};

export default [gallstones, diverticulitis, constipation, hernia, abscess, stitches, appendicitis];
