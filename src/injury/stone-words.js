// Patient words for a kidney stone. Keep it to short sentences at or below a
// 6th grade level: tests/content.test.js checks the English.
//
// [CLINICIAN_REVIEW_NEEDED]: home care, "come back" wording, and the lines about
// the chance of passing by size (up to 5 mm, up to 10 mm, larger).
// The Spanish needs a qualified translator before patients rely on it.

export const TEXT = {
  en: {
    model: '3D model of the kidneys and bladder. Drag to turn it.', loading: 'Loading the 3D kidneys',
    kidney: 'Your kidney', stone: 'Your stone', bladder: 'Your bladder',
    healthyTitle: 'Your kidneys', healthy: 'Your kidneys make pee. It flows down these tubes to your bladder.',
    stoneTitle: 'Your stone',
    where: {
      right: {
        kidney: 'There is a stone in your right kidney.',
        exit: 'A stone is stuck where your right kidney drains.',
        high: 'A stone is stuck in the tube on your right side, near the top.',
        middle: 'A stone is stuck in the tube on your right side, about halfway down.',
        low: 'A stone is stuck in the tube on your right side, near the bottom.',
        door: 'A stone is stuck on your right side, where the tube meets your bladder.',
      },
      left: {
        kidney: 'There is a stone in your left kidney.',
        exit: 'A stone is stuck where your left kidney drains.',
        high: 'A stone is stuck in the tube on your left side, near the top.',
        middle: 'A stone is stuck in the tube on your left side, about halfway down.',
        low: 'A stone is stuck in the tube on your left side, near the bottom.',
        door: 'A stone is stuck on your left side, where the tube meets your bladder.',
      },
    },
    inBladder: 'Your stone is in your bladder now.',
    size: {
      upTo3: 'It is about as big as a sesame seed.',
      upTo5: 'It is about as big as a peppercorn.',
      upTo9: 'It is about as big as a pencil eraser.',
      upTo13: 'It is about as big as a blueberry.',
      over13: 'It is about as big as a marble.',
    },
    quiet: 'It is not blocking your pee right now.',
    hurtTitle: 'Why it hurts',
    blocked: 'The stone is in the way. Pee backs up, and the kidney swells. That is why it hurts.',
    squeeze: 'The stone rubs the tube. The tube squeezes hard to push it out. That is why it hurts.',
    outTitle: 'How it comes out', out: 'Pee pushes the stone down the tube. It comes out when you pee.',
    outSmall: 'Small stones slide down this tube and out.',
    outBladder: 'The tight part is over. The stone comes out when you pee.',
    restTitle: 'What happens next', rest: 'It may stay there, or it may move down the tube. If it moves, it can hurt.',
    chance: {
      small: 'Stones this small often pass on their own.',
      medium: 'It may pass on its own. If not, a doctor can take it out.',
      large: 'A stone this big may not pass on its own. A doctor may need to take it out.',
    },
    homeTitle: 'At home', home: 'Help the stone pass.', homeRest: 'Take care of your kidneys.',
    drink: 'Drink enough water to keep your pee light yellow', strain: 'Pee through the strainer and save the stone',
    pain: 'Take your pain medicine as you were told', relax: 'Take the medicine that relaxes the tube', doctor: 'See the kidney stone doctor',
    returnTitle: 'Come back right away if',
    fever: 'You have a fever or chills', vomit: 'You cannot stop throwing up', worse: 'The pain medicine does not help', noPee: 'You cannot pee',
    checkTitle: 'Your turn', check: 'Tap the spot where your stone is.',
    yes: 'Yes. That is where your stone is.', no: 'Not there. Try one more time.',
  },
  es: {
    model: 'Modelo 3D de los riñones y la vejiga. Arrastre para girarlo.', loading: 'Cargando los riñones en 3D',
    kidney: 'Su riñón', stone: 'Su piedra', bladder: 'Su vejiga',
    healthyTitle: 'Sus riñones', healthy: 'Sus riñones producen la orina. La orina baja por estos tubos hasta la vejiga.',
    stoneTitle: 'Su piedra',
    where: {
      right: {
        kidney: 'Hay una piedra en su riñón derecho.',
        exit: 'Una piedra está atorada en la salida de su riñón derecho.',
        high: 'Una piedra está atorada en el tubo de su lado derecho, en la parte de arriba.',
        middle: 'Una piedra está atorada en el tubo de su lado derecho, más o menos a la mitad.',
        low: 'Una piedra está atorada en el tubo de su lado derecho, en la parte de abajo.',
        door: 'Una piedra está atorada en su lado derecho, donde el tubo llega a la vejiga.',
      },
      left: {
        kidney: 'Hay una piedra en su riñón izquierdo.',
        exit: 'Una piedra está atorada en la salida de su riñón izquierdo.',
        high: 'Una piedra está atorada en el tubo de su lado izquierdo, en la parte de arriba.',
        middle: 'Una piedra está atorada en el tubo de su lado izquierdo, más o menos a la mitad.',
        low: 'Una piedra está atorada en el tubo de su lado izquierdo, en la parte de abajo.',
        door: 'Una piedra está atorada en su lado izquierdo, donde el tubo llega a la vejiga.',
      },
    },
    inBladder: 'Su piedra ya está en la vejiga.',
    size: {
      upTo3: 'Es más o menos del tamaño de una semilla de ajonjolí.',
      upTo5: 'Es más o menos del tamaño de un grano de pimienta.',
      upTo9: 'Es más o menos del tamaño de la goma de un lápiz.',
      upTo13: 'Es más o menos del tamaño de un garbanzo.',
      over13: 'Es más o menos del tamaño de una canica.',
    },
    quiet: 'En este momento no está tapando la orina.',
    hurtTitle: 'Por qué duele',
    blocked: 'La piedra estorba el paso. La orina se acumula y el riñón se hincha. Por eso duele.',
    squeeze: 'La piedra roza el tubo. El tubo aprieta fuerte para empujarla. Por eso duele.',
    outTitle: 'Cómo sale', out: 'La orina empuja la piedra por el tubo. Sale cuando usted orina.',
    outSmall: 'Las piedras pequeñas bajan por este tubo y salen.',
    outBladder: 'Ya pasó la parte más estrecha. La piedra sale cuando usted orina.',
    restTitle: 'Qué puede pasar', rest: 'Puede quedarse ahí o bajar por el tubo. Si se mueve, puede doler.',
    chance: {
      small: 'Las piedras así de pequeñas muchas veces salen solas.',
      medium: 'Puede salir sola. Si no sale, un médico puede sacarla.',
      large: 'Una piedra así de grande tal vez no salga sola. Quizás un médico tenga que sacarla.',
    },
    homeTitle: 'En casa', home: 'Ayude a que salga la piedra.', homeRest: 'Cuide sus riñones.',
    drink: 'Tome suficiente agua para que su orina sea de color amarillo claro', strain: 'Orine por el colador y guarde la piedra',
    pain: 'Tome su medicina para el dolor como se le indicó', relax: 'Tome la medicina que relaja el tubo', doctor: 'Vea al médico de las piedras del riñón',
    returnTitle: 'Regrese de inmediato si',
    fever: 'Tiene fiebre o escalofríos', vomit: 'No puede parar de vomitar', worse: 'La medicina no le quita el dolor', noPee: 'No puede orinar',
    checkTitle: 'Su turno', check: 'Toque el lugar donde está su piedra.',
    yes: 'Sí. Ahí está su piedra.', no: 'Ahí no. Intente una vez más.',
  },
};

