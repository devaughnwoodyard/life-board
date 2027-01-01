// DW Planner sync script, version 2. Runs in your own Google account.
// Keeps stickies, to-dos, day plans and Spanish time in a private Google Sheet, keeps photos and files in a private Drive folder,
// reads and writes Google Calendar, and reads and marks the Spanish word Sheet.
// Gmail access is read only: this script cannot send, change or delete email.
// Drive access covers only the files this script makes, never the rest of your Drive.
// Setup steps: https://devaughnwoodyard.github.io/life-board/super-app/setup.html

// Run this once from the editor. It makes the sheet and prints your key.
var VERSION = 2;
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  sheet_();
  Calendar.CalendarList.list({ maxResults: 1 });
  Gmail.Users.getProfile('me');
  folder_('Photos');
  Logger.log('Your Super App key: ' + p.getProperty('KEY'));
}

function doGet() { return ContentService.createTextOutput('Super App sync is running.'); }

function doPost(e) {
  var b = {}, out;
  try { b = JSON.parse(e.postData.contents) || {}; } catch (x) {}
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  var siri = PropertiesService.getScriptProperties().getProperty('SIRI_KEY');
  // The Siri shortcut has its own key, which can only add a to-do.
  if (siri && b.key === siri) b = { key: key, action: 'add', input: { text: b.text || (b.input || {}).text } };
  if (!key || typeof b.key !== 'string' || b.key !== key) out = { ok: false, code: 'bad_key' };
  else if (!Object.prototype.hasOwnProperty.call(ACTIONS, b.action)) out = { ok: false, code: 'bad_action' };
  else {
    try { out = { ok: true, data: ACTIONS[b.action](b.input || {}) }; }
    catch (x) { out = { ok: false, code: 'google', status: status_(x), error: String((x && x.message) || x).slice(0, 300) }; }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var ACTIONS = {
  ping: function () { return { v: VERSION }; },
  sync: sync_,
  add: add_,
  siri_key: function () {
    var p = PropertiesService.getScriptProperties();
    if (!p.getProperty('SIRI_KEY')) p.setProperty('SIRI_KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
    return { key: p.getProperty('SIRI_KEY') };
  },
  spanish: spanish_,
  put_file: putFile_,
  get_file: getFile_,
  tag_file: function (q) { var f = file_(q.id); if (f) moveFile_(f, tag_(q.tag)); return {}; },
  trash_file: function (q) { return bin_(q.id, true); },
  restore_file: function (q) { return bin_(q.id, false); },
  list_calendars: function () {
    var r = Calendar.CalendarList.list({ maxResults: 250 });
    return { calendars: (r.items || []).map(function (c) {
      return { id: c.id, summary: c.summaryOverride || c.summary, primary: !!c.primary, canWrite: c.accessRole === 'owner' || c.accessRole === 'writer' };
    }) };
  },
  // Every calendar in one request, because each trip to a script takes about a second.
  list_events: function (q) {
    var events = [], failed = 0;
    (q.calendarIds || []).slice(0, 50).forEach(function (id) {
      try {
        var token = null;
        do {
          var r = Calendar.Events.list(id, { timeMin: q.timeMin, timeMax: q.timeMax, singleEvents: true, orderBy: 'startTime', maxResults: 250, pageToken: token });
          (r.items || []).forEach(function (e) {
            events.push({ id: e.id, calendarId: id, iCalUID: e.iCalUID, recurringEventId: e.recurringEventId, status: e.status, free: e.transparency === 'transparent', declined: (e.attendees || []).some(function (a) { return a.self && a.responseStatus === 'declined'; }), summary: e.summary, start: e.start, end: e.end, htmlLink: e.htmlLink });
          });
          token = r.nextPageToken;
        } while (token);
      } catch (x) { failed++; }
    });
    return { events: events, failed: failed };
  },
  // The app picks the event id, so sending the same event twice cannot make two of them.
  create_event: function (q) {
    var ev = { id: q.id, summary: q.summary, description: q.description, start: q.start, end: q.end, transparency: q.free ? 'transparent' : 'opaque' };
    if (q.recurrence) ev.recurrence = q.recurrence;
    if (q.alert) ev.reminders = { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] };
    try { Calendar.Events.insert(ev, q.calendarId || 'primary', { sendUpdates: 'none' }); }
    catch (x) { if (status_(x) !== 409) throw x; }
    return { id: q.id };
  },
  update_event: function (q) {
    Calendar.Events.patch({ summary: q.summary, reminders: { useDefault: false, overrides: q.alert ? [{ method: 'popup', minutes: 0 }] : [] } }, 'primary', q.id, { sendUpdates: 'none' });
    return {};
  },
  delete_event: function (q) {
    try { Calendar.Events.remove('primary', q.id, { sendUpdates: 'none' }); }
    catch (x) { if ([404, 410].indexOf(status_(x)) < 0) throw x; }
    return {};
  },
  search_mail: function (q) {
    var me = Gmail.Users.getProfile('me').emailAddress;
    var r = Gmail.Users.Threads.list('me', { q: q.query || 'in:inbox', maxResults: 15 });
    return { threads: (r.threads || []).map(function (t) {
      var m = (Gmail.Users.Threads.get('me', t.id, { format: 'metadata', metadataHeaders: ['Subject', 'From'] }).messages || [])[0] || {}, head = {};
      ((m.payload || {}).headers || []).forEach(function (x) { head[x.name.toLowerCase()] = x.value; });
      return { subject: head.subject || 'No subject', from: head.from || '', snippet: t.snippet || '', url: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(me) + '#all/' + t.id };
    }) };
  }
};

function status_(x) {
  if (x && x.details && x.details.code) return Number(x.details.code);
  var s = String((x && x.message) || x);
  return /already exists/i.test(s) ? 409 : /has been deleted/i.test(s) ? 410 : /not found/i.test(s) ? 404 : 0;
}

// ---------- stickies, to-dos and day plans ----------
// One row per item: name, when it was edited, when it arrived here, then the item as text.
// Each piece of text starts with "~" so Sheets never reads it as a formula, and is split because a cell holds 50,000 characters.
var PIECE = 40000;

function sheet_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('SHEET'), book;
  if (id) book = SpreadsheetApp.openById(id);
  else {
    book = SpreadsheetApp.create('Super App Data');
    book.getSheets()[0].setName('Data').getRange(1, 1, 1, 4).setValues([['Item', 'Edited', 'Saved', 'Content']]);
    p.setProperty('SHEET', book.getId());
  }
  return book.getSheetByName('Data');
}

// {since, rows: [{k, u, d}]} -> {now, rows: [{k, u, d}]}. d is null for a deleted item. The newest edit wins.
function sync_(q) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var p = PropertiesService.getScriptProperties(), sh = sheet_(), vals = sh.getDataRange().getValues(), at = {}, late = {};
    var now = Math.max(Date.now(), Number(p.getProperty('LAST') || 0) + 1), wrote = false;
    for (var r = 1; r < vals.length; r++) at[vals[r][0]] = r;
    (q.rows || []).forEach(function (x) {
      if (!x || !/^(todos|notes|settings|stickies|plans|logs)\/[\w-]{1,60}$/.test(x.k)) return;
      var u = Math.min(Number(x.u) || now, now), i = Object.prototype.hasOwnProperty.call(at, x.k) ? at[x.k] : -1;
      if (i > 0 && Number(vals[i][1]) > u) { late[x.k] = true; return; }
      var text = x.d ? JSON.stringify(x.d) : '', row = [x.k, u, now];
      for (var c = 0; c < text.length; c += PIECE) row.push('~' + text.slice(c, c + PIECE));
      if (i < 0) { i = vals.length; at[x.k] = i; }
      var width = Math.max(row.length, (vals[i] || []).length, 4);
      while (row.length < width) row.push('');
      if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
      if (sh.getMaxRows() < i + 1) sh.insertRowsAfter(sh.getMaxRows(), 100);
      sh.getRange(i + 1, 1, 1, width).setValues([row]);
      vals[i] = row; wrote = true;
    });
    if (wrote) p.setProperty('LAST', String(now));
    var since = Number(q.since) || 0, rows = [];
    for (r = 1; r < vals.length; r++) {
      if (Number(vals[r][2]) <= since && !late[vals[r][0]]) continue;
      var body = vals[r].slice(3).filter(String).map(function (s) { return String(s).slice(1); }).join(''), d = null;
      if (body) { try { d = JSON.parse(body); } catch (x) { continue; } }
      rows.push({ k: String(vals[r][0]), u: Number(vals[r][1]), d: d });
    }
    return { v: VERSION, now: Number(p.getProperty('LAST') || 0), rows: rows };
  } finally { lock.releaseLock(); }
}

