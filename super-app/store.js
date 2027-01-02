// Turns the saved rows into what the screen draws (D), and what changed on screen back into rows.
// It also keeps Google Calendar alerts, Drive files and the Spanish cards in step.
let TODAY;
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
TODAY = iso(new Date());

const Store = (() => {
  const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone, RRULE = {daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY'};
  const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s), isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const num = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : d, str = v => typeof v === 'string' ? v : '';
  const okId = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
  let D = {stickies: [], tasks: [], plans: {}, logs: []}, J = {}, files = {}, warn = () => {}, settings = {};
  const fresh = new Set(); // files added on this device that Drive hasn't been told about

  // ---------- rows to screen ----------
  const block = b => {
    if (!b || !okId(b.id)) return null;
    if (b.type === 'text') return {id: b.id, type: 'text', text: str(b.text), ...(b.h === true && {h: true})};
    if (b.type === 'link') return okId(b.to) ? {id: b.id, type: 'link', to: b.to} : null;
    if (b.type === 'deck') return {id: b.id, type: 'deck'};
    if (b.type === 'file') return {id: b.id, type: 'file', name: str(b.name) || 'File', size: num(b.size, 0, 1e9, 0), mime: str(b.mime), tag: str(b.tag)};
    if (b.type === 'table') { const c = Array.isArray(b.cells) ? b.cells.filter(Array.isArray) : [], w = Math.max(1, ...c.map(r => r.length)); return c.length ? {id: b.id, type: 'table', head: !!b.head, ...(typeof b.sum === 'boolean' && {sum: b.sum}), cells: c.map(r => Array.from({length: w}, (_, i) => String(r[i] ?? '')))} : null; }
    if (b.type === 'photos') { const p = (Array.isArray(b.photos) ? b.photos : []).filter(p => okId(p?.id)).map(p => ({id: p.id, name: str(p.name), ar: num(p.ar, .1, 10, 1)})); return p.length ? {id: b.id, type: 'photos', photos: p} : null; }
    return null;
  };
  const sticky = (id, s) => ({id, name: str(s.name).slice(0, 30) || 'Untitled', color: num(s.color, 0, 5, 4), w: num(s.w, 1, 6, 1), h: num(s.h, 1, 5, 2), scope: s.scope === 'work' ? 'work' : 'personal', project: str(s.project), createdAt: num(s.createdAt, 0, 1e15, 0), ord: num(s.ord, 0, 1e6, 1e6),
    rows: (Array.isArray(s.rows) ? s.rows : []).filter(r => okId(r?.id)).map(r => { const blocks = (Array.isArray(r.blocks) ? r.blocks : []).map(block).filter(Boolean); return {id: r.id, rh: num(r.rh, 40, 900, 170), blocks, ...(Array.isArray(r.split) && r.split.length === blocks.length && r.split.every(x => x > 0) && {split: r.split.map(Number)})}; }).filter(r => r.blocks.length)});
  const task = (id, t) => ({id, s: t.s || '', text: str(t.title), date: isDate(t.due) ? t.due : '', time: isDate(t.due) && isTime(t.time) ? t.time : '', repeat: isDate(t.due) && RRULE[t.repeat] ? t.repeat : '', details: str(t.details), done: !!t.done, doneAt: t.doneAt || null, createdAt: num(t.createdAt, 0, 1e15, 1), monthDay: t.monthDay || null, source: t.source || null, ...(/^(work|personal)$/.test(t.scope) && {scope: t.scope}), ...(t.raw && {raw: true})});
  const planBlock = b => okId(b?.id) ? {id: b.id, title: str(b.title), start: num(b.start, 0, 1439, 480), duration: num(b.duration, 15, 1440, 60), done: !!b.done, scope: b.scope === 'work' ? 'work' : 'personal', ...(okId(b.t) && {t: b.t}), ...(okId(b.g) && {g: b.g})} : null;

  // ---------- screen to rows ----------
  const rowsOf = () => {
    const out = {};
    D.stickies.forEach((s, i) => { const {id, ...x} = s; out['stickies/' + id] = {...x, ord: i}; });
    for (const t of D.tasks) out['todos/' + t.id] = {title: t.text.slice(0, 500), due: t.date || null, time: t.date && t.time ? t.time : null, repeat: t.date && t.repeat || 'none', details: t.details || '', done: !!t.done, doneAt: t.doneAt || null, createdAt: t.createdAt || Date.now(), monthDay: t.repeat === 'monthly' && t.date ? t.monthDay || +t.date.slice(8) : null, source: t.source || null, s: t.s || '', ...(t.scope && {scope: t.scope})};
    for (const d in D.plans) out['plans/' + d] = {blocks: D.plans[d]};
    for (const l of D.logs || []) out['logs/' + l.id] = {d: l.d, m: l.m, k: l.k};
    return out;
  };
  const filesOf = () => { const f = {}; for (const s of D.stickies) for (const r of s.rows) for (const b of r.blocks) { if (b.type === 'file') f[b.id] = {tag: b.tag || s.project || s.name, name: b.name, type: b.mime}; if (b.type === 'photos') for (const p of b.photos) f[p.id] = {tag: 'Photos', name: (p.name || 'Photo') + '.jpg', type: 'image/jpeg'}; } return f; };

  // ---------- Google Calendar alerts for to-dos with a time ----------
  const stamp = (d, t, m = 0) => { const x = new Date(d + 'T' + t); x.setMinutes(x.getMinutes() + m); return iso(x) + 'T' + String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0') + ':00'; };
  const alertFor = (id, t) => Cloud.later('create_event', {id, summary: t.title, start: {dateTime: stamp(t.due, t.time), timeZone: TZ}, end: {dateTime: stamp(t.due, t.time, 15), timeZone: TZ}, free: true, alert: true, description: 'To-do from DW Planner', ...(t.repeat !== 'none' && {recurrence: ['RRULE:' + RRULE[t.repeat]]})});
  const wants = t => t.time && !t.done && (t.repeat !== 'none' || t.due >= TODAY);
  function todoRow(id, d) {
    const old = Cloud.items('todos')[id]; let ev = old?.eventId || null;
    if (!d) { if (ev) Cloud.later('delete_event', {id: ev}); return null; }
    const same = old && ['title', 'due', 'time', 'repeat'].every(k => (old[k] || null) === (d[k] || null));
    if (!same) {
      if (ev) { Cloud.later('delete_event', {id: ev}); ev = null; }
      if (wants(d)) { if (Cloud.link()) { ev = old?.raw && /^r[a-f0-9]{32}$/.test(id) ? 'sa' + id.slice(1) : Cloud.newEventId(); alertFor(ev, d); } else warn(); }
    } else if (ev && !!old.done !== d.done && d.repeat === 'none') Cloud.later('update_event', {id: ev, summary: (d.done ? '✓ ' : '') + d.title, alert: !d.done});
    return {...d, eventId: ev};
  }
  // To-dos that got a time before Google was connected.
  function addAlerts() { for (const [id, t] of Object.entries(Cloud.items('todos'))) if (!t.eventId && !t.raw && isDate(t.due) && isTime(t.time) && wants({repeat: 'none', ...t}) && t.repeat) { const ev = Cloud.newEventId(); Cloud.put('todos/' + id, {...t, eventId: ev}); alertFor(ev, t); } }

  // ---------- saving: only what changed ----------
  let timer;
  function save(first) {
    clearTimeout(timer); timer = 0; const now = rowsOf();
    for (const k in now) { const j = JSON.stringify(now[k]); if (j !== J[k]) { Cloud.put(k, k.startsWith('todos/') ? todoRow(k.slice(6), now[k]) : now[k], first === true); J[k] = j; } }
    for (const k in J) if (!(k in now)) { Cloud.put(k, k.startsWith('todos/') ? todoRow(k.slice(6), null) : null); delete J[k]; }
    const f = filesOf();
    for (const id in f) {
      if (!files[id]) { if (fresh.delete(id)) Cloud.later('put_file', {id, ...f[id]}); else Cloud.later('restore_file', {id}); }
      else if (files[id].tag !== f[id].tag) Cloud.later('tag_file', {id, tag: f[id].tag});
    }
    for (const id in files) if (!f[id]) Cloud.later('trash_file', {id});
    files = f;
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(save, 500); };
  const flush = () => { if (timer) save(); };

  // ---------- loading ----------
  function load() {
    const st = Cloud.items('stickies'), td = Cloud.items('todos'), pl = Cloud.items('plans');
    D.stickies = Object.entries(st).map(([id, s]) => sticky(id, s)).sort((a, b) => a.ord - b.ord || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
    D.tasks = Object.entries(td).filter(([, t]) => typeof t.title === 'string').map(([id, t]) => task(id, t)).sort((a, b) => a.createdAt - b.createdAt);
    D.plans = Object.fromEntries(Object.entries(pl).filter(([d]) => isDate(d)).map(([d, p]) => [d, (Array.isArray(p.blocks) ? p.blocks : []).map(planBlock).filter(Boolean)]));
    // Spanish time: one row per entry, so two devices can log on the same day without losing either.
    D.logs = Object.entries(Cloud.items('logs')).filter(([, l]) => isDate(l.d) && l.m > 0).map(([id, l]) => ({id, d: l.d, m: num(l.m, 1, 1440, 1), k: str(l.k) || 'Study'})).sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id));
    settings = {hide: [], work: [], joint: '', people: '', ...Cloud.items('settings').app};
    D.stickies.forEach(s => { delete s.ord; });
    remember(); files = filesOf();
    if (Cloud.ready()) start();
    homeless();
  }
  const remember = () => { J = Object.fromEntries(Object.entries(rowsOf()).map(([k, d]) => [k, JSON.stringify(d)])); };
  const inbox = () => D.stickies.find(s => s.id === 'inbox') || D.stickies[0];
  // A to-do whose sticky is gone, or that came from the earlier version, shows in the inbox. Nothing is written until it's edited.
  function homeless() { const ids = new Set(D.stickies.map(s => s.id)), to = inbox()?.id || ''; let n = 0; for (const t of D.tasks) if (!ids.has(t.s)) { t.s = to; n++; } if (n) remember(); }

  // First run, notes from the earlier version, and to-dos said to Siri.
  function start() {
    const rows = Cloud.read('rows', {}), add = (id, s) => { if (!rows['stickies/' + id]) D.stickies.push(sticky(id, s)); };
    add('inbox', {name: 'Inbox', color: 4, w: 1, h: 2});
    add('espanol', {name: 'Español', color: 5, w: 1, h: 3, rows: [{id: 'rdeck', blocks: [{id: 'bdeck', type: 'deck'}]}]});
    D.stickies.forEach(s => { delete s.ord; }); save(true);
    let made = false;
    for (const [id, n] of Object.entries(Cloud.items('notes')).sort((a, b) => (a[1].createdAt || 0) - (b[1].createdAt || 0))) {
      if (n.moved) continue;
      const list = n.kind === 'list' && Array.isArray(n.items) && n.items.length, name = str(list ? n.title : n.folder).trim().slice(0, 30), slug = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
      let s = name && D.stickies.find(s => s.name.toLowerCase() === name.toLowerCase());
      if (!s && slug) { s = sticky('n-' + slug, {name, color: D.stickies.length % 6, createdAt: n.createdAt}); delete s.ord; D.stickies.push(s); }
      s ||= inbox();
      if (list) n.items.forEach((x, i) => { if (str(x?.t).trim() && !D.tasks.some(t => t.id === id + '-' + i)) D.tasks.push(task(id + '-' + i, {title: x.t, done: x.done, doneAt: x.done ? n.updatedAt : null, createdAt: (n.createdAt || 1) + i, s: s.id})); });
      const text = [list ? '' : n.title, n.body].map(str).filter(x => x.trim()).join('\n');
      if (text && !s.rows.some(r => r.id === 'r-' + id)) s.rows.push({id: 'r-' + id, rh: 170, blocks: [{id: 'b-' + id, type: 'text', text}]});
      Cloud.put('notes/' + id, {...n, moved: true}); made = true; // the note itself stays in the Sheet
    }
    for (const t of D.tasks) if (t.raw) {
      delete t.raw; made = true; const text = t.text, r = interpret(text, '', new Date(t.createdAt)), x = r.items[0] || {};
      if (x.type === 'note') { const s = D.stickies.find(s => s.id === r.s) || inbox(), body = [x.title, x.list ? x.list.join('\n') : x.body].filter(Boolean).join('\n'); if (!s.rows.some(r => r.id === 'r' + t.id)) s.rows.push({id: 'r' + t.id, rh: 170, blocks: [{id: 'b' + t.id, type: 'text', text: body}]}); t.gone = true; continue; }
      Object.assign(t, r.items.length > 1 ? {text} : {text: x.title || text, date: x.due || x.date || '', time: x.time || x.start || '', repeat: x.repeat && x.repeat !== 'none' ? x.repeat : ''}, {s: r.s || inbox().id});
    }
    if (made) { D.tasks = D.tasks.filter(t => !t.gone); save(); }
  }
  // Connecting to a script that already holds data: stickies with the same id but different content are both kept.
  function meet(remote) {
    flush(); const theirs = Object.fromEntries(remote.filter(r => r.d).map(r => [r.k, r.d])); const moved = {};
    for (const s of D.stickies) {
      const t = theirs['stickies/' + s.id]; if (!t || s.id === 'espanol') continue;
      const mine = D.tasks.filter(x => x.s === s.id);
      if (!s.rows.length || JSON.stringify(sticky(s.id, t).rows) === JSON.stringify(s.rows)) { s.gone = !s.rows.length; continue; }
      const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); mine.forEach(x => { x.s = id; }); s.name = (s.name + ' 2').slice(0, 30); moved[s.id] = id; s.id = id;
    }
    if (Object.keys(moved).length) {
      for (const s of D.stickies) for (const r of s.rows) for (const b of r.blocks) if (b.type === 'link' && moved[b.to]) b.to = moved[b.to];
      save(); // forgotten here, not deleted for everyone
      Cloud.write('rows', Object.fromEntries(Object.entries(Cloud.read('rows', {})).filter(([k]) => !moved[k.replace('stickies/', '')])));
    }
    // An untouched starter sticky steps aside for the real one.
    const rows = Cloud.read('rows', {}); let cut = false;
    for (const k in rows) if (theirs[k] && (D.stickies.some(s => s.gone && k === 'stickies/' + s.id) || k === 'stickies/espanol')) { rows[k].u = 1; cut = true; }
    D.stickies.forEach(s => { delete s.gone; }); if (cut) Cloud.write('rows', rows);
    for (const [id, f] of Object.entries(filesOf())) Cloud.later('put_file', {id, ...f});
  }
  const setSettings = s => { settings = s; Cloud.put('settings/app', s); };
  return {get D() { return D; }, set D(v) { D = v; }, get settings() { return settings; }, setSettings, load, save, soon, flush, meet, addAlerts, inbox, fresh, TZ, stamp, RRULE,
    alertIds: () => new Set(Object.values(Cloud.items('todos')).map(t => t.eventId).filter(Boolean)), onNoAlert: f => { warn = f; }, typing: () => !!timer};
})();

