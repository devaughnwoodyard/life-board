/**
 * 2nd Brain sync — paste into Extensions > Apps Script of the "2nd Brain Data" sheet
 * (keep that sheet in your 2nd Brain Drive folder).
 * 1. Run setup() once (Run button). Approve access. Copy the key from the Execution log.
 * 2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL.
 * 3. In the app: Settings > Sync > paste URL + key > Connect.
 *
 * Storage: sheet "Data" holds one row per item (coll, id, u = edit time on the device,
 * s = time the server received it, json). Newest edit wins per item.
 * Sheet "Inbox" collects quick adds (Siri Shortcut, etc.); the app picks them up on its next sync.
 */
var DATA = 'Data', INBOX = 'Inbox';
// Your "Spanish for Life Tool" sheet (first tab). Columns: Frase en Espanol, Frase en Ingles, Nota,
// Fecha Agregada, Prueba 1..5 Pass. A pass date goes in the first empty Prueba column; 5 = retired.
var ES_SHEET_ID = '1Yrd1kUdiQ3Dv3QEuZVcWlzETm9X-WaFRORSllLkuXAk', ES_LOG = 'Quiz Log';
// Everything the app saves to Drive goes under this folder: "2nd Brain".
var HOME_FOLDER_ID = '1kAWONSWXTozPLNia1oGauzqxi290sOhN';
// Appointment titles: these show yellow in the app. Events with guests show red.
// Training plan sheet (Ironman 70.3 Little Elm 2027). Override with Script Property PLAN_SHEET_ID.
var PLAN_SHEET_ID = '1GyQuEuDgY4o8XndLL7ArBprIBGWNV1-wv7azbsAcSVQ';
var APPT_RE = /appointment|\bappt\b|dentist|doctor|\bdr\.?\s|clinic|therapy|haircut|barber|physio|\bvet\b|check-?up|massage|optometr|dermatolog|orthodont|chiro/i;

function setup() {
  var ss = SpreadsheetApp.getActive();
  var d = ss.getSheetByName(DATA) || ss.insertSheet(DATA);
  if (d.getLastRow() === 0) d.appendRow(['coll', 'id', 'u', 's', 'json']);
  var i = ss.getSheetByName(INBOX) || ss.insertSheet(INBOX);
  if (i.getLastRow() === 0) i.appendRow(['id', 'received', 'text', 'source', 'taken']);
  var p = PropertiesService.getScriptProperties();
  var k = p.getProperty('TOKEN');
  if (!k) { k = Utilities.getUuid().replace(/-/g, ''); p.setProperty('TOKEN', k); }
  try { esBook_().getName(); } catch (x) { Logger.log('Could not open the Spanish sheet: ' + x); }
  try { home_().getName(); } catch (x) { Logger.log('Could not open the 2nd Brain folder: ' + x); }
  try { SpreadsheetApp.openById(p.getProperty('PLAN_SHEET_ID') || PLAN_SHEET_ID).getName(); } catch (x) { Logger.log('Could not open the training plan sheet: ' + x); }
  Logger.log('Your 2nd Brain key: ' + k);
  return k;
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.state === 'strava' && (p.code || p.error)) return stravaCallback_(p);
  var b = null;
  if (p.payload) { try { b = JSON.parse(p.payload); b.token = b.token || p.token; } catch (x) { b = null; } }
  var res;
  try { res = handle_(b || p); } catch (x) { res = out_({ ok: false, error: String(x && x.message || x).slice(0, 300) }); }
  // JSONP: lets the app read the reply even when a browser or network blocks cross-site fetch
  if (p.callback && /^[\w.$]+$/.test(p.callback)) {
    return ContentService.createTextOutput(p.callback + '(' + res.getContent() + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return res;
}
function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) {}
  try { return handle_(b); } catch (x) { return out_({ ok: false, error: String(x && x.message || x).slice(0, 300) }); }
}

function handle_(b) {
  var key = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!key || b.token !== key) return out_({ ok: false, error: 'bad key' });
  var lock = LockService.getScriptLock();
  lock.waitLock(25000); LOCKED_ = true;
  try {
    if (b.action === 'add') return out_(add_(b.text, b.source || 'shortcut'));
    if (b.action === 'sync') return out_(sync_(b));
    if (b.action === 'file') return out_(file_(b));
    if (b.action === 'es') return out_(es_(b));
    if (b.action === 'ping') return out_({ ok: true });
    if (b.action === 'intervals') return out_(intervalsSet_(b));
    if (b.action === 'wellness') { var wd = b.date || todayStr_(), wr = wellness_(wd); return out_({ ok: wr.ok, error: wr.error, got: wr.got, battery: morning_(wd) }); }
    if (b.action === 'plan') {
      // pull: check Strava first, so a workout shows up the moment the app opens. A Strava error never blocks the plan.
      if (b.pull) { try { syncStrava(); } catch (x) {} }
      var pl = plan_(); if (b.pull) pl.pulled = true; return out_(pl);
    }
    if (b.action === 'planMove') return out_(planMove_(b));
    if (b.action === 'pushSub') return out_(pushSub_(b));
    if (b.action === 'pushTest') return out_(pushTest_(b));
    if (b.action === 'strava') { var n = syncStrava(); return out_({ ok: true, added: n, strava: stravaState_() }); }
    if (b.action === 'getfile') return out_(getfile_(b));
    if (b.action === 'summarize') return out_(summarize_(b));
    if (b.action === 'image') return out_(image_(b));
    if (b.action === 'icu') return out_(icu_(b));
    if (b.action === 'coach') return out_(coach_(b));
    if (b.action === 'sleep') return out_(sleep_(b));
    if (b.action === 'battery') return out_({ ok: true, battery: morning_(b.date) });
    if (b.action === 'coachApply') return out_(coachApply_(b));
    if (b.action === 'chat') return out_(chat_(b));
    return out_({ ok: false, error: 'unknown action' });
  } finally { LOCKED_ = false; lock.releaseLock(); }
}
var LOCKED_ = false;   // this run already holds the script lock

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function sheet_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName(name); }
  return sh;
}

// Quick add from Siri / Shortcuts: {action:'add', token, text}
function add_(text, source) {
  text = String(text || '').trim();
  if (!text) return { ok: false, error: 'empty' };
  sheet_(INBOX).appendRow([Utilities.getUuid(), new Date(), text, source, '']);
  return { ok: true, added: text };
}

// {action:'sync', token, since, rows:[{c,id,u,d?,del?}]} -> {ok, now, rows, inbox}
function sync_(b) {
  var sh = sheet_(DATA), now = Date.now();
  var vals = sh.getDataRange().getValues(), idx = {}, r;
  for (r = 1; r < vals.length; r++) idx[vals[r][0] + ':' + vals[r][1]] = r;
  var appends = [], stale = {};
  (b.rows || []).forEach(function (x) {
    if (!x || !x.c || !x.id) return;
    var key = x.c + ':' + x.id, at = idx[key];
    var row = [x.c, String(x.id), Number(x.u) || now, now, x.del ? '' : JSON.stringify(x.d)];
    if (at === undefined) { appends.push(row); idx[key] = -1; }
    else if (at > 0 && Number(vals[at][2]) < row[2]) { vals[at] = row; sh.getRange(at + 1, 1, 1, 5).setValues([row]); }
    else if (at > 0) stale[key] = true;  // the Sheet has a newer edit: send it back
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, 5).setValues(appends);

  var since = Number(b.since) || 0, back = [];
  vals = sh.getDataRange().getValues();
  for (r = 1; r < vals.length; r++) {
    if (Number(vals[r][3]) > since || stale[vals[r][0] + ':' + vals[r][1]]) {
      var j = vals[r][4];
      back.push(j ? { c: vals[r][0], id: String(vals[r][1]), u: Number(vals[r][2]), d: JSON.parse(j) }
                  : { c: vals[r][0], id: String(vals[r][1]), u: Number(vals[r][2]), del: 1 });
    }
  }

  var ib = sheet_(INBOX), iv = ib.getDataRange().getValues(), inbox = [];
  for (r = 1; r < iv.length; r++) {
    if (!iv[r][4]) { inbox.push({ id: iv[r][0], text: iv[r][2] }); ib.getRange(r + 1, 5).setValue(new Date()); }
  }
  var out = { ok: true, now: now, rows: back, inbox: inbox };
  if (Number(b.cal) > 0) { try { out.cal = cal_(Number(b.cal)); } catch (x) { out.calError = String(x); } }
  return out;
}

// ---------- Spanish ----------
function esBook_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('ES_SHEET_ID') || ES_SHEET_ID); }
function esNorm_(x) {
  return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
}
// {action:'es', token, ops:[{t:'add',es,en,note,added} | {t:'pass',es,date} | {t:'log',ts,es,picked,ok,run}]}
// -> {ok, rows:[{es,en,note,added,passes:[]}]}
function es_(b) {
  var book = esBook_(), sh = book.getSheets()[0];
  var vals = sh.getDataRange().getDisplayValues(), idx = {}, r, j;
  for (r = 1; r < vals.length; r++) { var k0 = esNorm_(vals[r][0]); if (k0 && idx[k0] === undefined) idx[k0] = r; }
  var logs = [];
  (b.ops || []).forEach(function (o) {
    var k = esNorm_(o.es);
    if (!k) return;
    if (o.t === 'add' && idx[k] === undefined) {
      var row = [o.es, o.en || '', o.note || '', "'" + (o.added || '')];
      sh.appendRow(row);
      idx[k] = sh.getLastRow() - 1;
      vals[idx[k]] = row.concat(['', '', '', '', '']);
      vals[idx[k]][3] = o.added || '';
    } else if (o.t === 'pass' && idx[k] !== undefined) {
      var rr = idx[k], cells = vals[rr] || [], free = -1, have = false;
      for (j = 4; j <= 8; j++) { var v = String(cells[j] || '').trim(); if (v === o.date) have = true; if (!v && free < 0) free = j; }
      if (!have && free >= 0) { sh.getRange(rr + 1, free + 1).setValue("'" + o.date); cells[free] = o.date; vals[rr] = cells; }
    } else if (o.t === 'log') {
      logs.push([new Date(o.ts || Date.now()), o.es, o.picked || '', o.ok ? 'Yes' : 'No', o.run || 1]);
    }
  });
  if (logs.length) {
    var lg = book.getSheetByName(ES_LOG) || book.insertSheet(ES_LOG);
    if (lg.getLastRow() === 0) lg.appendRow(['When', 'Frase en Espanol', 'Answered', 'Correct', 'Quiz run']);
    lg.getRange(lg.getLastRow() + 1, 1, logs.length, 5).setValues(logs);
  }
  var out = [], dv = sh.getDataRange().getDisplayValues();
  for (r = 1; r < dv.length; r++) {
    if (!String(dv[r][0]).trim()) continue;
    var passes = [];
    for (j = 4; j <= 8; j++) if (String(dv[r][j] || '').trim()) passes.push(String(dv[r][j]).trim());
    out.push({ es: String(dv[r][0]).trim(), en: String(dv[r][1]).trim(), note: String(dv[r][2] || '').replace(/^N\/A$/i, '').trim(), added: String(dv[r][3] || '').trim(), passes: passes });
  }
  return { ok: true, rows: out };
}

