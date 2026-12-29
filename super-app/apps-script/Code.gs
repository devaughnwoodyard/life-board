// Super App sync script. Runs in your own Google account.
// Keeps to-dos and notes in a private Google Sheet, and reads and writes Google Calendar.
// Gmail access is read only: this script cannot send, change or delete email.
// Setup steps: https://devaughnwoodyard.github.io/life-board/super-app/setup.html

// Run this once from the editor. It makes the sheet and prints your key.
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  sheet_();
  Calendar.CalendarList.list({ maxResults: 1 });
  Gmail.Users.getProfile('me');
  Logger.log('Your Super App key: ' + p.getProperty('KEY'));
}

function doGet() { return ContentService.createTextOutput('Super App sync is running.'); }

function doPost(e) {
  var b = {}, out;
  try { b = JSON.parse(e.postData.contents) || {}; } catch (x) {}
  var key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key || typeof b.key !== 'string' || b.key !== key) out = { ok: false, code: 'bad_key' };
  else if (!Object.prototype.hasOwnProperty.call(ACTIONS, b.action)) out = { ok: false, code: 'bad_action' };
  else {
    try { out = { ok: true, data: ACTIONS[b.action](b.input || {}) }; }
    catch (x) { out = { ok: false, code: 'google', status: status_(x), error: String((x && x.message) || x).slice(0, 300) }; }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

var ACTIONS = {
  ping: function () { return {}; },
  sync: sync_,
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
            events.push({ id: e.id, calendarId: id, iCalUID: e.iCalUID, recurringEventId: e.recurringEventId, status: e.status, summary: e.summary, start: e.start, end: e.end, htmlLink: e.htmlLink });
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

// ---------- to-dos and notes ----------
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
      if (!x || !/^(todos|notes|settings)\/[\w-]{1,60}$/.test(x.k)) return;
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
    return { now: Number(p.getProperty('LAST') || 0), rows: rows };
  } finally { lock.releaseLock(); }
}
