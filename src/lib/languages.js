// Single source of truth for patient languages. The UI and the translate
// function both import it, so a language can't be live in one and not the other.
//
// 'live'   - available to clinicians.
// 'review' - shown but disabled. Move to 'live' only after a qualified
//            translator has approved sample instructions.
// Any language not listed is English only, plus interpreter services.
export const LANGUAGES = [
  { name: 'Spanish', status: 'live' },
  { name: 'Albanian', status: 'review' },
  { name: 'French', status: 'review' },
  { name: 'Bengali', status: 'review' },
  { name: 'Wolof', status: 'review' }, // needs a second translation engine first
];

export function isLiveLanguage(name) {
  return LANGUAGES.some((l) => l.name === name && l.status === 'live');
}
