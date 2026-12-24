// Lines and screens that many topics share. Every line is a pair: English, then
// Spanish. Sharing a line keeps the wording the same and needs one recording.
//
// [CLINICIAN_REVIEW_NEEDED]: all wording. The Spanish needs a qualified
// translator before patients rely on it.

export const t = (en, es) => ({ en, es });
export const line = (icon, en, es, effect) => ({ icon, text: t(en, es), effect });

export const TITLE = {
  wrong: t('What is wrong', 'Qué pasa'),
  can: t('What can hurt', 'Qué puede doler'),
  checked: t('What we checked', 'Qué revisamos'),
  did: t('What we did', 'Qué hicimos'),
  home: t('What to do at home', 'Qué hacer en casa'),
  next: t('What happens next', 'Qué sigue'),
  heal: t('Getting better', 'Cómo va a mejorar'),
  back: t('Come back right away if', 'Regrese de inmediato si'),
  tell: t('Tell us right away if', 'Díganos de inmediato si'),
  call: t('Call 911 if', 'Llame al 911 si'),
  turn: t('Your turn', 'Su turno'),
};

export const DO = {
  iceTime: line('ice', 'Ice for 20 minutes at a time', 'Ponga hielo por 20 minutos cada vez'),
  heat: line('heat', 'Use heat or ice. Pick what feels best.', 'Use calor o hielo. Elija lo que le alivie más.'),
  footUp: line('pillow', 'Rest your foot up on pillows', 'Descanse el pie en alto sobre almohadas'),
  legUp: line('pillow', 'Rest your leg up on pillows', 'Descanse la pierna en alto sobre almohadas'),
  handUp: line('handUp', 'Rest your hand up on pillows', 'Descanse la mano en alto sobre almohadas'),
  painPill: line('pill', 'Take your pain medicine as the label says', 'Tome su medicina para el dolor como dice la etiqueta'),
  antibiotic: line('pills', 'Take your antibiotic just as we told you', 'Tome su antibiótico tal como le dijimos'),
  drink: line('drink', 'Drink lots of water', 'Tome mucha agua'),
  rest: line('sleep', 'Get plenty of rest', 'Descanse bastante'),
  hands: line('wash', 'Wash your hands often', 'Lávese las manos a menudo'),
  noLift: line('noLift', 'Do not lift heavy things yet', 'Todavía no levante cosas pesadas'),
  noSmoke: line('noSmoke', 'Stay away from smoke', 'Aléjese del humo'),
  doctor: line('doctor', 'See your doctor in the next few days', 'Vea a su médico en los próximos días'),
  bone: line('doctor', 'See the bone doctor', 'Vea al médico de los huesos'),
  surgeon: line('doctor', 'See the surgeon', 'Vea al cirujano'),
};

export const SUPPORT = {
  splint: line('splint', 'Keep your splint on and dry', 'Deje la férula puesta y seca'),
  cast: line('splint', 'Keep your cast on and dry', 'Deje el yeso puesto y seco'),
  handSplint: line('armSplint', 'Keep your splint on and dry', 'Deje la férula puesta y seca'),
  handCast: line('armSplint', 'Keep your cast on and dry', 'Deje el yeso puesto y seco'),
  boot: line('boot', 'Wear your boot', 'Use su bota'),
  brace: line('brace', 'Wear your brace', 'Use su soporte'),
  kneeBrace: line('kneeBrace', 'Wear your knee brace', 'Use su rodillera'),
  sling: line('sling', 'Wear your sling', 'Use su cabestrillo'),
  tape: line('tape', 'Keep the two fingers taped together', 'Deje los dos dedos unidos con cinta'),
};
export const WEIGHT = {
  ok: line('step', 'Step on it only as much as feels OK', 'Apoye el pie solo hasta donde lo tolere'),
  none: line('noStep', 'Do not step on this foot yet', 'Todavía no apoye este pie'),
};
export const CRUTCHES = line('crutches', 'Use your crutches', 'Use sus muletas');

export const SIGN = {
  worse: line('worse', 'The pain gets much worse', 'El dolor empeora mucho'),
  toes: line('toes', 'Your toes turn blue, cold, or numb', 'Los dedos del pie se ponen azules, fríos o dormidos'),
  fingers: line('fingers', 'Your fingers turn blue, cold, or numb', 'Los dedos de la mano se ponen azules, fríos o dormidos'),
  tight: line('splint', 'The splint or cast feels too tight', 'La férula o el yeso le aprieta mucho'),
  handTight: line('armSplint', 'The splint or cast feels too tight', 'La férula o el yeso le aprieta mucho'),
  calf: line('calf', 'Your calf swells or hurts', 'La pantorrilla se hincha o le duele'),
  fever: line('fever', 'You get a fever or chills', 'Le da fiebre o escalofríos'),
  vomit: line('vomit', 'You keep throwing up', 'No deja de vomitar'),
  breath: line('breath', 'It is hard to breathe', 'Le cuesta respirar'),
  chest: line('chest', 'You have chest pain', 'Le duele el pecho'),
  faint: line('faint', 'You faint or almost faint', 'Se desmaya o casi se desmaya'),
  stroke: line('face', 'Your face droops, or an arm or leg gets weak', 'Se le cae un lado de la cara, o un brazo o una pierna se pone débil'),
  confused: line('confused', 'You get confused or hard to wake', 'Se confunde o cuesta despertarle'),
  noPee: line('noPee', 'You stop peeing', 'Deja de orinar'),
  blood: line('blood', 'You see blood in your vomit or poop', 'Ve sangre en el vómito o en las heces'),
  neck: line('neck', 'You get a fever and a stiff neck', 'Le da fiebre y el cuello se pone rígido'),
};