// Where a stone can be, from the top down, and which words describe it.
export const PLACES = {
  kidney_upper: 'kidney', kidney_mid: 'kidney', kidney_lower: 'kidney', kidney_pelvis: 'kidney',
  upj: 'exit', upper_ureter: 'high', mid_ureter: 'middle', lower_ureter: 'low', uvj: 'door', bladder: 'bladder',
};

// Everyday things of about the same size, by width in millimetres. Not a pea:
// read aloud, it sounds like "pee".
const thing = (mm) => (mm <= 3 ? 'upTo3' : mm <= 5.5 ? 'upTo5' : mm <= 9.5 ? 'upTo9' : mm <= 13 ? 'upTo13' : 'over13');
const chance = (mm) => (mm <= 5 ? 'small' : mm <= 10 ? 'medium' : 'large');

// `look` drives the 3D model (see stone-scene.js). Values run from 0 to 1.
export function buildSteps({ side, where, size, backedUp, relax }, lang) {
  const t = TEXT[lang];
  const place = PLACES[where];
  const inBladder = place === 'bladder'; // past the tube, so no longer in the way
  const blocked = backedUp && !inBladder;
  const resting = place === 'kidney' && !blocked;
  const odds = size && !inBladder ? chance(size) : null;
  const large = odds === 'large';
  const tag = { at: 'stone', title: t.stone, name: size ? `${size} mm` : '' };
  return [
    {
      id: 'healthy', title: t.healthyTitle, say: [t.healthy], tag: { at: 'kidney', title: t.kidney },
      look: { view: 'belly', skin: 0.3, skinFrom: 1, bones: 0.35, flow: 1 },
    },
    {
      id: 'stone', title: t.stoneTitle,
      say: [inBladder ? t.inBladder : t.where[side][place], ...(size ? [t.size[thing(size)]] : []), ...(resting ? [t.quiet] : [])],
      tag, look: { view: 'stone', skin: 0, bones: 0, stone: 1, flow: 1 },
    },
    ...(resting || inBladder ? [] : [{
      id: 'hurt', title: t.hurtTitle, say: [blocked ? t.blocked : t.squeeze],
      look: { view: 'backup', skin: 0, bones: 0.18, stone: 1, flow: 1, backed: blocked ? 1 : 0, hurt: 1 },
    }]),
    resting
      ? { id: 'next', title: t.restTitle, say: [t.rest], tag, look: { view: 'kidney', skin: 0, bones: 0.18, stone: 1, flow: 1 } }
      : {
        id: 'out', title: t.outTitle, say: [inBladder ? t.outBladder : large ? t.outSmall : t.out, ...(odds ? [t.chance[odds]] : [])],
        look: { view: 'path', skin: 0.12, bones: 0.25, stone: 1, flow: 1, travel: !large },
      },
    {
      id: 'home', title: t.homeTitle, say: [resting || large ? t.homeRest : t.home],
      items: [
        { icon: 'drink', text: t.drink }, ...(resting ? [] : [{ icon: 'strain', text: t.strain }]), { icon: 'pill', text: t.pain },
        ...(relax ? [{ icon: 'relax', text: t.relax }] : []), { icon: 'doctor', text: t.doctor },
      ],
      look: { view: 'belly', skin: 0.3, bones: 0.35, flow: 1 },
    },
    {
      id: 'return', title: t.returnTitle, say: [], signs: true,
      items: [{ icon: 'fever', text: t.fever }, { icon: 'vomit', text: t.vomit }, { icon: 'worse', text: t.worse }, { icon: 'noPee', text: t.noPee }],
      look: { view: 'belly', skin: 0.3, bones: 0.35 },
      effects: [{ hot: 1 }, { skin: 1, bones: 0 }, { view: 'backup', skin: 0, stone: 1, backed: blocked ? 1 : 0, hurt: 1 }, { view: 'bladder', skin: 0.15, full: 1 }],
    },
    {
      id: 'check', title: t.checkTitle, say: [t.check], quiz: true, answers: { yes: t.yes, no: t.no },
      look: { view: 'belly', skin: 0.3, bones: 0.35 }, found: { tag, look: { view: 'belly', skin: 0.3, bones: 0.35, stone: 1 } },
    },
  ];
}

// Every choice the clinician can make, for the tests and the recordings.
export const everyOption = ['right', 'left'].flatMap((side) => Object.keys(PLACES).flatMap((where) =>
  [null, 2, 5, 8, 12, 16].flatMap((size) => [true, false].flatMap((backedUp) => [true, false].map((relax) => ({ side, where, size, backedUp, relax }))))));
