{
// ---------- helpers ----------
const $ = id => document.getElementById(id);
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const plus = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return ymd(d); };
const today = () => ymd(new Date());
const fmt = (s, o) => day(s).toLocaleDateString('en-US', o);
const clock = t => { const [H, M] = t.split(':').map(Number); return `${H % 12 || 12}:${p2(M)} ${H < 12 ? 'AM' : 'PM'}`; };
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && ymd(day(s)) === s;
const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const https = u => typeof u === 'string' && u.startsWith('https://') ? u : '';
const REPEATS = {none: 'Does not repeat', daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week', monthly: 'Every month'};
const RRULE = {daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY'};
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const relDay = s => { const t = today(); return s === t ? 'Today' : s === plus(t, 1) ? 'Tomorrow' : s === plus(t, -1) ? 'Yesterday' : fmt(s, {weekday: 'short', month: 'short', day: 'numeric'}); };

// The next date a repeating to-do falls due: after both its own date and today.
function nextDue(t) {
  const want = t.monthDay || day(t.due).getDate(), now = today();
  let d = t.due;
  do {
    if (t.repeat === 'weekly') d = plus(d, 7);
    else if (t.repeat === 'monthly') { const x = day(d), last = new Date(x.getFullYear(), x.getMonth() + 2, 0).getDate(); d = ymd(new Date(x.getFullYear(), x.getMonth() + 1, Math.min(want, last))); }
    else { d = plus(d, 1); if (t.repeat === 'weekdays') while ([0, 6].includes(day(d).getDay())) d = plus(d, 1); }
  } while (d <= now);
  return d;
}

// ---------- state ----------
const S = {view: 'today', day: today(), todos: {}, notes: {}, settings: {hide: [], joint: '', people: ''}, folder: '', q: '', drafts: [], edit: null, note: null, showDone: false,
  calState: 'off', cals: [], events: {}, sync: 'off', mail: null, mailQ: ''};

// ---------- saving ----------
const put = (col, id, data) => {
  try { Cloud.put(col + '/' + id, data); return Promise.resolve(true); }
  catch { toast('That didn’t save. This device’s browser storage is full or turned off.'); return Promise.resolve(false); }
};
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const cleanTodo = t => ({title: t.title.trim().slice(0, 500), due: t.due || null, time: t.due && t.time ? t.time : null, repeat: t.due ? t.repeat || 'none' : 'none', details: t.details || '', done: !!t.done, doneAt: t.doneAt || null, createdAt: t.createdAt || Date.now(), eventId: t.eventId || null, monthDay: t.repeat === 'monthly' && t.due ? t.monthDay || day(t.due).getDate() : null, source: t.source || null});

let toastT;
function toast(msg, label, fn) {
  const el = $('toast'); el.textContent = ''; el.append(Object.assign(document.createElement('span'), {textContent: msg}));
  el.append(Object.assign(document.createElement('button'), {textContent: label || 'OK', onclick: () => { el.hidden = true; fn?.(); }}));
  el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 7000);
}

// ---------- calendar ----------
const netErr = (e, what) => ({not_connected: `Connect your Google account to see ${what} here.`, offline: `You’re offline. ${what[0].toUpperCase() + what.slice(1)} will load when you’re back.`, bad_key: 'Your sync key was refused. Open Settings and connect again.', unreachable: 'Your Google script didn’t answer. Try again in a minute.'}[e?.code] || `Google didn’t send ${what}. Try again.`);
const isPrimary = c => !!c?.primary;
const shown = () => S.cals.filter(c => !(S.settings.hide || []).includes(c.id) && !/holiday/.test(c.id));
const weekStart = s => plus(s, -((day(s).getDay() + 6) % 7));

async function loadCalendars() {
  if (!Cloud.link()) { S.calState = 'off'; S.cals = []; S.events = {}; return render(); }
  if (!S.cals.length) { S.calState = 'loading'; render(); }
  try {
    S.cals = (await Cloud.call('list_calendars')).calendars.map(c => ({id: String(c.id), primary: !!c.primary, canWrite: !!c.canWrite, name: c.primary ? 'My calendar' : String(c.summary || c.id)}));
    S.calState = 'ok'; await Cloud.flush(); await loadEvents(true);
  } catch (e) { S.calState = netErr(e, 'your calendar'); render(); }
}
// Events stay in memory only. They are never written to this device or to the sheet.
let evRun = 0; const fetched = {};
async function loadEvents(refresh) {
  if (S.calState !== 'ok') return;
  const ws = weekStart(S.day), run = ++evRun;
  if (!refresh && S.events[ws] && Date.now() - fetched[ws] < 60000) return;
  try {
    const cals = shown(), r = await Cloud.call('list_events', {calendarIds: cals.map(c => c.id), timeMin: day(ws).toISOString(), timeMax: day(plus(ws, 7)).toISOString()});
    const seen = new Set();
    S.events[ws] = r.events.filter(e => { const k = (e.iCalUID || e.id) + (e.start?.dateTime || e.start?.date); if (e.status === 'cancelled' || seen.has(k)) return false; seen.add(k); return true; }).map(e => ({...e, cal: cals.find(c => c.id === e.calendarId)}));
    fetched[ws] = Date.now(); if (run === evRun) S.evWarn = r.failed ? 'Some calendars didn’t load.' : '';
  } catch (e) { if (run === evRun) S.evWarn = netErr(e, 'your calendar'); }
  render();
}
function eventsOn(d) {
  const mine = new Set(Object.values(S.todos).map(t => t.eventId).filter(Boolean));
  return (S.events[weekStart(d)] || []).filter(e => !mine.has(e.id) && !mine.has(e.recurringEventId)).map(e => {
    if (e.start?.date) return e.start.date <= d && d < (e.end?.date || plus(e.start.date, 1)) ? {...e, allDay: true} : null;
    const a = new Date(e.start?.dateTime), b = new Date(e.end?.dateTime || a), d0 = day(d), d1 = day(plus(d, 1));
    return a < d1 && (b > d0 || +a === +d0) ? {...e, a, b} : null;
  }).filter(Boolean).sort((x, y) => (y.allDay || 0) - (x.allDay || 0) || x.a - y.a);
}
const stamp = (d, t, mins = 0) => { const [H, M] = t.split(':').map(Number), x = day(d); x.setHours(H, M + mins); return `${ymd(x)}T${p2(x.getHours())}:${p2(x.getMinutes())}:00`; };
const at = (d, t, mins) => ({dateTime: stamp(d, t, mins), timeZone: TZ});
const dropAlert = id => Cloud.later('delete_event', {id});
const addAlert = t => Cloud.later('create_event', {id: t.eventId, summary: t.title, start: at(t.due, t.time), end: at(t.due, t.time, 15), free: true, alert: true, description: 'To-do from Super App', ...(t.repeat !== 'none' && {recurrence: ['RRULE:' + RRULE[t.repeat]]})}).then(did => did && loadEvents(true));

// Saves a to-do and keeps its Google Calendar alert in step. The alert waits in line if this device is offline.
async function saveTodo(id, raw) {
  const old = S.todos[id], t = cleanTodo(raw);
  if (!t.title) return false;
  const same = old && ['title', 'due', 'time', 'repeat'].every(k => (old[k] || null) === (t[k] || null)), stale = !same && old?.eventId;
  if (!same) t.eventId = null;
  const alert = t.time && !t.eventId && !t.done && !!Cloud.link();
  if (alert) t.eventId = Cloud.newEventId();
  S.todos[id] = t; render();
  if (!await put('todos', id, t)) { if (old) S.todos[id] = old; else delete S.todos[id]; render(); return false; }
  if (alert) addAlert(t);
  if (stale) dropAlert(stale);
  if (t.time && !t.done && !Cloud.link()) toast('Saved without an alert. Connect your Google account to get alerts.', 'Connect', settings);
  return true;
}
const muteAlert = (t, off) => t.eventId && t.repeat === 'none' && Cloud.later('update_event', {id: t.eventId, summary: (off ? '✓ ' : '') + t.title, alert: !off});

function tick(id) {
  const t = S.todos[id]; if (!t) return;
  if (t.done) { const n = {...t, done: false, doneAt: null}; S.todos[id] = n; put('todos', id, n); muteAlert(n, false); return render(); }
  if (t.repeat !== 'none' && t.due) {
    const copy = newId(), n = {...t, due: nextDue(t)};
    S.todos[id] = n; S.todos[copy] = {...t, repeat: 'none', eventId: null, done: true, doneAt: Date.now()};
    put('todos', id, n); put('todos', copy, S.todos[copy]); render();
    return toast(`Done. Next: ${relDay(n.due)}`, 'Undo', () => { S.todos[id] = t; delete S.todos[copy]; put('todos', id, t); put('todos', copy, null); render(); });
  }
  const n = {...t, done: true, doneAt: Date.now()};
  S.todos[id] = n; put('todos', id, n); muteAlert(n, true); render();
  toast('Done', 'Undo', () => tick(id));
}
async function removeTodo(id) {
  const t = S.todos[id]; delete S.todos[id]; $('dlg').close(); render();
  if (!await put('todos', id, null)) { S.todos[id] = t; return render(); }
  if (t.eventId) dropAlert(t.eventId);
  toast('To-do deleted', 'Undo', () => saveTodo(id, {...t, eventId: null}));
}

// ---------- views ----------
const byDue = (a, b) => (a[1].due || '9').localeCompare(b[1].due || '9') || (a[1].time || '99').localeCompare(b[1].time || '99') || a[1].createdAt - b[1].createdAt;
const openTodos = () => Object.entries(S.todos).filter(([, t]) => !t.done).sort(byDue);
const doneTodos = () => Object.entries(S.todos).filter(([, t]) => t.done).sort((a, b) => b[1].doneAt - a[1].doneAt);
function todoRow([id, t], ctx) {
  const late = t.due && t.due < today() && !t.done, bits = [];
  if (late) bits.push(`<span class="late">From ${h(relDay(t.due))}</span>`); else if (t.due && ctx !== 'day') bits.push(h(relDay(t.due)));
  if (t.time) bits.push(clock(t.time));
  if (t.repeat && t.repeat !== 'none') bits.push(REPEATS[t.repeat]);
  if (t.source) bits.push('From email'); if (t.details) bits.push('Has details');
  const noAlert = t.time && !t.eventId && !t.done && t.due >= today() && Cloud.link();
  return `<div class="todo ${t.done ? 'done' : ''}"><button class="tick" data-a="tick" data-id="${h(id)}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}: ${h(t.title)}"><i></i></button><button class="body" data-a="edit" data-id="${h(id)}">${h(t.title)}${bits.length ? `<small>${bits.join(', ')}</small>` : ''}</button>${noAlert ? `<button class="alert" data-a="alert" data-id="${h(id)}">Add alert</button>` : ''}</div>`;
}
const group = (name, rows, none, ctx) => rows.length || none ? `<div class="group"><div class="head"><h2>${name}</h2><span class="small">${rows.length || ''}</span></div>${rows.map(r => todoRow(r, ctx)).join('') || `<p class="empty">${none}</p>`}</div>` : '';
const dbWarn = () => S.sync === 'off' ? `<div class="warn"><span>To-dos and notes are saved on this device only.</span><button data-a="settings">Connect Google</button></div>` : S.sync === 'bad_key' ? '<div class="warn"><span>Your sync key was refused.</span><button data-a="settings">Fix it</button></div>' : S.sync === 'google' ? '<div class="warn"><span>Google couldn’t save your changes. They’re safe on this device.</span><button data-a="resync">Try again</button></div>' : '';

function viewToday() {
  const d = S.day, now = today(), ws = weekStart(d), evs = eventsOn(d), t = new Date();
  const week = [...Array(7)].map((_, i) => { const x = plus(ws, i); return `<button data-a="day" data-d="${x}" class="${x === now ? 'now' : ''}" aria-pressed="${x === d}" aria-label="${fmt(x, {weekday: 'long', month: 'long', day: 'numeric'})}">${fmt(x, {weekday: 'short'})}<b>${day(x).getDate()}</b></button>`; }).join('');
  let lined = d !== now, list = '';
  for (const e of evs) {
    if (!lined && !e.allDay && e.a > t) { list += '<div class="nowline" title="Now"></div>'; lined = true; }
    const url = https(e.htmlLink), name = h(e.summary || 'Busy'), sub = [e.b && clock(p2(e.a.getHours()) + ':' + p2(e.a.getMinutes())) && 'until ' + clock(p2(e.b.getHours()) + ':' + p2(e.b.getMinutes())), !isPrimary(e.cal) && h(e.cal.name)].filter(Boolean).join(', ');
    list += `<div class="ev ${e.b && e.b < t ? 'past' : ''}"><time>${e.allDay ? 'All day' : clock(p2(e.a.getHours()) + ':' + p2(e.a.getMinutes()))}</time><div>${url ? `<a href="${h(url)}" target="_blank" rel="noopener">${name}</a>` : `<span>${name}</span>`}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  }
  const cal = S.calState === 'off' ? '<p class="empty">Your Google Calendar shows here once it’s connected.</p>' : S.calState === 'loading' || (S.calState === 'ok' && !S.events[ws] && !S.evWarn) ? '<p class="empty">Loading events…</p>' : S.calState !== 'ok' ? `<div class="warn"><span>${h(S.calState)}</span><button data-a="recal">Try again</button></div>` : (S.evWarn ? `<div class="warn"><span>${S.evWarn}</span><button data-a="recal">Try again</button></div>` : '') + (list || (S.events[ws] ? '<p class="empty">Nothing on the calendar.</p>' : ''));
  const due = openTodos().filter(([, x]) => x.due && (d === now ? x.due <= d : x.due === d)), fin = doneTodos().filter(([, x]) => ymd(new Date(x.doneAt)) === d), un = openTodos().filter(([, x]) => !x.due).length;
  return `<div class="spread"><section><div class="date"><h1>${day(d).getDate()}</h1><p><b>${fmt(d, {weekday: 'long'})}</b>${fmt(d, {month: 'long', year: 'numeric'})}</p></div>
  <div class="week"><button class="step" data-a="day" data-d="${plus(d, -7)}" aria-label="Previous week">‹</button>${week}<button class="step" data-a="day" data-d="${plus(d, 7)}" aria-label="Next week">›</button></div>
  ${d !== now ? `<div class="warn"><button data-a="day" data-d="${now}">Back to today</button></div>` : ''}${cal}</section>
  <section>${dbWarn()}${group('To do', due, d < now ? 'Nothing left from this day.' : 'Nothing due. Add something below.', 'day') + group('Done', fin, '', 'day')}${un ? `<button class="line" data-go="todo">${un} with no date</button>` : ''}</section></div>`;
}
function viewTodo() {
  const n = today(), q = S.q.toLowerCase(), hit = ([, t]) => !q || (t.title + ' ' + t.details).toLowerCase().includes(q), o = openTodos().filter(hit), fin = doneTodos().filter(hit);
  const parts = group('Today', o.filter(([, t]) => t.due && t.due <= n), '', 'day') + group('Next 7 days', o.filter(([, t]) => t.due > n && t.due <= plus(n, 7))) + group('Later', o.filter(([, t]) => t.due > plus(n, 7))) + group('No date', o.filter(([, t]) => !t.due));
  return `<div class="cols">${dbWarn()}${parts || (`<p class="empty">${q ? 'No to-dos match.' : 'Your list is clear. Type or say something below to add to it.'}</p>`)}${fin.length ? `<button class="line" data-a="done" aria-expanded="${S.showDone}">${S.showDone ? 'Hide' : 'Show'} ${fin.length} done</button>${S.showDone ? '<div style="height:16px"></div>' + group('Done', fin.slice(0, 200)) : ''}` : ''}</div>`;
}
const folders = () => [...new Set(Object.values(S.notes).map(n => n.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b));
function viewNotes() {
  const q = S.q.toLowerCase(), fs = folders(); if (S.folder && !fs.includes(S.folder)) S.folder = '';
  const ns = Object.entries(S.notes).filter(([, n]) => (!S.folder || n.folder === S.folder) && (!q || [n.title, n.body, n.folder, ...(n.items || []).map(i => i.t)].join(' ').toLowerCase().includes(q))).sort((a, b) => (b[1].pinned || 0) - (a[1].pinned || 0) || b[1].updatedAt - a[1].updatedAt);
  return `${fs.length ? `<div class="folders">${['', ...fs].map(f => `<button data-a="folder" data-f="${h(f)}" aria-pressed="${f === S.folder}">${h(f || 'All notes')}</button>`).join('')}</div>` : ''}${dbWarn()}<div class="notes">${ns.map(([id, n]) => `<div class="note c${n.color || 1}" data-a="note" data-id="${h(id)}"><button class="open">${h(n.title || 'Untitled')}</button>${n.kind === 'list' ? (n.items || []).slice(0, 12).map((x, i) => `<label class="${x.done ? 'off' : ''}"><input type="checkbox" data-a="nitem" data-id="${h(id)}" data-i="${i}" ${x.done ? 'checked' : ''}><span>${h(x.t)}</span></label>`).join('') + (n.items?.length > 12 ? `<small>${n.items.length - 12} more</small>` : '') : `<p>${h((n.body || '').slice(0, 420))}${n.body?.length > 420 ? '…' : ''}</p>`}${n.folder || n.pinned ? `<small>${h([n.pinned && 'Pinned', n.folder].filter(Boolean).join(', '))}</small>` : ''}</div>`).join('')}</div>${ns.length ? '' : `<p class="empty">${q ? 'No notes match.' : 'No notes yet. Start one with New note, or say “Note:” and your idea below.'}</p>`}`;
}
let shell = '';
function render() {
  document.querySelectorAll('nav button').forEach(b => b.dataset.go === S.view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  // The search field lives outside the redrawn part, so typing never loses focus.
  if (shell !== S.view) {
    shell = S.view;
    $('view').innerHTML = S.view === 'today' ? '<div id="body"></div>' : `<div class="top"><h1>${S.view === 'todo' ? 'To-do' : 'Notes'}</h1><input id="q" type="search" placeholder="Search" aria-label="Search" value="${h(S.q)}">${S.view === 'todo' ? '<button class="line" data-a="mail">From Gmail</button><button class="main" data-a="newtodo">New to-do</button>' : '<button class="main" data-a="newnote">New note</button>'}</div><div id="body"></div>`;
  }
  const f = document.activeElement, key = f?.closest?.('#body') && f.dataset.a && `[data-a="${f.dataset.a}"]${f.dataset.id ? `[data-id="${CSS.escape(f.dataset.id)}"]` : ''}${f.dataset.d ? `[data-d="${f.dataset.d}"]` : ''}${f.dataset.i ? `[data-i="${f.dataset.i}"]` : ''}`;
  $('body').innerHTML = {today: viewToday, todo: viewTodo, notes: viewNotes}[S.view]();
  if (key) $('body').querySelector(key)?.focus({preventScroll: true});
}
function go(v) { S.view = v; S.q = ''; shell = ''; render(); $('main').scrollTop = 0; }

// ---------- forms ----------
const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${h(k)}" ${k === v ? 'selected' : ''}>${h(n)}</option>`).join('');
const fld = (label, k, type, v, cls = '', extra = '') => `<label class="f ${cls}">${label}<input id="${extra}${k}" data-k="${k}" type="${type}" value="${h(v)}"></label>`;
function todoFields(t, pre) {
  return `<div class="fields">${fld('To-do', 'title', 'text', t.title, 'wide', pre)}${fld('Date', 'due', 'date', t.due, '', pre)}${fld('Time', 'time', 'time', t.time, '', pre)}<label class="f">Repeat<select id="${pre}repeat" data-k="repeat">${opts(REPEATS, t.repeat || 'none')}</select></label></div>`;
}
function openDlg(html, cls = '') { const d = $('dlg'); d.className = cls; d.innerHTML = html; if (!d.open) d.showModal(); }
function editTodo(id, t) {
  S.edit = {id, t: {repeat: 'none', title: '', ...t}}; const u = https(t.source?.url);
  openDlg(`<form id="fTodo" data-form="todo"><h2>${S.todos[id] ? 'Edit to-do' : 'New to-do'}</h2>${todoFields(S.edit.t, 'e_')}<label class="f" style="margin-top:10px">Details<textarea id="e_details" data-k="details" rows="3">${h(t.details)}</textarea></label>${u ? `<p class="small" style="margin-top:10px"><a href="${h(u)}" target="_blank" rel="noopener">Open the email</a></p>` : ''}<p class="small" style="margin-top:10px">A to-do with a time also goes on Google Calendar, which sends the alert.</p><div class="acts"><button class="main">Save</button><button type="button" data-a="close">Cancel</button>${S.todos[id] ? `<button type="button" class="end quiet" data-a="deltodo" data-id="${h(id)}">Delete</button>` : ''}</div></form>`);
}
let noteT;
function drawNote() {
  const {id, n} = S.note;
  openDlg(`<div data-form="note"><input class="nt" id="n_title" data-k="title" value="${h(n.title)}" placeholder="Title" aria-label="Title">${n.kind === 'list' ? `<div>${n.items.map((x, i) => `<div class="item ${x.done ? 'off' : ''}"><input type="checkbox" id="c_${i}" data-ci="${i}" ${x.done ? 'checked' : ''} aria-label="Done"><input type="text" id="t_${i}" data-ti="${i}" value="${h(x.t)}" aria-label="List item"></div>`).join('')}</div><button data-a="nadd" class="quiet" style="padding:0">Add item</button>` : `<textarea class="nb" id="n_body" data-k="body" placeholder="Write anything" aria-label="Note">${h(n.body)}</textarea>`}
  <label class="f">Folder<input id="n_folder" data-k="folder" list="fl" value="${h(n.folder)}" placeholder="None"></label><datalist id="fl">${folders().map(f => `<option value="${h(f)}">`).join('')}</datalist>
  <div class="acts">${['White', 'Yellow', 'Grey', 'Red'].map((c, i) => `<button class="sw" data-a="ncolor" data-c="${i + 1}" aria-label="${c}" aria-pressed="${(n.color || 1) === i + 1}"><i class="c${i + 1}"></i></button>`).join('')}<button data-a="nkind">${n.kind === 'list' ? 'Make text' : 'Make checklist'}</button><button data-a="npin">${n.pinned ? 'Unpin' : 'Pin'}</button></div>
  <div class="acts"><button class="main" data-a="close">Done</button><button class="end quiet" data-a="delnote" data-id="${h(id)}">Delete</button></div></div>`, 'c' + (n.color || 1));
}
const openNote = (id, n) => { S.note = {id, n: {title: '', body: '', kind: 'text', items: [], folder: '', color: 1, pinned: false, createdAt: Date.now(), updatedAt: Date.now(), ...structuredClone(n)}, dirty: false}; drawNote(); };
const noteChanged = () => { S.note.dirty = true; clearTimeout(noteT); noteT = setTimeout(flushNote, 700); };
function flushNote() {
  clearTimeout(noteT); const s = S.note; if (!s?.dirty) return; s.dirty = false; s.n.updatedAt = Date.now();
  const n = structuredClone(s.n); n.folder = n.folder.trim();
  if (!S.notes[s.id] && !n.title.trim() && !n.body.trim() && !n.items.some(i => i.t.trim())) return;
  S.notes[s.id] = n; put('notes', s.id, n); render();
}
const SYNC = {ok: 'Synced with your Google account.', syncing: 'Syncing…', offline: 'Offline. Changes will sync when you’re back.', unreachable: 'Your Google script didn’t answer. Changes are safe on this device.', bad_key: 'Your sync key was refused. Disconnect, then connect again.', google: 'Google couldn’t save your changes. They’re safe on this device.'};
function settings() {
  const cs = S.cals.filter(c => !/holiday/.test(c.id)), others = cs.filter(c => !isPrimary(c) && c.canWrite), on = Cloud.link();
  const link = on ? `<p id="syncLine" class="small" style="margin-top:6px">${h(SYNC[S.sync] || '')}</p><div class="acts"><button class="line" data-a="copycode">Copy code for another device</button><button class="end quiet" data-a="unlink">Disconnect</button></div><p class="small" style="margin-top:6px">The code opens your calendar and lists, so only paste it into this app.</p>`
    : `<form data-form="link"><p class="small" style="margin:8px 0 12px">Connecting turns on your calendar, alerts, Gmail and sync between your Mac and iPhone. <a href="setup.html" target="_blank" rel="noopener">Set up the Google side</a> once, then paste what it gives you. On a second device, paste the copied code in the first box.</p><label class="f">Web app address or copied code<input id="l_url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"></label><label class="f" style="margin-top:10px">Key<input id="l_key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Not needed with a copied code"></label><p id="l_err" class="late small" role="alert" style="margin-top:8px"></p><div class="acts"><button class="main">Connect</button><button type="button" data-a="close">Not now</button></div></form>`;
  openDlg(`<h2>Settings</h2><p style="margin:14px 0 0;font-weight:600">Google account</p>${link}${!on ? '' : S.calState !== 'ok' ? `<p class="empty">${h(S.calState === 'loading' ? 'Loading calendars…' : S.calState)}</p>` : `<p style="margin:22px 0 4px;font-weight:600">Calendars to show</p>${cs.map((c, i) => `<label style="display:flex;gap:10px;padding:9px 0"><input type="checkbox" id="s_${i}" data-cal="${h(c.id)}" ${(S.settings.hide || []).includes(c.id) ? '' : 'checked'}>${h(c.name)}</label>`).join('')}<label class="f" style="margin-top:10px">Joint calendar<select id="s_joint">${opts({'': 'Not set', ...Object.fromEntries(others.map(c => [c.id, c.name]))}, S.settings.joint || '')}</select></label><label class="f" style="margin-top:10px">Names that also mean the joint calendar<input id="s_people" value="${h(S.settings.people)}" placeholder="Separate names with commas"></label><p class="small" style="margin-top:8px">Events with “we” or one of these names go on the joint calendar. If that calendar isn’t listed, share it with this Google account first.</p>`}${on ? '<div class="acts"><button class="main" data-a="close">Done</button></div>' : ''}`);
}
async function connect(f) {
  const b = f.querySelector('.main'), err = $('l_err'); b.disabled = true; b.textContent = 'Connecting…'; err.textContent = '';
  try { await Cloud.connect($('l_url').value, $('l_key').value); $('dlg').close(); toast('Connected'); await loadCalendars(); }
  catch (e) { err.textContent = {bad_link: 'That doesn’t look right. The address starts with https://script.google.com/macros/s/ and ends with /exec, and the key is 64 letters and numbers.', bad_key: 'The script answered, but the key doesn’t match. Copy it again.', offline: 'You’re offline.'}[e.code] || 'No answer from that address. In Apps Script, check that the web app’s access is set to Anyone.'; }
  b.disabled = false; b.textContent = 'Connect';
}
async function searchMail() {
  S.mail = 'loading'; drawMail(); const q = S.mailQ;
  let out; try { out = (await Cloud.call('search_mail', {query: q.trim()})).threads.map(t => ({...t, url: https(t.url)})); }
  catch (e) { out = netErr(e, 'your email'); }
  if (q !== S.mailQ) return; S.mail = out;
  if ($('dlg').open && $('mq')) drawMail();
}
function drawMail() {
  const m = S.mail, out = m === 'loading' ? '<p class="empty">Loading email…</p>' : typeof m === 'string' ? `<p class="empty">${h(m)}</p>` : m?.length ? m.map((x, i) => `<button class="mail" data-a="pick" data-i="${i}">${h(x.subject)}<small>${h(x.from)}</small></button>`).join('') : '<p class="empty">No email matches.</p>';
  if ($('mq') && $('dlg').open) return $('mout').innerHTML = out;
  openDlg(`<h2>Make a to-do from an email</h2><form data-form="mail" class="cap" style="padding-bottom:4px"><input id="mq" type="search" value="${h(S.mailQ)}" placeholder="Search Gmail" aria-label="Search Gmail"><button class="line">Search</button></form><div id="mout">${out}</div><div class="acts"><button data-a="close">Cancel</button></div>`);
}

// ---------- capture: text in, drafts out, nothing saved until Save ----------
function toDraft(x) {
  const title = String(x?.title || '').trim();
  if (x?.type === 'event' && isDate(x.date)) return {type: 'event', title, date: x.date, start: isTime(x.start) ? x.start : '', end: isTime(x.end) ? x.end : '', cal: x.joint && S.settings.joint ? S.settings.joint : '', wantJoint: !!x.joint && !S.settings.joint};
  if (x?.type === 'note') return {type: 'note', title, body: Array.isArray(x.list) && x.list.length ? x.list.join('\n') : String(x.body || ''), list: !!(Array.isArray(x.list) && x.list.length), folder: String(x.folder || '')};
  const due = isDate(x?.due) ? x.due : '';
  return {type: 'todo', title, due, time: due && isTime(x?.time) ? x.time : '', repeat: due && REPEATS[x?.repeat] ? x.repeat : 'none'};
}
function capture(text) {
  text = text.trim(); if (!text) return;
  const {items} = parse(text, {folders: folders(), people: (S.settings.people || '').split(',')}), show = items.find(i => i.type === 'show');
  if (show) { if (show.view === 'today') S.day = today(); go(show.view); loadEvents(); }
  else S.drafts.push(...(items.length ? items.map(toDraft) : [{type: 'todo', title: text, due: '', time: '', repeat: 'none'}]));
  $('capText').value = ''; $('toast').hidden = true; drawDrafts();
}
function drawDrafts() {
  $('drafts').innerHTML = S.drafts.map((d, i) => {
    const k = `d${i}_`, kind = `<label class="f">Save as<select id="${k}type" data-k="type">${opts({todo: 'To-do', event: 'Event', note: 'Note'}, d.type)}</select></label>`;
    const f = d.type === 'todo' ? todoFields(d, k).replace('<div class="fields">', `<div class="fields">${kind}`).replace('f wide', 'f')
      : d.type === 'event' ? `<div class="fields">${kind}${fld('Event', 'title', 'text', d.title, '', k)}${fld('Date', 'date', 'date', d.date, '', k)}${fld('Starts', 'start', 'time', d.start, '', k)}${fld('Ends', 'end', 'time', d.end, '', k)}<label class="f">Calendar<select id="${k}cal" data-k="cal">${opts(Object.fromEntries(S.cals.filter(c => c.canWrite).map(c => [isPrimary(c) ? '' : c.id, c.name])), d.cal)}</select></label></div>${d.wantJoint ? '<p class="small" style="margin-top:8px">No joint calendar is set, so this goes on the calendar above. You can choose one in Settings.</p>' : ''}`
      : `<div class="fields">${kind}${fld('Title', 'title', 'text', d.title, '', k)}${fld('Folder', 'folder', 'text', d.folder, '', k)}<label class="f wide">${d.list ? 'Checklist, one per line' : 'Note'}<textarea id="${k}body" data-k="body" rows="3">${h(d.body)}</textarea></label></div>`;
    return `<form class="draft" data-form="draft" data-i="${i}">${f}<div class="acts"><button class="main">Save</button><button type="button" data-a="drop" data-i="${i}">Discard</button><span class="small">Not saved yet</span></div></form>`;
  }).join('');
}
async function saveDraft(i, btn) {
  const d = S.drafts[i]; if (!d) return; btn.disabled = true; let ok = false;
  if (!d.title.trim() && !d.body?.trim()) toast('Give it a title first.');
  else if (d.type === 'todo') { if (d.time && !d.due) d.due = today(); ok = await saveTodo(newId(), d); }
  else if (d.type === 'note') { const lines = d.body.split('\n').map(s => s.trim()).filter(Boolean), n = {title: d.title.trim(), body: d.list ? '' : d.body, kind: d.list ? 'list' : 'text', items: d.list ? lines.map(t => ({t, done: false})) : [], folder: (d.folder || '').trim(), color: 2, pinned: false, createdAt: Date.now(), updatedAt: Date.now()}, id = newId(); S.notes[id] = n; ok = await put('notes', id, n); if (!ok) delete S.notes[id]; }
  else if (!isDate(d.date)) toast('Pick a date first.');
  else if (!Cloud.link()) toast('Events are saved on Google Calendar, so connect that first.', 'Connect', settings);
  else try {
    let end = d.end ? stamp(d.date, d.end) : d.start && stamp(d.date, d.start, 60);
    if (d.start && end <= stamp(d.date, d.start)) end = stamp(plus(d.date, 1), d.end);
    d.eventId ||= Cloud.newEventId(); // the same id on a retry, so a lost reply can’t make a second event
    await Cloud.call('create_event', {id: d.eventId, summary: d.title.trim(), ...(d.cal && {calendarId: d.cal}), ...(d.start ? {start: {dateTime: stamp(d.date, d.start), timeZone: TZ}, end: {dateTime: end, timeZone: TZ}} : {start: {date: d.date}, end: {date: plus(d.date, 1)}})});
    ok = true; loadEvents(true);
  } catch (e) { toast(e.code === 'offline' ? 'You’re offline. The draft is still here to save later.' : 'Google Calendar didn’t confirm that event. The draft is still here, and saving it again won’t make a second one.'); }
  btn.disabled = false;
  if (ok) { S.drafts.splice(S.drafts.indexOf(d), 1); drawDrafts(); render(); if ($('toast').hidden) toast(d.type === 'event' ? `Added to ${relDay(d.date)}` : d.type === 'note' ? 'Note saved' : d.due ? `Added for ${relDay(d.due)}` : 'Added with no date'); }
}

// ---------- events ----------
const acts = {
  settings, tick: d => tick(d.id), edit: d => editTodo(d.id, S.todos[d.id]), newtodo: () => editTodo(newId(), {due: today()}), close: () => $('dlg').close(),
  alert: d => saveTodo(d.id, S.todos[d.id]), deltodo: d => removeTodo(d.id), done: () => { S.showDone = !S.showDone; render(); },
  day: d => { S.day = d.d; render(); loadEvents(); }, recal: loadCalendars, folder: d => { S.folder = d.f; render(); }, drop: d => { S.drafts.splice(+d.i, 1); drawDrafts(); },
  note: d => openNote(d.id, S.notes[d.id]), newnote: () => { openNote(newId(), {folder: S.folder, color: 2}); $('n_title').focus(); },
  nadd: () => { S.note.n.items.push({t: '', done: false}); drawNote(); $('t_' + (S.note.n.items.length - 1)).focus(); },
  ncolor: d => { S.note.n.color = +d.c; noteChanged(); drawNote(); }, npin: () => { S.note.n.pinned = !S.note.n.pinned; noteChanged(); drawNote(); },
  nkind: () => { const n = S.note.n; if (n.kind === 'list') { n.body = n.items.map(i => i.t).join('\n'); n.items = []; n.kind = 'text'; } else { n.items = n.body.split('\n').filter(s => s.trim()).map(t => ({t, done: false})); if (!n.items.length) n.items.push({t: '', done: false}); n.body = ''; n.kind = 'list'; } noteChanged(); drawNote(); },
  delnote: d => { const n = S.notes[d.id]; clearTimeout(noteT); S.note = null; $('dlg').close(); if (!n) return; delete S.notes[d.id]; put('notes', d.id, null); render(); toast('Note deleted', 'Undo', () => { S.notes[d.id] = n; put('notes', d.id, n); render(); }); },
  resync: () => Cloud.sync(), unlink: () => { Cloud.disconnect(); loadCalendars(); settings(); },
  copycode: () => navigator.clipboard.writeText(Cloud.code()).then(() => { $('syncLine').textContent = 'Copied. On the other device, open Settings and paste it.'; }, () => { $('syncLine').textContent = 'This browser blocked copying.'; }),
  mail: () => { if (!Cloud.link()) return settings(); S.mailQ = ''; searchMail(); },
  pick: d => { const m = S.mail[+d.i]; editTodo(newId(), {title: m.subject.replace(/^((re|fwd?):\s*)+/i, ''), due: today(), details: m.snippet, source: {type: 'gmail', url: m.url, subject: m.subject}}); },
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  if (e.target.closest('.note label')) return;
  const b = e.target.closest('[data-a]'); if (b && acts[b.dataset.a]) acts[b.dataset.a](b.dataset);
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'cap') return capture($('capText').value);
  if (f.dataset.form === 'draft') return saveDraft(+f.dataset.i, f.querySelector('.main'));
  if (f.dataset.form === 'link') return connect(f);
  if (f.dataset.form === 'mail') { S.mailQ = $('mq').value; return searchMail(); }
  if (f.dataset.form === 'todo') { const {id, t} = S.edit; if (!t.title.trim()) return $('e_title').focus(); if (t.time && !t.due) t.due = today(); if (t.repeat !== 'none' && !t.due) t.due = today(); if (t.due !== S.todos[id]?.due) t.monthDay = null; const b = f.querySelector('.main'); b.disabled = true; saveTodo(id, t).then(ok => { b.disabled = false; if (ok) $('dlg').close(); }); }
});
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset.k, form = el.closest('[data-form]');
    if (el.id === 'q') { S.q = el.value; return render(); }
  if (!form) return;
  if (form.dataset.form === 'draft') { S.drafts[+form.dataset.i][k] = el.value; }
  if (form.dataset.form === 'todo') S.edit.t[k] = el.value;
  if (form.dataset.form === 'note') { if (k) S.note.n[k] = el.value; if (el.dataset.ti) S.note.n.items[+el.dataset.ti].t = el.value; if (el.dataset.ci) { S.note.n.items[+el.dataset.ci].done = el.checked; el.parentElement.classList.toggle('off', el.checked); } noteChanged(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.a === 'nitem') { const n = structuredClone(S.notes[el.dataset.id]); n.items[+el.dataset.i].done = el.checked; S.notes[el.dataset.id] = n; put('notes', el.dataset.id, n); render(); }
  if (el.dataset.k === 'type') { const d = S.drafts[+el.closest('form').dataset.i], date = d.due || d.date || ''; Object.assign(d, {type: el.value, due: date, date: date || today(), time: d.time || d.start || '', start: d.start || d.time || '', end: d.end || '', cal: d.cal || '', repeat: d.repeat || 'none', body: d.body || '', folder: d.folder || ''}); drawDrafts(); }
  if (el.dataset.cal || ['s_joint', 's_people'].includes(el.id)) { const s = {hide: [...(S.settings.hide || [])], joint: S.settings.joint || '', people: S.settings.people || ''}; if (el.id === 's_joint') s.joint = el.value; else if (el.id === 's_people') s.people = el.value.trim(); else s.hide = el.checked ? s.hide.filter(x => x !== el.dataset.cal) : [...s.hide, el.dataset.cal]; S.settings = s; put('settings', 'app', s); loadEvents(); }
});
document.addEventListener('keydown', e => {
  const i = e.target.dataset?.ti; if (i === undefined) return; const it = S.note.n.items;
  if (e.key === 'Enter') { e.preventDefault(); it.splice(+i + 1, 0, {t: '', done: false}); noteChanged(); drawNote(); $('t_' + (+i + 1)).focus(); }
  if (e.key === 'Backspace' && !e.target.value && it.length > 1) { e.preventDefault(); it.splice(+i, 1); noteChanged(); drawNote(); $('t_' + Math.max(0, i - 1)).focus(); }
});
$('dlg').addEventListener('close', () => { if (S.note) { S.note.n.items = S.note.n.items.filter(i => i.t.trim()); flushNote(); S.note = null; } S.edit = null; });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && S.note) $('dlg').close(); });