// ---------- Google Calendar (read-only) ----------
// Events from your visible calendars for today + the next N days, so they can show as tiles on the board.
// Skips holiday/birthday calendars and events you declined. Recurring events get one tile per day.
function cal_(days) {
  var tz = Session.getScriptTimeZone();
  var start = new Date(); start.setHours(0, 0, 0, 0);
  var end = new Date(start.getTime() + (days + 1) * 864e5);
  start = new Date(start.getTime() - 14 * 864e5);  // keep the last two weeks visible too
  var out = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    if (c.isHidden() || !c.isSelected()) return;
    var name = c.getName();
    if (/holiday|birthday|week numbers|feiertage/i.test(name)) return;
    c.getEvents(start, end).forEach(function (e) {
      try { if (e.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (x) {}
      var s = e.getStartTime(), en = e.getEndTime(), all = e.isAllDayEvent();
      var day = Utilities.formatDate(s, tz, 'yyyy-MM-dd');
      var people = [];
      try { people = e.getGuestList(false).map(function (g) { return g.getName() || g.getEmail(); }); } catch (x) {}
      var title = e.getTitle() || '(No title)';
      out.push({
        people: people,
        kind: APPT_RE.test(title) || /appointment/i.test(name) ? 'appt' : (people.length ? 'people' : ''),
        id: e.getId() + '|' + day,
        title: title,
        date: day,
        time: all ? null : Utilities.formatDate(s, tz, 'HH:mm'),
        dur: all ? null : Math.round((en - s) / 60000),
        cal: name,
        loc: e.getLocation() || ''
      });
    });
  });
  return out;
}

// ---------- Note attachments -> Google Drive ----------
// Files attached to notes are saved under 2nd Brain / Notes / Work or Personal / <note folder>.
function home_() { return DriveApp.getFolderById(HOME_FOLDER_ID); }
function folder_(name, parent) { var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function file_(b) {
  if (!b.b64 || !b.name) return { ok: false, error: 'no file' };
  var root = folder_('Notes', home_()), sub = folder_(b.work ? 'Work' : 'Personal', root);
  if (b.folder) sub = folder_(String(b.folder).slice(0, 80), sub);
  var blob = Utilities.newBlob(Utilities.base64Decode(b.b64), b.mime || 'application/octet-stream', String(b.name).slice(0, 200));
  var f = sub.createFile(blob);
  return { ok: true, id: f.getId(), url: f.getUrl(), folder: '2nd Brain/Notes/' + (b.work ? 'Work' : 'Personal') + (b.folder ? '/' + sub.getName() : '') };
}

// ---------- Training plan (read-only) ----------
// Columns from the Little Elm sheet: A date, E/G actual sport + minutes (Garmin/Strava sync),
// AA-AC AM sport/session/min, AD-AF PM sport/session/min, AG bail rule, AH planned run miles.
// Effort 0-5 per workout (his scale; same as the app): easy run 4 mi = 1, 6 mi = 2; any swim >= 3; FTP test / time trial / race = 5.
function isQ_(t) { return /\d+\s*[×x]\s*\(?\s*\d|\d+\s*\/\s*\d+\s*s\b|vo2|threshold|tempo|sweet ?spot|interval|race.?pace|70\.3 (power|effort|pace)|@ ?(5k|10k|mp|hmp)/i.test(String(t || '').replace(/\d+\s*[×x]\s*\d+\s*s(ec)?\s*strides|strides/ig, '')); }
function effW_(sport, title, min, mi) {
  var t = String(title || '').toLowerCase(), s = String(sport || '').toLowerCase(), mn = Number(min) || 0, m;
  var k = /run|race|track|stride/.test(s) || (!s && /run/.test(t)) ? 'run' : /bike|ride|spin/.test(s) ? 'bike' : /swim/.test(s) ? 'swim' : /yoga|mobility/.test(s) ? 'yoga' : 'lift';
  mi = Number(mi) || Number((t.match(/(\d+(?:\.\d+)?)\s*mi\b/) || [])[1]) || 0;
  if (k === 'yoga') return 0;
  if (k === 'lift') return /plyo|leg|squat|rdl|lower/.test(t) ? 3 : 2;
  if (/time trial|ftp test|all-out|ramp test/.test(t) || (/\b(race|70\.3|ironman|marathon|half)\b/.test(t) && /race day|\brace\b/.test(t) && !/not a race|easy/.test(t))) return 5;
  if (k === 'swim') { m = Number(((t.match(/([\d,]{3,})\s*m\b/) || [])[1] || '0').replace(/,/g, '')); return m >= 2000 || /hard|threshold|css|race pace/.test(t) ? 5 : m >= 1500 || /open.?water|ows|continuous/.test(t) ? 4 : 3; }
  var b;
  if (k === 'run') { b = mi ? (mi <= 4 ? 1 : mi <= 6 ? 2 : mi <= 10 ? 3 : mi <= 13.5 ? 4 : 5) : (mn <= 40 ? 1 : mn <= 60 ? 2 : mn <= 100 ? 3 : 4); return Math.min(5, isQ_(t) ? Math.max(4, b + 2) : /steady/.test(t) ? b + 1 : b); }
  b = mn <= 60 ? 1 : mn <= 75 ? 2 : mn <= 120 ? 3 : mn <= 180 ? 4 : 5; return Math.min(5, isQ_(t) ? Math.max(4, b + 2) : b);
}
// Day effort 0-10 from a plan row (the row's miles belong to its run).
function effDay_(r) {
  var tot = 0;
  [r.am, r.pm].forEach(function (x) { if (!x || !x[0]) return; var sp = String(x[0]).split(' + '), ti = String(x[1] || '').split(' | '), mm = String(x[2] || '').split('+');
    if (sp.length !== ti.length) { sp = [String(x[0])]; ti = [String(x[1] || '')]; mm = [String(x[2] || '')]; }
    sp.forEach(function (q, i) { tot += effW_(q, ti[i], mm[i], /run/i.test(q) ? r.mi : 0); }); });
  return Math.min(10, tot);
}
function plan_() {
  var id = PropertiesService.getScriptProperties().getProperty('PLAN_SHEET_ID') || PLAN_SHEET_ID;
  var sh = SpreadsheetApp.openById(id).getSheets()[0];
  var v = sh.getDataRange().getValues(), tz = Session.getScriptTimeZone(), out = [];
  for (var r = 2; r < v.length; r++) {
    var d = v[r][0]; if (!d) continue;
    var day = d instanceof Date ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : String(d).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    out.push({ date: day, am: [v[r][26], v[r][27], v[r][28]], pm: [v[r][29], v[r][30], v[r][31]], bail: v[r][32], mi: v[r][33],
               act: v[r][4] ? { sport: String(v[r][4]), min: v[r][6], hr: v[r][7] } : null });
  }
  // Every synced activity (Garmin → Strava → this sheet), so days with two sessions count both.
  var acts = {}, a = SpreadsheetApp.openById(id).getSheetByName('Activities');
  if (a && a.getLastRow() > 1) a.getRange(2, 1, a.getLastRow() - 1, 11).getValues().forEach(function (x) {
    var day = x[0] instanceof Date ? Utilities.formatDate(x[0], tz, 'yyyy-MM-dd') : String(x[0]).slice(0, 10);
    // start as 24h "HH:mm" in the script's time zone (the sheet stores "6:05 AM" text, or a time value)
    var st = '';
    if (x[2] instanceof Date) st = Utilities.formatDate(x[2], tz, 'HH:mm');
    else { var m = String(x[2] || '').match(/(\d{1,2}):(\d{2})\s*([AaPp])?/); if (m) { var h = Number(m[1]) % 12; if (/p/i.test(m[3] || '')) h += 12; if (!m[3]) h = Number(m[1]); st = (h < 10 ? '0' : '') + h + ':' + m[2]; } }
    (acts[day] = acts[day] || []).push({ sport: String(x[1]), start: st, min: Number(x[3]) || 0, mi: Number(x[4]) || 0, hr: x[5], name: String(x[8] || ''), sid: String(x[9] || ''), w: Number(x[10]) || 0 });
  });
  out.forEach(function (o) { o.acts = acts[o.date] || (o.act ? [o.act] : []); o.eff = effDay_(o); });
  var ytd = null; try { ytd = ytd_(); } catch (e) {}
  return { ok: true, rows: out, synced: PropertiesService.getScriptProperties().getProperty('STRAVA_LAST') || '', strava: stravaState_(), ytd: ytd };
}

// ---------- Moves made in the app (drag, swap AM/PM, edit) write back to the plan sheet ----------
// b.days = [{ date, am:[sport, session, min], pm:[...], bail, mi }]: rewrites AA:AH and Planned Hrs (D) for each day.
function planMove_(b) {
  var id = PropertiesService.getScriptProperties().getProperty('PLAN_SHEET_ID') || PLAN_SHEET_ID;
  var sh = SpreadsheetApp.openById(id).getSheets()[0], tz = Session.getScriptTimeZone();
  var col = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), at = {};
  col.forEach(function (x, i) { var d = x[0]; if (!d) return; var k = d instanceof Date ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : String(d).slice(0, 10); at[k] = i + 1; });
  var done = [], missing = [];
  (b.days || []).forEach(function (d) {
    var r = at[d.date]; if (!r) { missing.push(d.date); return; }
    var am = d.am || ['', '', ''], pm = d.pm || ['', '', ''];
    sh.getRange(r, 27, 1, 8).setValues([[am[0] || '', am[1] || '', am[2] || '', pm[0] || '', pm[1] || '', pm[2] || '', d.bail || '', d.mi || '']]);
    sh.getRange(r, 4).setValue(Math.round(((Number(am[2]) || 0) + (Number(pm[2]) || 0)) / 6) / 10);
    done.push(d.date);
  });
  return { ok: true, saved: done, missing: missing };
}

// ---------- Download a note file saved earlier ----------
function getfile_(b) {
  var f = DriveApp.getFileById(String(b.id || ''));
  var blob = f.getBlob();
  return { ok: true, name: f.getName(), mime: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes()) };
}

// ---------- Meeting-note summary (optional: needs an Anthropic API key) ----------
// Script Properties: ANTHROPIC_KEY (required for this), CLAUDE_MODEL (optional).
// Without a key the app falls back to its built-in summary.
function summarize_(b) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ANTHROPIC_KEY');
  if (!key) return { ok: false, error: 'no key' };
  var prompt = 'Summarize this meeting note. Reply with JSON only, no prose: ' +
    '{"date":"YYYY-MM-DD (meeting date; use ' + (b.date || 'the date in the note') + ' if unsure)",' +
    '"topics":["3-8 short main topics"],"todos":["action items, each starting with a verb; include the owner name if one is given"]}\n\n' +
    'Title: ' + (b.title || '') + '\n\n' + String(b.text || '').slice(0, 60000);
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: p.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5', max_tokens: 1500, messages: [{ role: 'user', content: prompt }] })
  });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'Claude ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200) };
  var txt = textOf_(res);
  var m = txt.match(/\{[\s\S]*\}/);
  var s = JSON.parse(m ? m[0] : txt);
  return { ok: true, summary: { date: s.date || b.date || '', topics: s.topics || [], todos: s.todos || [] } };
}

