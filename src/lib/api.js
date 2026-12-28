async function postJSON(path, body, { stream = false } = {}) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const e = new Error(err.error || `HTTP ${res.status}`);
    e.status = res.status;
    e.payload = err;
    throw e;
  }
  if (stream) return res;
  return res.json();
}

// Reads the NDJSON stream. The result has complete: false if the text was cut
// off for any reason, including a dropped connection.
async function readStream(res, { onChunk, onFlag }) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let metadata = { complete: false };
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      let evt;
      try { evt = JSON.parse(line); } catch { continue; }
      if (evt.type === 'chunk') onChunk?.(evt.text);
      else if (evt.type === 'flag') onFlag?.(evt.text);
      else if (evt.type === 'meta' || evt.type === 'done') metadata = { ...metadata, ...evt };
    }
  }
  return metadata;
}

export async function generateInstructions(payload, handlers) {
  return readStream(await postJSON('/.netlify/functions/generate', payload, { stream: true }), handlers);
}

export async function translateInstructions(payload, handlers) {
  return readStream(await postJSON('/.netlify/functions/translate', payload, { stream: true }), handlers);
}

export async function readCT(report) {
  let text = '';
  const res = await postJSON('/.netlify/functions/read-report', { report }, { stream: true });
  const meta = await readStream(res, { onChunk: (chunk) => { text += chunk; } });
  if (!meta.complete) throw new Error('The reader stopped early');
  return JSON.parse(text);
}

export async function submitCheck(payload) {
  return postJSON('/.netlify/functions/submit-check', payload);
}

export async function verifyRedaction(scrubbedText) {
  return postJSON('/.netlify/functions/redact-verify', { text: scrubbedText });
}

export async function generateImage(prompt) {
  return postJSON('/.netlify/functions/generate-image', { prompt });
}
