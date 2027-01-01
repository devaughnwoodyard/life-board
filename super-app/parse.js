// Turns a typed or spoken sentence into draft to-dos, events and notes. Runs on the device: nothing is sent anywhere.
// people: names whose events belong on the joint calendar.
// parse(text, {now, folders, people}) -> {items: [...]}, or {items: [{type: 'show', view}]} for "what's on today".
const parse = (() => {
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const NUM = {a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, 'a couple of': 2, 'a couple': 2, 'half an': .5};
  const N = '(\\d+|half an|a couple of|a couple|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty)';
  const DAY = '(sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|mon|tues?|wed|thurs?|thu|fri)';
  const MONTH = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, hm = m => `${p2(Math.floor(m / 60) % 24)}:${p2(Math.round(m) % 60)}`;
  const num = s => NUM[s.toLowerCase()] ?? +s, cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const TODO = /^(?:(?:please|hey|ok(?:ay)?|um+|uh+|so)[, ]+)*(?:(?:can|could) you )?(?:remind me(?: again)?(?: to| about| that)?|remember to|don'?t (?:let me )?forget to|i (?:need|have|want) to|i(?:'ve| have) got to|i gotta|we (?:need|have) to|to[- ]?do\b[:,]?|task[:,]|add (?:a )?(?:to[- ]?do|task|reminder)(?: to)?[:,]?|(?:set|make|create) (?:a )?(?:reminder|to[- ]?do|task)(?: to| for me to| for)?[:,]?)\s*/i;
  const NOTE = /^(?:(?:please|hey|ok(?:ay)?|um+|uh+)[, ]+)*(?:(?:(?:add|make|take|write|new|create|save) (?:a |an )?)?(?:new )?(?:note|idea)(?: to self(?=\s))?(?:\s*[:,.-]\s*|(?<=self)\s+(?:to |that )?|\s+(?:that|to|about|saying)\s+|\s+(?=in ))|(?:add|make|take|write|create|save) (?:a |an )?(?:new )?(?:note|idea)\s+|(?:note|idea)\s+(?=\w))/i;
  const EVENT = /^(?:(?:please|hey|ok(?:ay)?)[, ]+)*(?:(?:schedule|book in|add|create|put)(?: (?:a|an|the))?(?: (?:new )?(?:calendar )?event)?(?: (?:for|called))?[:,]?|(?:new )?event[:,]?)\s+/i;
  const ONCAL = /\s*\b(?:on|to|in) (?:the |my |our )?(?:(joint|shared|family) )?calendar\b/i;
  const NOUN = /^(?:(?:a|an|the|my|our) )?(?:\w+(?:'s)? ){0,3}?(?:breakfast|brunch|lunch|dinner|drinks|coffee|happy hour|meeting|appointment|appt|party|birthday|flight|game|match|concert|show|movie|wedding|class|lesson|practice|interview|date night|haircut|dentist|doctor|checkup|check-up|trip|vacation|reservation|race|massage|therapy|barbecue|bbq|game night|playdate|recital|conference|call with|zoom)\b/i;
  const VERB = /^(?:call|email|text|message|buy|get|pick|drop|take|send|pay|order|book|schedule|make|cancel|confirm|check|clean|fix|finish|return|renew|print|sign|plan|write|read|wash|water|find|ask|tell|bring|move|update|submit|review|look|go|start|set|put|grab|mail|ship|do|register|prep|prepare|pack|charge|replace|change|research|reschedule|follow|feed|walk|mow|vacuum|install|download|cook|bake|wrap|reply|respond|invite|thank|rsvp|figure|try|turn|remove|add|clear|organize|sort|sell|donate|refill|file|apply|transfer|build|paint|hang|help|give|let|work|stop|see|talk|meet up)\b/i;

  function when(src, now, dinner) {
    let s = ' ' + src + ' ', due = null, repeat = 'none', time = null, end = null, part = '';
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), add = (n, from = today) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + n);
    const cut = (re, f) => { const m = s.match(re); if (!m || f(m) === false) return false; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return true; };
    const wd = x => DAYS.findIndex(d => d.startsWith(x.toLowerCase().replace(/s$/, '').slice(0, 3))), next = i => add((i - now.getDay() + 7) % 7 || 7), soonest = i => add((i - now.getDay() + 7) % 7);
    const ymd = (m, d, y) => { if (m < 0 || m > 11 || d < 1) return null; let x = new Date(y || now.getFullYear(), m, d); if (!y && x < today) x = new Date(now.getFullYear() + 1, m, d); return x.getMonth() === m ? x : null; };
    const L = '(?<=\\s|^)', E = '(?=[\\s,.;!?]|$)', on = '(?:,?\\s*(?:on|by|for|due|starting|due by|due on)\\s+)?', re = x => new RegExp(L + on + x + E, 'i');
    // repeats
    cut(re(`every ${DAY}(?: (morning|afternoon|evening|night))?`), m => { repeat = 'weekly'; due = soonest(wd(m[1])); part = m[2] || ''; }) ||
    cut(re('(?:every (?:week ?day|work ?day)s?|(?:on )?weekdays)'), () => { repeat = 'weekdays'; due = add([0, 6].includes(now.getDay()) ? (8 - now.getDay()) % 7 || 7 : 0); }) ||
    cut(re('(?:every ?day|each day|daily)'), () => { repeat = 'daily'; due = today; }) ||
    cut(re('every (morning|afternoon|evening|night)'), m => { repeat = 'daily'; due = today; part = m[1]; }) ||
    cut(re('(?:every week|each week|weekly)'), () => { repeat = 'weekly'; due = today; }) ||
    cut(re('(?:every month|each month|monthly)'), () => { repeat = 'monthly'; due = today; });
    // relative times
    cut(re(`in ${N} (minutes?|mins?|hours?|hrs?)`), m => { const t = new Date(+now + num(m[1]) * (/^h/i.test(m[2]) ? 60 : 1) * 60000); due = t; time = t.getHours() * 60 + t.getMinutes(); }) ||
    cut(re(`in ${N} (days?|weeks?|months?)`), m => { const n = num(m[1]); due = /^d/i.test(m[2]) ? add(n) : /^w/i.test(m[2]) ? add(7 * n) : new Date(now.getFullYear(), now.getMonth() + n, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth() + n + 1, 0).getDate())); });
    // dates
    const set = d => { if (!d) return false; due = d; };
    if (time === null) cut(re('(?:the )?day after tomorrow'), () => set(add(2))) ||
    cut(re('(?:tomorrow|tmrw|tmr)(?: (morning|afternoon|evening|night))?'), m => { set(add(1)); part = m[1] || part; }) ||
    cut(re('tonight'), () => { set(today); part = 'night'; }) ||
    cut(re('this (morning|afternoon|evening)'), m => { set(today); part = m[1]; }) ||
    cut(re("(?:later )?today"), () => set(today)) ||
    cut(re(`${MONTH}\\.? (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?`), m => set(ymd(MON.indexOf(m[1].slice(0, 3).toLowerCase()), +m[2], +m[3]))) ||
    cut(re(`(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?${MONTH}(?:,? (20\\d\\d))?`), m => set(ymd(MON.indexOf(m[2].slice(0, 3).toLowerCase()), +m[1], +m[3]))) ||
    cut(re('(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d\\d))?(?! ?(?:cups?|miles?|lbs?|pounds?|inch|hour|off|price))'), m => set(ymd(m[1] - 1, +m[2], m[3] && +m[3] + (m[3].length === 2 ? 2000 : 0)))) ||
    cut(re(`(?:a week from (?:next |this )?${DAY})`), m => set(add(7, next(wd(m[1]))))) ||
    cut(re(`(next|this|this coming)? ?${DAY}(?: (morning|afternoon|evening|night))?`), m => {
      const i = wd(m[2]); part = m[3] || part;
      // "Next Friday" is the Friday of next week, with weeks starting on Monday.
      if (/^next$/i.test(m[1] || '')) set(add(7 - (now.getDay() + 6) % 7 + (i + 6) % 7)); else set(/^this/i.test(m[1] || '') ? soonest(i) : repeat === 'weekly' ? soonest(i) : next(i));
    }) ||
    cut(re('(?:this|on the) weekend'), () => set(soonest(6))) || cut(re('next weekend'), () => set(add(12 - (now.getDay() + 6) % 7))) ||
    cut(re('next week'), () => set(add(7 - (now.getDay() + 6) % 7))) ||
    cut(re('next month'), () => set(new Date(now.getFullYear(), now.getMonth() + 1, 1))) ||
    cut(re('(?:the )?end of (?:the )?month'), () => set(new Date(now.getFullYear(), now.getMonth() + 1, 0))) ||
    cut(re('the (\\d{1,2})(?:st|nd|rd|th)(?: of (?:each|every|the) month)?'), m => { const d = +m[1]; for (let k = 0; k < 3; k++) { const x = new Date(now.getFullYear(), now.getMonth() + k, d); if (x >= today && x.getDate() === d) return set(x); } return false; });
    // times
    cut(new RegExp(L + '(?:in|during) the (morning|afternoon|evening)' + E, 'i'), m => { part = m[1]; }) || cut(new RegExp(L + 'at night' + E, 'i'), () => { part = 'night'; });
    const mer = x => (x || '').replace(/[.\s]/g, '').toLowerCase()[0] || '';
    const mins = (H, M, ap) => {
      H = +H; M = +(M || 0); if (H > 23 || M > 59) return null;
      if (ap && H > 12) ap = '';
      if (ap === 'p') H = H % 12 + 12; else if (ap === 'a') H = H % 12;
      else if (H >= 1 && H <= 11) { if (/morning/i.test(part)) H += 0; else if (H <= 6 || dinner || /afternoon|evening|night/i.test(part)) H += 12; }
      return H * 60 + M;
    };
    const A = '\\s?(a\\.?m\\.?|p\\.?m\\.?)';
    // 24-hour style: "0600", "at 1400", "1400 hrs". Without "at", only a leading zero or "hrs" counts, so "buy 1500 nails" keeps its number.
    if (time === null) cut(new RegExp(L + '(?:(?:at |by |around |about |@ ?)([01]\\d|2[0-3]):?([0-5]\\d)(?: ?(?:hrs?|hours))?|(0\\d):?([0-5]\\d)(?: ?(?:hrs?|hours))?(?! ?[ap]\\.?m)|([01]\\d|2[0-3])([0-5]\\d) ?(?:hrs?|hours))(?! ?[ap]\\.?m)' + E, 'i'), m => { const h = m[1] || m[3] || m[5], n = m[2] || m[4] || m[6]; if (/:/.test(m[0]) && h[0] !== '0') return false; time = +h * 60 + +n; });
    if (time === null) cut(new RegExp(L + `(?:from |at |between )?(\\d{1,2})(?::(\\d\\d))?(?:${A})?\\s?(?:-|–|to|until|till|and)\\s?(\\d{1,2})(?::(\\d\\d))?${A}` + E, 'i'), m => range(m)) ||
    cut(new RegExp(L + `(?:from|between) (\\d{1,2})(?::(\\d\\d))?(?:${A})?\\s?(?:-|–|to|until|till|and)\\s?(\\d{1,2})(?::(\\d\\d))?(?:${A})?` + E, 'i'), m => range(m)) ||
    cut(new RegExp(L + `(?:at |by |around |about |@ ?)?(\\d{1,2})(?::(\\d\\d))?${A}` + E, 'i'), m => { const t = mins(m[1], m[2], mer(m[3])); if (t === null || +m[1] < 1) return false; time = t; }) ||
    cut(new RegExp(L + '(?:at |by |around |about |@ ?)?(noon|midday|midnight)' + E, 'i'), m => { time = /midnight/i.test(m[1]) ? 0 : 720; }) ||
    cut(new RegExp(L + `(?:at |by |around |about |@ ?)?(\\d{1,2}):(\\d\\d)` + E, 'i'), m => { const t = mins(m[1], m[2]); if (t === null) return false; time = t; }) ||
    cut(new RegExp(L + `(?:at|around|@) ?(\\d{1,2})(?: o'?clock)?` + E, 'i'), m => { const t = mins(m[1]); if (t === null) return false; time = t; });
    function range(m) {
      const e = mer(m[6]), b = mins(m[4], m[5], e); let ap = mer(m[3]), a = mins(m[1], m[2], ap || e);
      if (a === null || b === null) return false;
      if (!ap && e === 'p' && a >= b) a = mins(m[1], m[2], 'a');
      time = a; end = b <= a && b + 720 > a && !e && !ap ? b + 720 : b;
    }
    if (time !== null) {
      if (!due) due = time <= now.getHours() * 60 + now.getMinutes() ? add(1) : today;
      else if (repeat === 'none' || repeat === 'monthly') {} // a day was named, so keep it
      else if (iso(due) === iso(today) && time <= now.getHours() * 60 + now.getMinutes()) { due = add(repeat === 'weekly' ? 7 : 1); if (repeat === 'weekdays') while ([0, 6].includes(due.getDay())) due = add(1, due); }
    }
    return {rest: s, due: due && iso(due), time: time === null ? null : hm(time), end: end === null ? null : hm(end), repeat};
  }
  const tidy = s => cap(s.replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/^[\s,.;:–-]+(?:and |then |to |that )?|[\s,.;:–-]+$/g, '').replace(/(?:[\s,]+(?:at|on|by|for|from|in|and|due|starting|the))+$/i, '').replace(/^(?:to|that|and|about)\s+/i, '').trim());

  function one(raw, now, people) {
    const who = people.map(n => n.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean).join('|') || '(?!)';
    let s = raw.trim(), type = '', joint = false; if (!s) return null;
    const words = s.replace(TODO, '');
    if (words !== s) { type = 'todo'; s = words; }
    const list = s.match(/^(?:add|put) (.+) (?:to|on|in) (?:the |my |our )?to[- ]?do(?:s| list)?[.]?$/i); if (list) { type = 'todo'; s = list[1]; }
    const oc = s.match(ONCAL); if (oc) { joint = !!oc[1] || /our/i.test(oc[0]); if (!type) { type = 'event'; s = s.replace(EVENT, ''); } s = s.replace(ONCAL, ' '); }
    else if (!type) { const x = s.match(EVENT); if (x && (/event/i.test(x[0]) || NOUN.test(s.slice(x[0].length)))) { type = 'event'; s = s.slice(x[0].length); } }
    const w = when(s, now, /\b(dinner|drinks|party|concert|movie|date night|happy hour|game night)\b/i.test(s));
    const us = new RegExp(`\\b(${who}|we|us|we're|we'll)\\b`, 'i').test(s) || joint;
    if (!type) type = w.due && w.repeat === 'none' && !VERB.test(s.trim()) && (NOUN.test(s.trim()) || new RegExp(`\\b(we|we're|we'll|with (?:${who}))\\b`, 'i').test(s)) ? 'event' : 'todo';
    if (type === 'event' && !w.due) w.due = iso(now);
    let title = tidy(w.rest); if (type === 'event') title = tidy(title.replace(/^(?:we(?:'re| are)? (?:have|having|going to|going|got)|i have|there(?:'s| is))(?: (?:a|an|the))?\s+/i, ''));
    if (!title) title = tidy(raw);
    return type === 'event' ? {type, title, date: w.due, start: w.time, end: w.end, joint: us} : {type, title, due: w.due, time: w.time, repeat: w.repeat};
  }
  const split = s => s.split(/\s*(?:,|\band\b)\s*(?:and\s+)?|\s*\n\s*|\s*;\s*/i).map(x => cap(x.trim().replace(/[.]$/, ''))).filter(Boolean);

  return (text, {now = new Date(), folders = [], people = []} = {}) => {
    const t = text.trim().replace(/[’‘]/g, "'").replace(/\b([ap])\. ?m\b\.?/gi, '$1m');
    const show = t.match(/^(?:what(?:'s| is| do i have| are my| have i got)?|show(?: me)?|open|go to|read(?: me)?)\b(.*)$/i);
    if (show && /\b(today|day|calendar|schedule|agenda|list|to-?dos?|tasks|left|notes?)\b/i.test(show[1]) && (!/^(open|go to|read)/i.test(t) || t.split(/\s+/).length < 6)) return {items: [{type: 'show', view: /\bnotes?\b/i.test(show[1]) ? 'notes' : /\b(list|to-?dos?|tasks)\b/i.test(show[1]) ? 'todo' : 'today'}]};
    // "Shopping list: eggs, milk" and "add eggs and milk to the shopping list"
    let m = t.match(/^(?:(?:make|start|new|create|add)(?: a| an)?(?: new)? )?((?:\w+ ){1,3}list)\s*[:,-]\s*(.+)$/is) || t.match(/^(?:(?:make|start|new|create) (?:a |an )?(?:new )?)((?:\w+ ){1,3}list)\s+(?:with|of|for)\s+(.+)$/is);
    if (m) return {items: [{type: 'note', title: cap(m[1].trim()), list: split(m[2]), folder: ''}]};
    m = t.match(/^(?:add|put) (.+?) (?:to|on|in) (?:the |my |our )?((?:\w+ ){1,2}list)\.?$/is);
    if (m && !/\bto[- ]?do list$/i.test(m[2])) return {items: [{type: 'note', title: cap(m[2]), list: split(m[1]), folder: ''}]};
    m = t.match(NOTE);
    if (m) {
      let body = t.slice(m[0].length).trim(), folder = '';
      const f = folders.find(f => new RegExp('^in (?:the |my )?' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?: folder)?\\b[:,]?\\s*', 'i').test(body));
      if (f) { folder = f; body = body.replace(/^in (?:the |my )?/i, '').slice(f.length).replace(/^\s*(?:folder)?\s*[:,]?\s*/i, ''); }
      body = cap(body); const first = body.split(/[.\n:!?]/)[0].trim(), short = first.length <= 60;
      return {items: [{type: 'note', title: short ? first : '', body: short && first.length >= body.replace(/[.\s]+$/, '').length ? '' : body, list: null, folder}]};
    }
    const bits = t.split(/\s*\n+\s*|\s*;\s*|(?<=[a-z\d]{2})(?<!\b(?:mr|mrs|ms|dr|st|vs))[.!?]\s+(?=[A-Za-z])|,?\s+(?:and|then|also|and then|and also|plus)\s+(?=(?:remind me|remember to|don'?t forget|i need to|i have to|schedule|add (?:a|an) (?:to-?do|task|reminder|event)|put )\b)/i);
    return {items: bits.map(b => one(b, now, people)).filter(x => x && x.title)};
  };
})();
if (typeof module !== 'undefined') module.exports = parse;
