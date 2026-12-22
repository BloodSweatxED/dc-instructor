// Single source of truth for patient languages. The UI and the translate
// function both import it, so a language can't be live in one and not the other.
//
// 'live'   - available to clinicians.
// 'pending' - shown but disabled. Move to 'live' only after a qualified
//            translator has approved sample instructions.
// Any language not listed is English only, plus interpreter services.
export const LANGUAGES = [
  { name: 'Spanish', status: 'live' },
  { name: 'French', status: 'live' }, // live by owner decision; translator review still to come
  { name: 'Albanian', status: 'pending' },
  { name: 'Bengali', status: 'pending' },
  { name: 'Wolof', status: 'pending' }, // needs a second translation engine first
];

export function isLiveLanguage(name) {
  return LANGUAGES.some((l) => l.name === name && l.status === 'live');
}
