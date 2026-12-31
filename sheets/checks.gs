/**
 * DC Instructor: adds pass/fail checks to the "Checks" tab.
 * Paste into Extensions > Apps Script in the Sheet. Setup steps: sheets/README.md
 */

// Run once from the editor. Makes a passcode and shows it in the log.
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('PASSCODE')) {
    props.setProperty('PASSCODE', Utilities.getUuid() + Utilities.getUuid());
  }
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Checks').getName(); // asks for permission now
  console.log('CHECKS_SHEET_PASSCODE = ' + props.getProperty('PASSCODE'));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    const passcode = PropertiesService.getScriptProperties().getProperty('PASSCODE');
    if (!passcode || data.passcode !== passcode) return reply({ ok: false, error: 'wrong passcode' });

    lock.waitLock(5000);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Checks');
    if (!sheet) return reply({ ok: false, error: 'Checks tab not found' });

    // Columns are found by header, so they can be moved but not renamed.
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const row = {
      'Date': new Date(),
      'Result': text(data.result),
      'What was wrong': text(data.reasons),
      'Comment': text(data.comment),
      'Reading level': text(data.readingLevel),
      'Language': text(data.language),
      'Generation ID': text(data.generationId),
    };
    const missing = Object.keys(row).filter(function (h) { return headers.indexOf(h) < 0; });
    if (missing.length) return reply({ ok: false, error: 'missing column: ' + missing.join(', ') });

    // A retry of a check that did save must not add a second row.
    const last = sheet.getLastRow();
    if (last > 1) {
      const ids = sheet.getRange(2, headers.indexOf('Generation ID') + 1, last - 1, 1).getValues();
      if (ids.some(function (r) { return r[0] === data.generationId; })) return reply({ ok: true, repeat: true });
    }

    sheet.appendRow(headers.map(function (h) { return h in row ? row[h] : ''; }));
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// The apostrophe keeps typed text from running as a formula.
function text(value) {
  return value ? "'" + value : '';
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
