// Storage, sync, calendar requests and the mic. app.js uses these through `Cloud`.
const Cloud = (() => {
  const P = 'superapp.', read = (k, d) => { try { return JSON.parse(localStorage.getItem(P + k)) ?? d; } catch { return d; } };
  const write = (k, v) => localStorage.setItem(P + k, JSON.stringify(v));
  const fail = (code, status, message) => Object.assign(new Error(message || code), {code, status});
  let onData = () => {}, onStatus = () => {}, onGaveUp = () => {}, state = 'off', timer, running = null, again = false;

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
    await request(to, 'ping');
    // A different script is a different sheet, so everything here is offered to it from the start.
    if (link()?.url !== to.url) { write('since', 0); write('queue', Object.fromEntries(Object.entries(read('rows', {})).map(([k, r]) => [k, r.u]))); }
    write('link', to); await sync();
  }
  const disconnect = () => { localStorage.removeItem(P + 'link'); set('off'); };
  const code = () => { const l = link(); return l ? l.url + '#' + l.key : ''; };

  // ---------- to-dos and notes: saved on this device first, then synced ----------
  // rows: {"todos/id": {u: edited at, d: item or null}}; queue: {"todos/id": u} still to be sent.
  const items = col => Object.fromEntries(Object.entries(read('rows', {})).filter(([k, r]) => r.d && k.startsWith(col + '/')).map(([k, r]) => [k.slice(col.length + 1), r.d]));
  function put(k, d) {
    const rows = read('rows', {}), queue = read('queue', {}), u = Math.max(Date.now(), (rows[k]?.u || 0) + 1);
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
          const rows = read('rows', {}), sent = read('queue', {}), was = link();
          const r = await call('sync', {since: read('since', 0), rows: Object.keys(sent).filter(k => rows[k]).map(k => ({k, u: rows[k].u, d: rows[k].d}))});
          if (link()?.url !== was.url) return;
          // Read again: things may have been edited while the request was out.
          const now = read('rows', {}), queue = read('queue', {});
          for (const k in sent) if (queue[k] === sent[k]) delete queue[k];
          for (const x of r.rows) if (!queue[x.k]) now[x.k] = {u: x.u, d: x.d};
          write('rows', now); write('queue', queue); write('since', r.now);
          if (r.rows.length) onData();
        } while (again);
        set('ok');
      } catch (e) { set(e.code || 'unreachable'); }
    })().finally(() => { running = null; });
  }

  // ---------- calendar changes that must reach Google even if this device is offline now ----------
  const newEventId = () => 'sa' + [...crypto.getRandomValues(new Uint8Array(14))].map(b => b.toString(16).padStart(2, '0')).join('');
  let flushing = null;
  function later(action, input) { write('jobs', [...read('jobs', []), {n: newEventId(), action, input}]); return flush(); }
  function flush() {
    if (!link()) return Promise.resolve(false);
    return flushing ||= (async () => {
      let did = false;
      for (let job; (job = read('jobs', [])[0]);) {
        try { await call(job.action, job.input); did = true; }
        catch (e) { if (e.code !== 'google' || !(e.status >= 400 && e.status < 500) || [401, 403, 429].includes(e.status)) break; onGaveUp(job); }
        write('jobs', read('jobs', []).filter(x => x.n !== job.n));
      }
      return did;
    })().finally(() => { flushing = null; });
  }

  addEventListener('storage', e => { if (e.key === P + 'rows') onData(); if (e.key === P + 'link') set(link() ? 'ok' : 'off'); });
  addEventListener('online', () => { sync(); });

  // ---------- mic ----------
  function mic({start, text, stop, error}) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return null;
    let r = null;
    return {
      stop: () => r?.stop(),
      start() {
        if (r) return;
        const me = r = new R(); let said = '', bad = false, heard = false;
        me.lang = 'en-US'; me.interimResults = true; me.continuous = false;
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

  return {call, connect, disconnect, code, link, items, put, sync, later, flush, newEventId, mic, status: () => state, waiting: () => Object.keys(read('queue', {})).length,
    listen(o) { onData = o.data; onStatus = o.status; onGaveUp = o.gaveUp; }};
})();
