// Patient words for an inner ankle (deltoid) sprain. Keep it to short sentences
// at or below a 6th grade level: tests/content.test.js checks the English.
//
// [CLINICIAN_REVIEW_NEEDED]: home care and "come back" wording, both languages.
// The Spanish needs a qualified translator before patients rely on it.

export const TEXT = {
  en: {
    ui: {
      back: 'Back', next: 'Next', done: 'Again', close: 'Close', listen: 'Listen', stop: 'Stop',
      roll: 'Roll the foot', turn: 'Drag to turn',
      model: '3D model of an ankle. Drag to turn it.', loading: 'Loading the 3D ankle',
      failed: 'The 3D picture did not load.',
    },
    strap: 'The strap', strapName: 'deltoid ligament',
    right: 'Your right ankle', left: 'Your left ankle',
    healthy: 'This strap is on the inside. It holds your ankle steady.',
    happenedTitle: 'What happened', happened: 'Your foot rolled out. The strap stretched too far.',
    hurtTitle: 'What is hurt',
    hurt: {
      off: 'The strap is hurt and swollen. That is why it hurts here.',
      mild: 'The strap is stretched and swollen. It is still in one piece.',
      moderate: 'Part of the strap is torn. That is why it hurts and swells.',
      severe: 'The strap is torn all the way. That is why it hurts and swells.',
    },
    clear: 'Your X-ray shows no broken bones.',
    iceTitle: 'Ice it and lift it', ice: 'Ice helps with pain and swelling.',
    towel: 'Put a towel on your skin first', minutes: 'Ice for 20 minutes at a time', lift: 'Rest your foot up on pillows',
    walkTitle: 'Getting around', walk: 'Help the strap heal.',
    brace: 'Wear your brace', crutches: 'Use your crutches',
    asTolerated: 'Step on it only as much as feels OK', none: 'Do not step on this foot yet',
    ortho: 'See the bone doctor',
    returnTitle: 'Come back right away if',
    toes: 'Your toes turn blue, cold, or numb', worse: 'The pain or swelling gets much worse', calf: 'Your calf swells or hurts',
    checkTitle: 'Your turn', check: 'Tap the part that got hurt.',
    yes: 'Yes. That is the strap that got hurt.', no: 'Not there. Look on the inside of your ankle.',
  },
  es: {
    ui: {
      back: 'Atrás', next: 'Siguiente', done: 'Otra vez', close: 'Cerrar', listen: 'Escuchar', stop: 'Parar',
      roll: 'Doblar el pie', turn: 'Arrastre para girar',
      model: 'Modelo 3D de un tobillo. Arrastre para girarlo.', loading: 'Cargando el tobillo en 3D',
      failed: 'La imagen 3D no se pudo cargar.',
    },
    strap: 'La banda', strapName: 'ligamento deltoideo',
    right: 'Su tobillo derecho', left: 'Su tobillo izquierdo',
    healthy: 'Esta banda está en la parte de adentro. Mantiene firme su tobillo.',
    happenedTitle: 'Qué pasó', happened: 'Su pie se dobló hacia afuera. La banda se estiró demasiado.',
    hurtTitle: 'Qué se lastimó',
    hurt: {
      off: 'La banda está lastimada e hinchada. Por eso le duele aquí.',
      mild: 'La banda está estirada e hinchada. Sigue en una sola pieza.',
      moderate: 'Una parte de la banda está rota. Por eso le duele y se hincha.',
      severe: 'La banda está rota por completo. Por eso le duele y se hincha.',
    },
    clear: 'Su radiografía no muestra huesos rotos.',
    iceTitle: 'Hielo y pie en alto', ice: 'El hielo ayuda con el dolor y la hinchazón.',
    towel: 'Ponga primero una toalla sobre la piel', minutes: 'Ponga hielo por 20 minutos cada vez', lift: 'Descanse el pie en alto sobre almohadas',
    walkTitle: 'Cómo moverse', walk: 'Ayude a que la banda sane.',
    brace: 'Use su tobillera', crutches: 'Use sus muletas',
    asTolerated: 'Apoye el pie solo hasta donde lo tolere', none: 'Todavía no apoye este pie',
    ortho: 'Vea al médico de los huesos',
    returnTitle: 'Regrese de inmediato si',
    toes: 'Los dedos del pie se ponen azules, fríos o dormidos', worse: 'El dolor o la hinchazón empeora mucho', calf: 'La pantorrilla se hincha o le duele',
    checkTitle: 'Su turno', check: 'Toque la parte que se lastimó.',
    yes: 'Sí. Esa es la banda que se lastimó.', no: 'Ahí no. Busque en la parte de adentro del tobillo.',
  },
};

// `look` drives the 3D model (see scene.js). Values run from 0 to 1.
export function buildSteps({ side, severity, weight, bonesClear }, lang) {
  const t = TEXT[lang];
  const tear = { off: 0, mild: 0, moderate: 0.45, severe: 1 }[severity];
  return [
    { id: 'healthy', title: t[side], say: [t.healthy], look: { view: 'inside', skin: 0.36, skinFrom: 1, label: true } },
    { id: 'happened', title: t.happenedTitle, say: [t.happened], look: { view: 'front', skin: 0.4, roll: true } },
    {
      id: 'hurt', title: t.hurtTitle, say: [t.hurt[severity], ...(bonesClear ? [t.clear] : [])],
      look: { view: 'close', skin: 0.32, hurt: 1, swell: 1, tear, label: true },
    },
    {
      id: 'ice', title: t.iceTitle, say: [t.ice],
      items: [{ icon: 'towel', text: t.towel }, { icon: 'clock', text: t.minutes }, { icon: 'pillow', text: t.lift }],
      look: { view: 'lifted', skin: 0.6, hurt: 0.2, swell: 0.3, tear, ice: 1, lift: 1, slow: true },
    },
    {
      id: 'walk', title: t.walkTitle, say: [t.walk],
      items: [
        { icon: 'brace', text: t.brace }, { icon: 'crutches', text: t.crutches },
        { icon: weight === 'none' ? 'noStep' : 'step', text: t[weight] }, { icon: 'doctor', text: t.ortho },
      ],
      look: { view: 'brace', skin: 1, brace: 1 },
    },
    {
      id: 'return', title: t.returnTitle, say: [], signs: true,
      items: [{ icon: 'toes', text: t.toes }, { icon: 'worse', text: t.worse }, { icon: 'calf', text: t.calf }],
      look: { view: 'whole', skin: 1 },
      effects: [{ toes: 1 }, { redness: 1, swell: 1.5 }, { calf: 1, view: 'calf' }],
    },
    { id: 'check', title: t.checkTitle, say: [t.check], look: { view: 'front', skin: 0.4, tear, quiz: true } },
  ];
}

// What Listen reads aloud, one recording per line.
export const spokenLines = (step) => [step.title, ...step.say, ...(step.items || []).map((i) => i.text)];

// Every line that can be read aloud in a language, for the recording script.
export function allLines(lang) {
  const found = new Set([TEXT[lang].yes, TEXT[lang].no]);
  for (const side of ['right', 'left']) for (const severity of ['off', 'mild', 'moderate', 'severe']) for (const weight of ['asTolerated', 'none']) {
    for (const step of buildSteps({ side, severity, weight, bonesClear: true }, lang)) spokenLines(step).forEach((s) => found.add(s));
  }
  return [...found];
}

// A recording is named after its words, so changed words never play an old one.
export function clipName(lang, line) {
  let h = 0x811c9dc5;
  for (const c of line) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return `${lang}-${h.toString(16).padStart(8, '0')}`;
}
