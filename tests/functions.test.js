import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFlagSplitter } from '../netlify/functions/_stream.js';
import generate from '../netlify/functions/generate.js';
import translate from '../netlify/functions/translate.js';
import readReport from '../netlify/functions/read-report.js';
import redactVerify from '../netlify/functions/redact-verify.js';

const ID = '11111111-2222-3333-4444-555555555555';
let calls;
let claudeText;
let stopReason;
let count;
let patched;

beforeEach(() => {
  process.env.ANTHROPIC_API_KEY = 'test';
  process.env.SUPABASE_URL = 'http://db';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test';
  calls = []; claudeText = ['DIAGNOSIS:\n', 'Sinusitis']; stopReason = 'end_turn'; count = 5; patched = [{ id: ID }];
  globalThis.fetch = async (url, opts = {}) => {
    const body = opts.body && JSON.parse(opts.body);
    calls.push({ url: String(url), method: opts.method || 'GET', body });
    if (String(url).includes('generation_count')) return Response.json([{ count }]);
    if (opts.method === 'PATCH') return Response.json(patched);
    if (String(url).includes('/generations')) return Response.json([{ id: ID }]);
    if (!body.stream) return Response.json({ content: [{ text: '{"additionalRedactions":[]}' }], stop_reason: 'end_turn' });
    const evts = claudeText.map((text) => ({ type: 'content_block_delta', delta: { type: 'text_delta', text } }));
    if (stopReason) evts.push({ type: 'message_delta', delta: { stop_reason: stopReason } });
    return new Response(evts.map((e) => `event: x\ndata: ${JSON.stringify(e)}\n\n`).join(''));
  };
});

const post = (fn, body) => fn(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }));
const events = async (res) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
const textOf = (evts) => evts.filter((e) => e.type === 'chunk').map((e) => e.text).join('');
const claudeCalls = () => calls.filter((c) => c.url.includes('anthropic'));

const split = (chunks) => {
  const s = createFlagSplitter();
  const out = [...chunks.map((c) => s.push(c)), s.end()];
  return { text: out.map((o) => o.text).join(''), flag: out.find((o) => o.flag)?.flag };
};

test('flag line is separated from the document at any chunk boundary', () => {
  const full = 'CHECK: Note is about an elbow.\n\nDIAGNOSIS:\nX';
  for (let i = 1; i < full.length; i++) {
    const r = split([full.slice(0, i), full.slice(i)]);
    assert.equal(r.flag, 'Note is about an elbow.');
    assert.equal(r.text.trim(), 'DIAGNOSIS:\nX');
  }
  assert.deepEqual(split([...full]).flag, 'Note is about an elbow.');
});

test('text without a flag passes through unchanged', () => {
  assert.deepEqual(split(['D', 'IAG', 'NOSIS: Check: x']), { text: 'DIAGNOSIS: Check: x', flag: undefined });
  assert.deepEqual(split(['CH', 'EST pain']), { text: 'CHEST pain', flag: undefined });
});

test('generate sends the whole note and extra instructions, and reports a conflict', async () => {
  claudeText = ['CHECK: Mismatch.\n', 'DIAGNOSIS:\nX'];
  const note = 'a'.repeat(20000) + ' FINAL DX sphenoid sinusitis';
  const evts = await events(await post(generate, { condition: 'neck pain', edNoteScrubbed: note, extraInstructions: 'See ENT' }));
  const sent = claudeCalls()[0].body.messages[0].content;
  assert.match(sent, /FINAL DX sphenoid sinusitis/);
  assert.match(sent, /See ENT/);
  assert.match(claudeCalls()[0].body.system, /do not repeat, reword, or mention them/);
  assert.equal(evts[0].checks, false);
  assert.equal(evts.find((e) => e.type === 'flag').text, 'Mismatch.');
  assert.equal(textOf(evts), 'DIAGNOSIS:\nX');
  assert.equal(evts.at(-1).complete, true);
});

test('cut-off, refused, or dropped output is reported as incomplete', async () => {
  for (const r of ['max_tokens', 'refusal', null]) {
    stopReason = r;
    assert.equal((await events(await post(generate, { condition: 'x' }))).at(-1).complete, false);
  }
});

test('translate works for a live language and records it', async () => {
  for (const language of ['Spanish', 'French']) {
    calls = [];
    claudeText = ['translated'];
    const evts = await events(await post(translate, { text: 'DIAGNOSIS', language, generationId: ID }));
    assert.equal(textOf(evts), 'translated');
    assert.match(claudeCalls()[0].body.system, new RegExp(`into ${language}`));
    assert.deepEqual(calls.find((c) => c.method === 'PATCH').body, { language });
  }
});

test('translate refuses unapproved languages without calling the model', async () => {
  for (const language of ['Albanian', 'Bengali', 'Wolof', 'Fulani', undefined]) {
    assert.equal((await post(translate, { text: 'x', language, generationId: ID })).status, 400);
  }
  assert.equal(claudeCalls().length, 0);
});

test('translate needs a recent generation, and still works for the last one under the cap', async () => {
  count = 1000;
  assert.equal((await post(translate, { text: 'x', language: 'Spanish', generationId: ID })).status, 200);
  assert.equal((await post(translate, { text: 'x', language: 'Spanish' })).status, 429);
  patched = [];
  assert.equal((await post(translate, { text: 'x', language: 'Spanish', generationId: ID })).status, 403);
  assert.equal((await post(translate, { text: 'x', language: 'Spanish', generationId: 'eq.1&x=1' })).status, 403);
});

test('redaction check never drops the end of a note', async () => {
  const text = 'a '.repeat(10000) + 'FINAL DX';
  assert.equal((await (await post(redactVerify, { text })).json()).scrubbed, text);
  assert.equal((await post(redactVerify, { text: 'a'.repeat(60001) })).status, 413);
});

test('read-report asks for checked answers and saves nothing from the report', async () => {
  claudeText = ['{"stones":[],', '"swelling":[],"others":[]}'];
  const evts = await events(await post(readReport, { report: 'CT. 4 mm stone in the left ureter.' }));
  assert.deepEqual(JSON.parse(textOf(evts)), { stones: [], swelling: [], others: [] });
  assert.equal(evts.at(-1).complete, true);
  const [call] = claudeCalls();
  assert.equal(call.body.output_config.format.type, 'json_schema');
  assert.match(call.body.messages[0].content, /<report>\nCT\. 4 mm stone in the left ureter\.\n<\/report>/);
  const saved = calls.filter((c) => c.url.endsWith('/generations') && c.method === 'POST');
  assert.equal(saved.length, 1, 'counts toward the cap');
  assert.doesNotMatch(JSON.stringify(saved), /4 mm|ureter/);
});

test('every object in the read-report schema is closed and complete', async () => {
  await post(readReport, { report: 'CT.' });
  const walk = (s) => {
    if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual(s.required, Object.keys(s.properties)); Object.values(s.properties).forEach(walk); }
    if (s.items) walk(s.items);
  };
  walk(claudeCalls()[0].body.output_config.format.schema);
});

test('read-report refuses when over the cap, empty, too long, or cut off', async () => {
  assert.equal((await post(readReport, { report: ' ' })).status, 400);
  assert.equal((await post(readReport, { report: 'x'.repeat(20001) })).status, 413);
  assert.equal((await readReport(new Request('http://x'))).status, 405);
  count = 1000;
  assert.equal((await post(readReport, { report: 'CT' })).status, 429);
  assert.equal(claudeCalls().length, 0);
  count = 5; stopReason = 'max_tokens';
  assert.equal((await events(await post(readReport, { report: 'CT' }))).at(-1).complete, false);
});
