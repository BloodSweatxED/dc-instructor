// Saves one pass/fail check as a row in the Google Sheet, through the Apps
// Script in sheets/checks.gs. Never reports success unless the Sheet confirms.
import { checksReady, findRecentGeneration, jsonResponse } from './_lib.js';
import { CHECK_REASONS, MAX_COMMENT } from '../../src/lib/checks.js';
import { redactPHI } from '../../src/lib/phiRedact.js';

export default async (req) => {
  if (req.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });
  const { CHECKS_SHEET_URL: sheetUrl, CHECKS_SHEET_PASSCODE: passcode } = process.env;
  if (!checksReady()) return jsonResponse(503, { error: 'Checks are not set up' });

  let body;
  try { body = await req.json(); } catch { return jsonResponse(400, { error: 'Invalid JSON' }); }
  const { generationId, result, reasons = [], comment = '' } = body || {};
  if (result !== 'Pass' && result !== 'Fail') return jsonResponse(400, { error: 'result must be Pass or Fail' });
  if (!Array.isArray(reasons) || reasons.some((r) => !CHECK_REASONS.includes(r))) {
    return jsonResponse(400, { error: 'unknown reason' });
  }
  if (result === 'Fail' && !reasons.length) return jsonResponse(400, { error: 'reason required' });
  if (typeof comment !== 'string' || comment.length > MAX_COMMENT) return jsonResponse(400, { error: 'comment too long' });

  try {
    // Level and language come from our own log, not from the caller.
    const generation = await findRecentGeneration(generationId);
    if (!generation) return jsonResponse(403, { error: 'No recent instructions to check' });

    const r = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        passcode,
        generationId,
        result,
        reasons: result === 'Fail' ? CHECK_REASONS.filter((x) => reasons.includes(x)).join(', ') : '',
        // Already redacted in the browser. Repeated here for direct calls.
        comment: redactPHI(comment.trim()).scrubbed,
        readingLevel: generation.reading_level || '',
        language: generation.language || '',
      }),
      signal: AbortSignal.timeout(8000),
    });
    // Apps Script answers 200 even for errors, so only its own ok counts.
    const saved = await r.json();
    if (saved?.ok !== true) throw new Error(saved?.error || 'not saved');
    return jsonResponse(200, { ok: true });
  } catch (e) {
    console.error('submit-check failed:', e?.message);
    return jsonResponse(502, { error: 'Not saved' });
  }
};
