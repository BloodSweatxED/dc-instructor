import { verifyRedaction } from './api.js';
import { redactPHI } from './phiRedact.js';

// Two-layer PHI redaction: regex in the browser, then an LLM check.
export async function scrub(text, options) {
  if (!text.trim()) return { scrubbed: '', redactions: [], verified: true };
  const layer1 = redactPHI(text, options);
  try {
    const verify = await verifyRedaction(layer1.scrubbed);
    return {
      scrubbed: verify.scrubbed || layer1.scrubbed,
      redactions: [...layer1.redactions, ...(verify.additionalRedactions || [])],
      verified: !verify.degraded,
    };
  } catch {
    return { scrubbed: layer1.scrubbed, redactions: layer1.redactions, verified: false };
  }
}
