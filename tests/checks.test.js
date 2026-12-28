import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import submitCheck from '../netlify/functions/submit-check.js';

const ID = '11111111-2222-3333-4444-555555555555';
let sent;
let found;
let sheetReply;

beforeEach(() => {
  Object.assign(process.env, {
    SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'k', CHECKS_SHEET_URL: 'http://sheet/exec', CHECKS_SHEET_PASSCODE: 'p',
  });
  sent = [];
  found = [{ reading_level: '6th Grade', language: 'Spanish' }];
  sheetReply = () => Response.json({ ok: true });
  globalThis.fetch = async (url, opts = {}) => {
    if (String(url).startsWith('http://db')) return Response.json(found);
    sent.push(JSON.parse(opts.body));
    return sheetReply();
  };
});

const post = (body) => submitCheck(new Request('http://x', { method: 'POST', body: JSON.stringify(body) }));
const fail = (extra) => ({ generationId: ID, result: 'Fail', reasons: ['Follow-up'], ...extra });

test('a fail is saved with its reasons, level and language, and a redacted comment', async () => {
  const res = await post(fail({ reasons: ['Follow-up', 'Medication or dose'], comment: 'Wrong dose. MRN: 12345678' }));
  assert.equal(res.status, 200);
  assert.equal(sent[0].reasons, 'Medication or dose, Follow-up');
  assert.equal(sent[0].language, 'Spanish');
  assert.equal(sent[0].readingLevel, '6th Grade');
  assert.match(sent[0].comment, /Wrong dose/);
  assert.doesNotMatch(sent[0].comment, /12345678/);
});

test('bad checks are refused before reaching the Sheet', async () => {
  assert.equal((await post(fail({ reasons: [] }))).status, 400);
  assert.equal((await post(fail({ reasons: ['=1+1'] }))).status, 400);
  assert.equal((await post(fail({ result: 'Maybe' }))).status, 400);
  assert.equal((await post(fail({ comment: 'x'.repeat(501) }))).status, 400);
  assert.equal((await post(fail({ generationId: 'eq.1&x=1' }))).status, 403);
  found = [];
  assert.equal((await post(fail())).status, 403);
  assert.equal(sent.length, 0);
});

test('a failed save is never reported as saved', async () => {
  for (const reply of [
    () => Response.json({ ok: false, error: 'wrong passcode' }),
    () => new Response('<html>Sign in</html>'),
    () => { throw new Error('down'); },
  ]) {
    sheetReply = reply;
    assert.equal((await post(fail())).status, 502);
  }
  delete process.env.CHECKS_SHEET_URL;
  assert.equal((await post(fail())).status, 503);
});

// Runs the real Apps Script against a stand-in for the Sheet.
function openSheet(headers) {
  const rows = [headers];
  const sheet = {
    getLastColumn: () => rows[0].length,
    getLastRow: () => rows.length,
    getRange: (r, c, n, w) => ({ getValues: () => rows.slice(r - 1, r - 1 + n).map((x) => x.slice(c - 1, c - 1 + w)) }),
    // Like Sheets: a leading apostrophe marks text and is not part of the value.
    appendRow: (row) => rows.push(row.map((v) => (typeof v === 'string' ? v.replace(/^'/, '') : v))),
    raw: [],
  };
  const append = sheet.appendRow;
  sheet.appendRow = (row) => { sheet.raw.push(row); append(row); };
  const ctx = vm.createContext({
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'p' }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }), flush() {} },
    ContentService: { MimeType: {}, createTextOutput: (t) => ({ setMimeType: () => t }) },
  });
  vm.runInContext(readFileSync(new URL('../sheets/checks.gs', import.meta.url), 'utf8'), ctx);
  return { rows, sheet, send: (body) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } })) };
}

const HEADERS = ['Date', 'Result', 'What was wrong', 'Comment', 'Reading level', 'Language', 'Generation ID'];
const row = { passcode: 'p', generationId: ID, result: 'Fail', reasons: 'Follow-up', comment: '=IMPORTXML("x")', readingLevel: '6th Grade', language: 'French' };

test('the script follows moved columns, stores formulas as text, and skips repeats', () => {
  const s = openSheet([...HEADERS].reverse());
  assert.equal(s.send(row).ok, true);
  assert.equal(s.rows[1][0], ID);
  assert.equal(s.sheet.raw[0][3], '\'=IMPORTXML("x")');
  assert.deepEqual(s.send(row), { ok: true, repeat: true });
  assert.equal(s.rows.length, 2);
});

test('the script refuses a wrong passcode or a renamed column', () => {
  const s = openSheet(HEADERS);
  assert.equal(s.send({ ...row, passcode: 'x' }).ok, false);
  assert.equal(s.rows.length, 1);
  assert.match(openSheet(HEADERS.map((h) => (h === 'Comment' ? 'Notes' : h))).send(row).error, /missing column: Comment/);
});