// ---------- Screenshot → to-dos (needs Script Property ANTHROPIC_KEY) ----------
// {action:'image', b64, mime, today:'YYYY-MM-DD', weekday} -> {ok, todos:[{title, date, time, category, notes}]}
function image_(b) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ANTHROPIC_KEY');
  if (!key) return { ok: false, error: 'no key' };
  if (!b.b64) return { ok: false, error: 'no image' };
  var prompt = 'This is a screenshot from my phone (a message thread, an appointment reminder, an email, a flyer, etc.). ' +
    'Work out what I need to DO because of it and reply with JSON only, no prose: ' +
    '{"todos":[{"title":"short to-do starting with a verb, with the person or place if it matters","date":"YYYY-MM-DD or empty if none is stated or implied",' +
    '"time":"HH:MM 24h or empty","category":"Work or Personal","notes":"one line of context worth keeping: address, phone, confirmation number, who asked"}]}. ' +
    'Usually one to-do; at most 5, and only for separate actions. An appointment becomes one to-do on its date and time. ' +
    'Resolve relative dates ("tomorrow", "Friday") from today, ' + (b.weekday || '') + ' ' + (b.today || '') + '. If nothing in the image needs action, return {"todos":[]}.';
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: p.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5', max_tokens: 1000,
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: b.mime || 'image/jpeg', data: b.b64 } }, { type: 'text', text: prompt }] }] })
  });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'Claude ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 160) };
  var txt = textOf_(res), m = txt.match(/\{[\s\S]*\}/);
  var o = JSON.parse(m ? m[0] : txt);
  return { ok: true, todos: (o.todos || []).slice(0, 5) };
}

// ---------- Send the training plan to Garmin (through Intervals.icu) ----------
// One-time: intervals.icu account → Settings → connect Garmin and turn on uploading planned workouts.
// Settings → Developer Settings: copy Athlete ID and API key into Script Properties ICU_ATHLETE and ICU_KEY.
// Then run sendPlanToGarmin (or tap "Send plan to Garmin" in the app). Re-running updates the same workouts.
function sendPlanToGarmin() { var r = icu_({}); Logger.log(JSON.stringify(r)); return r; }
function icu_(b) {
  var p = PropertiesService.getScriptProperties(), ath = p.getProperty('ICU_ATHLETE'), key = p.getProperty('ICU_KEY');
  if (!ath || !key) return { ok: false, error: 'Add ICU_ATHLETE and ICU_KEY in Script Properties first' };
  var tz = Session.getScriptTimeZone(), today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var events = [];
  plan_().rows.forEach(function (d) {
    if (d.date < today) return;
    [['am', d.am], ['pm', d.pm]].forEach(function (s) {
      var sport = String(s[1][0] || ''), text = String(s[1][1] || ''), min = Number(s[1][2]) || 0;
      if (!text || /^rest$/i.test(sport)) return;
      var mi = /run/i.test(sport) && Number(d.mi) ? Number(d.mi) : 0;
      var w = icuWorkout_(sport, text, min, mi);
      events.push({
        category: 'WORKOUT', start_date_local: d.date + 'T00:00:00', type: w.type,
        name: text.split(/[:(]/)[0].trim().slice(0, 60), external_id: 'gp-' + d.date + '-' + s[0],
        moving_time: min * 60, description: text + (d.bail ? '\nBail: ' + d.bail : '') + (w.steps ? '\n\n' + w.steps : '')
      });
    });
  });
  var res = UrlFetchApp.fetch('https://intervals.icu/api/v1/athlete/' + encodeURIComponent(ath) + '/events/bulk?upsert=true', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode('API_KEY:' + key) }, payload: JSON.stringify(events)
  });
  var code = res.getResponseCode();
  if (code >= 300) return { ok: false, error: 'Intervals.icu ' + code + ': ' + res.getContentText().slice(0, 200) };
  return { ok: true, sent: events.length, from: today };
}
// Structured steps in Intervals.icu workout text (Garmin shows these step by step with targets).
function icuWorkout_(sport, t, min, mi) {
  var type = /run|race/i.test(sport) ? 'Run' : /bike|ride|spin/i.test(sport) ? 'Ride' : /swim/i.test(sport) ? 'Swim'
    : /yoga|mobility/i.test(sport) ? 'Yoga' : 'WeightTraining';
  var m, s = null, Z1 = ' Z1 HR', Z2 = ' Z2 HR';
  if (type === 'Run') {
    if ((m = t.match(/(\d+)×60s hill/))) s = '- 2mi' + Z2 + '\n\n' + m[1] + 'x\n- 60s Z5 HR\n- 90s' + Z1 + '\n\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+) min steady tempo/))) s = '- 2mi' + Z2 + '\n- ' + m[1] + 'm Z3 HR\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+) min tempo/))) s = '- 2mi' + Z2 + '\n- ' + m[1] + 'm Z3 HR\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+)×(\d+) min threshold.*?w\/ (\d+)\s*(min|s)/))) s = '- 2mi' + Z2 + '\n\n' + m[1] + 'x\n- ' + m[2] + 'm Z4 HR\n- ' + m[3] + (m[4] === 's' ? 's' : 'm') + Z1 + '\n\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+)×(\d+) mi @[^w]*w\/ (\d+) min/))) s = '- 2mi' + Z2 + '\n\n' + m[1] + 'x\n- ' + m[2] + 'mi Z4 HR\n- ' + m[3] + 'm' + Z1 + '\n\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+)×(\d+) mi @/))) s = '- 2mi' + Z2 + '\n\n' + m[1] + 'x\n- ' + m[2] + 'mi Z4 HR\n- 2m' + Z1 + '\n\n- 1mi' + Z2;
    else if ((m = t.match(/(\d+) mi @ goal HM pace/))) s = '- 2mi' + Z2 + '\n- ' + m[1] + 'mi Z4 HR\n- 1mi' + Z2;
    else if ((m = t.match(/last (\d+) mi at steady/)) && mi) s = '- ' + (mi - Number(m[1])) + 'mi' + Z2 + '\n- ' + m[1] + 'mi Z3 HR';
    else if (/race|half marathon|IRONMAN/i.test(t)) s = null;
    else if (mi) s = '- ' + mi + 'mi' + Z2 + (/strides/.test(t) ? '\n\n4x\n- 20s Z5 HR\n- 60s' + Z1 : '');
    else if (min) s = '- ' + min + 'm' + Z2;
  } else if (type === 'Ride') {
    if ((m = t.match(/(\d+)×(\d+) min @ (\d+)-(\d+) W w\/ (\d+) min/))) s = '- 10m 92-125w\n\n' + m[1] + 'x\n- ' + m[2] + 'm ' + m[3] + '-' + m[4] + 'w\n- ' + m[5] + 'm 90-110w\n\n- 10m 92-125w';
    else if ((m = t.match(/(\d+)×(\d+) min sweet spot \((\d+)-(\d+) W\) w\/ (\d+) min/))) s = '- 10m 92-125w\n\n' + m[1] + 'x\n- ' + m[2] + 'm ' + m[3] + '-' + m[4] + 'w\n- ' + m[5] + 'm 90-110w\n\n- 10m 92-125w';
    else if ((m = t.match(/(\d+)×(\d+) min @ 70\.3 power/))) s = '- 10m 92-125w\n\n' + m[1] + 'x\n- ' + m[2] + 'm 115-125w\n- 3m 90-110w\n\n- 10m 92-125w';
    else if ((m = t.match(/last (\d+) min at 70\.3 effort/)) && min) s = '- ' + (min - Number(m[1])) + 'm 92-125w\n- ' + m[1] + 'm 115-125w';
    else if (min) s = '- ' + min + 'm 92-125w';
  } else if (min) s = '- ' + min + 'm';
  return { type: type, steps: s };
}