// "Hey Siri, add to sticky". The words are kept as spoken, and the app works out the date and the sticky.
function add_(q) {
  var text = String(q.text || '').trim().slice(0, 500);
  if (!text) return { said: 'I didn’t hear anything to add.' };
  var now = Date.now(), id = 'r' + Utilities.getUuid().replace(/-/g, '');
  sync_({ since: now + 1e12, rows: [{ k: 'todos/' + id, u: now, d: { title: text, raw: true, due: null, time: null, repeat: 'none', done: false, doneAt: null, createdAt: now } }] });
  return { said: 'Added ' + text };
}

// ---------- photos and files ----------
// Drive folder "DW Planner Files", with one folder inside for each project tag and one for photos.
// The "Files" tab of the data sheet says which Drive file belongs to which item in the app.
var MAX_BYTES = 20 * 1024 * 1024, FOLDER = 'application/vnd.google-apps.folder';
function tag_(t) { return String(t || 'Untagged').replace(/[\\\/\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Untagged'; }
function filesTab_() {
  sheet_();
  var book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET')), sh = book.getSheetByName('Files');
  if (!sh) { sh = book.insertSheet('Files'); sh.getRange(1, 1, 1, 2).setValues([['Item', 'Drive file']]); }
  return sh;
}
function file_(id) {
  if (!/^[\w-]{1,60}$/.test(id || '')) return null;
  var hit = filesTab_().getRange('A:A').createTextFinder(id).matchEntireCell(true).matchCase(true).findNext();
  return hit ? String(hit.offset(0, 1).getValue()) : null;
}
function folder_(name) {
  var p = PropertiesService.getScriptProperties(), root = p.getProperty('FOLDER'), ok = false;
  if (root) { try { ok = !Drive.Files.get(root, { fields: 'id,trashed' }).trashed; } catch (x) { if (status_(x) !== 404) throw x; } }
  if (!ok) { root = Drive.Files.create({ name: 'DW Planner Files', mimeType: FOLDER }).id; p.setProperty('FOLDER', root); }
  var q = "'" + root + "' in parents and trashed = false and mimeType = '" + FOLDER + "' and name = '" + name.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  var have = Drive.Files.list({ q: q, pageSize: 1, fields: 'files(id)' }).files || [];
  return have.length ? have[0].id : Drive.Files.create({ name: name, mimeType: FOLDER, parents: [root] }).id;
}
function moveFile_(driveId, tag) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var to = folder_(tag), from = Drive.Files.get(driveId, { fields: 'parents' }).parents || [];
    if (from.indexOf(to) < 0) Drive.Files.update({}, driveId, null, { addParents: to, removeParents: from.join(',') });
  } finally { lock.releaseLock(); }
}
function putFile_(q) {
  if (!/^[\w-]{1,60}$/.test(q.id || '') || typeof q.data !== 'string') throw new Error('Bad file');
  if (q.data.length * 0.75 > MAX_BYTES) throw new Error('That file is over 20 MB');
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    if (file_(q.id)) return {}; // a retry after a lost reply
    var name = String(q.name || 'File').replace(/[\\\/\x00-\x1f]/g, ' ').slice(0, 150), type = /^[\w.+-]+\/[\w.+-]+$/.test(q.type || '') ? q.type : 'application/octet-stream';
    var f = Drive.Files.create({ name: name, mimeType: type, parents: [folder_(tag_(q.tag))] }, Utilities.newBlob(Utilities.base64Decode(q.data), type, name), { fields: 'id' });
    filesTab_().appendRow([q.id, f.id]);
    return {};
  } finally { lock.releaseLock(); }
}
function getFile_(q) {
  var id = file_(q.id); if (!id) return { missing: true };
  var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (r.getResponseCode() === 404) return { missing: true };
  if (r.getResponseCode() !== 200) throw new Error('Drive answered ' + r.getResponseCode());
  return { type: r.getBlob().getContentType(), data: Utilities.base64Encode(r.getContent()) };
}
// Deleted files wait in Drive's trash for 30 days, so Undo can bring them back.
function bin_(id, yes) {
  var f = file_(id);
  if (f) { try { Drive.Files.update({ trashed: yes }, f); } catch (x) { if (status_(x) !== 404) throw x; } }
  return {};
}

