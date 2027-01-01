// Storage, sync, calendar requests, photos and files, and the mic. store.js and app.js use these through `Cloud`.
const Cloud = (() => {
  const P = 'superapp.', read = (k, d) => { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(P + k, JSON.stringify(v));
  const fail = (code, status, message) => Object.assign(new Error(message || code), {code, status});
  let onData = () => {}, onStatus = () => {}, onGaveUp = () => {}, onConnect = () => {}, state = 'off', timer, running = null, again = false;

  // ---------- link to the private script ----------
  const link = () => read('link', null);
  // Accepts the web app address and key separately, or joined as address#key (what "Copy code" gives).
  function parseLink(url, key) {
    const [u, joined] = String(url).trim().split('#');
    const m = u.match(/^https:\/\/script\.google\.com\/macros\/(?:u\/\d+\/)?s\/([\w-]+)\/exec\/?$/), k = String(key || joined || '').trim();
    return m && /^[a-f0-9]{32,}$/.test(k) ? {url: `https://script.google.com/macros/s/${m[1]}/exec`, key: k} : null;
  }
  async function request(to, action, input = {}) {
    if (!to) throw fail('not_connected');
    let r;
    // A plain text body keeps the browser from sending a preflight request, which Apps Script can't answer.
    try { r = await fetch(to.url, {method: 'POST', body: JSON.stringify({key: to.key, action, input}), redirect: 'follow', credentials: 'omit', signal: AbortSignal.timeout?.(45000)}); }
    catch { throw fail(navigator.onLine === false ? 'offline' : 'unreachable'); }
    let j; try { j = await r.json(); } catch { throw fail('unreachable'); }
    if (!j.ok) throw fail(j.code || 'google', j.status, j.error);
    return j.data;
  }
  const call = (action, input) => request(link(), action, input);
  async function connect(url, key) {
    const to = parseLink(url, key); if (!to) throw fail('bad_link');
    const pong = await request(to, 'ping'); write('ver', pong.v || 1);
    // A different script is a different sheet, so everything here is offered to it from the start.
    if (link()?.url !== to.url) { onConnect((await request(to, 'sync', {since: 0, rows: []})).rows); write('since', 0); write('queue', Object.fromEntries(Object.entries(read('rows', {})).map(([k, r]) => [k, r.u]))); }
    write('link', to); await sync();
  }
  const disconnect = () => { localStorage.removeItem(P + 'link'); set('off'); };
  const code = () => { const l = link(); return l ? l.url + '#' + l.key : ''; };

  // ---------- stickies, to-dos and plans: saved on this device first, then synced ----------
  // rows: {"todos/id": {u: edited at, d: item or null}}; queue: {"todos/id": u} still to be sent.
  const items = col => Object.fromEntries(Object.entries(read('rows', {})).filter(([k, r]) => r.d && k.startsWith(col + '/')).map(([k, r]) => [k.slice(col.length + 1), r.d]));
  // first: something this device made up to start with, which must never replace what other devices saved.
  function put(k, d, first) {
    const rows = read('rows', {}), queue = read('queue', {}), u = first ? 1 : Math.max(Date.now(), (rows[k]?.u || 0) + 1);
    rows[k] = {u, d}; queue[k] = u; write('rows', rows); write('queue', queue); soon();
  }
  const set = s => { state = s; onStatus(s); };
  const soon = (ms = 1200) => { clearTimeout(timer); if (link()) timer = setTimeout(sync, ms); };
  function sync() {
    if (!link()) { set('off'); return Promise.resolve(); }
    if (running) { again = true; return running; }
    return running = (async () => {
      set('syncing');
      try {
        do {
          again = false;
          const rows = read('rows', {}), sent = read('queue', {}), was = link(), ver = read('ver', 1);
          // A script from before stickies would drop what it doesn't know, so those changes wait here until it's updated.
          if (ver < 2) for (const k in sent) if (!/^(todos|notes|settings)\//.test(k)) delete sent[k];
          const r = await call('sync', {since: read('since', 0), rows: Object.keys(sent).filter(k => rows[k]).map(k => ({k, u: rows[k].u, d: rows[k].d}))});
          if (link()?.url !== was.url) return;
          // Read again: things may have been edited while the request was out.
          const now = read('rows', {}), queue = read('queue', {});
          for (const k in sent) if (queue[k] === sent[k]) delete queue[k];
          let fresh = false;
          for (const x of r.rows) if (!queue[x.k]) { if (JSON.stringify(now[x.k]?.d ?? null) !== JSON.stringify(x.d)) fresh = true; now[x.k] = {u: x.u, d: x.d}; }
          write('rows', now); write('queue', queue); write('since', r.now);
          if ((r.v || 1) !== ver) { write('ver', r.v || 1); again = true; }
          if (fresh || !read('synced', false)) { write('synced', true); onData(); }
        } while (again);
        set('ok');
      } catch (e) { set(e.code || 'unreachable'); }
    })().finally(() => { running = null; });
  }

  // ---------- calendar and file changes that must reach Google even if this device is offline now ----------
  const newEventId = () => 'sa' + [...crypto.getRandomValues(new Uint8Array(14))].map(b => b.toString(16).padStart(2, '0')).join('');
  let flushing = null;
  function later(action, input) { write('jobs', [...read('jobs', []), {n: newEventId(), action, input}]); return flush(); }
  function flush() {
    if (!link()) return Promise.resolve(false);
    return flushing ||= (async () => {
      let did = false; const skip = new Set();
      for (let job; (job = read('jobs', []).find(x => !skip.has(x.n)));) {
        try {
          let input = job.input;
          if (job.action === 'put_file') { const f = await Files.read(input.id); if (f) input = {...input, data: await base64(f.blob)}; else input = null; }
          if (input) await call(job.action, input); did = true;
        } catch (e) {
          if (e.code === 'bad_action') { skip.add(job.n); continue; } // waits for the script's update without holding up the rest
          if (e.code !== 'google' || !(e.status >= 400 && e.status < 500) || [401, 403, 429].includes(e.status)) { if (/_file$/.test(job.action) && e.code === 'google') { skip.add(job.n); continue; } break; }
          onGaveUp(job);
        }
        write('jobs', read('jobs', []).filter(x => x.n !== job.n));
      }
      return did;
    })().finally(() => { flushing = null; });
  }

  addEventListener('storage', e => { if (e.key === P + 'rows') onData(); if (e.key === P + 'link') set(link() ? 'ok' : 'off'); });
  addEventListener('online', () => { sync(); });

  // ---------- photos and files: kept on this device, with a copy in Drive ----------
  const base64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(b); });
  const Files = (() => {
    let db; const urls = {}, busy = {}, failed = {};
    const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('superapp', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
    const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('files', mode), q = f(t.objectStore('files')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
    // Stored as bytes, because some iPhones lose Blobs kept in a database.
    const read = async id => { const x = await run('readonly', s => s.get(id)); return x ? {blob: new Blob([x.data], {type: x.type})} : null; };
    const save = async (id, blob) => { const data = await blob.arrayBuffer(); await run('readwrite', s => s.put({data, type: blob.type}, id)); urls[id] ||= URL.createObjectURL(blob); return urls[id]; };
    // The file from this device, or from Drive the first time another device made it.
    function get(id) {
      return busy[id] ||= (async () => {
        const here = await read(id).catch(() => null); if (here) { urls[id] ||= URL.createObjectURL(here.blob); return here.blob; }
        const r = await call('get_file', {id}); if (r.missing) throw fail('missing');
        const blob = new Blob([Uint8Array.from(atob(r.data), c => c.charCodeAt(0))], {type: r.type || ''});
        await save(id, blob).catch(() => { urls[id] ||= URL.createObjectURL(blob); }); return blob;
      })().catch(e => { failed[id] = Date.now(); throw e; }).finally(() => { delete busy[id]; });
    }
    return {read, save, get, url: id => urls[id] || '', tried: id => Date.now() - (failed[id] || 0) < 60000};
  })();

  // ---------- mic ----------
  function mic({long, start, text, stop, error}) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
    let r = null;
    return {
      stop: () => r?.stop(),
      start() {
        if (r) return;
        const me = r = new R(); let said = '', bad = false, heard = false;
        me.lang = 'en-US'; me.interimResults = true; me.continuous = !!long;
        const wait = setTimeout(() => { if (!heard) { bad = true; me.abort(); done(); error(); } }, 9000);
        const done = () => { clearTimeout(wait); if (r === me) { r = null; stop(bad ? '' : said); } };
        me.onresult = e => { heard = true; said = [...e.results].map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); text(said); };
        me.onspeechstart = me.onsoundstart = () => { heard = true; };
        me.onerror = e => { if (r !== me || bad) return; if (!['no-speech', 'aborted'].includes(e.error)) { bad = true; error(); } };
        me.onend = done;
        try { me.start(); start(); } catch { bad = true; done(); error(); }
      },
    };
  }

  return {call, connect, disconnect, code, link, items, put, sync, later, flush, newEventId, mic, Files, read, write, request, old: () => !!link() && read('ver', 1) < 2, ready: () => !link() || read('synced', false), status: () => state, waiting: () => Object.keys(read('queue', {})).length,
    listen(o) { onData = o.data; onStatus = o.status; onGaveUp = o.gaveUp; onConnect = o.connect; }};
})();
