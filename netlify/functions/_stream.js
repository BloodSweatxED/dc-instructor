// Shared streaming for generate.js, translate.js, and read-report.js. Turns the Anthropic SSE
// stream into NDJSON events: meta, flag, chunk, done.

const FLAG_PREFIX = 'CHECK:';

// The model may open with one "CHECK: ..." line when the inputs conflict. This
// holds back just enough text to pull that line out of the patient document.
export function createFlagSplitter() {
  let head = '';
  let decided = false;
  const release = (text) => { decided = true; head = ''; return { text }; };
  return {
    push(chunk) {
      if (decided) return { text: chunk };
      head += chunk;
      const s = head.trimStart();
      if (!s.startsWith(FLAG_PREFIX)) {
        return FLAG_PREFIX.startsWith(s) ? { text: '' } : release(s);
      }
      const nl = s.indexOf('\n');
      if (nl === -1) return { text: '' };
      const flag = s.slice(FLAG_PREFIX.length, nl).trim();
      const rest = s.slice(nl + 1).trimStart();
      // Blank lines after the flag may still be arriving; they are harmless.
      return { ...release(rest), flag };
    },
    end() {
      if (decided || !head) return { text: '' };
      const s = head.trimStart();
      if (s.startsWith(FLAG_PREFIX)) {
        decided = true;
        return { text: '', flag: s.slice(FLAG_PREFIX.length).trim() };
      }
      return release(s);
    },
  };
}

export function callClaude({ apiKey, system, content, outputConfig }) {
  return fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-5-5',
      // Thinking is on by default for this model and counts against max_tokens.
      max_tokens: 16000,
      stream: true,
      system,
      ...(outputConfig && { output_config: outputConfig }),
      messages: [{ role: 'user', content }],
    }),
  });
}

export function streamResponse(upstream, meta = {}, { splitFlag = false } = {}) {
  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (evt) => controller.enqueue(enc.encode(JSON.stringify(evt) + '\n'));
      send({ type: 'meta', ...meta });

      const splitter = splitFlag ? createFlagSplitter() : null;
      const emit = ({ text, flag }) => {
        if (flag) send({ type: 'flag', text: flag });
        if (text) send({ type: 'chunk', text });
      };

      // Stays null unless the model says it finished, so a dropped connection
      // is reported as incomplete rather than passed off as a full document.
      let stopReason = null;
      try {
        const reader = upstream.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const lines = buf.split('\n');
          buf = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            let evt;
            try { evt = JSON.parse(line.slice(5)); } catch { continue; }
            if (evt.type === 'content_block_delta' && evt.delta?.type === 'text_delta') {
              emit(splitter ? splitter.push(evt.delta.text) : { text: evt.delta.text });
            } else if (evt.type === 'message_delta' && evt.delta?.stop_reason) {
              stopReason = evt.delta.stop_reason;
            }
          }
        }
      } catch {
        stopReason = null;
      }
      if (splitter) emit(splitter.end());
      send({ type: 'done', complete: stopReason === 'end_turn', stop_reason: stopReason });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
  });
}