// ---------- Garmin → Strava → training plan sheet (automatic, hourly) ----------
// Garmin uploads every activity to Strava; this copies them into the plan sheet ("Activities" tab
// + columns E–J of the day's row) and the app reads them from there.
// One-time setup: run connectStrava() and follow the two lines it prints in the Execution log.
// Strava app keys: Script Properties STRAVA_ID / STRAVA_SECRET, or fill these two lines in your own copy.
var STRAVA_CLIENT_ID = '';
var STRAVA_CLIENT_SECRET = '';
function sid_() { var v = PropertiesService.getScriptProperties().getProperty('STRAVA_ID'); return String(STRAVA_CLIENT_ID || v || '').trim(); }
function ssec_() { var v = PropertiesService.getScriptProperties().getProperty('STRAVA_SECRET'); return String(STRAVA_CLIENT_SECRET || v || '').trim(); }
function connectStrava() {
  var p = PropertiesService.getScriptProperties(), id = sid_(), sec = ssec_();
  var url = (ScriptApp.getService().getUrl() || '').replace(/\/dev$/, '/exec');   // the editor can report the /dev URL; Strava must come back to /exec
  if (!id || !sec) {
    Logger.log('1) Open https://www.strava.com/settings/api and create an app: name "2nd Brain", website https://devaughnwoodyard.github.io, Authorization Callback Domain: script.google.com');
    Logger.log('2) Project Settings → Script Properties: add STRAVA_ID = Client ID and STRAVA_SECRET = Client Secret. Then run connectStrava again.');
    return;
  }
  if (!url) { Logger.log('Deploy the web app first (Deploy → New deployment), then run this again.'); return; }
  p.deleteProperty('STRAVA_ERR');
  Logger.log('Strava will send you back to: ' + url);
  Logger.log('Open this link, click Authorize, and you are done:\n' + 'https://www.strava.com/oauth/authorize?client_id=' + id +
    '&response_type=code&approval_prompt=force&scope=activity:read_all&state=strava&redirect_uri=' + encodeURIComponent(url));
}
function stravaCallback_(p) {
  var props = PropertiesService.getScriptProperties();
  if (p.error) { props.setProperty('STRAVA_ERR', 'Authorize was declined: ' + p.error); return HtmlService.createHtmlOutput('<h2>Strava not connected</h2><p>' + p.error + '</p>'); }
  try { return stravaCallbackInner_(p, props); }
  catch (x) { props.setProperty('STRAVA_ERR', 'Connect failed: ' + String(x).slice(0, 300)); return HtmlService.createHtmlOutput('<h2>Strava connect failed</h2><pre>' + String(x).slice(0, 500) + '</pre>'); }
}
function stravaCallbackInner_(p, props) {
  var r = UrlFetchApp.fetch('https://www.strava.com/oauth/token', { method: 'post', muteHttpExceptions: true, payload: {
    client_id: sid_(), client_secret: ssec_(), code: p.code, grant_type: 'authorization_code' } });
  var j = JSON.parse(r.getContentText());
  if (!j.refresh_token) { props.setProperty('STRAVA_ERR', 'Strava rejected the code: ' + r.getContentText().slice(0, 200)); return HtmlService.createHtmlOutput('<h2>Strava did not connect</h2><pre>' + r.getContentText().slice(0, 300) + '</pre>'); }
  props.deleteProperty('STRAVA_ERR');
  props.setProperty('STRAVA_REFRESH', j.refresh_token);
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncStrava') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncStrava').timeBased().everyHours(1).create();
  var n = syncStrava();
  return HtmlService.createHtmlOutput('<h2 style="font-family:sans-serif">Strava connected ✓</h2><p style="font-family:sans-serif">Copied ' + n +
    ' activities into your training plan. It now syncs every hour; Garmin activities show up in 2nd Brain automatically. You can close this tab.</p>');
}
// Year-to-date hours by sport from Strava, cached 6 h.
function ytd_() {
  var p = PropertiesService.getScriptProperties(), c = p.getProperty('YTD_CACHE');
  if (c) { var o = JSON.parse(c); if (Date.now() - o.at < 6 * 3600 * 1000) return o.h; }
  var tok = stravaToken_(), y = new Date().getFullYear(), after = Math.floor(new Date(y, 0, 1).getTime() / 1000);
  var h = { run: 0, bike: 0, swim: 0, lift: 0, yoga: 0 };
  for (var page = 1; page < 8; page++) {
    var res = UrlFetchApp.fetch('https://www.strava.com/api/v3/athlete/activities?per_page=200&page=' + page + '&after=' + after,
      { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    var list = JSON.parse(res.getContentText());
    if (!Array.isArray(list) || !list.length) break;
    list.forEach(function (a) {
      var t = String(a.sport_type || a.type), k = /Run/.test(t) ? 'run' : /Ride/.test(t) ? 'bike' : /Swim/.test(t) ? 'swim' : /Weight|Crossfit|Workout/.test(t) ? 'lift' : /Yoga|Pilates/.test(t) ? 'yoga' : '';
      if (k) h[k] += (a.moving_time || 0) / 3600;
    });
    if (list.length < 200) break;
  }
  Object.keys(h).forEach(function (k) { h[k] = Math.round(h[k] * 10) / 10; });
  p.setProperty('YTD_CACHE', JSON.stringify({ at: Date.now(), h: h }));
  return h;
}

function stravaToken_() {
  var p = PropertiesService.getScriptProperties();
  var r = UrlFetchApp.fetch('https://www.strava.com/oauth/token', { method: 'post', muteHttpExceptions: true, payload: {
    client_id: sid_(), client_secret: ssec_(), refresh_token: p.getProperty('STRAVA_REFRESH'), grant_type: 'refresh_token' } });
  var j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('Strava token: ' + r.getContentText().slice(0, 200));
  if (j.refresh_token) p.setProperty('STRAVA_REFRESH', j.refresh_token);
  return j.access_token;
}
function syncStrava() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('STRAVA_REFRESH')) { if (!p.getProperty('STRAVA_ERR')) p.setProperty('STRAVA_ERR', 'Not authorized yet: run connectStrava, open the link, click Authorize'); return 0; }
  // the hourly trigger and the app can overlap: one at a time, so an activity is never added twice
  var lock = LockService.getScriptLock(), mine = !LOCKED_;
  if (mine && !lock.tryLock(25000)) return 0;
  try { var n = syncStravaInner_(p); SpreadsheetApp.flush(); p.deleteProperty('STRAVA_ERR'); try { fitnessNew_(p); } catch (e) { p.setProperty('FIT_ERR', String(e).slice(0, 200)); } return n; }
  catch (x) { p.setProperty('STRAVA_ERR', 'Sync failed: ' + String(x).slice(0, 300)); throw x; }
  finally { if (mine) lock.releaseLock(); }
}
// Run this in the editor to see where the Strava link stands.
function stravaStatus() { Logger.log(JSON.stringify(stravaState_(), null, 2)); }
function stravaState_() {
  var p = PropertiesService.getScriptProperties();
  return { keys: !!(sid_() && ssec_()), props: Object.keys(p.getProperties()).filter(function (k) { return /strava/i.test(k); }), authorized: !!p.getProperty('STRAVA_REFRESH'),
           last: p.getProperty('STRAVA_LAST') || '', error: p.getProperty('STRAVA_ERR') || '',
           hourly: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'syncStrava'; }) };
}
// Post-workout debrief: one line in Coach when a day's workout of one sport falls short of the plan.
// Recent days only (today and the 2 before). One note per day + sport. Never proposes make-up volume.
function debrief_(book, byDay, rows, tz) {
  var plan = book.getSheets()[0], v = plan.getDataRange().getValues(), at = {};
  for (var r = 2; r < v.length; r++) { var d0 = v[r][0]; at[d0 instanceof Date ? Utilities.formatDate(d0, tz, 'yyyy-MM-dd') : String(d0).slice(0, 10)] = v[r]; }
  var kind = function (s) { s = String(s || ''); return /run/i.test(s) ? 'run' : /ride|bike|cycl/i.test(s) ? 'bike' : /swim/i.test(s) ? 'swim' : /yoga|mobility|stretch|pilates/i.test(s) ? 'yoga' : /weight|strength|upper|legs|lift|plyo|workout/i.test(s) ? 'lift' : ''; };
  var cutoff = Utilities.formatDate(new Date(Date.now() - 2 * 864e5), tz, 'yyyy-MM-dd'), done = {};
  rows.forEach(function (a) {
    var day = a[0], k = kind(a[1]), key = day + '-' + k, pr = at[day];
    if (!k || !pr || day < cutoff || done[key]) return; done[key] = 1;
    var plan1 = null;
    [[pr[26], pr[27], pr[28]], [pr[29], pr[30], pr[31]]].forEach(function (s) {
      var sp = String(s[0] || '').split(/\s*\+\s*/), ti = String(s[1] || '').split(/\s+\|\s+/), mm = String(s[2] == null ? '' : s[2]).split('+');
      sp.forEach(function (x, i) { if (!plan1 && kind(x) === k) plan1 = { title: String(ti[i] || ti[0] || '').trim(), min: Number(mm[i] || mm[0]) || 0 }; });
    });
    if (!plan1) return;
    var mine = (byDay[day] || []).filter(function (x) { return kind(x[1]) === k; });
    var min = mine.reduce(function (t, x) { return t + (Number(x[3]) || 0); }, 0), mi = mine.reduce(function (t, x) { return t + (Number(x[4]) || 0); }, 0);
    var planMi = k === 'run' ? Number(pr[33]) || 0 : 0;
    var short = planMi && mi ? mi < planMi * 0.95 : plan1.min ? min < plan1.min * 0.9 : false;
    if (!short) return;
    var id = 'd' + key; if (getDoc_('coach', id)) return;
    var name = { run: 'Run', bike: 'Ride', swim: 'Swim', lift: 'Lift', yoga: 'Yoga' }[k];
    var got = planMi && mi ? (Math.round(mi * 10) / 10) + ' of ' + planMi + ' mi' : Math.round(min) + ' of ' + plan1.min + ' min';
    putDoc_('coach', id, { id: id, from: 'coach', kind: 'debrief', at: new Date().toISOString(), text: name + ': ' + got + '. No make-up needed. The rest of the week stays as planned.' });
  });
}
function syncStravaInner_(p) {
  var tok = stravaToken_(), tz = Session.getScriptTimeZone();
  var book = SpreadsheetApp.openById(p.getProperty('PLAN_SHEET_ID') || PLAN_SHEET_ID);
  var acts = book.getSheetByName('Activities');
  if (!acts) {
    acts = book.insertSheet('Activities');
    acts.appendRow(['Date', 'Sport', 'Start', 'Minutes', 'Miles', 'Avg HR', 'Max HR', 'Relative Effort', 'Name', 'Strava ID']);
    acts.setFrozenRows(1);
    // weekly actuals in the plan tab now count every activity, not just one per day
    var plan = book.getSheets()[0], keys = ['Run', 'Ride', 'Swim', 'Yoga', 'Weight'];
    for (var r = 3; r <= 21; r++) for (var k = 0; k < 5; k++)
      plan.getRange(r, 45 + k).setFormula('=SUMPRODUCT(ISNUMBER(SEARCH("' + keys[k] + '",Activities!$B$2:$B$2000))*(Activities!$A$2:$A$2000>=$AK' + r + ')*(Activities!$A$2:$A$2000<$AK' + r + '+7)*Activities!$D$2:$D$2000)/60');
  }
  var have = {}, last = acts.getLastRow();
  if (last > 1) acts.getRange(2, 10, last - 1, 1).getValues().forEach(function (x) { have[String(x[0])] = 1; });
  var after = Number(p.getProperty('STRAVA_AFTER')) || Math.floor(new Date('2026-11-01T00:00:00').getTime() / 1000);
  var rows = [], page = 1, newest = after;
  while (page < 6) {
    var res = UrlFetchApp.fetch('https://www.strava.com/api/v3/athlete/activities?per_page=100&page=' + page + '&after=' + (after - 86400),
      { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    var list = JSON.parse(res.getContentText());
    if (!Array.isArray(list)) throw new Error('Strava API: ' + res.getContentText().slice(0, 200));
    if (!list.length) break;
    list.forEach(function (a) {
      var t = Math.floor(new Date(a.start_date).getTime() / 1000); if (t > newest) newest = t;
      if (have[String(a.id)]) return;
      var d = new Date(a.start_date);
      rows.push([Utilities.formatDate(d, tz, 'yyyy-MM-dd'), a.sport_type || a.type, Utilities.formatDate(d, tz, 'h:mm a'),
        Math.round((a.moving_time || a.elapsed_time || 0) / 6) / 10, Math.round((a.distance || 0) / 160.934) / 10,
        a.average_heartrate ? Math.round(a.average_heartrate) : '', a.max_heartrate ? Math.round(a.max_heartrate) : '',
        a.suffer_score || '', a.name || '', String(a.id), a.average_watts ? Math.round(a.average_watts) : '']);
    });
    page++;
  }
  if (rows.length) {
    rows.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
    acts.getRange(acts.getLastRow() + 1, 1, rows.length, 11).setValues(rows);
    if (!acts.getRange(1, 11).getValue()) acts.getRange(1, 11).setValue('Avg W');
    // also fill Actual columns E–J on the plan row for each day (first activity; extra ones listed in Sport)
    var plan = book.getSheets()[0], pv = plan.getRange(3, 1, Math.max(plan.getLastRow() - 2, 1), 1).getValues(), at = {};
    pv.forEach(function (x, i) { var k = x[0] instanceof Date ? Utilities.formatDate(x[0], tz, 'yyyy-MM-dd') : String(x[0]).slice(0, 10); at[k] = i + 3; });
    var byDay = {};
    acts.getRange(2, 1, acts.getLastRow() - 1, 8).getValues().forEach(function (x) {
      var k = x[0] instanceof Date ? Utilities.formatDate(x[0], tz, 'yyyy-MM-dd') : String(x[0]).slice(0, 10); (byDay[k] = byDay[k] || []).push(x);
    });
    rows.forEach(function (r0) {
      var day = r0[0], rr = at[day], list = byDay[day]; if (!rr || !list) return;
      var mins = list.reduce(function (s, x) { return s + (Number(x[3]) || 0); }, 0);
      plan.getRange(rr, 5, 1, 6).setValues([[list.map(function (x) { return x[1]; }).join(' + '), list[0][2], Math.round(mins * 10) / 10, list[0][5], list[0][6], list[0][7]]]);
    });
    try { debrief_(book, byDay, rows, tz); } catch (e) { p.setProperty('DEBRIEF_ERR', String(e).slice(0, 200)); }
  }
  p.setProperty('STRAVA_AFTER', String(newest));
  p.setProperty('STRAVA_LAST', new Date().toISOString());
  return rows.length;
}


// ---------- Notifications (Web Push through your Cloudflare Worker) ----------
// The app sends its subscription here (pushSub); daily triggers send the 3 AM workout and the 3 PM Spanish recap.
var PUSH_KEY = '';   // same as SEND_KEY in push-worker.js (or Script Property PUSH_KEY)
function pushKey_() { return String(PUSH_KEY || PropertiesService.getScriptProperties().getProperty('PUSH_KEY') || '').trim(); }
function pushSubs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PUSH_SUBS') || '[]'); } catch (e) { return []; } }
function pushSub_(b) {
  var p = PropertiesService.getScriptProperties();
  if (!b.sub || !/^https:\/\//.test(b.sub.endpoint || '') || !b.sub.keys) return { ok: false, error: 'No subscription from the app' };
  if (b.worker) { if (!/^https:\/\/[^\s/]+\.workers\.dev\/?$/.test(b.worker)) return { ok: false, error: 'The Worker URL should look like https://name.yourname.workers.dev' }; p.setProperty('PUSH_URL', b.worker.replace(/\/$/, '')); }
  if (!p.getProperty('PUSH_URL')) return { ok: false, error: 'Paste your Worker URL' };
  if (!pushKey_()) return { ok: false, error: 'PUSH_KEY is missing in Code.gs' };
  var subs = pushSubs_().filter(function (x) { return x.endpoint !== b.sub.endpoint; });
  subs.unshift({ endpoint: b.sub.endpoint, keys: b.sub.keys, device: String(b.device || '').slice(0, 60), at: new Date().toISOString() });
  p.setProperty('PUSH_SUBS', JSON.stringify(subs.slice(0, 5)));
  pushTriggers_();
  var r = pushAll_({ title: 'Notifications are on ✓', body: 'Workout of the day at 3 AM, Spanish recap at 3 PM.', url: './', tag: 'test' });
  return { ok: r.sent > 0, sent: r.sent, error: r.sent ? '' : r.errors.join('; ') };
}
function pushTest_() { var r = pushAll_({ title: '2nd Brain test', body: 'If you see this, notifications work.', url: './', tag: 'test' }); return { ok: r.sent > 0, sent: r.sent, error: r.errors.join('; ') }; }
function pushTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (/^push(Workout|Spanish)$/.test(t.getHandlerFunction())) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pushWorkout').timeBased().everyDays(1).atHour(3).nearMinute(0).create();
  ScriptApp.newTrigger('pushSpanish').timeBased().everyDays(1).atHour(15).nearMinute(0).create();
}
function pushAll_(payload) {
  var p = PropertiesService.getScriptProperties(), url = p.getProperty('PUSH_URL'), subs = pushSubs_(), keep = [], sent = 0, errors = [];
  if (!url || !subs.length) return { sent: 0, errors: ['Notifications are not set up'] };
  subs.forEach(function (sub) {
    var r = UrlFetchApp.fetch(url + '/send', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ key: pushKey_(), sub: sub, payload: payload }) });
    var j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) { j = { error: r.getContentText().slice(0, 200) }; }
    if (j.ok) { sent++; keep.push(sub); }
    else if (j.status === 404 || j.status === 410) { /* phone unsubscribed: drop it */ }
    else { keep.push(sub); errors.push(j.error || j.text || ('HTTP ' + r.getResponseCode())); }
  });
  p.setProperty('PUSH_SUBS', JSON.stringify(keep));
  return { sent: sent, errors: errors };
}
function todayStr_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
// 3 AM: today's training from the plan sheet
function pushWorkout() {
  var day = todayStr_(), row = (plan_().rows || []).filter(function (r) { return r.date === day; })[0];
  var line = function (slot, c) { return c && c[1] ? slot + ' · ' + String(c[1]).split(' | ').join(' + ') + (c[2] ? ' (' + String(c[2]).split('+').join(' + ') + ' min)' : '') : ''; };
  var lines = row ? [line('AM', row.am), line('PM', row.pm)].filter(String) : [];
  var body = lines.length ? lines.join('\n') + (row.bail ? '\nBail: ' + row.bail : '') : 'No sessions planned today. Rest or mobility.';
  return pushAll_({ title: lines.length ? "Today's training" : 'Rest day', body: body.slice(0, 600), url: './?page=workouts', tag: 'workout-' + day });
}
// 3 PM: Spanish recap from your phrases (Spanish notes with es/en)
function pushSpanish() {
  var v = sheet_(DATA).getDataRange().getValues(), day = todayStr_(), ph = [];
  for (var r = 1; r < v.length; r++) {
    if (v[r][0] !== 'notes' || !v[r][4]) continue;
    var d; try { d = JSON.parse(v[r][4]); } catch (e) { continue; }
    if (d.tab !== 'Spanish' || !(d.es || d.source === 'phrase')) continue;
    ph.push({ es: d.es || d.title, en: d.en || '', passes: (d.passes || []).length, today: (d.reviews || []).some(function (x) { return x.day === day; }), entered: d.entered || '' });
  }
  if (!ph.length) return pushAll_({ title: 'Spanish recap', body: 'No phrases yet. Add one: “Spanish le llegas means do you get it”.', url: './?quiz=1', tag: 'spanish-' + day });
  var learning = ph.filter(function (x) { return x.passes < 5; }), done = ph.filter(function (x) { return x.today; }).length;
  var due = learning.filter(function (x) { return !x.today; }).sort(function (a, b) { return a.passes - b.passes || String(a.entered).localeCompare(String(b.entered)); }).slice(0, 3);
  var body = (done ? 'Reviewed ' + done + ' today. ' : 'No review yet today. ') + learning.length + ' learning · ' + (ph.length - learning.length) + ' mastered.';
  if (due.length) body += '\n' + due.map(function (x) { return x.es + (x.en ? ' = ' + x.en : ''); }).join('\n') + '\nTap to quiz yourself.';
  return pushAll_({ title: 'Spanish recap', body: body.slice(0, 600), url: './?quiz=1', tag: 'spanish-' + day });
}


