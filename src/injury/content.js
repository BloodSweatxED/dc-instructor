// The words around every patient view, and how lines are matched to recordings.
import * as ankle from './ankle-words.js';
import * as stone from './stone-words.js';
import * as pregnancy from './pregnancy-words.js';
import { TOPICS } from './topics/index.js';

// Three pictures read a report. The rest are topics, all drawn the same way.
export const PICTURES = { ankle, stone, pregnancy, ...Object.fromEntries(TOPICS.map((topic) => [topic.id, topic])) };

export const UI = {
  en: {
    back: 'Back', next: 'Next', done: 'Again', close: 'Close', listen: 'Listen', stop: 'Stop',
    draft: 'Draft. Not ready for patients.', turn: 'Drag to turn', failed: 'The picture did not load.', right: 'Your right', left: 'Your left', style: 'Picture style', painted: 'Painted',
  },
  es: {
    back: 'Atrás', next: 'Siguiente', done: 'Otra vez', close: 'Cerrar', listen: 'Escuchar', stop: 'Parar',
    draft: 'Borrador. No está listo para pacientes.', turn: 'Arrastre para girar', failed: 'La imagen no se pudo cargar.', right: 'Su derecha', left: 'Su izquierda', style: 'Estilo de la imagen', painted: 'Pintura',
  },
};

// A step is one screen: { title, say, items, choices, look, tag, effects, found }.
// What Listen reads aloud, one recording per line.
export const spokenLines = (step) => [step.title, ...step.say, ...(step.items || step.choices || []).map((i) => i.text)];

// Every line that can be read aloud in a language, for the recording script.
export function allLines(lang) {
  const found = new Set();
  for (const { buildSteps, everyOption } of Object.values(PICTURES)) {
    for (const option of everyOption) {
      for (const step of buildSteps(option, lang)) [...spokenLines(step), ...Object.values(step.answers || {})].forEach((s) => found.add(s));
    }
  }
  return [...found];
}

// A recording is named after its words, so changed words never play an old one.
export function clipName(lang, line) {
  let h = 0x811c9dc5;
  for (const c of line) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return `${lang}-${h.toString(16).padStart(8, '0')}`;
}
