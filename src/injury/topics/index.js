// Every topic, ready for the app: words in one language, and the choices the
// clinician can make. Adding a topic means adding one object to these files.
import bones from './bones.js';
import medical from './medical.js';
import surgical from './surgical.js';
import { t } from './common.js';

const SIDE = { id: 'side', label: 'Side', choices: [['right', 'Right'], ['left', 'Left']], start: null };
const MODEL = t('3D model of the body. Drag to turn it.', 'Modelo 3D del cuerpo. Arrastre para girarlo.');
const LOADING = t('Loading the 3D picture', 'Cargando la imagen en 3D');

// Swaps each { en, es } pair for the words in one language.
function inLanguage(value, lang) {
  if (Array.isArray(value)) return value.map((v) => inLanguage(v, lang));
  if (!value || typeof value !== 'object') return value;
  if ('en' in value && 'es' in value) return value[lang];
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, inLanguage(v, lang)]));
}

export const startOptions = (topic) => Object.fromEntries(topic.options.map((o) => [o.id, o.start]));

// Every set of choices. Ticked tests only add lines, so none, each, and all will do.
function everyOption(topic) {
  let sets = [{}];
  for (const { id, choices, many } of topic.options) {
    const values = many ? [[], ...many.map(([v]) => [v]), many.map(([v]) => v)] : choices.map(([v]) => v);
    sets = sets.flatMap((set) => values.map((v) => ({ ...set, [id]: v })));
  }
  return sets;
}

const prepare = (group) => (topic) => {
  const full = { ...topic, group, options: topic.side ? [SIDE, ...topic.options] : topic.options };
  return {
    ...full,
    everyOption: everyOption(full),
    TEXT: { en: { model: MODEL.en, loading: LOADING.en }, es: { model: MODEL.es, loading: LOADING.es } },
    buildSteps: (options, lang) => topic.steps(options).map((step) => {
      const { items, ...rest } = inLanguage(step, lang);
      return { ...rest, ...(items && { items: items.map(({ icon, text }) => ({ icon, text })) }), ...(step.signs && { effects: items.map(({ effect }) => effect || {}) }) };
    }),
  };
};

export const TOPICS = [...medical.map(prepare('medical')), ...bones.map(prepare('bones')), ...surgical.map(prepare('surgical'))];
