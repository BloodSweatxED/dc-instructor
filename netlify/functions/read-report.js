import { CT_SCHEMA, CT_SYSTEM } from '../../src/injury/ct-prompt.js';
import { checkLimits, logGeneration, jsonResponse } from './_lib.js';
import { callClaude, streamResponse } from './_stream.js';

// A long report is rejected, never cut: the impression is usually at the end.
const MAX_CHARS = 20000;

// Finds the kidney stones in a CT report. The browser removes identifiers first,
// and checks every answer against the report. The report is never stored.
export default async (req) => {
  if (req.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

  const limits = await checkLimits();
  if (limits.blocked) return jsonResponse(429, { error: 'limit', reason: limits.reason });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return jsonResponse(500, { error: 'Server not configured' });

  let body;
  try { body = await req.json(); } catch { return jsonResponse(400, { error: 'Invalid JSON' }); }
  const report = body?.report;
  if (typeof report !== 'string' || !report.trim()) return jsonResponse(400, { error: 'report required' });
  if (report.length > MAX_CHARS) return jsonResponse(413, { error: 'Report too long' });

  const upstream = await callClaude({
    apiKey,
    system: CT_SYSTEM,
    content: `<report>\n${report}\n</report>`,
    outputConfig: { effort: 'medium', format: { type: 'json_schema', schema: CT_SCHEMA } },
  });
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    return jsonResponse(502, { error: 'upstream', detail: detail.slice(0, 500) });
  }

  // Counts toward the lifetime cap. Nothing from the report is saved.
  await logGeneration({ reading_level: 'CT report', language: 'English', condition_input: 'Kidney stone picture', has_image_request: false });
  return streamResponse(upstream);
};