// ---------- Training coach (needs Script Property ANTHROPIC_KEY) ----------
// action 'coach': {mode:'review'|'nightly', today:'YYYY-MM-DD'}. Reads the plan, activities and your coach messages,
// asks Claude for changes, writes them to the plan sheet and posts a coach message (collection "coach" in Data).
// Nightly: run installCoachTrigger() once from the editor.
var COACH_RULES = [
 'You are DeVaughn\'s endurance coach. Plain, direct, practical. No jargon. Never cheerlead.',
 'Athlete: 32, Dallas. PRs 5K 17:05, half 1:22, marathon 2:59. ~17-20 run mi/wk now. Bike is weakest. Garmin says overreaching (Oct ~1 h/wk -> Nov 5.7-7.6 h). Blood donation Nov 28 2026: easy only until Dec 12; threshold from Dec 12; VO2 from Dec 19. Achilles/hip/knee history. No swimming until Jan 4 2027, then 1,000 m/wk +500 m/wk to 4,000.',
 'Races: Dec 13 BMW Half easy with Steph; Mar 14 2027 IRONMAN 70.3 Little Elm (A, finish/stretch sub-6); May 15 2027 Fiesta De Mayo Half, Irving: PR under 1:21:30 (6:13/mi), sub-1:20 if cool; travel Apr 3-5 2027 only (no other trips); Dec 12 2027 BMW Marathon 2:45 (6:18/mi); spring 2028 full IRONMAN.',
 'Template from Jan 4 2027: Mon full rest until swim volume passes ~2,500 m/wk, then Mon AM easy 30-min technique swim (Feb 8-28 Mon PM upper B). Tue AM speed day, usually at the track, PM upper A+core+20 min mobility. Wed AM medium bike 60-75 min kept easy Z1-2 (Friday is the hard bike), PM plyos+heavy legs; last 3 weeks before Little Elm (~Feb 22-Mar 14) Wed AM swim, then the easy bike on the gym bike right after (40-45 min Z1-2 by HR/RPE); if no gym bike, skip the ride. Thu AM swim, PM steady run only. Plyos+heavy legs are Wed PM. ONE workout per slot: never put two workouts in the same AM or PM (his rule Dec 28 2026); a ride + brick run is written as one Bike session. Fri AM swim before 9, PM bike quality (Feb 8-28: Fri is a continuous open-water practice swim only). Sat AM long run, PM upper B (Jan). Sun long bike (+brick last 8 wks before Little Elm). Never bike two days in a row (his rule). Swims always AM, never right after a bike, never Tuesday (track). Swim days: January Thu+Fri only; add Mon once past ~2,500 m/wk; add Wed for the last 3 weeks (taper keeps 4 swims, each shorter ~1,000 m). On swim days the run or ride moves to the afternoon; runs may move to evenings. Recovery weeks (Jan 25, Feb 15) are ~30% lighter.',
 'Phases: Dec 1-14 aerobic recovery; Dec 15-Jan 3 bike VO2+FTP; Jan 4-Feb 7 70.3 build 1; Feb 8-28 70.3 specific; Mar 1-14 taper; Mar 15-21 recovery; Mar 22-May 2 half build, run + lift, 32-35-40-30-40 mi (Tal Morrison 10K as the tune-up, Apr 24); May 3-15 taper (4-6-1 May 4); May 16-31 transition, run + lift + 1 ride a week; Jun 1-Aug 1 summer base (3 rides a week, long ride 90 min-3 h, no swim); Aug 2-Sep 28 marathon build; Sep 29-Oct 25 travel maintenance; Oct 26-Nov 21 marathon specific; then taper.',
 'Off-sport windows (his rule, never add these sessions): NO swim Mar 15-Dec 31 2027. Bike Mar 15-May 31 2027 is 1 ride a week at most, about 1 h medium (2x12-15 min at 85-90% FTP), on Sunday (his change Dec 19 2026); easy or none in race, recovery and taper weeks, and first to go if legs are heavy. Running a half PB does not need bike or swim maintenance.',
 'Muscle goal: +7-10 lb over 18 months; gain blocks Dec-Jan and May-Aug, hold during race builds. Protein 120-160 g/day.',
 'Rules: max 2 hard sessions/week; no hard days back to back (Sat long run + Sun long bike is fine). Never make up missed volume. Move a missed key session to the next day only if no back-to-back hard days and not within 48 h of the next key session; else drop it. Cut short = count what was done. Recovery flags (bad sleep, heavy legs, sick, stress): 2 flags -> hard session becomes easy; 3+ -> rest. Pain: Achilles ok if <=5/10 and settled next morning; hip/knee <=3/10 no limp else no running 48-72 h; sharp/bony/night pain -> stop and see a clinician. Illness below the neck or fever: no training. No run >10% longer than longest run in last 30 days. Weekly hours +10-15% max. Respect his own edits unless they break a rule. Race weeks and tapers locked.',
 'Effort (his scale): each workout 0-5, each day 0-10 (plan rows carry it as eff). Easy run 4 mi = 1, 6 mi = 2; upper body 2, legs 3; a 90-min ride 3; swims are at least 3; FTP test, time trials and races are 5. Never put two days of 8+ back to back, and keep it to at most 2 days of 8+ a week. When you move or change work, keep these limits and mention the day effort if it changes.',
 'Talk like a person. Each change: what it was, what it is now, short reason.',
 'Session text in "days" (am/pm [1]) is the full workout he follows: warm-up, main set with reps x distance/time, target pace/power/HR, recovery type and length (jog, float, 15 s), cool-down. Example: "5 mi: 2 easy, 10×200 m at 5K-3K pace w/ 200 m float, 1 easy". Never just "Track" or "Intervals".',
 'STYLE (strict): Be brief. Lead with the decision. message: at most 2 short sentences. saw: at most 2 items, each under 8 words. why: under 8 words. Ask at most one question. Do not restate his data back to him, do not explain your rules (never say things like "nothing gets made up" or "no make-up volume"), do not mention Garmin, overreaching or load ratios unless he asks. Safety advice only when it matters, in one short clause. Changes you propose are NOT applied until he taps Make the changes: phrase them as a suggestion ("I\'d move…", "Want to…?"), never as done.'
].join('\n');

