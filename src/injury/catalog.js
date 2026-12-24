// The list of pictures, and how a typed problem finds one.
import { APPROVED } from './approved.js';
import { TOPICS } from './topics/index.js';

const READERS = [
  { id: 'ankle', group: 'bones', name: 'Ankle sprain, inner side', match: /eversion|deltoid|\bankle\b.*\b(?:sprain|twist|roll)|\b(?:sprain|twist|roll)\w*\b.*\bankle/i },
  { id: 'stone', group: 'surgical', name: 'Kidney stone', match: /(?:kidney|ureter\w*|renal) (?:stone|calc)|renal colic|nephrolith|urolith/i },
  { id: 'pregnancy', group: 'medical', name: 'Early pregnancy, place unknown', match: /\bPUL\b|(?:pregnan|location)\w*.*unknown|early pregnan/i },
];
export const GROUPS = [['medical', 'Medical'], ['bones', 'Bones and joints'], ['surgical', 'Surgical']];

export const reviewing = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('review');

export const catalog = (review = reviewing()) => [...TOPICS, ...READERS]
  .map((entry) => ({ ...entry, draft: !APPROVED.includes(entry.id) }))
  .filter((entry) => review || !entry.draft);

// Pictures for a short typed problem. "No fracture" must not find a broken bone.
export function findPictures(text, list = catalog()) {
  const said = text.replace(/\b(?:no|not|without|negative for|denies)\b[^,.;]*/gi, ' ');
  return list.filter(({ match, name }) => match.test(said) || (said.trim().length > 2 && name.toLowerCase().includes(said.trim().toLowerCase())));
}
