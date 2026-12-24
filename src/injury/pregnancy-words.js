// Patient words for a pregnancy of unknown location: a positive test, and nothing
// seen on ultrasound yet. Keep it to short sentences at or below a 6th grade
// level: tests/content.test.js checks the English. The patient may or may not
// want to be pregnant, so the words take no side.
//
// [CLINICIAN_REVIEW_NEEDED]: the 2 day repeat test, the "come back" wording, and
// the bleeding line (a soaked pad in an hour). Check these against local policy.
// The Spanish needs a qualified translator before patients rely on it.

export const TEXT = {
  en: {
    model: '3D model of the womb. Drag to turn it.', loading: 'Loading the 3D picture',
    womb: 'The womb', wombName: 'uterus', tube: 'The tube', tubeName: 'fallopian tube',
    knowTitle: 'What we know', know: 'Your pregnancy test is positive.', unseen: 'We cannot see where the pregnancy is yet.',
    startTitle: 'How it should go', start: 'A pregnancy starts in a tube. Then it moves into the womb to grow.',
    maybeTitle: 'What it could be', maybe: 'We do not know which one yet.',
    early: 'It is too early to see', earlyTag: 'In the womb', earlyName: 'too small to see',
    ending: 'The pregnancy is ending', endingTag: 'Ending', endingName: 'miscarriage',
    outside: 'It is outside the womb', outsideTag: 'Outside the womb', outsideName: 'ectopic pregnancy',
    whyTitle: 'Why we must find out', why: 'If it grows in the tube, the tube can tear and bleed. You would need care right away.',
    testTitle: 'Your next step', test: 'The test shows how the pregnancy is doing.',
    repeat: 'Get your blood test again in 2 days', here: 'Come back here for the test', clinic: 'Go to your OB clinic for the test',
    fine: 'Go even if you feel fine',
    returnTitle: 'Come back right away if',
    belly: 'You have strong belly pain', shoulder: 'The top of your shoulder hurts', faint: 'You faint or feel dizzy', bleed: 'You soak a pad in one hour',
    checkTitle: 'What will you do in 2 days?', wait: 'Wait until I feel sick', again: 'Get my blood test again',
    yes: 'Yes. The test helps keep you safe.', no: 'Please do not wait. Get the test in 2 days, even if you feel fine.',
  },
  es: {
    model: 'Modelo 3D de la matriz. Arrastre para girarlo.', loading: 'Cargando la imagen en 3D',
    womb: 'La matriz', wombName: 'útero', tube: 'El tubo', tubeName: 'trompa de Falopio',
    knowTitle: 'Lo que sabemos', know: 'Su prueba de embarazo es positiva.', unseen: 'Todavía no podemos ver dónde está el embarazo.',
    startTitle: 'Cómo debe ser', start: 'El embarazo empieza en un tubo. Luego pasa a la matriz para crecer.',
    maybeTitle: 'Lo que puede ser', maybe: 'Todavía no sabemos cuál es.',
    early: 'Es muy pronto para verlo', earlyTag: 'En la matriz', earlyName: 'muy pequeño para verlo',
    ending: 'El embarazo se está perdiendo', endingTag: 'Se está perdiendo', endingName: 'aborto espontáneo',
    outside: 'Está fuera de la matriz', outsideTag: 'Fuera de la matriz', outsideName: 'embarazo ectópico',
    whyTitle: 'Por qué hay que saberlo', why: 'Si crece en el tubo, el tubo se puede romper y sangrar. Usted necesitaría atención de inmediato.',
    testTitle: 'Su próximo paso', test: 'El análisis muestra cómo va el embarazo.',
    repeat: 'Repita el análisis de sangre en 2 días', here: 'Regrese aquí para el análisis', clinic: 'Vaya a su clínica de obstetricia para el análisis',
    fine: 'Vaya aunque se sienta bien',
    returnTitle: 'Regrese de inmediato si',
    belly: 'Tiene mucho dolor de barriga', shoulder: 'Le duele la parte de arriba del hombro', faint: 'Se desmaya o se marea', bleed: 'Empapa una toalla sanitaria en una hora',
    checkTitle: '¿Qué va a hacer en 2 días?', wait: 'Esperar hasta sentirme mal', again: 'Repetir mi análisis de sangre',
    yes: 'Sí. El análisis ayuda a proteger su salud.', no: 'Por favor, no espere. Hágase el análisis en 2 días, aunque se sienta bien.',
  },
};

// `look` drives the 3D model (see womb-scene.js). Values run from 0 to 1.
export function buildSteps({ place }, lang) {
  const t = TEXT[lang];
  const womb = { at: 'womb', title: t.womb, name: t.wombName };
  const close = { view: 'womb', skin: 0, bones: 0, lift: 1 };
  const body = { view: 'belly', skin: 0.3, bones: 0.35 };
  return [
    { id: 'know', title: t.knowTitle, say: [t.know, t.unseen], tag: womb, look: { ...body, skinFrom: 1 } },
    { id: 'start', title: t.startTitle, say: [t.start], tag: womb, look: { ...close, journey: true } },
    {
      id: 'maybe', title: t.maybeTitle, say: [t.maybe], signs: true, calm: true, look: close,
      items: [{ icon: 'early', text: t.early }, { icon: 'ending', text: t.ending }, { icon: 'outside', text: t.outside }],
      effects: [
        { early: 1, tag: { at: 'early', title: t.earlyTag, name: t.earlyName } },
        { ending: 1, tag: { at: 'early', title: t.endingTag, name: t.endingName } },
        { outside: 1, tag: { at: 'outside', title: t.outsideTag, name: t.outsideName } },
      ],
    },
    { id: 'why', title: t.whyTitle, say: [t.why], tag: { at: 'outside', title: t.tube, name: t.tubeName }, look: { ...close, view: 'tube', outside: 1, hurt: 1 } },
    {
      id: 'test', title: t.testTitle, say: [t.test], look: body,
      items: [{ icon: 'twoDays', text: t.repeat }, { icon: place === 'here' ? 'hospital' : 'doctor', text: t[place] }, { icon: 'fine', text: t.fine }],
    },
    {
      id: 'return', title: t.returnTitle, say: [], signs: true, look: { ...body, skin: 1, bones: 0 },
      items: [{ icon: 'belly', text: t.belly }, { icon: 'shoulder', text: t.shoulder }, { icon: 'faint', text: t.faint }, { icon: 'bleed', text: t.bleed }],
      effects: [{ sore: 1 }, {}, {}, { ...close, bleed: 1 }],
    },
    {
      id: 'check', title: t.checkTitle, say: [], look: body, answers: { yes: t.yes, no: t.no },
      choices: [{ icon: 'bed', text: t.wait }, { icon: 'twoDays', text: t.again, right: true }],
    },
  ];
}

// Every choice the clinician can make, for the tests and the recordings.
export const everyOption = [{ place: 'here' }, { place: 'clinic' }];