// Goal times he sets in the app (Fitness > Edit), synced as collection "goals".
function goalsLine_() {
  var g = getDoc_('goals', 'goals'); if (!g || !g.t) return '';
  var D = { '5K': 5000, '10K': 10000, 'Half': 21097.5, 'Full': 42195 }, f = function (s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') + m : m) + ':' + (x < 10 ? '0' : '') + x; };
  return '\nHis goal times (set by him in the app; these replace any goal times above): ' + Object.keys(g.t).map(function (k) { var s = Number(g.t[k]); return k + ' ' + f(s) + ' (' + f(s / (D[k] / 1609.344)) + '/mi)'; }).join(', ') + '.';
}
function coach_(b) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ANTHROPIC_KEY');
  if (!key) return { ok: false, error: 'no key' };
  var tz = Session.getScriptTimeZone(), today = b.today || Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var plan = plan_().rows, from = addDays_(today, -10), to = addDays_(today, 14);
  var window = plan.filter(function (r) { return r.date >= from && r.date <= to; });
  var msgs = [], sh = sheet_(DATA), v = sh.getDataRange().getValues();
  for (var r = 1; r < v.length; r++) if ((v[r][0] === 'coach' || v[r][0] === 'blocks') && v[r][4]) { try { var d = JSON.parse(v[r][4]); d.c = v[r][0]; msgs.push(d); } catch (x) {} }
  msgs.sort(function (a, c) { return String(a.at || '').localeCompare(String(c.at || '')); });
  msgs = msgs.slice(-15);
  var ask = 'Today is ' + today + '. Mode: ' + (b.mode || 'review') + (b.mode === 'review' ? ' (treat today as finished: anything planned today and not done is missed).' : ' (nightly check of yesterday).') +
    '\nPlan rows (date, am/pm = [sport, session, minutes], mi = run miles, acts = activities done):\n' + JSON.stringify(window) +
    '\nRecent messages and blocked days:\n' + JSON.stringify(msgs) +
    '\nReply with JSON only: {"focus":{"name":"short phase name","line":"one plain sentence"},"saw":["2-4 short lines"],' +
    '"changes":[{"date":"YYYY-MM-DD","what":"workout name","from":"old","to":"new","why":"short reason"}],' +
    '"days":[{"date":"YYYY-MM-DD","am":["sport","session","45"],"pm":["sport","session","30"],"mi":0}],' +
    '"load":"e.g. 6.6 h last 7 days, usual 6.8 h, no spike","message":"2-3 plain sentences"}. "days" = full new rows only for days you change (from today forward). No changes -> empty arrays. Valid JSON only: minutes are quoted strings, mi is a number (0 if none).';
  var o = claude_(COACH_RULES + goalsLine_(), ask, 4000);
  var before = (o.days || []).map(function (d) { var x = window.filter(function (w) { return w.date === d.date; })[0]; return x ? { date: x.date, am: x.am, pm: x.pm, bail: x.bail, mi: x.mi } : null; }).filter(Boolean);
  noEarlySwim_(o.days);
  // Never change the plan on its own: changes wait for "Make the changes".
  var id = 'c' + Date.now(), msg = { id: id, from: 'coach', kind: b.mode || 'review', at: new Date().toISOString(), focus: o.focus || null, saw: o.saw || [], changes: o.changes || [], load: o.load || '', text: o.message || '' };
  if ((o.days || []).length) { msg.proposal = { days: o.days, before: before }; msg.state = 'pending'; }
  sh.appendRow(['coach', id, Date.now(), Date.now(), JSON.stringify(msg)]);
  return { ok: true, msg: msg };
}
// Claude replies can start with a non-text block; join only the text blocks.
function textOf_(res) { var j = JSON.parse(res.getContentText()); return (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n'); }
// ---------- Fitness: VDOT from each new run's Strava best efforts (mile → marathon) ----------
function vdot_(m, sec) { var t = sec / 60, v = m / t, vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v, pc = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t); return vo2 / pc; }
function fitnessNew_(p) {
  var book = SpreadsheetApp.openById(p.getProperty('PLAN_SHEET_ID') || PLAN_SHEET_ID), acts = book.getSheetByName('Activities'), tz = Session.getScriptTimeZone();
  if (!acts || acts.getLastRow() < 2) return 0;
  var done = []; try { done = JSON.parse(p.getProperty('FIT_DONE') || '[]'); } catch (e) {}
  var n0 = Math.max(2, acts.getLastRow() - 40), rows = acts.getRange(n0, 1, acts.getLastRow() - n0 + 1, 10).getValues(), tok = null, count = 0;
  var names = { 'Mile': 1, '2 mile': 1, '5k': 1, '10k': 1, '15k': 1, '10 mile': 1, 'Half-Marathon': 1, 'Marathon': 1 };
  rows.forEach(function (x) {
    var sid = String(x[9] || ''); if (!sid || !/run/i.test(String(x[1])) || done.indexOf(sid) >= 0 || count >= 6) return;
    tok = tok || stravaToken_(); count++;
    var r = UrlFetchApp.fetch('https://www.strava.com/api/v3/activities/' + sid, { headers: { Authorization: 'Bearer ' + tok }, muteHttpExceptions: true });
    done.push(sid);
    if (r.getResponseCode() !== 200) return;
    var a = JSON.parse(r.getContentText()), best = null;
    (a.best_efforts || []).forEach(function (e) { if (!names[e.name] || !e.distance || !e.elapsed_time) return; var v = vdot_(e.distance, e.elapsed_time); if (!best || v > best.v) best = { v: v, from: e.name + ' ' + Math.floor(e.elapsed_time / 60) + ':' + ('0' + e.elapsed_time % 60).slice(-2) }; });
    if (!best || best.v < 30) return;
    var day = x[0] instanceof Date ? Utilities.formatDate(x[0], tz, 'yyyy-MM-dd') : String(x[0]).slice(0, 10), cur = getDoc_('fitness', day);
    if (!cur || cur.vdot < best.v) putDoc_('fitness', day, { date: day, vdot: Math.round(best.v * 10) / 10, from: best.from });
  });
  p.setProperty('FIT_DONE', JSON.stringify(done.slice(-200)));
  return count;
}
// His off-sport windows, whatever the model proposes: no swim before Jan 1 2027 or Mar 15-Dec 31 2027.
function noEarlySwim_(days) {
  (days || []).forEach(function (d) {
    var t = String(d.date), noSwim = t < '2027-01-01' || (t >= '2027-03-15' && t <= '2027-12-31');
    if (!noSwim) return;
    ['am', 'pm'].forEach(function (k) {
      var c = d[k]; if (!c || !c[0]) return;
      var sp = String(c[0]).split(' + '), ti = String(c[1] || '').split(' | '), mn = String(c[2] || '').split('+');
      if (sp.length !== ti.length) { sp = [String(c[0])]; ti = [String(c[1] || '')]; mn = [String(c[2] || '')]; }
      var keep = [];
      sp.forEach(function (x, i) { if (!/swim/i.test(x)) keep.push(i); });
      d[k] = keep.length ? [keep.map(function (i) { return sp[i]; }).join(' + '), keep.map(function (i) { return ti[i]; }).join(' | '), keep.map(function (i) { return mn[i]; }).join('+')] : ['', '', ''];
    });
  });
}

// ---------- Live chat: every message gets a reply; plan changes come back as a suggestion card ----------
var CHAT_RULES = 'You are texting with him in the Coach tab. Reply in 1-2 short plain sentences (max 35 words), like a coach texting back. No markdown, no lists. Answer what he asked. If something in his plan should change because of what he said (sleep, soreness, travel, schedule, how a session felt), propose it as changes plus full new rows in "days"; it is only applied if he taps Make the changes. Do not propose changes when none are needed. Never add swimming before Jan 1 2027. A suggestion with state "skipped" is one he wrote past without tapping: let it go, but if he now agrees to it, propose it again so he gets the buttons. Today\'s battery may hold bbNow/bbLog: Body Battery readings he took during the day; use the latest one for anything still left today.';
function chat_(b) {
  var day = b.today || todayStr_(), text = String(b.text || '').slice(0, 2000);
  if (!text) return { ok: false, error: 'empty' };
  var plan = plan_().rows, win = plan.filter(function (r) { return r.date >= addDays_(day, -7) && r.date <= addDays_(day, 10); });
  var msgs = docs_('coach').sort(function (a, c) { return String(a.at || '').localeCompare(String(c.at || '')); }).slice(-10).map(function (m) { return { from: m.from, at: m.at, text: m.text, kind: m.kind, changes: m.changes, state: m.state }; });
  var bat = getDoc_('battery', day), blocks = docs_('blocks').filter(function (x) { return !x.gone && x.to >= day; });
  var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'EEE MMM d, h:mm a');
  var o = claude_(COACH_RULES + goalsLine_() + '\n' + MORNING_RULES + '\n' + DAY_RULES + '\n' + CHAT_RULES, 'Now: ' + now + ' (today ' + day + ').\nPlan rows (date, am/pm = [sport, session, minutes], mi = run miles, acts = activities done with HR): ' + JSON.stringify(win) +
    '\nToday\'s battery: ' + JSON.stringify(bat || {}) + '\nBlocked days: ' + JSON.stringify(blocks) + '\nRecent conversation: ' + JSON.stringify(msgs) +
    '\nHe just wrote: "' + text.replace(/"/g, "'") + '"' +
    '\nReply with JSON only: {"reply":"your text back","changes":[{"date":"YYYY-MM-DD","slot":"AM|PM","what":"workout","from":"old","to":"new"}],"days":[{"date":"YYYY-MM-DD","am":["sport","session","45"],"pm":["sport","session","30"],"mi":0}],"note":"where moved work goes / what stays (only with changes)"}. Valid JSON only: minutes are quoted strings, mi is a number (0 if none).', 4000, true);
  noEarlySwim_(o.days);
  var id = 'c' + Date.now(), msg = { id: id, from: 'coach', at: new Date().toISOString(), text: o.reply || 'Got it.' };
  if ((o.days || []).length) {
    var before = o.days.map(function (d) { var x = win.filter(function (w) { return w.date === d.date; })[0]; return x ? { date: x.date, am: x.am, pm: x.pm, bail: x.bail, mi: x.mi } : { date: d.date, am: ['', '', ''], pm: ['', '', ''], bail: '', mi: '' }; });
    msg.kind = 'proposal'; msg.changes = o.changes || []; msg.note = o.note || ''; msg.proposal = { days: o.days, before: before }; msg.state = 'pending';
  }
  putDoc_('coach', id, msg);
  return { ok: true, msg: msg };
}
function addDays_(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function nightlyCoach() { coach_({ mode: 'nightly' }); }

// ---------- Morning battery ----------
// A job at 5:30 (rechecks 6:30 and 7:30) scores today's freshness 0-100 from training load, sleep, resting HR and check-ins.
// Sleep comes from an iPhone Shortcut ({action:'sleep', hours, rhr}) or from tapping Great/OK/Rough in the app.
// Without sleep it's a "first guess" from load only. If the battery is low, the coach posts a suggestion (never applied
// until you tap Make the changes). Run installMorningTrigger() once from the editor.
// Sheets turns ids like 2026-12-01 into dates: compare as yyyy-MM-dd and write ids as text.
function idOf_(x) { return x instanceof Date ? Utilities.formatDate(x, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(x); }
function getDoc_(c, id) {
  var v = sheet_(DATA).getDataRange().getValues();
  for (var r = 1; r < v.length; r++) if (v[r][0] === c && idOf_(v[r][1]) === String(id) && v[r][4]) { try { return JSON.parse(v[r][4]); } catch (e) { return null; } }
  return null;
}
function putDoc_(c, id, d) {
  var sh = sheet_(DATA), v = sh.getDataRange().getValues(), now = Date.now(), row = [c, "'" + String(id), now, now, JSON.stringify(d)];
  for (var r = 1; r < v.length; r++) if (v[r][0] === c && idOf_(v[r][1]) === String(id)) { sh.getRange(r + 1, 1, 1, 5).setValues([row]); return d; }
  sh.appendRow(row); return d;
}
function docs_(c) {
  var v = sheet_(DATA).getDataRange().getValues(), out = [];
  for (var r = 1; r < v.length; r++) if (v[r][0] === c && v[r][4]) { try { out.push(JSON.parse(v[r][4])); } catch (e) {} }
  return out;
}
function median_(a) { a = a.filter(function (x) { return x > 0; }).sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : 0; }
function clamp_(x, a, b) { return Math.max(a, Math.min(b, x)); }
function actLoad_(a) {
  var s = String(a.sport || ''), f = /run/i.test(s) ? 1 : /ride|bike|cycl/i.test(s) ? .8 : /swim/i.test(s) ? .9 : /yoga|stretch|mobility|pilates/i.test(s) ? .25 : .6;
  var hr = Number(a.hr) || 0, h = hr >= 155 ? 1.4 : hr >= 145 ? 1.2 : 1;
  return (Number(a.min) || 0) * f * h;
}
function battery_(day) {
  var rows = plan_().rows, byDay = {};
  rows.forEach(function (r) { byDay[r.date] = (r.acts || []).reduce(function (s, a) { return s + actLoad_(a); }, 0); });
  var sum = function (a, b) { var t = 0; for (var i = a; i <= b; i++) t += byDay[addDays_(day, -i)] || 0; return t; };
  var acute = sum(1, 7), chronic = sum(1, 28) / 4, ratio = chronic > 0 ? acute / chronic : 1, y = byDay[addDays_(day, -1)] || 0, avgDay = chronic / 7;
  var hrs = function (d0, d1) { var t = 0; for (var i = d0; i <= d1; i++) { var r = rows.filter(function (x) { return x.date === addDays_(day, -i); })[0]; if (r) (r.acts || []).forEach(function (a) { t += Number(a.min) || 0; }); } return t / 60; };
  var doc = getDoc_('battery', day) || { date: day }, past = docs_('battery').filter(function (d) { return d.date < day && d.date >= addDays_(day, -21); });
  var sleepUsual = median_(past.map(function (d) { return Number(d.sleep) || 0; })) || 7.2, rhrBase = median_(past.map(function (d) { return Number(d.rhr) || 0; }));
  var score = 78, why = [];
  if (ratio > 1) score -= clamp_((ratio - 1) * 50, 0, 20); else score += clamp_((1 - ratio) * 20, 0, 8);
  if (avgDay > 0 && y / avgDay > 1.3) score -= clamp_((y / avgDay - 1.3) * 8, 0, 12);
  if (doc.sleep) score += clamp_((Number(doc.sleep) - sleepUsual) * 8, -20, 8);
  else if (doc.quality) score += { rough: -14, ok: -3, great: 4 }[doc.quality] || 0;
  if (doc.rhr && rhrBase) score -= clamp_((Number(doc.rhr) - rhrBase) * 2, -5, 12);
  var hrvBase = median_(past.map(function (d) { return Number(d.hrv) || 0; }));
  if (doc.sleepScore) score += clamp_((Number(doc.sleepScore) - 75) * 0.4, -12, 6);
  if (doc.hrv && hrvBase) score += clamp_((Number(doc.hrv) - hrvBase) / hrvBase * 40, -12, 6);
  var since = new Date(addDays_(day, -1) + 'T18:00:00').toISOString(), flags = 0, seen = {};
  var flag = function (k, pts) { if (seen[k]) return; seen[k] = 1; score -= pts; flags++; why.push(k); };
  docs_('coach').filter(function (m) { return m.from === 'me' && String(m.at || '') >= since; }).forEach(function (m) {
    var t = String(m.text || '');
    if (/out late|drinks?|alcohol/i.test(t)) flag('out late', 7);
    if (/slept bad|bad sleep/i.test(t) && !doc.sleep) flag('slept bad', 10);
    if (/sore|heavy legs|hurts|pain/i.test(t)) flag('sore', 7);
    if (/sick|ill\b|fever|cold\b/i.test(t)) flag('sick', 20);
  });
  if (ratio > 1.3) flags++;
  if (doc.sleep && Number(doc.sleep) < 6) flags++;
  if (doc.rhr && rhrBase && Number(doc.rhr) - rhrBase >= 5) flags++;
  if (doc.hrv && hrvBase && Number(doc.hrv) < hrvBase * 0.85) flags++;
  var yr = rows.filter(function (x) { return x.date === addDays_(day, -1); })[0], yl = yr && (yr.acts || []).length ? (yr.acts || []).map(function (a) { return a.name || a.sport; }).join(' + ') : 'Rest';
  // Garmin Body Battery (typed in each morning) counts for half when he gives it
  if (Number(doc.bb) > 0) { score = score * 0.5 + Number(doc.bb) * 0.5; if (Number(doc.bb) < 35) flags++; }
  doc.pct = Math.round(clamp_(score, 5, 99));
  doc.first = !doc.sleep && !doc.quality && !doc.bb && !doc.sleepScore;
  doc.flags = flags; doc.sleepUsual = Math.round(sleepUsual * 10) / 10; doc.rhrBase = rhrBase || null;
  doc.load7 = Math.round(hrs(1, 7) * 10) / 10; doc.loadUsual = Math.round(hrs(1, 28) / 4 * 10) / 10; doc.yesterday = yl;
  doc.at = doc.at || new Date().toISOString(); doc.updated = new Date().toISOString();
  return doc;
}
function morning_(day) {
  day = day || todayStr_();
  if (PropertiesService.getScriptProperties().getProperty('INTERVALS_KEY')) { try { wellness_(day); } catch (e) {} }
  var doc = putDoc_('battery', day, battery_(day));
  if (doc.pct < 50 && !doc.proposed && (!doc.first || doc.flags >= 2)) {
    try { var r = morningCoach_(day, doc); if (r && r.msg) { doc.proposed = r.msg.id; putDoc_('battery', day, doc); } } catch (e) { doc.err = String(e); }
  }
  return doc;
}
function morningBattery() { morning_(); }
function installMorningTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'morningBattery') ScriptApp.deleteTrigger(t); });
  [5, 6, 7].forEach(function (h) { ScriptApp.newTrigger('morningBattery').timeBased().everyDays(1).atHour(h).nearMinute(30).create(); });
}
// {action:'sleep', hours?, rhr?, hrv?, bb? (Garmin Body Battery 1-100), quality?: 'great'|'ok'|'rough', date?}: from the iPhone Shortcut or the app
// intervals.icu bridge: Garmin sends sleep, sleep score, HRV and resting HR to intervals.icu (an approved
// Garmin partner); we read that day's wellness with his intervals.icu API key (saved from the app's settings).
function intervalsSet_(b) {
  var p = PropertiesService.getScriptProperties();
  if (b.key !== undefined) { if (String(b.key).trim()) p.setProperty('INTERVALS_KEY', String(b.key).trim()); else p.deleteProperty('INTERVALS_KEY'); }
  if (b.athlete !== undefined) p.setProperty('INTERVALS_ATHLETE', String(b.athlete).trim().replace(/^i/i, '') || '0');
  var t = p.getProperty('INTERVALS_KEY') ? wellness_(todayStr_()) : { ok: true, off: true };
  return { ok: t.ok, error: t.error, got: t.got, connected: !!p.getProperty('INTERVALS_KEY') };
}
function wellness_(day) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('INTERVALS_KEY');
  if (!key) return { ok: false, error: 'intervals.icu not connected' };
  var ath = p.getProperty('INTERVALS_ATHLETE') || '0', who = ath === '0' ? '0' : 'i' + ath;
  var res = UrlFetchApp.fetch('https://intervals.icu/api/v1/athlete/' + who + '/wellness/' + day, {
    headers: { Authorization: 'Basic ' + Utilities.base64Encode('API_KEY:' + key) }, muteHttpExceptions: true });
  var code = res.getResponseCode();
  if (code === 404) return { ok: true, got: {} };
  if (code !== 200) return { ok: false, error: 'intervals.icu ' + code + ': ' + res.getContentText().slice(0, 120) };
  var w = {}; try { w = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  var g = function () { for (var i = 0; i < arguments.length; i++) { var v = Number(w[arguments[i]]); if (v > 0) return v; } return 0; };
  var doc = getDoc_('battery', day) || { date: day }, got = {};
  var ss = g('sleepSecs', 'sleep_secs'); if (ss) { doc.sleep = Math.round(ss / 36) / 100; got.sleep = doc.sleep; }
  var sc = g('sleepScore', 'sleep_score'); if (sc) { doc.sleepScore = Math.round(sc); got.sleepScore = doc.sleepScore; }
  var rh = g('restingHR', 'resting_hr'); if (rh) { doc.rhr = rh; got.rhr = rh; }
  var hv = g('hrv', 'hrvRMSSD'); if (hv) { doc.hrv = Math.round(hv); got.hrv = doc.hrv; }
  var bk = Object.keys(w).filter(function (k) { return /body_?battery/i.test(k) && Number(w[k]) > 0; })[0];
  if (bk) { doc.bb = Math.round(Number(w[bk])); got.bb = doc.bb; }
  if (Object.keys(got).length) { doc.src = 'garmin'; doc.sleepAt = doc.sleepAt || new Date().toISOString(); putDoc_('battery', day, doc); }
  return { ok: true, got: got };
}
function sleep_(b) {
  var day = b.date || todayStr_(), doc = getDoc_('battery', day) || { date: day };
  var hh = Number(b.hours); if (hh > 1440) hh = hh / 3600; else if (hh > 24) hh = hh / 60; // Shortcuts may send seconds or minutes
  if (hh > 0) { doc.sleep = Math.round(hh * 100) / 100; doc.sleepAt = new Date().toISOString(); }
  if (Number(b.rhr) > 0) doc.rhr = Number(b.rhr);
  if (Number(b.hrv) > 0) doc.hrv = Number(b.hrv);
  if (b.quality) doc.quality = String(b.quality);
  // b.now: a Body Battery reading taken during the day (not the wake value that feeds the morning score)
  if (Number(b.bb) > 0 && b.now) {
    var v = Math.round(clamp_(Number(b.bb), 1, 100)), at = new Date().toISOString();
    doc.bbNow = v; doc.bbNowAt = at; doc.bbLog = (doc.bbLog || []).concat([{ at: at, v: v }]).slice(-12);
    putDoc_('battery', day, doc);
    var out = { ok: true, battery: getDoc_('battery', day) };
    try { var r = dayCheck_(day, doc); if (r && r.msg) out.msg = r.msg; } catch (e) { out.coachError = String(e.message || e); }
    return out;
  }
  if (Number(b.bb) > 0) doc.bb = Math.round(clamp_(Number(b.bb), 1, 100));
  putDoc_('battery', day, doc);
  return { ok: true, battery: morning_(day) };
}
var DAY_RULES = 'Body Battery during the day (he types it in any time). It falls through the day, and a low evening value usually still recharges overnight, so tired is not by itself a reason to change the plan: he wants to stick to the plan. Default is keep the plan. For a session still to come today: 35+ as planned (on a hard session: planned reps only, no extras; easy stays truly easy). 25-34: keep easy sessions as planned; a hard session becomes easy of equal or shorter length only if there is also a recovery flag (bad sleep, sore, sick, out late) or the reading is falling fast; heavy legs/plyos -> lighter loads, same session. Under 25: hard -> easy and shorter, heavy legs -> upper body + mobility; easy stays but <=30-40 min. Tomorrow: do not change it from a daytime reading; the morning battery decides. If tomorrow has a key session (track, long run, bike quality, long ride) and the reading is under 30 in the evening, say in one clause what tomorrow becomes if the morning battery is under 50. Never change sessions already done. Never make up missed volume.';
// A Body Battery reading during the day: if something is still left today and the reading is low, the coach suggests a change (never applied on its own).
function dayCheck_(day, doc) {
  var v = Number(doc.bbNow); if (!(v > 0)) return null;
  var tm = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'h:mm a');
  var note = function (text) { var id = 'c' + Date.now(), m = { id: id, from: 'coach', kind: 'bbnote', at: new Date().toISOString(), bbNow: v, text: text }; putDoc_('coach', id, m); return { ok: true, msg: m }; };
  if (v >= 35) return note('Body Battery ' + v + ' at ' + tm + '. Plan stays.');
  var plan = plan_().rows, win = plan.filter(function (r) { return r.date >= addDays_(day, -2) && r.date <= addDays_(day, 4); });
  var recent = docs_('coach').filter(function (m) { return m.kind === 'midday' && m.state === 'pending' && String(m.at || '').slice(0, 10) === new Date().toISOString().slice(0, 10); });
  if (recent.length) return note('Body Battery ' + v + ' at ' + tm + '. You still have a suggestion waiting above.');
  var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'h:mm a');
  var o = claude_(COACH_RULES + '\n' + DAY_RULES, 'Today is ' + day + ', now ' + now + '. Body Battery right now: ' + v + ' (readings today: ' + JSON.stringify(doc.bbLog || []) + '; wake value ' + (doc.bb || 'none') + '; morning battery ' + (doc.pct || 'n/a') + '%).' +
    '\nPlan rows (acts = done): ' + JSON.stringify(win) +
    '\nDefault is keep the plan. Only propose a change for a session still to come today if the rules clearly call for it. If the plan stands, return empty arrays and put one short sentence in text (mention tomorrow only if the rules say to).' +
    '\nReply with JSON only: {"text":"one plain sentence of why, with the real numbers","changes":[{"date":"YYYY-MM-DD","slot":"AM|PM","what":"workout","from":"old","to":"new"}],' +
    '"days":[{"date":"YYYY-MM-DD","am":["sport","session","45"],"pm":["sport","session","30"],"mi":0}],"note":"where moved work goes and what stays the same"}. Valid JSON only: minutes are quoted strings, mi is a number (0 if none).', 3000, true);
  noEarlySwim_(o.days);
  if (!(o.days || []).length) return note(o.text ? 'Body Battery ' + v + ' at ' + tm + '. ' + o.text : 'Body Battery ' + v + ' at ' + tm + '. Plan stays.');
  var before = o.days.map(function (d) { var x = win.filter(function (w) { return w.date === d.date; })[0]; return x ? { date: x.date, am: x.am, pm: x.pm, bail: x.bail, mi: x.mi } : { date: d.date, am: ['', '', ''], pm: ['', '', ''], bail: '', mi: '' }; });
  var id = 'c' + Date.now(), msg = { id: id, from: 'coach', kind: 'midday', at: new Date().toISOString(), bbNow: v, text: o.text || '', changes: o.changes || [], note: o.note || '', proposal: { days: o.days, before: before }, state: 'pending' };
  putDoc_('coach', id, msg);
  return { ok: true, msg: msg };
}
// fast = routine calls (chat replies, Body Battery checks, morning suggestions) on the cheaper model.
// Script Properties: CLAUDE_MODEL (nightly + Review now), CLAUDE_MODEL_FAST (routine).
function claude_(system, ask, max, fast) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ANTHROPIC_KEY');
  if (!key) throw new Error('no key');
  var model = fast ? (p.getProperty('CLAUDE_MODEL_FAST') || 'claude-haiku-5-5') : (p.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5'), msgs = [{ role: 'user', content: ask }], err = null;
  for (var attempt = 0; attempt < 2; attempt++) {
    var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: model, max_tokens: Math.max(max || 2000, 4000), system: system, messages: msgs })
    });
    if (res.getResponseCode() !== 200) throw new Error('Claude ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
    var txt = textOf_(res);
    try { return parseJson_(txt); } catch (e) {
      err = e; console.warn('Coach JSON failed (try ' + (attempt + 1) + '): ' + e.message + '\n' + txt.slice(0, 3000));
      msgs = msgs.concat([{ role: 'assistant', content: txt || '{}' }, { role: 'user', content: 'That was not valid JSON (' + e.message + '). Send the same answer again as valid JSON only: every string in double quotes, minutes as a quoted string like "45", mi as a number or 0.' }]);
    }
  }
  throw new Error('Coach reply was not valid JSON after a retry: ' + err.message);
}
// Pull the JSON object out of a reply and fix the slips models make most: fences, trailing commas,
// unquoted values in arrays (45 min), empty or placeholder "mi".
function parseJson_(txt) {
  var t = String(txt || '').replace(/```(?:json)?/gi, ''), a = t.indexOf('{'), z = t.lastIndexOf('}');
  if (a >= 0 && z > a) t = t.slice(a, z + 1);
  try { return JSON.parse(t); } catch (e1) {
    var f = t
      .replace(/[“”]/g, '"')
      .replace(/:\s*number_or_empty/g, ':0')
      .replace(/"mi"\s*:\s*(?=[,}\]])/g, '"mi":0')
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/([\[,]\s*)(-?\d+(?:\.\d+)?\s*[A-Za-z][^,\]"\n]*?)(\s*[,\]])/g, '$1"$2"$3');
    try { return JSON.parse(f); } catch (e2) { throw e1; }
  }
}
var MORNING_RULES = 'Morning battery bands: 70+ as planned. 50-69 as planned, easy days truly easy, no extra reps. 35-49 lighten today: hard -> easy of equal or shorter length; steady run -> easy about -20%; plyos and heavy legs -> upper body + mobility; keep the weekend long run unless tomorrow also looks low. Under 35: rest or <=30 min easy + mobility. Moved work: never heavy legs within 24 h before a long run or 48 h before Tuesday track, no back-to-back hard days, never make up missed volume.';
function morningCoach_(day, doc) {
  var plan = plan_().rows, win = plan.filter(function (r) { return r.date >= addDays_(day, -5) && r.date <= addDays_(day, 5); });
  var o = claude_(COACH_RULES + '\n' + MORNING_RULES, 'Today is ' + day + '. Morning battery: ' + JSON.stringify(doc) +
    '\nPlan rows: ' + JSON.stringify(win) +
    '\nPropose changes for today (and where dropped work goes, if anywhere). Do not change anything if the plan already fits the battery.' +
    '\nReply with JSON only: {"text":"one plain sentence of why, with the real numbers","changes":[{"date":"YYYY-MM-DD","slot":"AM|PM","what":"workout","from":"old with distance/time","to":"new with distance/time"}],' +
    '"days":[{"date":"YYYY-MM-DD","am":["sport","session","45"],"pm":["sport","session","30"],"mi":0}],"note":"where dropped work goes and what stays the same"}. No changes -> empty arrays.', 2000, true);
  noEarlySwim_(o.days);
  if (!(o.days || []).length) return null;
  var before = o.days.map(function (d) { var x = win.filter(function (w) { return w.date === d.date; })[0]; return x ? { date: x.date, am: x.am, pm: x.pm, bail: x.bail, mi: x.mi } : null; }).filter(Boolean);
  var id = 'c' + Date.now(), msg = { id: id, from: 'coach', kind: 'morning', at: new Date().toISOString(), battery: doc.pct, text: o.text || '', changes: o.changes || [], note: o.note || '', proposal: { days: o.days, before: before }, state: 'pending' };
  putDoc_('coach', id, msg);
  return { ok: true, msg: msg };
}
// {action:'coachApply', id, accept:true|false}
function coachApply_(b) {
  var msg = getDoc_('coach', b.id);
  if (!msg || !msg.proposal) return { ok: false, error: 'No suggestion found' };
  if (msg.state !== 'pending') return { ok: true, msg: msg };
  if (b.accept) { planMove_({ days: msg.proposal.days }); msg.undo = msg.proposal.before; msg.state = 'applied'; }
  else msg.state = 'kept';
  msg.decided = new Date().toISOString();
  putDoc_('coach', b.id, msg);
  return { ok: true, msg: msg };
}
function installCoachTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nightlyCoach') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('nightlyCoach').timeBased().everyDays(1).atHour(0).nearMinute(5).create();
}
