// Guesses which pictures a pasted report calls for. The clinician can change it.
const SIGNS = {
  ankle: /\b(?:ankle|malleol\w*|mortise|talus|talar|fibula\w*)\b/gi,
  stone: /\b(?:kidneys?|renal|ureter\w*|calcul\w*|nephrolith\w*|urolith\w*|hydro(?:nephrosis|ureter\w*)|UVJ|UPJ|KUB)\b/gi,
  pregnancy: /\b(?:b?hcg|pregnan\w*|gestation\w*|intrauterine|endometri\w*|adnex\w*|transvaginal|yolk)\b/gi,
};

export function guessKind(report) {
  const scores = Object.entries(SIGNS).map(([kind, re]) => [kind, (report.match(re) || []).length]).sort((a, b) => b[1] - a[1]);
  return scores[0][1] > scores[1][1] ? scores[0][0] : null;
}