// ---------- start ----------
// Fill in anything missing, so an odd or older saved item can't break the page.
function load() {
  const app = Cloud.items('settings').app; S.settings = {hide: [], joint: '', people: '', ...app};
  S.todos = Object.fromEntries(Object.entries(Cloud.items('todos')).filter(([, t]) => typeof t.title === 'string').map(([id, t]) => [id, cleanTodo({...t, due: isDate(t.due) ? t.due : null, time: isTime(t.time) ? t.time : null, repeat: REPEATS[t.repeat] ? t.repeat : 'none', doneAt: t.doneAt || (t.done ? t.createdAt || 1 : null), createdAt: +t.createdAt || 1})]));
  S.notes = Object.fromEntries(Object.entries(Cloud.items('notes')).map(([id, n]) => [id, {title: '', body: '', kind: 'text', folder: '', updatedAt: 1, ...n, color: [1, 2, 3, 4].includes(n.color) ? n.color : 1, items: Array.isArray(n.items) ? n.items.map(i => ({t: String(i?.t ?? ''), done: !!i?.done})) : []}]));
}
function startMic() {
  const b = $('mic'), inp = $('capText'); let base = '', on = false;
  const show = v => { on = v; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Stop' : 'Speak'); };
  const m = Cloud.mic({start: () => show(true), text: t => { inp.value = base + t; }, stop: said => { show(false); if (said) capture(inp.value); },
    error: () => { show(false); inp.focus(); toast('Voice isn’t available here. Tap the box and use the mic key on your keyboard.'); }});
  if (!m) return;
  b.hidden = false; b.onclick = () => { if (on) return m.stop(); base = inp.value ? inp.value.trimEnd() + ' ' : ''; m.start(); };
}
Cloud.listen({
  data: () => { const hide = String(S.settings.hide); load(); render(); if (hide !== String(S.settings.hide)) loadEvents(true); },
  status: s => { const was = S.sync; S.sync = s; if ($('syncLine')) $('syncLine').textContent = SYNC[s] || ''; if (was !== s && [was, s].some(x => ['off', 'bad_key', 'google'].includes(x))) render(); if (s === 'ok' && S.calState !== 'ok' && S.calState !== 'loading' && was !== 'off') loadCalendars(); },
  gaveUp: job => toast(job.action === 'create_event' ? `The alert for “${job.input.summary}” wasn’t added.` : 'One alert on Google Calendar didn’t change.'),
});
S.sync = Cloud.link() ? 'syncing' : 'off'; load(); render(); startMic(); Cloud.sync(); loadCalendars();
let last = today();
const wake = () => { if (document.hidden) return; const n = today(); if (n !== last) { if (S.day === last) S.day = n; last = n; } render(); };
setInterval(() => { wake(); if (!document.hidden) { Cloud.sync(); Cloud.flush(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { flushNote(); Cloud.sync(); } else { wake(); Cloud.sync(); if (S.calState === 'ok') Cloud.flush().then(() => loadEvents()); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js?app').catch(() => {});
}