// ---------- Spanish ----------
// The word list is the first tab of the Spanish Sheet: phrase, English, note, date added, then five pass dates.
// Answers also go to its "Quiz Log" tab. A Script Property named ES_SHEET_ID points this at another Sheet.
var ES_SHEET_ID = '1Yrd1kUdiQ3Dv3QEuZVcWlzETm9X-WaFRORSllLkuXAk', ES_LOG = 'Quiz Log';
var ES_GAPS = [1, 3, 5, 7, 9]; // days until a card is due after 0, 1, 2, 3 and 4 passes. Keep in step with GAPS in app.js.

// A cell as yyyy-MM-dd. Dates typed as text count too, and one without a year is the latest such day that isn't in the future.
function esDate_(v, tz, today) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  var s = String(v || '').trim(), m = s.match(/^(\d{4})-(\d\d)-(\d\d)$/); if (m) return s;
  m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/); if (!m) return '';
  var md = '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2), y = m[3] ? (Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3])) : Number(today.slice(0, 4));
  return !m[3] && y + md > today ? (y - 1) + md : y + md;
}
function esPlus_(date, n) { var d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function esDue_(c) {
  if (c.passes.length >= 5) return '';
  var from = c.passes.length ? c.passes.slice().sort().pop() : c.added, due = from ? esPlus_(from, ES_GAPS[c.passes.length]) : '';
  var again = c.missed ? esPlus_(c.missed, 1) : '';
  return again > due ? again : due;
}
// {today, ops: [{t: 'pass' | 'miss', es, date, ts}]} -> {cards: [{es, en, note, added, passes, missed, due}], skipped}
// Each answer carries the day it was given, so one that waited offline still lands on the right day.
// A pass is written only when the card was due that day and had no pass or miss that day.
function spanish_(q) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ok = /^\d{4}-\d\d-\d\d$/, book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('ES_SHEET_ID') || ES_SHEET_ID), sh = book.getSheets()[0];
    var tz = book.getSpreadsheetTimeZone(), today = ok.test(q.today) ? q.today : Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    var vals = sh.getDataRange().getValues(), cards = [], by = {}, logs = [], skipped = [];
    for (var r = 1; r < vals.length; r++) {
      var x = vals[r], es = String(x[0]).trim(); if (!es) continue;
      var cells = []; for (var j = 4; j <= 8; j++) cells.push(esDate_(x[j], tz, today) || (String(x[j] == null ? '' : x[j]).trim() ? '?' : ''));
      var c = { es: es, en: String(x[1] || '').trim(), note: String(x[2] || '').trim().replace(/^N\/A$/i, ''), added: esDate_(x[3], tz, today), passes: cells.filter(function (v) { return ok.test(v); }), missed: '', row: r + 1, cells: cells };
      cards.push(c); if (!by['k' + es]) by['k' + es] = c;
    }
    var seen = {}, key = function (when, es, ans) { return Math.round(new Date(when).getTime() / 1000) + '|' + String(es).trim() + '|' + ans; }; // an answer sent twice is logged once
    var lg = book.getSheetByName(ES_LOG), last = lg ? lg.getLastRow() : 0, from = Math.max(2, last - 1999);
    if (last > 1) lg.getRange(from, 1, last - from + 1, 4).getValues().forEach(function (x) {
      seen[key(x[0], x[1], x[2])] = 1;
      var c = by['k' + String(x[1]).trim()], d = c && /^(no|false)$/i.test(String(x[3]).trim()) ? esDate_(x[0], tz, today) : '';
      if (d > (c ? c.missed : '')) c.missed = d;
    });
    (q.ops || []).slice(0, 500).forEach(function (o) {
      var c = by['k' + String(o.es || '').trim()]; if (!c || !ok.test(o.date) || o.date > esPlus_(today, 1)) { skipped.push(String(o.es)); return; }
      if (o.t === 'miss') { if (o.date > c.missed) c.missed = o.date; }
      else {
        var due = esDue_(c), free = c.cells.indexOf('');
        if (c.passes.length < 5 && free >= 0 && due <= o.date && c.cells.indexOf(o.date) < 0 && c.missed !== o.date) {
          sh.getRange(c.row, 5 + free).setValue(Utilities.parseDate(o.date, tz, 'yyyy-MM-dd')).setNumberFormat('m/d');
          c.cells[free] = o.date; c.passes.push(o.date);
        }
      }
      var when = new Date(Number(o.ts) || Date.now()); if (Utilities.formatDate(when, tz, 'yyyy-MM-dd') !== o.date) when = Utilities.parseDate(o.date, tz, 'yyyy-MM-dd');
      var ans = o.t === 'miss' ? 'Missed' : 'Got it', k = key(when, c.es, ans);
      if (!seen[k]) { seen[k] = 1; logs.push([when, c.es, ans, o.t === 'miss' ? 'No' : 'Yes']); }
    });
    if (logs.length) {
      if (!lg) lg = book.insertSheet(ES_LOG, book.getSheets().length);
      if (lg.getLastRow() === 0) lg.appendRow(['When', 'Frase en Espanol', 'Answered', 'Correct']);
      lg.getRange(lg.getLastRow() + 1, 1, logs.length, 4).setValues(logs);
    }
    return { today: today, skipped: skipped, cards: cards.map(function (c) { return { es: c.es, en: c.en, note: c.note, added: c.added, passes: c.passes, missed: c.missed, due: esDue_(c) }; }) };
  } finally { lock.releaseLock(); }
}