// ---------- Spanish cards: the words and passes live in their own Google Sheet ----------
const GAPS = [1, 3, 5, 7, 9]; // days until a card is due after 0, 1, 2, 3 and 4 passes, counted from the day it was passed. Keep in step with ES_GAPS in Code.gs.
const ES = (() => {
  let raw = Cloud.read('es', null), state = '', timer, busy = false, done = () => {};
  const later = (a, b) => a > b ? a : b;
  const due = c => c.passes.length >= 5 ? '' : later((() => { const f = c.passes.length ? [...c.passes].sort().at(-1) : c.added; return f ? addD(f, GAPS[c.passes.length]) : ''; })(), c.missed ? addD(c.missed, 1) : '');
  const card = c => ({id: c.es, es: c.es, en: c.en, note: c.note, passes: c.passes.length, due: due(c)});
  const cards = () => raw ? raw.map(card) : null;
  const apply = o => { const c = raw?.find(c => c.es === o.es); if (!c) return; if (o.t === 'miss') c.missed = later(o.date, c.missed || ''); else if (c.passes.length < 5 && due(c) <= o.date && !c.passes.includes(o.date) && c.missed !== o.date) c.passes.push(o.date); };
  function answer(es, ok) { const o = {n: Cloud.newEventId(), t: ok ? 'pass' : 'miss', es, date: TODAY, ts: Date.now()}; apply(o); Cloud.write('es', raw); Cloud.write('esq', [...Cloud.read('esq', []), o]); clearTimeout(timer); timer = setTimeout(sync, 4000); }
  async function sync() {
    clearTimeout(timer); if (!Cloud.link() || busy) return; busy = true; const ops = Cloud.read('esq', []);
    try {
      const r = await Cloud.call('spanish', {today: TODAY, ops}), sent = new Set(ops.map(o => o.n)), left = Cloud.read('esq', []).filter(o => !sent.has(o.n));
      raw = r.cards.filter(c => c.es && c.en).map(c => ({es: c.es, en: c.en, note: c.note || '', added: c.added || '', passes: c.passes || [], missed: c.missed || ''}));
      Cloud.write('esq', left); left.forEach(apply); Cloud.write('es', raw); Cloud.write('esAt', Date.now()); state = '';
    } catch (e) { state = e.code || 'unreachable'; }
    busy = false; done();
  }
  return {cards, answer, sync, state: () => state, at: () => Cloud.read('esAt', 0), listen: f => { done = f; }};
})();