const VIRUS = t('A virus causes this. Antibiotics do not kill a virus.', 'Esto lo causa un virus. Los antibióticos no matan los virus.');
export const SAY = {
  virus: VIRUS,
  noBreak: t('Your X-ray shows no broken bones.', 'Su radiografía no muestra huesos rotos.'),
  unknown: t('We do not know the cause yet. That is common.', 'Todavía no sabemos la causa. Eso es común.'),
  limit: t('Tests can miss things early. Come back if you feel worse.', 'Al principio, las pruebas pueden no mostrar todo. Regrese si se siente peor.'),
  bones: t('The bone is broken here. That is why it hurts and swells.', 'El hueso está roto aquí. Por eso le duele y se hincha.'),
  knit: t('New bone grows and fills the crack.', 'Crece hueso nuevo y llena la grieta.'),
};

/* ---------- tests the clinician can tick ---------- */

export const TESTS = {
  exam: ['Exam', line('exam', 'Your exam looked OK', 'Su examen se vio bien')],
  ecg: ['ECG', line('ecg', 'Your heart tracing looked OK', 'El trazo de su corazón se vio bien')],
  trop: ['Troponin', line('tube', 'Your heart blood test looked OK', 'Su prueba de sangre del corazón se vio bien')],
  blood: ['Blood tests', line('tube', 'Your blood tests looked OK', 'Sus pruebas de sangre se vieron bien')],
  urine: ['Urine test', line('cup', 'Your pee test looked OK', 'Su prueba de orina se vio bien')],
  xray: ['X-ray', line('xray', 'Your X-ray looked OK', 'Su radiografía se vio bien')],
  ct: ['CT scan', line('scan', 'Your CT scan looked OK', 'Su tomografía se vio bien')],
  us: ['Ultrasound', line('sound', 'Your ultrasound looked OK', 'Su ultrasonido se vio bien')],
};
export const testOption = (...ids) => ({ id: 'tests', label: 'Tests that looked OK (tick all that apply)', many: ids.map((id) => [id, TESTS[id][0]]), start: [] });

/* ---------- screens ---------- */

export const some = (...list) => list.filter(Boolean);
export const checked = (tests, look, say = []) => tests.length > 0 && { id: 'checked', title: TITLE.checked, say: [...say, SAY.limit], items: tests.map((id) => TESTS[id][1]), look };
export const home = (items, look, say = [], title = TITLE.home) => ({ id: 'home', title, say, items: some(...items), look });
// Warning signs light up one at a time. A sign's `effect` changes the picture.
export const signs = (items, look, title = TITLE.back) => ({ id: 'return', title, say: [], signs: true, items: some(...items), look });
// The teach-back: tap the hurt part, or pick the right answer.
export const tap = (look, found, say = t('Tap the part that is hurt.', 'Toque la parte lastimada.')) => ({
  id: 'check', title: TITLE.turn, say: [say], quiz: true, look,
  answers: { yes: t('Yes. That is the part that is hurt.', 'Sí. Esa es la parte lastimada.'), no: t('Not there. Try again.', 'Ahí no. Intente otra vez.') },
  found: { look: found },
});
export const pick = (ask, right, wrong, yes, no, look) => ({
  id: 'check', title: TITLE.turn, say: [ask], look,
  choices: [{ ...right, right: true }, { ...wrong, right: false }], answers: { yes, no },
});
export const CALL = line('call', 'Call 911', 'Llamar al 911');
export const COME = line('hospital', 'Come back here', 'Regresar aquí');
export const WAIT = line('sleep', 'Wait and see', 'Esperar a ver');
export const RIGHT = {
  call: t('Yes. Call 911 right away.', 'Sí. Llame al 911 de inmediato.'),
  notWait: t('Do not wait. Call 911 right away.', 'No espere. Llame al 911 de inmediato.'),
  come: t('Yes. Come back right away, day or night.', 'Sí. Regrese de inmediato, de día o de noche.'),
  notStay: t('Do not wait. Come back right away.', 'No espere. Regrese de inmediato.'),
};
export const call911 = (en, es, look) => pick(t(`${en} What do you do?`, `${es} ¿Qué hace?`), CALL, WAIT, RIGHT.call, RIGHT.notWait, look);
export const comeBack = (en, es, look) => pick(t(`${en} What do you do?`, `${es} ¿Qué hace?`), COME, WAIT, RIGHT.come, RIGHT.notStay, look);

// The clinician's choices: [value, label].
export const YES_NO = [[true, 'Yes'], [false, 'No']];
export const option = (id, label, choices, start) => ({ id, label, choices, start: start === undefined ? choices[0][0] : start });
export const xrayOption = option('clear', 'X-ray', [[false, 'Not done, or not sure'], [true, 'No fracture']]);
export const weightOption = option('weight', 'Weight bearing', [['ok', 'As tolerated'], ['none', 'None yet']]);
