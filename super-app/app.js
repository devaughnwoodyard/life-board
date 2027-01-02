// DW Planner: what's on screen and what happens when you touch it. Saving is in store.js, talking to Google is in data.js.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),clone=x=>structuredClone(x);
let seq=0;const uid=p=>p+Date.now().toString(36)+(++seq).toString(36)+Math.random().toString(36).slice(2,6);
const P={today:'<rect x="3" y="4.5" width="18" height="16" rx="4"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',stickies:'<rect x="3" y="3" width="12.5" height="12.5" rx="3.5"/><path d="M19 8.5a2.5 2.5 0 0 1 2 2.5v6a4 4 0 0 1-4 4h-6a2.5 2.5 0 0 1-2.4-2"/>',todos:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m8 12.2 2.8 2.8L16.2 9"/>',gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',dots:'<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3"/>',left:'<path d="m14.5 5-7 7 7 7"/>',right:'<path d="m9.5 5 7 7-7 7"/>',search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15.5 15.5 4.5 4.5"/>',check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',photo:'<rect x="3" y="4.5" width="18" height="15" rx="4"/><circle cx="8.7" cy="10" r="1.7"/><path d="m4 17.5 5-4.5 3.4 3 3.6-4 5 4.7"/>',link:'<path d="M10 14.5 14.5 10M9 9.5 6.5 12a3.9 3.9 0 0 0 5.5 5.5L14.5 15M15 14.500l2.500-2.500A3.900 3.900 0 0 0 12 6.500L9.500 9"/>',head:'<path d="M6.500 5v14M17.500 5v14M6.500 12h11"/>',text:'<path d="M5 6h14M5 11h14M5 16h8"/>',trash:'<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500"/>',move:'<path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500"/>',table:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9.500h18M3 14.700h18M12 9.500V20"/>',clip:'<path d="m19.500 11.500-7.300 7.300a4.700 4.700 0 0 1-6.700-6.700l7.600-7.600a3.200 3.200 0 0 1 4.500 4.500l-7.500 7.500a1.600 1.600 0 0 1-2.300-2.300l6.700-6.700"/>',file:'<path d="M13 3H8a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V9zM13 3v6h6"/>',tag:'<path d="M4 5.500v5.600a2 2 0 0 0 .6 1.400l7.200 7.200a2 2 0 0 0 2.800 0l5-5a2 2 0 0 0 0-2.800L12.400 4.600A2 2 0 0 0 11 4H5.500A1.500 1.500 0 0 0 4 5.500Z"/><path d="M8.300 8.300h.01" stroke-width="2.800"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m4.500 8 7.500 5.500L19.500 8"/>',broom:'<path d="M4 7h11M4 12h7M4 17h5M14 13l6 6M20 13l-6 6"/>',cloud:'<path d="M7.500 18.500a4.500 4.500 0 0 1-.4-9A5.500 5.500 0 0 1 17.600 11a3.800 3.800 0 0 1-.6 7.500z"/>',grip:'<circle cx="8" cy="5" r="1.900"/><circle cx="16" cy="5" r="1.900"/><circle cx="8" cy="12" r="1.900"/><circle cx="16" cy="12" r="1.900"/><circle cx="8" cy="19" r="1.900"/><circle cx="16" cy="19" r="1.900"/>',split:'<rect x="3" y="5" width="7.500" height="14" rx="2.500"/><rect x="13.500" y="5" width="7.500" height="14" rx="2.500"/>',size:'<path d="M9 4H4v5M15 20h5v-5M4 4l6.500 6.500M20 20l-6.500-6.500"/>',moon:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>',undo:'<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-3"/>'};
const ic=n=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>';
/* DW logo, "Peaks", from design/dw-logo/final. Colors follow the light and dark themes. */
const LOGO='<svg class="logo" viewBox="26 30 136 140" role="img" aria-label="DW"><path class="l2" d="M34 30 H92 A70 70 0 0 1 153.68 66.91 L117.97 127.26 L92.72 85.17 A5.5 5.5 0 0 0 83.28 85.17 L58.03 127.26 L26 73.13 V38 A8 8 0 0 1 34 30 Z"/><path class="l1" d="M26 94.73 L53.27 140.8 A5.5 5.5 0 0 0 62.72 140.83 L88 98.69 L113.28 140.83 A5.5 5.5 0 0 0 122.73 140.8 L158.96 79.59 A70 70 0 0 1 92 170 H34 A8 8 0 0 1 26 162 Z"/></svg>';
/* ---------- dates ---------- */
const fmtD=(s,o)=>new Date(s+'T12:00').toLocaleDateString('en-US',o);
const clock=m=>{m=clamp(m,0,1440);const h=Math.floor(m/60)%24,n=m%60;return (h%12||12)+(n?':'+String(n).padStart(2,'0'):'')+(h>=12?' PM':' AM')};
const range=(a,d)=>{const x=clock(a),y=clock(a+d);return (x.slice(-2)===y.slice(-2)?x.slice(0,-3):x)+' – '+y};
const dur=n=>n<60?n+' min':n%60?Math.floor(n/60)+'h '+n%60+'m':n/60+'h';
const hm=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
const toHM=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const T=t=>({id:uid('b'),type:'text',text:t}),S=(...a)=>({id:uid('b'),type:'photos',photos:a}),L=to=>({id:uid('b'),type:'link',to}),TB=(cells,head=true)=>({id:uid('b'),type:'table',cells,head}),FL=(name,size,mime='')=>({id:uid('b'),type:'file',name,size,mime,tag:''});
const grid=(c,r)=>Array.from({length:r},()=>Array(c).fill(''));
const R=(blocks,o={})=>({id:uid('r'),rh:170,blocks,...o});
let D=Store.D,ui={view:'stickies',scope:'all',splitD:50,splitM:58,splitS:68,splitH:40,dark:matchMedia('(prefers-color-scheme:dark)').matches,fs:1,color:'harbor',esFirst:false,...Cloud.read('ui',{}),view:'stickies'};
const full=()=>toast('That didn’t save. This device’s browser storage is full or turned off.');
function save(){Store.D=D;try{Store.save();const {view,...keep}=ui;Cloud.write('ui',keep)}catch{full()}}
const saveSoon=()=>{Store.D=D;Store.soon()};
/* ---------- state helpers ---------- */
let open=null,q='',kind='all',due='All',day=TODAY,draft=null,mail=null,pend=[],sheet=null,view=null,toastS=null,toastT,planPrev=null,slot=null,comp=null,wl=-3,wh=6;
const wide=()=>innerWidth>=820,app=()=>$('.app');
const stk=id=>D.stickies.find(s=>s.id===id),tsk=id=>D.tasks.find(t=>t.id===id);
const inS=s=>ui.scope==='all'||(s||'personal')===ui.scope;
const vis=()=>D.stickies.filter(s=>inS(s.scope));
const tasksOf=id=>D.tasks.filter(t=>t.s===id),openN=id=>tasksOf(id).filter(t=>!t.done).length;
const tagOf=(b,s)=>b.tag||s.project||s.name;
const COLORS=[['harbor','Harbor'],['clay','Clay'],['sage','Sage'],['fig','Fig']];
/* A photo made on another device arrives from Drive after the page is drawn, so its picture is filled in later. */
const Files=Cloud.Files,NOPIC='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><path fill="#8883" d="M0 0h4v4H0z"/></svg>');
const src=p=>{const u=Files.url(p.id);if(!u&&!Files.tried(p.id))Files.get(p.id).then(()=>$$('img[data-f="'+p.id+'"]').forEach(i=>{i.src=Files.url(p.id)}),()=>{});return (u||NOPIC)+'" data-f="'+p.id};
const tagS=s=>'--tag:var(--c'+(s?.color??4)+')';
/* `day` is the day the timeline is showing. on() runs something for another day on it. */
const plan=(d=day)=>D.plans[d]||[],past=(d=day)=>d<TODAY,evs=(d=day)=>dayEvents(d).filter(e=>!e.allDay),nowM=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
function on(d,fn){const was=day;day=d;try{return fn()}finally{day=was;syncHead()}}
const dayOf=id=>Object.keys(D.plans).find(d=>D.plans[d].some(b=>b.id===id))||day,tScope=t=>t.scope||stk(t.s)?.scope||'personal';
const planned=()=>{const m=new Map();for(const d of Object.keys(D.plans).sort())if(d>=TODAY)for(const b of D.plans[d])if(b.t&&!m.has(b.t))m.set(b.t,{d,b});return m};
const bTitle=b=>b.t&&tsk(b.t)?tsk(b.t).text:b.title,bDone=b=>b.t&&tsk(b.t)?tsk(b.t).done:b.done;
const bScope=b=>b.t&&tsk(b.t)?tScope(tsk(b.t)):b.scope;
function findB(id){for(const s of D.stickies)for(const r of s.rows)for(const b of r.blocks)if(b.id===id)return {s,r,b,ri:s.rows.indexOf(r),bi:r.blocks.indexOf(b)}}
function findP(id){for(const s of D.stickies)for(const r of s.rows)for(const b of r.blocks)if(b.type==='photos'){const i=b.photos.findIndex(p=>p.id===id);if(i>=0)return {s,r,b,i,p:b.photos[i]}}}
function tidy(){for(const s of D.stickies){for(const r of s.rows){const n=r.blocks.length;r.blocks=r.blocks.filter(b=>b.type!=='photos'||b.photos.length);if(r.blocks.length!==n||r.split&&r.split.length!==r.blocks.length)delete r.split}s.rows=s.rows.filter(r=>r.blocks.length)}}
const cardsOf=s=>s?.id==='espanol'?ES.cards()||[]:null;
let undoSnap=null;
function mutate(fn,msg){const snap=clone(D);if(fn()===false)return false;tidy();undoSnap=snap;save();render();if(msg)toast(msg,true);return true}
function undo(){if(!undoSnap)return;D=undoSnap;undoSnap=null;toastS=null;if(open&&!stk(open))open=null;save();render()}
function toast(m,u){toastS={m,u};clearTimeout(toastT);toastT=setTimeout(()=>{toastS=null;$('.toast')?.remove()},6000);drawToast()}
function drawToast(){$('.toast')?.remove();if(toastS&&app())app().insertAdjacentHTML('beforeend','<div class="toast" role="status"><span>'+esc(toastS.m)+'</span>'+(toastS.u?'<button data-a="undo">Undo</button>':'')+'</div>')}
/* ---------- pieces ---------- */
const B=(a,inner,o={})=>'<button '+(o.c?'class="'+o.c+'" ':'')+'data-a="'+a+'"'+(o.v!=null?' data-v="'+esc(o.v)+'"':'')+(o.l?' aria-label="'+esc(o.l)+'" title="'+esc(o.l)+'"':'')+(o.x||'')+'>'+inner+'</button>';
const ck=(t,on)=>B(t.start!=null?'pck':'ck',ic('check'),{v:t.id,c:'ck'+(on?' on':''),l:on?'Mark not done':'Mark done'});
const REPEAT={'':'Does not repeat',daily:'Every day',weekdays:'Weekdays',weekly:'Every week',monthly:'Every month'};
const SC=['all','personal','work'];
const toggle=()=>'<div class="toggle" role="group" aria-label="Show" style="--at:'+SC.indexOf(ui.scope)+'"><i></i>'+['All','Personal','Work'].map((n,i)=>'<button data-scope="'+SC[i]+'" class="'+(ui.scope===SC[i]?'on':'')+'" aria-pressed="'+(ui.scope===SC[i])+'">'+n+'</button>').join('')+'</div>';
function when(t){if(!t.date){const p=!t.done&&t.id&&planned().get(t.id);return p?when({date:p.d,time:toHM(p.b.start)}):''}const n=t.date===TODAY?'Today':t.date===addD(TODAY,1)?'Tomorrow':fmtD(t.date,{weekday:'short',month:'short',day:'numeric'});return (t.date<TODAY&&!t.done?'Late, ':'')+n+(t.time?' '+clock(hm(t.time)):'')+(t.repeat?', '+REPEAT[t.repeat].toLowerCase():'')}
function taskRow(t,o={}){const s=stk(t.s),w=when(t);return '<div class="task'+(t.done?' done':'')+'" data-task="'+t.id+'" '+(o.drag?'data-drag="task" ':'')+'>'+ck(t,t.done)+'<div class="tb" role="button" tabindex="0" data-a="edit" data-v="'+t.id+'"><span>'+esc(t.text)+(tScope(t)==='work'&&ui.scope!=='work'&&(t.scope||o.drag&&!(o.src&&stk(t.s)?.name==='Work'))?'<em class="wk">Work</em>':'')+'</span>'+(w||o.src?'<div class="meta">'+(o.src?'<span class="o" style="'+tagS(s)+'"><i class="dot"></i>'+esc(s?.name)+'</span>':'')+(w?'<span class="'+(t.date<TODAY&&!t.done?'late':'')+'">'+esc(w)+'</span>':'')+'</div>':'')+'</div>'+(o.plan?B('toplan',ic('plus'),{v:t.id,c:'ib',l:'Add to your day'}):'')+'</div>'}
const MIC=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
const addrow=(id,p,o='')=>'<form class="addrow" data-form="'+id+'" data-v="'+esc(o)+'">'+ic('plus')+'<input class="bare" name="x" autocomplete="off" enterkeyhint="done" placeholder="'+p+'" aria-label="'+p+'"><span class="hint"></span>'+(MIC&&wide()?'<button type="button" class="ib mic" data-a="mic" aria-label="Speak" title="Speak">'+ic('mic')+'</button>':'')+'<button class="go">Add</button></form>';
const gut=(k)=>'<div class="gut" data-gut="'+k+'" role="separator" tabindex="0" aria-label="Resize panes" aria-valuenow="'+Math.round(ui[k])+'" title="Drag to resize. Double-click to reset."></div>';
/* ---------- today ---------- */
const HP=()=>wide()?50:46,H0=300;
/* Events that overlap share the width. */
function lanes(ev){const a=[...ev].sort((x,y)=>x.start-y.start||y.duration-x.duration);let set=[],end=-1;const close=()=>{const n=Math.max(1,...set.map(e=>e.lane+1));set.forEach(e=>{e.of=n});set=[]};for(const e of a){if(e.start>=end){close();end=-1}const used=set.filter(x=>x.start+x.duration>e.start).map(x=>x.lane);e.lane=0;while(used.includes(e.lane))e.lane++;set.push(e);end=Math.max(end,e.start+e.duration)}close();return a}
const laneS=e=>e.of>1?';--ln:'+e.lane+';--lo:'+e.of:'';
function planHTML(){
 const list=planPrev?.[day]||plan(),ev=lanes(evs()),st=Math.min(H0,...[...plan(),...ev].map(b=>Math.floor(b.start/60)*60)),hrs=(1440-st)/60,pos=(a,d)=>'--o:'+(a-st)/60+';--l:'+d/60;let h='';
 for(let i=0;i<=hrs;i++)h+='<div class="hr" style="--o:'+i+'"><span>'+(st/60+i===24?'12 AM':clock(st+i*60))+'</span></div>';
 const hit=(a,b)=>a.start<b.start+b.duration&&a.start+a.duration>b.start;
 for(const e of ev){if(!inS(e.scope)){h+='<div class="bl busy'+(e.of>1?' lane':'')+'" style="'+pos(e.start,e.duration)+laneS(e)+'"><span class="tm">Busy, '+range(e.start,e.duration)+'</span></div>';continue}
  h+='<div class="bl ev'+(e.duration<60?' sm':'')+(list.some(b=>hit(b,e))?' under':'')+(e.of>1?' lane':'')+'" role="button" tabindex="0" data-a="event" data-v="'+esc(e.id)+'" aria-label="'+esc('Calendar: '+e.title+', '+range(e.start,e.duration))+'" style="'+pos(e.start,e.duration)+laneS(e)+'"><b>'+esc(e.title)+'</b><span class="tm">'+range(e.start,e.duration)+'</span></div>'}
 for(const b of list){if(!inS(bScope(b))){h+='<div class="bl busy" style="'+pos(b.start,b.duration)+'"><span class="tm">Busy, '+range(b.start,b.duration)+'</span></div>';continue}
  const dn=bDone(b);h+='<div class="bl'+(b.duration<60?' sm':'')+(dn?' done':'')+(ev.some(e=>hit(b,e))?' over':'')+(drag?.id===b.id&&drag.live?' moving':'')+'" data-bl="'+b.id+'" '+(past()?'':'data-drag="plan" ')+'tabindex="0" role="button" aria-label="'+esc(bTitle(b)+', '+range(b.start,b.duration))+'" style="'+pos(b.start,b.duration)+'">'+(past()?'':ck(b,dn))+'<b>'+esc(bTitle(b))+'</b>'+(bScope(b)==='work'&&ui.scope!=='work'?'<em class="wk">W</em>':'')+'<span class="tm">'+range(b.start,b.duration)+'</span>'+(past()?'':'<i class="hnd" data-size="'+b.id+'"></i>')+'</div>'}
 if(slot?.d===day)h+=slotHTML(slot.m,60,st);if(comp?.k==='plan'&&comp.d===day&&wide())h+='<div class="cpw" style="--o:'+(comp.m-st)/60+'">'+compForm()+'</div>';
 if(day===TODAY){const m=nowM();if(m>st)h+='<div class="now" style="--o:'+(m-st)/60+'"></div>'}
 return '<div class="tl'+(drag?.live&&(drag.kind==='plan'||drag.kind==='size'||slot)?' active':'')+'" data-d="'+day+'" data-st="'+st+'" style="--hp:'+HP()+';--hours:'+hrs+'">'+h+'</div>'}
const slotHTML=(m,n,st)=>'<div class="slot" style="--o:'+(m-st)/60+';--l:'+n/60+'">'+clock(m)+'</div>';
/* The timeline is one long wheel of days. wl and wh say how far it reaches, in days from today, and it grows as you scroll. */
const dayName=(d,l)=>fmtD(d,l?{weekday:'long',month:'long',day:'numeric'}:{weekday:'long',month:'short',day:'numeric'});
const daySec=d=>on(d,()=>{const ad=dayEvents(d).filter(e=>e.allDay&&inS(e.scope));return '<section class="dsec" data-day="'+d+'"><h3>'+dayName(d,wide())+'</h3>'+(ad.length?'<div class="allday">'+ad.map(e=>B('event',esc(e.title),{v:e.id,c:'adc'})).join('')+'</div>':'')+planHTML()+'</section>'});
const reach=(a,b)=>Array.from({length:b-a+1},(_,i)=>addD(TODAY,a+i));
const compForm=()=>addrow(comp.k,comp.k==='task'?'New to-do':'What’s at '+clock(comp.m)+'?',comp.k==='task'?'':comp.d+'|'+comp.m);
function groups(list){const g=[['Late',[]],['Today',[]],['Next 7 days',[]],['Later',[]],['No date',[]]],n=addD(TODAY,7);for(const t of list)g[!t.date?4:t.date<TODAY?0:t.date===TODAY?1:t.date<=n?2:3][1].push(t);g.forEach(x=>x[1].sort((a,b)=>((a.date||'')+(a.time||'99')).localeCompare((b.date||'')+(b.time||'99'))));return g}
const gh=(n,c)=>'<div class="gh '+(n==='Late'?'late':'')+'">'+n+' <small>'+c+'</small></div>';
function today(){
 const P=planned(),L=D.tasks.filter(t=>!t.done&&inS(tScope(t))&&!P.has(t.id)),g=groups(L),two=[g[0],g[1],['Everything else',[...g[2][1],...g[3][1],...g[4][1]]]].filter(x=>x[1].length),w=wide(),bare=two.length===1&&two[0][0]==='Everything else';
 return '<div class="panes hh" style="--split:'+ui.splitH+'"><section class="pane a" aria-label="To-dos"><div class="phead"><h2>To-dos</h2><span class="m">'+(L.length||'')+'</span></div><div class="scroll" id="tray">'+two.map(([n,r])=>(bare?'':gh(n,r.length))+r.map(t=>taskRow(t,{src:w,plan:w,drag:1})).join('')).join('')+'<button class="ha" data-a="compose">'+(w?'Double-click to add':'Hold to add')+'</button></div>'+(w&&comp?.k==='task'?compForm():'')+'</section>'+(w?gut('splitH'):'')
 +'<section class="pane b" aria-label="Your day"><div class="phead">'+B('now','<h2>'+dayName(day,w)+'</h2><span class="nowp"'+(day===TODAY?' hidden':'')+'>Now</span>',{c:'dh',x:' title="Jump to now"'})+'<span class="sp"></span>'+(w?B('clearplan',ic('broom'),{c:'ib',l:'Clear this day’s plan'}):'')+'</div>'+(calNote()?'<div class="allday">'+calNote()+'</div>':'')+'<div class="scroll" id="plan">'+reach(wl,wh).map(daySec).join('')+'</div></section></div>'+(!w&&comp?compForm():'')}
/* ---------- moving along the wheel ---------- */
const secs=()=>$$('#plan>.dsec'),tlOf=d=>$('#plan .tl[data-d="'+d+'"]');
function syncHead(){const p=$('#plan');if(!p||!p.clientHeight)return;const d=secs().find(e=>e.offsetTop+e.offsetHeight>p.scrollTop+40)?.dataset.day;if(!d||d===$('.dh').dataset.d)return;$('.dh').dataset.d=d;$('.dh h2').textContent=dayName(d,wide());$('.nowp').hidden=d===TODAY}
function rolled(){const p=$('#plan');if(!p)return;rollAt=Date.now();syncHead();const d=$('.dh').dataset.d;if(d&&d!==day){day=d;clearTimeout(rollT);rollT=setTimeout(loadNear,250)}
 if(p.scrollTop+p.clientHeight>p.scrollHeight-700){const a=wh+1;wh+=4;p.insertAdjacentHTML('beforeend',reach(a,wh).map(daySec).join(''))}
 if(p.scrollTop<300&&!drag&&!comp&&wl>-60){const b=wl-1,h=p.scrollHeight,y=p.scrollTop;wl-=4;p.insertAdjacentHTML('afterbegin',reach(wl,b).map(daySec).join(''));p.scrollTop=y+p.scrollHeight-h}}
let rollAt=0,rollT;document.addEventListener('scroll',e=>{if(e.target.id==='plan')rolled()},true);
/* Where the wheel stands, as a day and a minute, so a redraw can put it back even if a day above got taller. */
function mark(){const p=$('#plan');if(!p)return;const e=secs().find(e=>e.offsetTop+e.offsetHeight>p.scrollTop),t=e&&$('.tl',e);return t&&{d:e.dataset.day,m:+t.dataset.st+(p.scrollTop-t.offsetTop)/HP()*60}}
const yOf=(d,m)=>{const t=tlOf(d);return t?t.offsetTop+(m-+t.dataset.st)/60*HP():0};
function toNow(smooth){const p=$('#plan');if(!p)return;const n=nowM(),run=[...plan(TODAY),...evs(TODAY)].filter(b=>b.start<=n&&b.start+b.duration>n&&n-b.start<=120).map(b=>b.start);p.scrollTo({top:yOf(TODAY,Math.floor(Math.min(n,...run)/60)*60)-12,behavior:smooth&&Math.abs(yOf(TODAY,n)-p.scrollTop)<4000&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'})}
/* ---------- add right where you press ---------- */
function compose(c){comp=c;toastS=null;render();const i=compIn();i?.focus({preventScroll:true});paintSlot()}
const compIn=()=>comp&&$('.main [data-form="'+comp.k+'"][data-v="'+(comp.k==='task'?'':comp.d+'|'+comp.m)+'"] input');
function shutComp(){if(!comp)return;comp=null;$$('.slot').forEach(e=>e.remove());render()}
/* Shows the time it will land on while you type. */
function paintSlot(){$$('.slot').forEach(e=>e.remove());const i=compIn();if(!i)return;const x=i.value.trim()?land(i.value,comp)[0]:comp.k==='plan'?{d:comp.d,start:comp.m,duration:60}:null;if(!x||x.start==null)return;const t=tlOf(x.d),p=$('#plan');if(!t)return;if(!(wide()&&comp.k==='plan'&&x.d===comp.d&&x.start===comp.m))t.insertAdjacentHTML('beforeend',slotHTML(x.start,x.duration,+t.dataset.st));const y=yOf(x.d,x.start);if(y<p.scrollTop+6||y+HP()>p.scrollTop+p.clientHeight)p.scrollTop=y-p.clientHeight/3}
document.addEventListener('focusout',e=>{const f=comp&&e.target.closest?.('.main .addrow');if(!f||e.target!==compIn())return;const c=comp;setTimeout(()=>{if(comp!==c||mic||document.activeElement?.closest?.('.addrow')===compIn()?.form)return;const v=compIn()?.value;if(v?.trim()&&!sheet){send(c.k,v,compIn().form.dataset.v)}if(comp===c)shutComp()},180)});
/* Hold on a phone, double-click with a mouse. An iPhone only opens its keyboard from the moment you let go, so that's when the box appears. */
let press=null;
function spot(t,y){if(ui.view==='today'&&!open){const tl=t.closest('.tl');if(tl&&!t.closest('.bl,form')){if(past(tl.dataset.d))return null;const m=clamp(Math.floor((+tl.dataset.st+(y-tl.getBoundingClientRect().top)/HP()*60)/30)*30,0,1410);return {k:'plan',d:tl.dataset.d,m}}
  if(t.closest('.pane.a')&&!t.closest('.task,form,.gut'))return {k:'task'};return null}
 if(open){if(t.closest('.pane.b,.stpage .todos')&&!t.closest('.task,form,button'))return {k:'box'};if(t.closest('.tail')||t.closest('.flow,.stpage,.pane.a .scroll')&&!t.closest('.blk,.nbar,.todos,button,input')||t.matches('textarea[data-t]')&&!t.value.trim())return {k:'note'}}
 return null}
function openSpot(c){if(c.k==='box')$('.main [data-form="task"] input')?.focus();else if(c.k==='note'){const e=document.activeElement;if(!(e?.dataset?.t&&/(^|\n)$/.test(e.value.slice(0,e.selectionStart))&&e.selectionStart===e.value.length))tail();typeIn('/todo ')}else compose(c)}
function typeIn(x){const e=document.activeElement,f=e?.dataset?.t&&findB(e.dataset.t);if(!f)return;const p=e.selectionStart;e.value=e.value.slice(0,p)+x+e.value.slice(e.selectionEnd);f.b.text=e.value;fit1(e);e.setSelectionRange(p+x.length,p+x.length);saveSoon()}
const letGo=()=>{if(!press)return;clearTimeout(press.t);if(press.c)$$('.slot').forEach(e=>e.remove());$('.held')?.classList.remove('held');press=null};
document.addEventListener('pointerdown',e=>{letGo();if(e.button||e.pointerType==='mouse'||drag||sheet||view||rev||comp)return;const c=spot(e.target,e.clientY);if(!c)return;press={x:e.clientX,y:e.clientY};press.t=setTimeout(()=>{press.c=c;navigator.vibrate?.(8);if(c.k==='plan'){const t=tlOf(c.d);t.insertAdjacentHTML('beforeend',slotHTML(c.m,60,+t.dataset.st))}else e.target.closest('.pane,.flow,.todos,.stpage')?.classList.add('held')},420)});
document.addEventListener('pointermove',e=>{if(press&&!press.c&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)letGo()});
document.addEventListener('pointercancel',letGo);
document.addEventListener('touchend',e=>{if(!press)return;const c=press.c;letGo();if(c){e.preventDefault();sw=null;lastEnd=Date.now();openSpot(c)}},{passive:false});
document.addEventListener('contextmenu',e=>{if(press)e.preventDefault()});
/* ---------- board ---------- */
const blocks=s=>s.rows.flatMap(r=>r.blocks);
const cols=()=>{const w=($('.content')?.clientWidth||innerWidth)-(wide()?48:28);return wide()?clamp(Math.floor((w+14)/244),2,6):2};
const UNIT=()=>wide()?112:104,GAP=()=>wide()?14:11;
function card(s){
 const m=x=>!q||x.toLowerCase().includes(q.toLowerCase()),nameHit=q&&m(s.name);
 const ts=kind==='all'||kind==='todos'?tasksOf(s.id).filter(t=>(q?1:!t.done)&&(nameHit||m(t.text))):[],bl=blocks(s);
 const tx=kind==='all'||kind==='notes'?bl.filter(b=>b.type==='text'&&b.text.trim()&&(nameHit||m(b.text))):[];
 const tb=kind==='all'||kind==='notes'?bl.filter(b=>b.type==='table'&&(nameHit||m(b.cells.flat().join(' ')))):[],fl=kind==='all'||kind==='files'?bl.filter(b=>b.type==='file'&&(nameHit||m(b.name))):[];
 const ps=kind==='all'||kind==='photos'?bl.filter(b=>b.type==='photos').flatMap(b=>b.photos).filter(p=>nameHit||m(p.name)):[];
 if((q||kind!=='all')&&!ts.length&&!tx.length&&!tb.length&&!fl.length&&!ps.length&&!nameHit&&!(q&&cardsOf(s)?.some(c=>m(c.es+' '+c.en))))return '';
 const dk=(kind==='all'&&(!q||nameHit)||q&&(cardsOf(s)||[]).some(c=>m(c.es+' '+c.en)))&&cardsOf(s);
 const w=Math.min(s.w,cols()),h=s.h,max=clamp(w*(wide()?3:2)+(w>1?0:0),2,6),show=h<2?[]:ps.slice(0,ps.length>max?max-1:max),more=ps.length-show.length;
 return '<article class="card'+(h>=3&&w>1?' big':'')+(!ts.length&&!tx.length&&!tb.length&&!fl.length?' only':'')+'" data-card="'+s.id+'" data-drag="card" style="'+tagS(s)+';--w:'+w+';--h:'+h+'"><div class="chead"><button class="sname" data-a="open" data-v="'+s.id+'">'+esc(s.name)+'</button><span class="cnt">'+(cardsOf(s)?dueC(s).length?dueC(s).length+' due':'':openN(s.id)?openN(s.id)+' open':'')+'</span>'+B('smenu',ic('dots'),{v:s.id,c:'ib cm',l:s.name+' options'})+'</div>'+(ts.length||tx.length||tb.length||fl.length||!show.length?'<div class="cbody">'+(dk?[...cardsOf(s)].reverse().filter(c=>nameHit||!q||m(c.es+' '+c.en)).slice(0,6).map(c=>'<div class="cl fcl"><span lang="es">'+esc(c.es)+'</span></div>').join('')+(cardsOf(s).length?'':'<div class="cl note"><span>'+esc(esNote()||'No cards in the Sheet yet.')+'</span></div>'):'')+ts.map(t=>'<div class="cl">'+ck(t,t.done)+'<span>'+esc(t.text)+'</span></div>').join('')+tx.map(b=>'<div class="cl note'+(b.h?' sec':'')+'"><span>'+esc(b.text)+'</span></div>').join('')+tb.map(b=>'<table class="mini"><tbody>'+b.cells.slice(0,4).map(r=>'<tr>'+r.slice(0,3).map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+(b.sum?'<tr class="mt">'+totals(b).split('</td>').slice(0,3).join('</td>')+'</tr>':'')+'</tbody></table>').join('')+fl.map(b=>'<div class="cl fil">'+ic('file')+'<span>'+esc(b.name)+'</span></div>').join('')+(!dk&&!ts.length&&!tx.length&&!tb.length&&!fl.length&&h>1?'<div class="cl note">Nothing here yet</div>':'')+'</div>':'')+(show.length?'<div class="cpics">'+show.map(p=>pic(p)).join('')+(more?B('photo','<img alt="" src="'+src(ps[show.length])+'"><span class="more">+'+more+'</span>',{v:ps[show.length].id,c:'ph',l:more+' more photos'}):'')+'</div>':'')+(dk&&h>1?'<div class="cr">'+(h>2?B('logtime','<span>'+weekLine()+'</span>'+ic('plus'),{c:'hrs',l:'Log Spanish time. '+weekLine()}):'')+revBtn(s)+'</div>':'')+'<i class="rz" data-rz="'+s.id+'" title="Drag to resize"></i></article>'}
const pic=(p,x='')=>B('photo','<img alt="" draggable="false" src="'+src(p)+'">'+x,{v:p.id,c:'ph',l:p.name||'Photo'});
function board(){
 const list=kind==='todos',cs=list?'':vis().map(card).join(''),what=list?'Search to-dos':'Search stickies';
 return '<div class="filters"><label class="search">'+ic('search')+'<input class="bare" id="q" type="search" placeholder="'+what+'" value="'+esc(q)+'" aria-label="'+what+'"></label><div class="chips" role="group" aria-label="Show on stickies">'+[['all','Everything'],['todos','To-dos'],['notes','Notes'],['photos','Photos'],['files','Files']].map(([k,n])=>B('kind',n,{v:k,c:'chip'+(kind===k?' on':''),x:' aria-pressed="'+(kind===k)+'"'})).join('')+'</div></div>'+(list?todos():'<div class="board" style="--cols:'+cols()+';--unit:'+UNIT()+'px"><div class="cells"></div>'+cs+(q||kind!=='all'?(cs?'':'<p class="empty">Nothing matches.</p>'):(wide()?'':B('newsticky',ic('plus')+'New sticky',{c:'newcard'})))+'</div>')}
/* ---------- every to-do in one list: the To-dos filter on Stickies ---------- */
function todos(){
 const all=D.tasks.filter(t=>inS(tScope(t))&&(!q||(t.text+' '+stk(t.s)?.name).toLowerCase().includes(q.toLowerCase()))),g=groups(all.filter(t=>!t.done)),dn=all.filter(t=>t.done),gs=[...g,['Done',dn]];
 const show=due==='All'?g:gs.filter(x=>x[0]===due);
 const chips=gs.some(x=>x[1].length)?'<div class="chips due">'+[['All',all.length-dn.length],...gs.map(x=>[x[0],x[1].length])].filter(x=>x[1]||x[0]==='All').map(([n,c])=>B('due',n+' <small>'+c+'</small>',{v:n,c:'chip'+(due===n?' on':'')+(n==='Late'?' late':'')})).join('')+'</div>':'';
 return '<div class="todolist"><div class="taskadd">'+addrow('task','Call the dentist Friday at 9')+'</div>'+chips+'<div class="stack">'+show.filter(x=>x[1].length).map(([n,r])=>gh(n,r.length)+'<div class="sheetcard">'+(n==='Done'?r.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,200):r).map(t=>taskRow(t,{src:1})).join('')+'</div>').join('')+'</div>'+(show.some(x=>x[1].length)?'':'<p class="empty">Nothing here.</p>')+'</div>'}
/* ---------- one sticky ---------- */
const grip=(l)=>'<button class="grip" data-grip data-drag="block" aria-label="'+l+'" title="Drag to move. Click for options.">'+ic('grip')+'</button>';
const kb=n=>n<1024?n+' B':n<1048576?Math.round(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';
/* Totals: a column adds up when every filled cell under the header is a number. "$1,200.50", "(40)" and "-3" all count. */
const numOf=c=>{const s=c.trim().replace(/[\s,]/g,''),m=s.match(/^(\()?([-+]?)([$€£]?)([-+]?)(\d*\.?\d+|\d+\.)(\)?)$/);return m&&!!m[1]===!!m[6]?{n:+m[5]*(m[1]||m[2]==='-'||m[4]==='-'?-1:1),c:m[3],p:(m[5].split('.')[1]||'').length}:null};
function sumsOf(b){const rows=b.cells.slice(b.head?1:0);return b.cells[0].map((_,x)=>{const f=rows.map(r=>r[x]).filter(c=>c.trim());if(!f.length)return '';const v=f.map(numOf);if(v.some(x=>!x))return '';const t=v.reduce((a,x)=>a+x.n,0),p=Math.min(6,Math.max(...v.map(x=>x.p))),c=v.find(x=>x.c)?.c||'';return (Math.round(t*10**p)<0?'-':'')+c+Math.abs(t).toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})})}
const totals=b=>{const s=sumsOf(b);return s.map((t,i)=>'<td>'+(t||(i===s.findIndex(x=>!x)?'Total':''))+'</td>').join('')};
const canSum=b=>b.sum===undefined&&sumsOf(b).some((t,x)=>t&&b.cells.slice(b.head?1:0).filter(r=>r[x].trim()).length>1);
function tableHTML(b){const n=b.cells[0].length;return '<div class="blk tb" data-b="'+b.id+'">'+grip('Move this table')+'<div class="tw"><table'+(b.head?' class="hd"':'')+' style="min-width:'+n*76+'px"><tbody>'+b.cells.map((row,y)=>'<tr>'+row.map((c,x)=>'<td><textarea rows="1" class="bare" data-c="'+b.id+'|'+y+'|'+x+'" aria-label="Row '+(y+1)+', column '+(x+1)+'">'+esc(c)+'</textarea></td>').join('')+'</tr>').join('')+'</tbody>'+(b.sum?'<tfoot><tr>'+totals(b)+'</tr></tfoot>':'')+'</table></div>'+(canSum(b)?B('sumrow','Add it up',{v:b.id,c:'sumb'}):'')+B('addrow',ic('plus'),{v:b.id,c:'tadd r',l:'Add a row'})+B('addcol',ic('plus'),{v:b.id,c:'tadd c',l:'Add a column'})+'</div>'}
function fileHTML(b){const s=findB(b.id).s;return '<div class="blk fl" data-b="'+b.id+'">'+grip('Move this file')+'<div class="file">'+B('openfile',ic('file')+'<span class="fn"><b>'+esc(b.name)+'</b><small>'+kb(b.size)+'</small></span>',{v:b.id,c:'fo'})+B('ftag',ic('tag')+'<span>'+esc(tagOf(b,s))+'</span>',{v:b.id,c:'ftag',l:'Project tag: '+tagOf(b,s)})+'</div></div>'}
function blockHTML(b){
 if(b.type==='deck')return deckHTML(b,findB(b.id).s);if(b.type==='table')return tableHTML(b);if(b.type==='file')return fileHTML(b);
 if(b.type==='text')return '<div class="blk text'+(b.h?' sec':'')+'" data-b="'+b.id+'">'+grip('Move this text')+'<textarea rows="1" data-t="'+b.id+'" aria-label="'+(b.h?'Header':'Note')+'" placeholder="'+(b.h?'Header':'Write something')+'">'+esc(b.text)+'</textarea></div>';
 if(b.type==='link'){const s=stk(b.to);return '<div class="blk lk" data-b="'+b.id+'">'+grip('Move this link')+(s?B('open','<span><span class="sname">'+esc(s.name)+'</span><small>'+(s.id==='espanol'?weekLine():openN(s.id)+' open')+'</small></span>'+ic('right'),{v:s.id,c:'link',x:' style="'+tagS(s)+'"'}):'<p class="empty">That sticky was deleted.</p>')+'</div>'}
 const n=b.photos.length;return '<div class="blk pics" data-b="'+b.id+'">'+grip(n>1?'Move this set of '+n+' photos':'Move this photo')+'<div class="set" style="--pc:'+Math.ceil(Math.sqrt(n))+'">'+b.photos.map(p=>'<div class="ph" role="button" tabindex="0" data-a="photo" data-v="'+p.id+'" data-p="'+p.id+'" data-drag="photo" aria-label="'+esc(p.name||'Photo')+'" style="--ar:'+p.ar+'"><img alt="" draggable="false" src="'+src(p)+'">'+(n>1?'<span class="pg" title="Drag just this photo">'+ic('grip')+'</span>':'')+'</div>').join('')+'</div></div>'}
const RK=()=>wide()?1:.66;const splitOf=r=>r.split||r.blocks.map(()=>100/r.blocks.length);
function rowHTML(r){const m=r.blocks.length>1,sp=splitOf(r),hasP=r.blocks.some(b=>b.type==='photos');let acc=0;
 return '<div class="row'+(m?' multi':'')+'" data-r="'+r.id+'" style="--rh:'+(m&&!hasP?40:Math.round(r.rh*RK()))+';grid-template-columns:'+(m?sp.map(x=>'minmax(0,'+x+'fr)').join(' '):'minmax(0,1fr)')+'">'+r.blocks.map(blockHTML).join('')+(m?sp.slice(0,-1).map((x,i)=>{acc+=x;return '<i class="csz" data-csz="'+r.id+'|'+i+'" style="left:calc('+acc+'% + '+((acc/100-.5)*0)+'px)" title="Drag to change widths"></i>'}).join(''):'')+(hasP?'<i class="vsz" data-vsz="'+r.id+'" title="Drag to change height"></i>':'')+'</div>'}
const nbar=()=>'<div class="nbar" role="toolbar" aria-label="Add to this note">'+B('header',ic('head')+'Header',{l:'Make this line a header'})+B('addtable',ic('table')+'Table',{l:'Add a table'})+B('addphoto',ic('clip')+'Attach',{l:'Attach photos or files'})+B('addlink',ic('link')+'Link',{l:'Link another sticky'})+(MIC&&wide()?B('dictate',ic('mic')+'<span>'+(mic?.key?'Stop':'Speak')+'</span>',{c:'dict'+(mic?.key?' on':''),l:'Speak to write in this note'}):'')+'</div>';
const flow=s=>'<div class="flow" data-flow="'+s.id+'">'+s.rows.map(rowHTML).join('')+'<button class="tail'+(s.rows.length?'':' show')+'" data-a="tail"><span>'+(s.rows.length?'Keep writing':'Start writing. Drop photos or files anywhere.')+'</span></button></div>';
function stickyTasks(s){const t=tasksOf(s.id);return [...t.filter(x=>!x.done),...t.filter(x=>x.done)].map(x=>taskRow(x)).join('')}
function page(s){
 if(!wide())return '<div class="stpage" style="'+tagS(s)+'">'+nbar()+'<section class="todos" aria-label="To-dos">'+stickyTasks(s)+addrow('task','Add a to-do',s.id)+'</section>'+flow(s)+'</div>';
 return '<div class="panes" style="--split:'+ui.splitS+';'+tagS(s)+'"><section class="pane a" aria-label="Notes">'+nbar()+'<div class="scroll" style="padding-top:8px">'+flow(s)+'</div></section>'+gut('splitS')+'<section class="pane b wash" aria-label="To-dos"><div class="phead"><h2>To-dos</h2><span class="m">'+openN(s.id)+' open</span></div><div class="scroll"><div class="stack">'+(stickyTasks(s)||'<p class="empty" style="padding-left:10px">No to-dos yet.</p>')+'</div></div>'+addrow('task','Add a to-do',s.id)+'</section></div>'}
const cwBtns=t=>COLORS.map(([k,n])=>B('color2','<i></i><i></i><i></i>'+(t?'<span>'+n+'</span>':''),{v:k,c:'cwb cw-'+k+(ui.color===k?' on':''),l:n+' colors'})).join('');
/* ---------- shell ---------- */
const OFF=()=>Cloud.link()?'':'<i class="offd" title="Google isn’t connected"></i>';
const NAV=[['stickies','Stickies'],['today','Today']],MNAV=NAV;
/* Redraw around the box you're typing in. Replacing that box would close a phone's keyboard and open it again. */
function draw(html){const box=$('#root'),a=document.activeElement,sel=!a||!box.contains(a)?'':a.dataset.t?'[data-t="'+a.dataset.t+'"]':a.dataset.c?'[data-c="'+a.dataset.c+'"]':a.id==='q'?'#q':a.closest('.main .addrow')&&a.matches('input')?'[data-form="'+a.form.dataset.form+'"][data-v="'+a.form.dataset.v+'"] input':'';
 const n=document.createElement('div');n.innerHTML=html;const b=sel&&$('.main '+sel,n),up=(e,top)=>{const l=[];for(;e!==top;e=e.parentElement)l.unshift(e);return l},A1=b?up(a,box):[],B1=b?up(b,n):[];
 if(!b||$('.app').dataset.k!==$('.app',n).dataset.k||A1.length!==B1.length||A1.some((e,i)=>e.tagName!==B1[i].tagName)){box.innerHTML=html;return}
 const y=a.getBoundingClientRect().top,v=b.value;
 A1.forEach((e,i)=>{const w=B1[i],p=e.parentNode;[...p.childNodes].forEach(c=>{if(c!==e)c.remove()});let past=false;[...w.parentNode.childNodes].forEach(c=>{if(c===w)past=true;else if(past)p.append(c);else p.insertBefore(c,e)});
  [...e.attributes].forEach(t=>{if(!w.hasAttribute(t.name))e.removeAttribute(t.name)});[...w.attributes].forEach(t=>{if(e.getAttribute(t.name)!==t.value)e.setAttribute(t.name,t.value)})});
 if(a.value!==v)a.value=v;
 const sc=a.closest('.content');if(a.form&&sc)sc.scrollTop+=a.getBoundingClientRect().top-y;return true}
function render(){if(comp&&(ui.view!=='today'||open))comp=null;const at=mark();
 const sc=$$('.scroll,.content').map(e=>e.scrollTop),same=app()?.dataset.k===ui.view+open,act=document.activeElement?.dataset?.t,cell=document.activeElement?.dataset?.c,pos=document.activeElement?.selectionStart;
 const w=wide(),s=open&&stk(open);if(open&&!s)open=null;
 const body=s?page(s):ui.view==='today'?today():board(),fixed=ui.view==='today'&&!s||s&&w;
 const nameI='<input class="title" id="sname" value="'+(s?esc(s.name):'')+'" aria-label="Sticky name" maxlength="30">';
 const head=w?'<header class="top"><div class="l">'+(s?B('back',ic('left'),{c:'ib raised',l:'Back to stickies'})+nameI:ui.view==='today'?'':'<div style="min-width:0"><h1>Stickies</h1></div>')+'</div>'+toggle()+'<div class="r">'+(s?B('smenu',ic('dots'),{v:s.id,c:'ib raised',l:'Sticky options'}):ui.view==='stickies'?B('newsticky',ic('plus')+'<span class="lbl">New sticky</span>',{c:'pill',l:'New sticky'}):'')+'</div></header>'
 :s?'<header class="top st">'+B('back',ic('left'),{c:'ib raised',l:'Back to stickies'})+nameI+B('smenu',ic('dots'),{v:s.id,c:'ib',l:'Sticky options'})+'</header>':'<header class="top">'+LOGO+'<div class="mid">'+toggle()+'</div>'+B('settings',ic('gear')+OFF(),{c:'ib',l:Cloud.link()?'Settings':'Settings. Google isn’t connected'})+'</header>';
 const side=w?'<aside class="sidebar"><div class="brand">'+LOGO+'</div>'+NAV.map(([k,l])=>B('nav',ic(k)+'<span class="t">'+l+'</span>',{v:k,c:'navb'+(ui.view===k&&!s?' on':''),x:tip(k[0].toUpperCase())})).join('')+'<div class="sideh">My stickies'+B('newsticky',ic('plus'),{c:'ib',l:'New sticky'})+'</div><div class="sidelist">'+vis().map(x=>'<button class="navb'+(open===x.id?' cur':'')+'" data-a="open" data-v="'+x.id+'" data-side="'+x.id+'" style="'+tagS(x)+'"><i class="dot"></i><span class="t">'+esc(x.name)+'</span><span class="n">'+(openN(x.id)||'')+'</span></button>').join('')+'</div>'+'<div class="cws" role="group" aria-label="Colors">'+cwBtns()+'</div>'+B('settings',ic('gear')+'<span class="t">Settings</span>'+OFF(),{c:'navb'})+'</aside>':'';
 const foot=w?'':s?'':'<nav class="tabs">'+MNAV.map(([k,l])=>B('nav',ic(k)+l,{v:k,c:ui.view===k?'on':''})).join('')+'</nav>';
 if(document.querySelector('meta[name=theme-color]'))setTimeout(()=>{const a=app();if(a)$('meta[name=theme-color]').content=getComputedStyle(a).getPropertyValue(wide()?'--side':'--bg').trim()});
 document.documentElement.style.colorScheme=ui.dark?'dark':'light';const kept=draw('<div class="app'+(ui.dark?' dark':'')+' cw-'+ui.color+'" data-k="'+ui.view+open+'" style="--fs:'+ui.fs+'">'+side+'<main class="main">'+head+notice()+'<div class="content'+(fixed?' fixed':'')+'">'+body+'</div>'+foot+'</main></div>');
 document.body.style.background=getComputedStyle(app()).backgroundColor;
 fit();if(same)$$('.scroll,.content').forEach((e,i)=>{if(!kept||!e.contains(document.activeElement))e.scrollTop=sc[i]||0});else if(ui.view==='today'&&!s)toNow();if(same&&at&&$('#plan'))$('#plan').scrollTop=yOf(at.d,at.m);if(ui.view==='today'&&!s)syncHead();
 if(ui.view==='stickies'&&!s){const b=$('.board');if(b&&b.style.getPropertyValue('--cols')!=cols()){b.style.setProperty('--cols',cols())}}
 if(act&&same){const e=$('[data-t="'+act+'"]');if(e){e.focus({preventScroll:true});e.setSelectionRange(pos,pos)}}
 if(cell&&same)$('[data-c="'+cell+'"]')?.focus({preventScroll:true});
 if(mic?.key&&!$(mic.key))mic.stop();if(sheet)drawSheet();if(view)drawView();if(rev)drawRev();drawToast();
}
const fit1=e=>{e.style.height='auto';e.style.height=e.scrollHeight+'px'};
const fit=()=>$$('textarea[data-t],textarea[data-c]').forEach(fit1);
/* ---------- reading what you typed or said: dates, times and repeats come from parse.js ---------- */
const people=()=>(Store.settings.people||'').split(',');
function interpret(raw,s,now=new Date()){
 let t=raw.trim(),to=s||'';
 if(!s)for(const x of [...D.stickies].sort((a,b)=>b.name.length-a.name.length)){const m=t.match(new RegExp('^(.*\\S)\\s+(?:in|on|for|to|under|#)\\s*(?:the |my )?'+x.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?: sticky| list)?[.!]?$','is'));if(m){to=x.id;t=m[1].replace(/^(?:add|put)\s+/i,'');break}}
 const items=parse(t,{now,folders:D.stickies.map(x=>x.name),people:people()}).items;for(const i of items){if(i.folder)to||=D.stickies.find(x=>x.name===i.folder)?.id||''}
 return {items,s:to}}
/* One to-do, whatever the words look like. Used inside a sticky, where a dinner is a to-do and not a calendar event. */
function parseTask(raw,s){const r=interpret(raw,s),x=r.items[0];if(r.items.length!==1||!x||!['todo','event'].includes(x.type))return {text:raw.trim(),date:'',time:'',repeat:'',s:r.s};return {text:x.title,date:x.due||x.date||'',time:x.time||x.start||'',repeat:x.repeat&&x.repeat!=='none'?x.repeat:'',s:r.s}}
function dest(s){return s||(stk('inbox')&&inS(stk('inbox').scope)?'inbox':vis()[0]?.id||D.stickies[0]?.id)}
/* The next date a repeating to-do falls due: after both its own date and today. */
function nextDate(t){const want=t.monthDay||+t.date.slice(8);let d=t.date;do{if(t.repeat==='weekly')d=addD(d,7);else if(t.repeat==='monthly'){const [y,m]=d.split('-').map(Number),last=new Date(y,m+1,0).getDate();d=iso(new Date(y,m,Math.min(want,last)))}else{d=addD(d,1);if(t.repeat==='weekdays')while([0,6].includes(new Date(d+'T12:00').getDay()))d=addD(d,1)}}while(d<=TODAY);return d}
const newTask=o=>({id:uid('t'),s:dest(''),text:'',date:'',time:'',repeat:'',details:'',done:false,doneAt:null,createdAt:Date.now(),monthDay:null,source:null,...o});
function addTask(raw,s){if(!raw.trim())return;
 const r=s?{s,items:[{type:'todo',...(x=>({title:x.text,due:x.date,time:x.time,repeat:x.repeat}))(parseTask(raw,s))}]}:interpret(raw,''),ev=[],put=[];
 const show=r.items.find(i=>i.type==='show');if(show){A.nav(show.view==='todo'?'todos':show.view==='notes'?'stickies':'today');return}
 for(const x of r.items){if(x.type==='event'&&Cloud.link())ev.push(x);else put.push(x)}
 if(put.length){let last;mutate(()=>{for(const x of put){
  if(x.type==='note'){const name=x.list&&x.title.replace(/ list$/i,'');let st=name?D.stickies.find(k=>[x.title,name].some(n=>n.toLowerCase()===k.name.toLowerCase())):stk(dest(r.s));if(!st){st=blank(name);D.stickies.push(st)}last=st;
   if(x.list)x.list.forEach(t=>D.tasks.push(newTask({text:t,s:st.id})));else st.rows.push(R([T([x.title,x.body].filter(Boolean).join('\n'))]));continue}
  const t=newTask({text:x.title,date:x.due||x.date||'',time:x.time||x.start||'',repeat:x.repeat&&x.repeat!=='none'?x.repeat:'',s:dest(r.s)});last=stk(t.s);D.tasks.push(t);if(t.time&&!t.repeat&&t.date>=TODAY)putOn(t.date,{t:t.id,title:t.text},hm(t.time));last.said=t.date?', '+when(t):''}},'');
  const said=last?.said||'';delete last?.said;toast(put.length>1?put.length+' things added':(put[0].type==='note'&&!put[0].list?'Note added to ':'Added to ')+last.name+said,true)}
 pend=ev;nextEvent();return true}
const blank=(name,scope)=>({id:uid('s'),name:name.slice(0,30),color:D.stickies.length%6,w:1,h:2,rows:[],scope:scope||(ui.scope==='work'?'work':'personal'),project:'',createdAt:Date.now()});
/* An event goes to Google Calendar, so it is shown first and saved only when you say so. */
function nextEvent(){const x=pend.shift();if(!x)return;draft={title:x.title,date:x.date,start:x.start||'',end:x.end||'',cal:x.joint&&Store.settings.joint||'',noJoint:x.joint&&!Store.settings.joint};show('newevent')}
/* A time at the start ("0600 run", "6 run", "6:30-8 gym") or the end ("run at 6", "run 1400", "run 6am"). 0600 and 1400 mean just what they say; a bare 1 to 4 means the afternoon. */
const CK='(?:([01]\\d|2[0-3])([0-5]\\d)(?: ?(?:h|hrs|hours))?|(\\d{1,2})(?::([0-5]\\d))?\\s?(am|pm|a|p)?)',TO='(?:\\s?(?:-|–|to|until)\\s?'+CK+')?';
const clockOf=(m,i)=>{if(m[i])return {t:+m[i]*60+ +m[i+1],sure:true};if(!m[i+2])return null;let h=+m[i+2];const p=m[i+4]?.[0].toLowerCase();if(h>23)return null;if(p){if(!h||h>12)return null;h=h%12+(p==='p'?12:0)}return {t:h*60+ +(m[i+3]||0),sure:!!p||h>12||m[i+2][0]==='0',p}};
function readTime(t){const head=t.match(new RegExp('^(?:at |from )?'+CK+TO+'(?=\\s|$)','i')),tail=!head&&(t.match(new RegExp('\\s(?:at|from|@) ?'+CK+TO+'$','i'))||t.match(new RegExp('\\s(?=\\d{4}(?:\\D|$)|\\d{1,2}:|\\d{1,2}\\s?[ap]m?\\b|\\d{1,2}(?::\\d\\d)?\\s?[-–])'+CK+TO+'$','i'))),m=head||tail;if(!m)return null;
 const a=clockOf(m,1),b=m[6]||m[8]?clockOf(m,6):null;if(!a||(m[6]||m[8])&&!b)return null;let s=a.t,e=b?.t;
 if(b){if(!a.sure&&b.p==='p'&&s<720&&s+720<e)s+=720;else if(!a.sure&&!b.sure&&s>=60&&s<300)s+=720;while(e<=s)e+=720;if(e>1440)return null}else if(!a.sure&&s>=60&&s<300)s+=720;
 return {start:s,end:e,rest:head?t.slice(m[0].length):t.slice(0,m.index)}}
function parsePlan(raw){
 let t=raw.trim(),start=null,d=60,m;if(!t)return;
 if(m=t.match(/\s(?:for )?(\d+(?:\.\d+)?)\s?(m|min|mins|minutes|h|hr|hrs|hour|hours)$/i)){d=clamp(Math.round(m[1]*(m[2][0].toLowerCase()==='h'?60:1)/15)*15,15,480);t=t.slice(0,m.index)}
 const at=readTime(t);if(at){start=at.start;if(at.end!=null)d=clamp(Math.round((at.end-start)/15)*15,15,480);t=at.rest}
 const l=plan();if(start==null){const n=new Date();start=l.length?Math.max(...l.map(b=>b.start+b.duration)):day===TODAY?(n.getHours()+1)*60:480}
 return {id:uid('k'),title:t.trim(),timed:!!at,start:Math.round(start/15)*15,duration:d,done:false,scope:ui.scope==='work'?'work':'personal'}}
/* ---------- several at once: "/t 0600 work, 0700 ball" or "/todo finish notes #w, call bob" ---------- */
const CMD=/^\s*\/(todo|to-do|today|t)(?:\s+|$)/i,WHO=/(^|\s)#(w|work|p|personal)(?=\s|$)/ig,DAYW=/^(?:and |on )?(?:(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?s?)$/i;
const SURE=/^(?:at |from )?(?:(?:[01]\d|2[0-3])[0-5]\d(?=\s|$|-|–)|\d{1,2}:\d\d|\d{1,2}\s?[ap]m?\b)|\s(?:at|from|@)\s?\d|\s\d{1,2}(?::\d\d)?\s?[ap]m$|\s(?!20[2-4]\d$)(?:[01]\d|2[0-3])[0-5]\d$/i;
const EACH=[[/(?:^|\s)(?:every ?day|daily)(?=\s|$)/i,[0,1,2,3,4,5,6]],[/(?:^|\s)(?:every |on )?(?:weekdays?|m ?[-–] ?f|mon(?:day)? ?(?:-|–|to) ?fri(?:day)?)(?: only)?(?=\s|$)/i,[1,2,3,4,5]],[/(?:^|\s)(?:every |on )?weekends?(?: only)?(?=\s|$)/i,[0,6]]];
const DATEY=/\b(?:today|tonight|tomorrow|next|mon|tue|tues|wed|thu|thurs|fri|sat|sun)(?:day|sday|nesday|rsday|urday)?\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d|\b\d{1,2}\/\d/i;
const asList=x=>!CMD.test(x)&&interpret(x,'').items.some(i=>i.type==='note'&&i.list);
const isQuick=x=>CMD.test(x)||x.search(WHO)>=0||/,\s*\S/.test(x)&&!asList(x)||SURE.test(x)&&/(?:^|\s)(?:[01]\d|2[0-3])[0-5]\d(?=\s|$|-|–)/.test(x);
/* Each piece between commas, read but not saved. c says where it was typed: {k:'task'|'plan', d, m, s}. */
function pieces(v,c){const m=v.match(CMD),k=m?(/^to-?do$/i.test(m[1])?'task':'plan'):c.k,all=[];if(m)v=v.slice(m[0].length);v.split(/[,\n]+/).forEach(x=>{x=x.trim();if(!x)return;if(all.length&&DAYW.test(x))all[all.length-1]+=' and '+x;else all.push(x)});
 return all.map((x,i)=>{let scope='',days=null,date='',repeat='',s=c.s||'';x=x.replace(WHO,(_,a,w)=>{scope=w[0].toLowerCase()==='w'?'work':'personal';return ' '}).replace(/\s+/g,' ').trim();
  const wantT=k==='plan'||SURE.test(x);if(wantT){const l=x.match(/(?:^|\s)(?:on |every )?((?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|sday|nesday|rsday|urday)?s?(?:\s+(?:and|&)\s+(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|sday|nesday|rsday|urday)?s?)+)(?=\s|$)/i);if(l){days=l[1].split(/\s+(?:and|&)\s+/i).map(d=>['sun','mon','tue','wed','thu','fri','sat'].indexOf(d.slice(0,3).toLowerCase()));x=x.replace(l[0],' ').trim()}}
  if(wantT&&!days)for(const [re,l] of EACH)if(re.test(x)){days=l;x=x.replace(re,' ').trim();break}
  const p=wantT?parsePlan(x):null,timed=!!p?.timed;let text=p?p.title:x;if(text&&(k==='task'||DATEY.test(text))){const t=parseTask(text,s);text=t.text;date=t.date;repeat=days?'':t.repeat;s=t.s||s}
  text=text&&text[0].toUpperCase()+text.slice(1);return {k,text,scope,days,date,repeat,s,timed,start:timed?p.start:!m&&i===0&&c.k==='plan'?c.m:null,duration:p?p.duration:60,d:date||(!m&&c.k==='plan'?c.d:TODAY)}}).filter(x=>x.text)
 .map(x=>{if(x.timed&&!x.date&&x.d===TODAY&&x.start+x.duration<=nowM())x.d=addD(TODAY,1);x.on=x.k==='plan'||x.timed;return x})}
/* The same pieces with the time each one will really get. */
function land(v,c){const keep=clone(D.plans);try{return pieces(v,c).map(x=>{if(!x.on)return x;const d=x.days?nextDay(x.days,x):x.d,b=putOn(d,{title:x.text},x.start,x.duration);return {...x,d,start:plan(d).find(y=>y.id===b.id).start}})}finally{D.plans=keep}}
const nextDay=(days,x)=>{for(let i=0;i<8;i++){const d=addD(TODAY,i);if(days.includes(new Date(d+'T12:00').getDay())&&!(i===0&&x.timed&&x.start+x.duration<=nowM()))return d}return TODAY};
function openAt(d,n){const a=[...plan(d),...evs(d).filter(e=>!e.free)];for(let m=d===TODAY?Math.max(540,Math.ceil(nowM()/15)*15):540;m+n<=1440;m+=15)if(!a.some(b=>b.start<m+n&&b.start+b.duration>m))return m;return Math.min(1440-n,Math.max(540,...a.map(b=>b.start+b.duration)))}
/* Puts one thing on a day, pushing what's in the way later. */
function putOn(d,o,m,n=60){const b={id:uid('k'),start:0,duration:n,done:false,scope:'personal',...o};D.plans[d]=on(d,()=>pPut(plan(),b,m??openAt(d,n)));return b}
function quick(v,c){const L=pieces(v,c);if(!L.length)return 0;let out=[],n=0,last;mutate(()=>{for(const x of L){const w=x.scope||(!c.s&&ui.scope==='work'?'work':'');
   if(x.days){const g=uid('g');for(let i=0;i<28;i++){const d=addD(TODAY,i);if(x.days.includes(new Date(d+'T12:00').getDay())&&(i||!x.timed||x.start+x.duration>nowM())){putOn(d,{title:x.text,scope:w||stk(c.s)?.scope||'personal',g},x.start,x.duration);out.push(...spill(d));n++}}last={x,n};continue}
   let t=null;if(x.k==='task'||c.s){const s=dest(x.s);t=newTask({text:x.text,s,date:x.k==='task'&&x.timed?x.d:x.date,time:x.k==='task'&&x.timed?toHM(x.start):'',repeat:x.repeat,...(w&&w!==stk(s)?.scope&&{scope:w})});D.tasks.push(t)}
   if(x.on){const b=putOn(x.d,t?{t:t.id,title:x.text}:{title:x.text,scope:w||'personal'},x.start,x.duration);last={x,b,d:x.d};out.push(...spill(x.d))}else last={x}}},'');
 const say=L.length>1?L.length+' added':last.n?last.x.text+' added to '+last.n+' days, the next 4 weeks':last.b?last.x.text+', '+when({date:last.d,time:toHM(plan(last.d).find(b=>b.id===last.b.id)?.start??last.b.start)}):'Added to your to-dos';
 toast(say+gone(out),true);return L.length}
/* What no longer fits before midnight goes back to the to-do list. */
function spill(d){const a=plan(d),x=a.filter(b=>b.start+b.duration>1440);if(x.length){D.plans[d]=a.filter(b=>!x.includes(b));x.forEach(backTo)}return x.map(bTitle)}
function backTo(b){const t=b.t&&tsk(b.t);if(t){if(t.time&&!t.repeat){t.date='';t.time=''}}else if(!b.done){const s=dest('');D.tasks.push(newTask({text:b.title,s,...(b.scope!==stk(s)?.scope&&{scope:b.scope})}))}}
const gone=l=>l.length?'. No room for '+l.join(', ')+', so '+(l.length>1?'they’re':'it’s')+' back in your to-dos':'';
function unplan(id){const d=dayOf(id),b=plan(d).find(b=>b.id===id);mutate(()=>{D.plans[d]=plan(d).filter(x=>x!==b);backTo(b)},bTitle(b)+' is back in your to-dos')}
/* ---------- plan maths ---------- */
const skip=(s,d)=>{for(let i=0;i<60;i++){const e=evs().find(e=>!e.free&&s<e.start+e.duration&&s+d>e.start);if(!e)break;s=e.start+e.duration}return s};
const cas=(a,i)=>{for(i++;i<a.length;i++)a[i].start=skip(Math.max(a[i].start,a[i-1].start+a[i-1].duration),a[i].duration);return a};
const srt=a=>clone(a).sort((x,y)=>x.start-y.start);
function pSize(base,id,d){const a=srt(base),i=a.findIndex(b=>b.id===id);const b=a[i],wall=Math.min(1440,b.start+720,...evs().filter(e=>!e.free&&e.start>b.start).map(e=>e.start));b.duration=clamp(Math.round(d/15)*15,15,Math.max(15,Math.floor((wall-b.start)/15)*15));return cas(a,i)}
function pPut(base,b,m){const a=srt(base).filter(x=>x.id!==b.id);m=clamp(Math.round(m/15)*15,0,1425);let i=a.findIndex(x=>m<x.start+x.duration/2);if(i<0)i=a.length;b={...b,start:skip(Math.max(m,i?a[i-1].start+a[i-1].duration:0),b.duration)};a.splice(i,0,b);return cas(a,i)}
/* A to-do with its own time keeps that time, and its alert, in step with the plan. */
function setPlans(o,msg){let out=[];if(mutate(()=>{for(const d in o){D.plans[d]=o[d];out.push(...spill(d));for(const b of D.plans[d]){const t=b.t&&tsk(b.t);if(t?.time&&!t.repeat&&!t.done){t.date=d;t.time=toHM(b.start)}}}},''))if(msg||out.length)toast(msg+gone(out),true)}
const setPlan=(a,msg,d=day)=>setPlans({[d]:a},msg);
/* ---------- sheets ---------- */
const act=(a,i,t,v,c='')=>B(a,ic(i)+t,{v,c:'act '+c});
const opt=(cur,list=D.stickies)=>list.map(s=>'<option value="'+s.id+'" '+(s.id===cur?'selected':'')+'>'+esc(s.name)+'</option>').join('');
function show(k,v,x={}){sheet={k,v,...x};drawSheet()}
function hide(){sheet=draft=null;$('.shade')?.remove()}
function drawSheet(){
 $('.shade')?.remove();const {k,v}=sheet;let t='',h='';
 if(k==='task'){const x=draft||tsk(v);if(!x)return hide();t=draft?'New to-do':'To-do';h='<label for="f1">What</label><textarea class="fld" id="f1" rows="2">'+esc(x.text)+'</textarea><div class="two"><div><label for="f2">Date</label><input class="fld" type="date" id="f2" value="'+x.date+'"></div><div><label for="f3">Time</label><input class="fld" type="time" id="f3" value="'+x.time+'"></div></div><div class="seg" style="margin-top:10px">'+[['Today',TODAY],['Tomorrow',addD(TODAY,1)],['Next week',addD(TODAY,7)],['No date','']].map(([n,d])=>B('setdate',n,{v:d,c:x.date===d?'on':''})).join('')+'</div><div class="two"><div><label for="f4">Sticky</label><select class="fld" id="f4">'+opt(x.s)+'</select></div><div><label for="f5">Repeat</label><select class="fld" id="f5">'+Object.entries(REPEAT).map(([a,b])=>'<option value="'+a+'"'+(a===(x.repeat||'')?' selected':'')+'>'+b+'</option>').join('')+'</select></div></div><label>Belongs to</label><div class="seg" id="tsc">'+[['Personal','personal'],['Work','work']].map(([n,z])=>B('tscope',n,{v:z,c:tScope(x)===z?'on':''})).join('')+'</div><label for="f6">Details</label><textarea class="fld" id="f6" rows="2">'+esc(x.details)+'</textarea>'+(/^https:/.test(x.source?.url)?'<p class="note"><a href="'+esc(x.source.url)+'" target="_blank" rel="noopener">Open the email</a></p>':'')+(Cloud.link()?'<p class="note">With a time, Google Calendar also alerts you.</p>':'')+'<div class="foot">'+(draft?B('hide','Cancel',{c:'pill'}):B('deltask','Delete',{v,c:'pill'}))+B('savetask','Save',{v,c:'pill pri'})+'</div>'}
 if(k==='plan'){const b=plan(dayOf(v)).find(b=>b.id===v);if(!b)return hide();t=bTitle(b);h='<label for="f1">Starts</label><input class="fld" type="time" step="900" id="f1" value="'+toHM(b.start)+'"><label>Length</label><div class="seg">'+[30,60,120,180].map(n=>B('plen',dur(n),{v:n,c:b.duration===n?'on':''})).join('')+'</div>'+(b.g?act('pdelall','trash','Delete it from every day ahead',v,'red'):'')+(b.t?'':act('pdel','trash','Delete',v,'red'))+'<div class="foot">'+B('prem','Back to to-dos',{v,c:'pill'})+B('psave','Done',{v,c:'pill pri'})+'</div>'}
 if(k==='event'){const e=reach(wl,wh).flatMap(dayEvents).find(e=>e.id===v);if(!e)return hide();t=e.title;h='<p>'+(e.allDay?'All day':range(e.start,e.duration))+'</p><p style="color:var(--muted)">'+esc(e.cal)+'. Calendar events stay put, and your plan moves around them.</p>'+(e.url?'<div class="foot"><span></span><a class="pill" href="'+esc(e.url)+'" target="_blank" rel="noopener">Open in Google Calendar</a></div>':'')}
 if(k==='newevent'){if(!draft)return hide();const e=draft;t='New calendar event';h='<label for="f1">Event</label><input class="fld" id="f1" value="'+esc(e.title)+'"><label for="f2">Date</label><input class="fld" type="date" id="f2" value="'+esc(e.date)+'"><div class="two"><div><label for="f3">Starts</label><input class="fld" type="time" id="f3" value="'+esc(e.start)+'"></div><div><label for="f4">Ends</label><input class="fld" type="time" id="f4" value="'+esc(e.end)+'"></div></div><label for="f5">Calendar</label><select class="fld" id="f5">'+Cal.list.filter(c=>c.canWrite).map(c=>'<option value="'+(c.primary?'':esc(c.id))+'"'+((c.primary?'':c.id)===e.cal?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select>'+(e.noJoint?'<p class="note">No joint calendar is set, so this goes on the one above. You can choose one in Settings.</p>':'')+'<p class="note" id="everr" role="alert"></p><div class="foot">'+B('eventtodo','Make it a to-do',{c:'pill'})+B('saveevent','Save event',{c:'pill pri'})+'</div>'}
 if(k==='quick'){t='New to-do';h='<div style="margin:0 -12px">'+addrow('task','Call the dentist Friday at 9')+'</div><p class="note">Add a day, a time or a sticky, such as “rice in Groceries”.'+(Cloud.link()?' “Dinner with Dana Friday at 7” makes a calendar event, which you check first.':'')+'</p>'+(Cloud.link()?'<div class="act2">'+act('mail','mail','Make one from an email','')+'</div>':'')}
 if(k==='clear'){const n=plan().length;t='Clear this plan?';h='<p>'+(n===1?'The 1 item':'All '+n+' items')+' on '+(day===TODAY?'today':fmtD(day,{weekday:'long'}))+'’s plan will come off. To-dos stay on their stickies, and calendar events don’t change.</p><div class="foot">'+B('hide','Keep it',{c:'pill'})+B('doclear','Clear plan',{c:'pill pri'})+'</div>'}
 if(k==='mail'){t='Make a to-do from an email';h='<form class="addrow" data-form="mail" style="margin:4px 0 10px">'+ic('search')+'<input class="bare" type="search" name="x" value="'+esc(mail.q)+'" placeholder="Search Gmail" aria-label="Search Gmail"><button class="go">Search</button></form>'+(mail.msg?'<p class="note">'+esc(mail.msg)+'</p>':mail.list.map((m,i)=>B('pickmail','<span class="ml"><b>'+esc(m.subject)+'</b><small>'+esc(m.from)+'</small></span>',{v:i,c:'act'})).join('')||'<p class="note">No email matches.</p>')}
 if(k==='file'){const f=findB(v);if(!f)return hide();const b=f.b;t=b.name;h='<p style="color:var(--muted)">'+kb(b.size)+', tagged '+esc(tagOf(b,f.s))+'</p>'+(sheet.text!=null?'<pre class="ftext">'+esc(sheet.text)+'</pre>':sheet.err?'<p class="note">'+esc(sheet.err)+'</p>':'')+(Files.url(v)?'<div class="foot"><a class="pill" href="'+Files.url(v)+'" target="_blank" rel="noopener">Open</a><a class="pill pri" href="'+Files.url(v)+'" download="'+esc(b.name)+'">Download</a></div>':sheet.err?'':'<p class="note">Getting the file…</p>')}
 if(k==='sticky'){const s=stk(v);t=s.name;h='<label>Color</label><div class="sw">'+[0,1,2,3,4,5].map(i=>B('color','',{v:i,c:s.color===i?'on':'',l:'Color '+(i+1),x:' style="--tag:var(--c'+i+')"'})).join('')+'</div><label>Size on the board</label><div class="seg">'+[['Small',1,1],['Medium',1,2],['Tall',1,3],['Wide',2,2],['Large',2,3]].map(([n,w,x])=>B('ssize',n,{v:w+'|'+x,c:s.w===w&&s.h===x?'on':''})).join('')+'</div><label>Belongs to</label><div class="seg">'+[['Personal','personal'],['Work','work']].map(([n,x])=>B('sscope',n,{v:x,c:s.scope===x?'on':''})).join('')+'</div><label for="sproj">Project tag for files dropped here</label><input class="fld" id="sproj" maxlength="40" value="'+esc(s.project||'')+'" placeholder="'+esc(s.name)+'"><div style="margin-top:12px">'+(D.stickies.length>1?act('delsticky','trash','Delete sticky',v,'red'):'')+'</div>'}
 if(k==='new'){t='New sticky';h='<label for="f1">Title</label><input class="fld" id="f1" autocomplete="off" maxlength="30" placeholder="Garden"><label>Belongs to</label><div class="seg" id="nsc">'+[['Personal','personal'],['Work','work']].map(([n,x])=>B('nscope',n,{v:x,c:(ui.scope==='work'?'work':'personal')===x?'on':''})).join('')+'</div><div class="foot"><span></span>'+B('mksticky','Create',{c:'pill pri'})+'</div>'}
 if(k==='block'){const f=findB(v);if(!f)return hide();const b=f.b,n=b.photos?.length;t=b.type==='deck'?'Flashcards':b.type==='text'?b.h?'Header':'Text':b.type==='table'?'Table':b.type==='file'?b.name:b.type==='link'?'Link':n>1?n+' photos':'Photo';h=(b.type==='text'?act('headblock','head',b.h?'Make it plain text':'Make it a header',v)+act('mktasks','todos','Turn lines into to-dos',v):'')+(b.type==='table'?act('sumrow','table',b.sum?'Hide the totals':'Add up the columns',v)+act('addrow','plus','Add a row',v)+act('addcol','plus','Add a column',v)+act('headrow','table',b.head?'Make the first row plain':'Make the first row a header',v)+(b.cells.length>1?act('delrow','x',cellAt(b)?'Delete row '+(cellAt(b)[0]+1):'Delete the last row',v):'')+(b.cells[0].length>1?act('delcol','x',cellAt(b)?'Delete column '+(cellAt(b)[1]+1):'Delete the last column',v):''):'')+(b.type==='file'?act('ftag','tag','Change project tag',v):'')+(b.type==='photos'?act('morephotos','photo','Add photos to this set',v):'')+(n>1?act('splitset','split','Split into single photos',v):'')+(f.ri>0?act('beside','split','Place beside the item above',v):'')+(f.r.blocks.length>1?act('ownrow','text','Give it its own line',v):'')+(b.type==='deck'?act('review','right','Start a review',f.s.id):act('moveb','move','Move to another sticky',v)+act('delb','trash','Delete',v,'red'))}
 if(k==='movep'||k==='moveb'){const f=k==='movep'?findP(v):findB(v);t='Move to';h=D.stickies.filter(s=>s!==f.s).map(s=>B('doMove','<i class="dot" style="'+tagS(s)+'"></i>'+esc(s.name),{v:s.id,c:'act'})).join('')}
 if(k==='log'){t='Log Spanish time';h='<label for="f1">Minutes</label><input class="fld" id="f1" type="number" inputmode="numeric" min="1" max="1440" placeholder="45"><div class="seg" style="margin-top:8px">'+[15,30,60,120].map(n=>B('lmin',mins(n),{v:n})).join('')+'</div><label>What kind</label><div class="seg" id="lk">'+KINDS.map(([n])=>B('lpick',n,{v:n,c:n===(ui.lastKind||'Study')?'on':''})).join('')+'</div><label>Which day</label><div class="seg" id="ld">'+[['Today',TODAY],['Yesterday',addD(TODAY,-1)]].map(([n,d],i)=>B('lday',n,{v:d,c:i?'':'on'})).join('')+'</div><input class="fld" type="date" id="f2" aria-label="Date" max="'+TODAY+'" value="'+TODAY+'" style="margin-top:8px"><p class="note">TV counts half, so 2 hours of TV is 1 hour of study.</p><div class="foot"><span></span>'+B('savelog','Save',{c:'pill pri'})+'</div>'}
 if(k==='table'){t='New table';h='<p class="tsz" id="tsz">Pick a size</p><div class="pickg" id="pickg">'+Array.from({length:60},(_,i)=>'<button data-a="mktable" data-v="'+(i%6+1)+'|'+(Math.floor(i/6)+1)+'" data-pick aria-label="'+(i%6+1)+' columns, '+(Math.floor(i/6)+1)+' rows"></button>').join('')+'</div><label>Common sizes</label><div class="seg">'+[[2,3],[2,5],[2,10],[3,5]].map(([c,w])=>B('mktable',c+' × '+w,{v:c+'|'+w,l:c+' columns, '+w+' rows'})).join('')+'</div><p class="note">Columns × rows. In a note, typing /2x10 and Enter works too.</p>'}
 if(k==='ftag'){const f=findB(v);if(!f)return hide();const def=f.s.project||f.s.name;t=f.b.name;h='<label for="f1">Project tag for this file</label><input class="fld" id="f1" maxlength="40" value="'+esc(f.b.tag)+'" placeholder="'+esc(def)+'"><p class="note">Leave it empty to use this sticky\'s tag, '+esc(def)+'.</p><div class="foot"><span></span>'+B('savetag','Save',{v,c:'pill pri'})+'</div>'}
 if(k==='link'){t='Link a sticky';h='<p style="color:var(--muted)">Puts a doorway to another sticky inside this one.</p>'+D.stickies.filter(s=>s.id!==open).map(s=>B('doLink','<i class="dot" style="'+tagS(s)+'"></i>'+esc(s.name),{v:s.id,c:'act'})).join('')}
 if(k==='keys'){t='Keyboard shortcuts';h='<div class="keys">'+KEYS.map(([k,n])=>'<div class="fr"><span>'+n+'</span><kbd>'+k+'</kbd></div>').join('')+'</div><p class="note">These work only when you’re not typing in a box, so they never get in the way of a word.</p>'}
 if(k==='settings'){t='Settings';h=settingsHTML()}
 app().insertAdjacentHTML('beforeend','<div class="shade"><section class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(t)+'"><header><h2>'+esc(t)+'</h2>'+B('hide',ic('x'),{c:'ib',l:'Close'})+'</header>'+h+'</section></div>');
 if(k==='quick'||k==='mail'&&wide())$('.sheet .bare')?.focus();else if((wide()||k==='new')&&k!=='settings')$('.sheet .fld')?.focus();else $('.sheet').setAttribute('tabindex','-1'),$('.sheet').focus();
}
/* ---------- viewer ---------- */
function viewSet(){const f=findP(view.id);return f?{f,all:blocks(f.s).filter(b=>b.type==='photos').flatMap(b=>b.photos)}:null}
function drawView(){$('.viewer')?.remove();const v=viewSet();if(!v){view=null;return}const i=v.all.findIndex(p=>p.id===view.id),p=v.all[i],n=v.all.length;
 app().insertAdjacentHTML('beforeend','<div class="viewer" role="dialog" aria-modal="true" aria-label="Photo"><div class="vt">'+B('vclose',ic('x'),{c:'ib',l:'Close'})+'<div><b>'+esc(p.name||'Photo')+'</b><small>'+esc(v.f.s.name)+', '+(i+1)+' of '+n+'</small></div>'+B('vmove',ic('move'),{c:'ib',l:'Move to another sticky'})+B('vdel',ic('trash'),{c:'ib',l:'Delete photo'})+'</div><div class="stage"><img alt="'+esc(p.name)+'" draggable="false" src="'+src(p)+'">'+(i>0?B('vgo',ic('left'),{v:-1,c:'ib pv',l:'Previous'}):'')+(i<n-1?B('vgo',ic('right'),{v:1,c:'ib nx',l:'Next'}):'')+'</div>'+(n>1?'<div class="strip">'+v.all.map(x=>B('vpick','<img alt="" src="'+src(x)+'">',{v:x.id,c:'ph'+(x.id===p.id?' on':''),l:x.name})).join('')+'</div>':'<div class="strip"></div>')+'</div>');$('.viewer .on')?.scrollIntoView({block:'nearest',inline:'center'});
}
function vgo(d){const v=viewSet();if(!v)return;const i=v.all.findIndex(p=>p.id===view.id)+d;if(v.all[i]){view={id:v.all[i].id};drawView()}}
/* ---------- flashcards: five passes retire a card; each wait counts from the day it was passed ---------- */
const ROUND=10; /* cards in one review */
let rev=null;
const dueC=s=>(cardsOf(s)||[]).filter(c=>c.passes<5&&c.due<=TODAY);
const boxes=c=>'<span class="bx" role="img" aria-label="'+c.passes+' of 5 passes">'+[0,1,2,3,4].map(i=>'<i class="'+(i<c.passes?'on':'')+'"></i>').join('')+'</span>';
const back=c=>{if(c.passes>=5)return 'Learned';const n=Math.round((new Date(c.due+'T12:00')-new Date(TODAY+'T12:00'))/864e5);return n<=0?'Due today':n===1?'Back tomorrow':'Back in '+n+' days'};
const cardRow=c=>'<div class="fr"><span><b lang="es">'+esc(c.es)+'</b><small>'+esc(c.en)+'</small></span><span class="fw">'+boxes(c)+'<small>'+back(c)+'</small></span></div>';
const revBtn=s=>{const n=dueC(s).length;return cardsOf(s).length?B('review',n?'Review '+Math.min(n,ROUND):'Practice',{v:s.id,c:'pill pri'}):''};
const esNote=()=>{const c=ES.state();return !Cloud.link()?'Connect Google in Settings to see your Spanish cards.':c==='bad_action'||Cloud.old()?'Update your Google script to see your Spanish cards. The steps are in Settings.':c==='google'?'Google couldn’t open the Spanish Sheet.':c&&!ES.cards()?'Your Google script didn’t answer. This tries again on its own.':ES.cards()?'':'Loading your cards…'};
const nextDue=s=>{const d=cardsOf(s).filter(c=>c.passes<5).map(c=>c.due).sort()[0];return d?', next '+fmtD(d,{weekday:'short',month:'short',day:'numeric'}):''};
function deckHTML(b,s){const L=[...cardsOf(s)||[]].reverse(),n=dueC(s).length;return '<div class="blk dk" data-b="'+b.id+'">'+grip('Move the flashcards')+timeHTML()+'<div class="deck"><div class="dh"><span><b>Flashcards</b><small>'+(L.length?n?n+' due today':'All caught up'+nextDue(s):esc(esNote()||'No cards in the Sheet yet.'))+'</small></span>'+(L.length?revBtn(s):'')+'</div>'+L.map(cardRow).join('')+'</div></div>'}
/* ---------- Spanish time: hours a week against a goal. TV counts half. ---------- */
const KINDS=[['Study',1],['Flashcards',1],['TV',.5]],GOAL=10,credit=l=>l.m*(KINDS.find(k=>k[0]===l.k)?.[1]??1)/60,hrs=n=>String(Math.round(n*10)/10),mins=m=>m<60?m+' min':Math.floor(m/60)+' hr'+(m%60?' '+m%60+' min':'');
const logsIn=w=>(D.logs||[]).filter(l=>l.d>=w&&l.d<addD(w,7)),weekH=w=>logsIn(w).reduce((a,l)=>a+credit(l),0);
const weekLine=()=>hrs(weekH(week(TODAY)))+' of '+GOAL+' hours this week';
function timeHTML(){const w=week(TODAY),n=weekH(w),L=[...logsIn(w)].reverse(),first=(D.logs||[])[0]?.d,past=[];for(let x=addD(w,-7);first&&x>=week(first)&&past.length<13;x=addD(x,-7))past.push([x,weekH(x)]);const hit=past.filter(p=>p[1]>=GOAL).length;
 return '<div class="deck time"><div class="dh"><span><b>Spanish time</b><small>'+weekLine()+'</small></span>'+B('logtime','Log time',{c:'pill pri'})+'</div><div class="rp" role="img" aria-label="'+weekLine()+'"><i style="width:'+Math.min(100,n/GOAL*100)+'%"></i></div>'+graphHTML()+
 L.map(l=>'<div class="fr"><span><b>'+esc(l.k)+', '+mins(l.m)+'</b><small>'+(l.d===TODAY?'Today':l.d===addD(TODAY,-1)?'Yesterday':fmtD(l.d,{weekday:'long'}))+(credit(l)*60<l.m?', counts as '+mins(Math.round(credit(l)*60)):'')+'</small></span>'+B('dellog',ic('x'),{v:l.id,c:'ib',l:'Delete this entry'})+'</div>').join('')+
 (past.length?'<details class="fr wk"><summary><b>Past weeks</b><small>'+hit+' of '+past.length+' reached '+GOAL+' hours, '+hrs(past.reduce((a,p)=>a+p[1],0)/past.length)+' on average</small></summary>'+past.map(([x,h])=>'<div class="fr wk"><span>Week of '+fmtD(x,{month:'short',day:'numeric'})+'</span><b>'+hrs(h)+' hr'+(h>=GOAL?' '+ic('check'):'')+'</b></div>').join('')+'</details>':'')+'</div>'}
/* One bar a week against the goal. Point at, tap or tab to a bar to read it. */
const weekSay=x=>{const d=new Set(logsIn(x).map(l=>l.d)).size,h=weekH(x);return (x===week(TODAY)?'This week':'Week of '+fmtD(x,{month:'short',day:'numeric'}))+': '+(d?hrs(h)+' hr over '+d+(d===1?' day':' days'):'nothing logged')};
function graphHTML(){const w=week(TODAY),first=(D.logs||[])[0]?.d,age=first?Math.round((new Date(w+'T12:00')-new Date(week(first)+'T12:00'))/6048e5):0,n=age>7?12:8,W=Array.from({length:n},(_,i)=>addD(w,-7*(n-1-i))),H=W.map(weekH),top=Math.max(GOAL*1.2,...H.map(h=>h*1.05));
 return '<div class="wg"><p class="wsay" role="status">'+(first?weekSay(w):'Log time and each week fills in here.')+'</p><div class="wks" style="--goal:'+GOAL/top*100+'%"><span class="wgoal">'+GOAL+' hr goal</span>'+W.map((x,i)=>'<button data-a="wk" data-v="'+x+'" aria-label="'+weekSay(x)+'"><i style="height:'+H[i]/top*100+'%"></i></button>').join('')+'</div><div class="wx" aria-hidden="true">'+W.map((x,i)=>'<span>'+((n-1-i)%2?'':fmtD(x,{month:'short',day:'numeric'}))+'</span>').join('')+'</div></div>'}
const sayWeek=e=>{const b=e.target.closest?.('.wks button'),p=b&&$('.wsay',b.closest('.wg'));if(p)p.textContent=weekSay(b.dataset.v)};
document.addEventListener('pointerover',sayWeek);document.addEventListener('focusin',sayWeek);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function startRev(id){const s=stk(id),d=dueC(s),all=!d.length,L=mix(all?cardsOf(s):d).slice(0,ROUND);if(!L.length)return;rev={s:id,all,q:L.map(c=>c.id),n:L.length,done:0,missed:[],flip:false};drawRev()}
function drawRev(){$('.rev')?.remove();if(!rev)return;const s=stk(rev.s),c=cardsOf(s)?.find(c=>c.id===rev.q[0]);if(!s){rev=null;return}
 const top='<div class="rt">'+B('rclose',ic('x'),{c:'ib raised',l:'Close review'})+'<div class="rp"><i style="width:'+rev.done/rev.n*100+'%"></i></div><span>'+rev.done+' of '+rev.n+'</span></div><p class="rnote" role="status">'+esc(rev.note||'')+'</p>';let h;
 if(!c){const m=rev.missed.map(id=>cardsOf(s).find(c=>c.id===id));h='<div class="rsum"><h2>'+(m.length?'Round finished':'Clean round')+'</h2><div class="rn"><span><b>'+rev.n+'</b>reviewed</span><span><b>'+m.length+'</b>missed</span></div>'+(m.length?'<div class="rm">'+m.map(cardRow).join('')+'</div>':'')+(rev.all?'<p>This was practice, so the schedule didn’t change.</p>':m.length?'<p>Missed cards keep their passes and come back tomorrow.</p>':'')+'<div class="ra">'+(!rev.all&&dueC(s).length?B('review','Next '+Math.min(ROUND,dueC(s).length),{v:rev.s,c:'pill'}):'')+B('rclose','Done',{c:'pill pri'})+'</div></div>'}
 else{const es=ui.esFirst,F=es?c.es:c.en,K=es?c.en:c.es,l=x=>x?' lang="es"':' lang="en"';
 h='<button class="fc'+(rev.flip?' flip':'')+'" data-a="rflip" aria-label="'+esc(rev.flip?K+(c.note?'. '+c.note:''):F+'. Tap to flip.')+'"><span class="fi"><span class="ff"><b'+l(es)+'>'+esc(F)+'</b>'+boxes(c)+'</span><span class="ff bk"><b'+l(!es)+'>'+esc(K)+'</b><em'+l(es)+'>'+esc(F)+'</em>'+(c.note?'<small lang="es">'+esc(c.note)+'</small>':'')+'</span></span></button><div class="ra">'+(rev.flip?B('rmiss','Missed',{c:'pill'})+B('rgot','Got it',{c:'pill pri'}):B('rflip','Show answer',{c:'pill'}))+'</div><p class="rk">'+(rev.flip?'1 missed, 2 got it':'Space to flip')+'</p><button class="rl" role="switch" aria-checked="'+es+'" data-a="rlang"><i></i>Spanish first</button>'}
 app().insertAdjacentHTML('beforeend','<div class="rev" role="dialog" aria-modal="true" aria-label="Flashcard review">'+top+h+'</div>')}
function flipC(){rev.flip=!rev.flip;const f=$('.fc');f.classList.toggle('flip',rev.flip);const n=rev;setTimeout(()=>{if(rev===n&&rev.q.length)drawRev()},matchMedia('(prefers-reduced-motion:reduce)').matches?0:330)}
function grade(ok){if(!rev?.flip)return;const c=cardsOf(stk(rev.s)).find(c=>c.id===rev.q[0]);rev.q.shift();rev.flip=false;
 const missed=rev.missed.includes(c.id);
 if(!rev.all)ES.answer(c.es,ok);const now=cardsOf(stk(rev.s)).find(x=>x.id===c.id);
 if(ok){rev.done++;rev.note=rev.all?'':c.es+': '+back(now).toLowerCase()}
 else{if(!missed)rev.missed.push(c.id);rev.q.splice(Math.min(3,rev.q.length),0,c.id);rev.note=c.es+': again in a moment'}
 drawRev()}
/* ---------- tables ---------- */
let lastCell=null;const cellAt=b=>{const [id,y,x]=(lastCell||'').split('|');return id===b.id&&b.cells[y]?.[x]!=null?[+y,+x]:null};
const goCell=(id,y,x)=>{const e=$('[data-c="'+id+'|'+y+'|'+x+'"]');e?.focus();e?.setSelectionRange(e.value.length,e.value.length)};
/* New things go under the line you're on, or at the end. An empty line gives up its place. */
const curRow=()=>document.activeElement?.closest?.('.flow .row')?.dataset.r||null;let putAt=null;
function putRow(s,row,after){const i=s.rows.findIndex(r=>r.id===after),b=s.rows[i]?.blocks;if(b?.length===1&&b[0].type==='text'&&!b[0].text.trim())s.rows.splice(i,1,row);else s.rows.splice(i<0?s.rows.length:i+1,0,row)}
function makeTable(c,w,after){const s=stk(open),b=TB(grid(c,w));mutate(()=>putRow(s,R([b]),after),c+' × '+w+' table added');$('[data-b="'+b.id+'"]')?.scrollIntoView({block:'nearest'});goCell(b.id,0,0)}
document.addEventListener('focusin',e=>{if(e.target.dataset?.c)lastCell=e.target.dataset.c});
document.addEventListener('pointerover',e=>{const p=e.target.closest?.('[data-pick]');if(!p)return;const [c,w]=p.dataset.v.split('|').map(Number);$$('[data-pick]').forEach(b=>{const [x,y]=b.dataset.v.split('|').map(Number);b.classList.toggle('on',x<=c&&y<=w)});$('#tsz').textContent=c+' column'+(c>1?'s':'')+', '+w+' row'+(w>1?'s':'')});
document.addEventListener('paste',e=>{const d=e.target.dataset?.c,t=e.clipboardData?.getData('text/plain')||'';if(!d||!/[\t\n]/.test(t.trim()))return;e.preventDefault();const [id,y0,x0]=d.split('|'),rows=t.replace(/\r/g,'').replace(/\n$/,'').split('\n').map(r=>r.split('\t'));mutate(()=>{const b=findB(id).b,h=Math.min(200,+y0+rows.length),w=Math.min(12,Math.max(b.cells[0].length,+x0+Math.max(...rows.map(r=>r.length))));while(b.cells.length<h)b.cells.push(Array(b.cells[0].length).fill(''));b.cells.forEach(r=>{while(r.length<w)r.push('')});rows.forEach((r,i)=>r.forEach((c,j)=>{if(b.cells[+y0+i]?.[+x0+j]!=null)b.cells[+y0+i][+x0+j]=c}))},'Pasted into the table')},true);
/* ---------- photos in ---------- */
const pick=document.createElement('input');pick.type='file';pick.multiple=true;pick.hidden=true;document.body.append(pick);let pickTo=null;
pick.onchange=()=>{addFiles([...pick.files],pickTo);pick.value=''};
function shrink(f){return new Promise(ok=>{const u=URL.createObjectURL(f),im=new Image;im.onload=()=>{const k=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);const p={id:uid('p'),name:f.name.replace(/\.\w+$/,''),ar:+(im.width/im.height).toFixed(3)};c.toBlob(async b=>{try{await Files.save(p.id,b);Store.fresh.add(p.id);ok(p)}catch{ok('full')}},'image/jpeg',.84)};im.onerror=()=>{URL.revokeObjectURL(u);ok(null)};im.src=u})}
const BIG=20*1048576;
async function addFiles(all,to){if(!all.length)return;const home=open;const big=all.filter(f=>!f.type.startsWith('image/')&&f.size>BIG);all=all.filter(f=>!big.includes(f));if(big.length)toast(big[0].name+' is over 20 MB, which is the most a file can be.');if(!all.length)return;
 const pics=[];for(const f of all)pics.push(f.type.startsWith('image/')?await shrink(f):null);
 if(pics.includes('full')){full();return}
 const ps=pics.filter(Boolean),docs=[];
 try{for(const [i,f] of all.entries())if(!pics[i]){const b=FL(f.name,f.size,f.type);await Files.save(b.id,new Blob([f],{type:f.type}));Store.fresh.add(b.id);docs.push(b)}}catch{full();return}
 navigator.storage?.persist?.().catch(()=>{});
 if(docs.length){const s=(to?.block&&findB(to.block)?.s)||stk(to?.sticky||home)||stk(dest());mutate(()=>{if(ps.length)s.rows.push(R([S(...ps)]));[...docs].reverse().forEach(d=>to?.target?.row?putRow(s,R([d]),to.target.row):s.rows.splice(s.rows.length-(docs.length-1-docs.indexOf(d)),0,R([d])))},(docs.length>1?docs.length+' files':docs[0].name)+' added, tagged '+tagOf(docs[0],s));return}
 mutate(()=>{const f=to?.block&&findB(to.block);if(f)f.b.photos.push(...ps);else{const s=stk(to?.sticky||home)||stk(dest());if(to?.target)place(s,[S(...ps)],to.target);else s.rows.push(R([S(...ps)]))}},ps.length>1?ps.length+' photos added':'Photo added')}
/* ---------- placing blocks: rows snap, neighbours share a height ---------- */
function place(s,bs,t){ // t: {row,at:'before'|'after'} | {beside:blockId,left} | end
 if(t?.beside){const r=s.rows.find(r=>r.blocks.some(b=>b.id===t.beside));if(r){const i=r.blocks.findIndex(b=>b.id===t.beside);r.blocks.splice(t.left?i:i+1,0,...bs);delete r.split;return}}
 let i=s.rows.length;if(t?.row){const k=s.rows.findIndex(r=>r.id===t.row);if(k>=0)i=t.at==='before'?k:k+1}
 s.rows.splice(i,0,R(bs))}
/* ---------- drag engine: mouse, pen and touch all use this ---------- */
let drag=null,hold=null,lastEnd=0,badge=null;
const setBadge=(t,x,y)=>{if(!t){badge?.remove();badge=null;return}if(!badge){badge=document.createElement('div');badge.className='badge'}if(!badge.isConnected)app().append(badge);badge.textContent=t;badge.style.left=clamp(x+16,6,innerWidth-badge.offsetWidth-6)+'px';badge.style.top=clamp(y-34,6,innerHeight-30)+'px'};
function ghost(el){const d0=drag.kind,r=el.getBoundingClientRect(),g=el.cloneNode(true);const k=Math.min(1,(d0==='card'?(wide()?300:180):wide()?210:130)/r.width);g.className+=' ghost';g.removeAttribute('data-b');g.removeAttribute('data-p');g.removeAttribute('data-card');Object.assign(g.style,{width:r.width+'px',height:Math.min(r.height,320)+'px',zoom:1,left:0,top:0,scale:k,transformOrigin:'0 0'});const ta=$('textarea',g);if(ta)ta.value=$('textarea',el).value;app().append(g);drag.g=g;drag.gx=(drag.x0-r.left)*k;drag.gy=clamp((drag.y0-r.top)*k,0,300*k)}
function cells(){const b=$('.board'),c=$('.cells',b);if(!c)return;const n=cols(),g=GAP(),u=UNIT(),w=(b.clientWidth-g*(n-1))/n,rows=Math.max(1,Math.ceil((b.clientHeight+g)/(u+g)));let h='';for(let y=0;y<rows;y++)for(let x=0;x<n;x++)h+='<i style="left:'+x*(w+g)+'px;top:'+y*(u+g)+'px;width:'+w+'px;height:'+u+'px"></i>';c.innerHTML=h;b.classList.add('active')}
/* Try every slot and keep the one that puts the sticky closest to the finger. No flip-flopping between sizes. */
function settle(d,x,y,c){const a=ordered(),i=a.indexOf(d.el),rest=a.filter(e=>e!==d.el),set=l=>l.forEach((e,i)=>e.style.order=i),tries=rest.map((_,k)=>[...rest.slice(0,k),d.el,...rest.slice(k)]).concat([[...rest,d.el]]);if(c&&c!==d.el){const o=a.filter(e=>e!==c),k=o.indexOf(d.el);tries.push([...o.slice(0,k),c,...o.slice(k)],[...o.slice(0,k+1),c,...o.slice(k+1)]);const w=[...a],j=a.indexOf(c);w[i]=c;w[j]=d.el;tries.push(w)}const far=()=>{const r=d.el.getBoundingClientRect();return Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y)};
 $$('.card').forEach(e=>e.getAnimations().forEach(n=>n.playState==='running'&&!n.transitionProperty&&n.finish()));
 let best=null,bd=far()-24;for(const l of tries){set(l);const q=far();if(q<bd-1){bd=q;best=l}}set(a);if(best){flip(()=>set(best));cells()}}
const ordered=()=>$$('.board>.card').sort((a,b)=>(+a.style.order||0)-(+b.style.order||0));
function flip(fn){const a=new Map($$('.card').map(e=>[e.dataset.card,e.getBoundingClientRect()]));fn();$$('.card').forEach(e=>{const o=a.get(e.dataset.card),n=e.getBoundingClientRect();if(o&&(Math.abs(o.left-n.left)>1||Math.abs(o.top-n.top)>1))e.animate([{transform:'translate('+(o.left-n.left)+'px,'+(o.top-n.top)+'px)'},{transform:'none'}],{duration:190,easing:'ease-out'})})}
function begin(e,o){clearTimeout(hold);drag={x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,pid:e.pointerId,touch:e.pointerType!=='mouse',...o}}
document.addEventListener('pointerdown',e=>{
 if(e.button||drag||view||sheet||rev)return;const t=e.target,c=s=>t.closest(s);let el;
 if(el=c('.toggle')){begin(e,{kind:'toggle',el,now:true});return}
 if(el=c('[data-gut]')){e.preventDefault();begin(e,{kind:'gut',el,k:el.dataset.gut,now:true});return}
 if(el=c('[data-rz]')){e.preventDefault();const k=el.closest('.card'),r=k.getBoundingClientRect();begin(e,{kind:'rz',id:el.dataset.rz,el:k,w:r.width,h:r.height,now:true});return}
 if(el=c('[data-csz]')){e.preventDefault();const [r,i]=el.dataset.csz.split('|');begin(e,{kind:'csz',el,r,i:+i,row:el.closest('.row'),now:true});return}
 if(el=c('[data-vsz]')){e.preventDefault();const f=D.stickies.flatMap(s=>s.rows).find(r=>r.id===el.dataset.vsz);begin(e,{kind:'vsz',el,r:f,rh:f.rh,row:el.closest('.row'),now:true});return}
 if(el=c('[data-size]')){e.preventDefault();const pd=dayOf(el.dataset.size),b=plan(pd).find(b=>b.id===el.dataset.size);begin(e,{kind:'size',pd,id:b.id,d:b.duration,st:$('#plan').scrollTop,now:true});return}
 el=c('[data-drag]');if(!el||c('.ck,.cm,input,textarea'))return;
 const k=el.dataset.drag,o={kind:k,el};
 if(k==='block'){o.el=el.closest('.blk');o.id=o.el.dataset.b;o.now=true}
 if(k==='photo'){o.id=el.dataset.p;if(c('.pg'))o.now=true;const f=findP(o.id);if(f.b.photos.length===1){o.kind='block';o.id=f.b.id;o.el=el.closest('.blk')}}
 if(k==='card')o.id=el.dataset.card;if(k==='task')o.id=el.dataset.task;
 if(k==='plan'){o.id=el.dataset.bl;o.pd=dayOf(o.id);o.b=clone(plan(o.pd).find(b=>b.id===o.id));const t=el.closest('.tl');o.off=+t.dataset.st+(e.clientY-t.getBoundingClientRect().top)/HP()*60-o.b.start}
 begin(e,o);if(drag.touch&&!o.now){drag.wait=true;hold=setTimeout(()=>{if(drag?.wait){drag.wait=false;navigator.vibrate?.(8);lift()}},300)}
});
function lift(){const d=drag;d.live=true;document.body.classList.add('dragging');document.activeElement?.blur?.();
 if(d.kind==='toggle')d.el.classList.add('grab');if(d.kind==='gut')d.el.classList.add('on');
 if(d.kind==='block'||d.kind==='photo'){ghost(d.el);d.el.classList.add('lifted');$('.flow')?.classList.add('active')}
 if(d.kind==='card'){ghost(d.el);d.el.classList.add('lifted');cells()}
 if(d.kind==='rz'){d.el.classList.add('sizing');cells()}
 if(d.kind==='task')ghost(d.el);
 if(d.kind==='csz'||d.kind==='vsz'){d.el.classList.add('on');$('.flow')?.classList.add('active')}
 move()}
document.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pid)return;drag.x=e.clientX;drag.y=e.clientY;const far=Math.hypot(drag.x-drag.x0,drag.y-drag.y0);
 if(!drag.live){if(drag.wait){if(far>9){clearTimeout(hold);if(['task','plan'].includes(drag.kind)&&$('.hh')&&Math.abs(drag.x-drag.x0)>Math.abs(drag.y-drag.y0)*1.3){drag.wait=false;lift()}else drag=null}return}if(far<5)return;lift();return}move()});
document.addEventListener('touchmove',e=>{if(drag&&!drag.wait&&e.cancelable)e.preventDefault()},{passive:false});
function move(){const d=drag,{x,y}=d;if(d.g)d.g.style.translate=(x-d.gx)+'px '+(y-d.gy)+'px';
 autoscroll();
 if(d.kind==='toggle'){const r=d.el.getBoundingClientRect(),w=(r.width-8)/3,a=clamp((x-r.left-4)/w-.5,0,2);d.at=Math.round(a);d.el.style.setProperty('--at',a);$$('button',d.el).forEach((b,i)=>b.classList.toggle('on',i===d.at));return}
 if(d.kind==='gut'){const p=d.el.parentElement,r=p.getBoundingClientRect(),v=getComputedStyle(p).flexDirection==='column';let s=v?(y-r.top)/r.height*100:(x-r.left)/r.width*100;const near=[33.3,50,60,66.7].find(n=>Math.abs(n-s)<1.6);if(near)s=near;const min=v?22:Math.max(26,280/r.width*100),max=v?82:100-Math.max(22,230/r.width*100);d.s=clamp(s,min,max);p.style.setProperty('--split',d.s);if(d.k==='splitS')fit();return}
 if(d.kind==='rz'){const g=GAP(),n=cols(),bw=$('.board').clientWidth,cw=(bw-g*(n-1))/n;const w=clamp(Math.round((d.w+x-d.x0+g)/(cw+g)),1,n),h=clamp(Math.round((d.h+y-d.y0+g)/(UNIT()+g)),1,5);if(w!==d.nw||h!==d.nh){d.nw=w;d.nh=h;flip(()=>{d.el.style.setProperty('--w',w);d.el.style.setProperty('--h',h)});cells()}setBadge(w+' wide, '+h+' tall',x,y);return}
 if(d.kind==='csz'){const r=d.row.getBoundingClientRect(),row=D.stickies.flatMap(s=>s.rows).find(r=>r.id===d.r),sp=[...splitOf(row)],before=sp.slice(0,d.i).reduce((a,b)=>a+b,0),pair=sp[d.i]+sp[d.i+1];let a=(x-r.left)/r.width*100-before;const f=[25,33.3,50,66.7,75].map(v=>v*pair/100).find(v=>Math.abs(v-a)<2.6);a=clamp(f??a,pair*.2,pair*.8);sp[d.i]=a;sp[d.i+1]=pair-a;d.sp=sp;d.row.style.gridTemplateColumns=sp.map(v=>'minmax(0,'+v+'fr)').join(' ');d.el.style.left=before+a+'%';fit();setBadge(Math.round(a)+' / '+Math.round(pair-a),x,y);return}
 if(d.kind==='vsz'){let h=clamp(Math.round((d.rh+(y-d.y0)/RK())/10)*10,80,460),m=stk(open).rows.filter(r=>r!==d.r&&r.blocks.some(b=>b.type==='photos')).map(r=>r.rh).find(v=>Math.abs(v-h)<=14);if(m)h=m;d.nh=h;d.row.style.setProperty('--rh',Math.round(h*RK()));setBadge(m?'Same height as the others':h+' px',x,y);return}
 if(d.kind==='size'){const a=planPrev={[d.pd]:on(d.pd,()=>pSize(plan(),d.id,d.d+(y-d.y0+$('#plan').scrollTop-d.st)/HP()*60))},b=a[d.pd].find(b=>b.id===d.id);reTL();setBadge(dur(b.duration)+', ends '+clock(b.start+b.duration),x,y);return}
 if(d.kind==='plan'){const r=$('#plan').getBoundingClientRect(),from=plan(d.pd).filter(b=>b.id!==d.id);d.back=x<r.left-6;$('#tray').classList.toggle('held',d.back);if(d.back){planPrev={[d.pd]:from};reTL();setBadge('Back to your to-dos',x,y);return}
  const t=tlAt(y);if(t&&!past(t.dataset.d)){const to=t.dataset.d,a=on(to,()=>pPut(plan(),d.b,+t.dataset.st+(y-t.getBoundingClientRect().top)/HP()*60-d.off));planPrev={[d.pd]:from,[to]:a};const b=a.find(b=>b.id===d.id);reTL();setBadge((to===TODAY?'':fmtD(to,{weekday:'short'})+', ')+range(b.start,b.duration),x,y)}return}
 const under=document.elementFromPoint(x,y);
 if(d.kind==='task'){const p=$('#plan')?.getBoundingClientRect(),tl=p&&x>p.left&&x<p.right&&y>p.top-10&&y<p.bottom+10&&tlAt(y);let n=null;if(tl&&!past(tl.dataset.d)){const m=clamp(Math.round((+tl.dataset.st+(y-tl.getBoundingClientRect().top)/HP()*60)/15)*15,0,1380),g={id:'ghost',start:m,duration:60};n={d:tl.dataset.d,m:on(tl.dataset.d,()=>pPut(plan(),g,m)).find(b=>b.id==='ghost').start}}if(n?.d!==slot?.d||n?.m!==slot?.m){slot=n;reTL()}sideDrop(under);return}
 if(d.kind==='card'){if(!d.lp||Math.hypot(x-d.lp[0],y-d.lp[1])>8){d.lp=[x,y];settle(d,x,y,under?.closest?.('.card'))}return}
 if(sideDrop(under)){ind(null);d.t=null;setBadge('Move to '+stk(d.side).name,x,y);return}
 d.t=target(x,y);ind(d.t);setBadge(d.t?.say,x,y)}
function sideDrop(u){const s=u?.closest?.('[data-side]');$$('.dropon').forEach(e=>e.classList.remove('dropon'));drag.side=null;if(s&&s.dataset.side!==open&&!(drag.kind==='block'&&findB(drag.id)?.b.type==='deck')){s.classList.add('dropon');drag.side=s.dataset.side;return true}}
/* While a finger is down its element must stay in the page, or the phone drops the drag. So patch in place. */
function reTL(){if(!drag){if(!comp)$$('.tl').forEach(t=>{t.outerHTML=on(t.dataset.d,planHTML)});return}
 for(const t of $$('.tl')){const pd=t.dataset.d;if(!planPrev?.[pd]&&!t.dataset.hot&&slot?.d!==pd)continue;t.dataset.hot=1;
  const n=document.createElement('div');n.innerHTML=on(pd,planHTML);const f=n.firstChild;t.className=f.className;
  $$('.bl',t).forEach(e=>{const w=e.dataset.bl?$('[data-bl="'+e.dataset.bl+'"]',f):e.dataset.v?$('.ev[data-v="'+e.dataset.v+'"]',f):null;if(!w)return;e.className=w.className;e.style.cssText=w.style.cssText;$('.tm',e).textContent=$('.tm',w).textContent});
  let o=$('.slot',t);const sl=$('.slot',f);if(sl){if(!o){o=sl;t.append(o)}else{o.style.cssText=sl.style.cssText;o.textContent=sl.textContent}o.hidden=false}else if(o)o.hidden=true}
 /* A block on its way to another day: the real element never leaves its own day until you let go. */
 if(drag.kind==='plan'){const e=drag.el,at=Object.keys(planPrev||{}).find(d=>planPrev[d].some(b=>b.id===drag.id)),b=at&&planPrev[at].find(b=>b.id===drag.id);e.classList.toggle('leaving',!b);if(b){const t=tlOf(at);e.classList.add('moving');e.style.setProperty('--o',(t.offsetTop-tlOf(drag.pd).offsetTop)/HP()+(b.start-+t.dataset.st)/60)}}}
const tlAt=y=>$$('.tl').map(t=>{const r=t.getBoundingClientRect();return [t,y<r.top?r.top-y:y>r.bottom?y-r.bottom:0]}).sort((a,b)=>a[1]-b[1])[0]?.[0];
function autoscroll(){const d=drag;if(d.raf||!d.live||['toggle','gut','csz'].includes(d.kind))return;const sc=d.kind==='task'?$('#plan'):d.kind==='plan'||d.kind==='size'?$('#plan'):$('.flow')?.closest('.scroll')||$('.content');if(!sc)return;const r=sc.getBoundingClientRect();if(['task','plan'].includes(d.kind)&&(!r.width||d.x<r.left||d.x>r.right||d.y>r.bottom+40))return;const z=44,v=d.y<r.top+z&&d.y>r.top-60&&(d.kind==='task'||d.y<d.y0-6)?-1:d.y>r.bottom-z&&(d.kind==='task'||d.y>d.y0+6)?1:0;if(!v)return;d.raf=requestAnimationFrame(()=>{if(drag!==d)return;const o=sc.scrollTop;sc.scrollTop+=v*8;d.raf=0;if(sc.scrollTop!==o)move()})}
/* where would it land? */
function target(x,y){const d=drag,f=$('.flow');if(!f)return null;const fr=f.getBoundingClientRect(),pr=f.closest('.pane,.content').getBoundingClientRect();if(x<pr.left-10||x>pr.right+10)return null;
 const isP=d.kind==='photo'||d.isPics||findB(d.id)?.b.type==='photos',L=v=>v-fr.left,Tp=v=>v-fr.top,rows=$$('.row',f);
 const line=(row,at,yy)=>({row,at,say:'New line',i:[L(rows[0]?.getBoundingClientRect().left??fr.left),yy-2,(rows[0]?.getBoundingClientRect().width??fr.width),4]});
 for(let k=0;k<rows.length;k++){const re=rows[k],r=re.getBoundingClientRect(),nx=rows[k+1]?.getBoundingClientRect(),pv=rows[k-1]?.getBoundingClientRect(),id=re.dataset.r;
  if(y<r.top)return line(id,'before',Tp(pv?(pv.bottom+r.top)/2:r.top-3));
  if(y>r.bottom)continue;
  const top=()=>line(id,'before',Tp(pv?(pv.bottom+r.top)/2:r.top-3)),bot=()=>line(id,'after',Tp(nx?(r.bottom+nx.top)/2:r.bottom+3)),bs=$$('.blk',re);
  const b=bs.find(b=>{const q=b.getBoundingClientRect();return x<=q.right+7})||bs.at(-1),q=b.getBoundingClientRect(),bid=b.dataset.b,full=re.querySelectorAll('.blk').length>=3&&!bs.some(z=>z.dataset.b===d.id);
  const side=left=>({beside:bid,left,say:'Side by side',i:[L(left?q.left-9:q.right+5),Tp(q.top),4,q.height]});
  const self=bid===d.id;
  if(isP&&b.classList.contains('pics')&&!self){
   const edge=Math.min(30,q.width*.16),ed=Math.min(20,q.height*.16);
   if(y<q.top+ed)return top();if(y>q.bottom-ed)return bot();
   if(!full&&x<q.left+edge)return side(true);if(!full&&x>q.right-edge)return side(false);
   const ps=$$('.ph',b).map(p=>[p,p.getBoundingClientRect()]);let best=null;for(const [p,z] of ps){const dd=Math.hypot(clamp(x,z.left,z.right)-x,clamp(y,z.top,z.bottom)-y);if(!best||dd<best[2])best=[p,z,dd]}
   const [p,z]=best,lf=x<z.left+z.width/2;return {set:bid,at:p.dataset.p,left:lf,say:findP(d.id)?.b.id===bid?'Reorder':'Add to this set',i:[L(lf?z.left-6:z.right+2),Tp(z.top),4,z.height]}}
  if(self)return null;
  if(!full&&x<q.left+q.width*.22)return side(true);if(!full&&x>q.right-q.width*.3)return side(false);
  return y<r.top+r.height/2?top():bot()}
 const l=rows.at(-1);return l?line(l.dataset.r,'after',Tp(l.getBoundingClientRect().bottom+4)):{say:'New line',i:[0,0,fr.width,4]}}
function ind(t){let e=$('.ind');if(!t){e?.remove();return}if(!e){e=document.createElement('div');e.className='ind';$('.flow').append(e)}const [l,tp,w,h]=t.i;Object.assign(e.style,{left:l+'px',top:tp+'px',width:w+'px',height:h+'px'})}
function drop(){const d=drag,t=d.t;
 if(d.side){const s=stk(d.side);mutate(()=>{if(d.kind==='task')tsk(d.id).s=s.id;else if(d.kind==='photo'){const f=findP(d.id);f.b.photos.splice(f.i,1);s.rows.push(R([S(f.p)]))}else{const f=findB(d.id);f.r.blocks.splice(f.bi,1);delete f.r.split;s.rows.push(R([f.b],{rh:f.r.rh}))}},'Moved to '+s.name);return}
 if(!t){render();return}
 const s=stk(open);mutate(()=>{
  let ps,bl,rh;if(d.kind==='photo'){const f=findP(d.id);if(t.at===d.id)return false;rh=f.r.rh;ps=f.b.photos.splice(f.i,1);bl=S(...ps)}
  else{const f=findB(d.id);rh=f.r.rh;bl=f.b;if(!t.set||bl.type==='photos'){f.r.blocks.splice(f.bi,1);delete f.r.split}ps=bl.photos}
  if(t.set){const b=findB(t.set).b,i=b.photos.findIndex(p=>p.id===t.at);b.photos.splice(i<0?b.photos.length:t.left?i:i+1,0,...ps);return}
  place(s,[bl],t);const r=s.rows.find(r=>r.blocks.includes(bl));if(r.blocks.length===1)r.rh=rh},t.set?'Photo set updated':t.beside?'Placed side by side':'Moved')||render()}
function finish(ok){const d=drag;drag=null;clearTimeout(hold);cancelAnimationFrame(d?.raf);if(!d?.live){return}lastEnd=Date.now();document.body.classList.remove('dragging');setBadge();d.g?.remove();$('.ind')?.remove();$('.board')?.classList.remove('active');
 if(!ok){planPrev=slot=null;render();return}
 if(d.kind==='toggle'){d.el.classList.remove('grab');setScope(SC[d.at],d.el);return}
 if(d.kind==='gut'){d.el.classList.remove('on');ui[d.k]=d.s;save();return}
 if(d.kind==='rz'){mutate(()=>{const s=stk(d.id);s.w=d.nw;s.h=d.nh},'Resized');return}
 if(d.kind==='csz'){mutate(()=>{D.stickies.flatMap(s=>s.rows).find(r=>r.id===d.r).split=d.sp});return}
 if(d.kind==='vsz'){mutate(()=>{d.r.rh=d.nh});return}
 if(d.kind==='plan'&&d.back){planPrev=null;unplan(d.id);return}
 if(d.kind==='plan'||d.kind==='size'){const p=planPrev;planPrev=null;if(p)setPlans(p,d.kind==='size'?'Length changed':'Moved');else render();return}
 if(d.kind==='task'){const n=slot;slot=null;if(n)toPlan(d.id,n.m,n.d);else if(d.side){drag=d;try{drop()}finally{drag=null}}else render();return}
 if(d.kind==='card'){const ids=ordered().map(e=>e.dataset.card);mutate(()=>{const v=ids.map(stk);let i=0;D.stickies=D.stickies.map(s=>ids.includes(s.id)?v[i++]:s)});return}
 drag=d;try{drop()}finally{drag=null}}
document.addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.pid){drag.wait=false;finish(true)}});
document.addEventListener('pointercancel',e=>{if(drag&&e.pointerId===drag.pid)finish(false)});
document.addEventListener('contextmenu',e=>{if(e.target.closest('[data-drag],.ph')&&matchMedia('(pointer:coarse)').matches)e.preventDefault()});
document.addEventListener('dragstart',e=>e.preventDefault());
function setScope(k,el){ui.scope=k;save();if(open&&!inS(stk(open).scope)){open=null;ui.view='stickies'}
 const go=()=>render();if(el){el.style.setProperty('--at',SC.indexOf(k));$$('button',el).forEach(b=>b.classList.toggle('on',b.dataset.scope===k));setTimeout(go,210)}else go()}
function toPlan(id,m,d=past()?TODAY:day){const t=tsk(id);if(plan(d).some(b=>b.t===id)){render();return}const o=on(d,()=>pPut(plan(),{id:uid('k'),t:id,title:t.text,start:0,duration:60},m??(t.time&&t.date===d?hm(t.time):openAt(d,60)))),b=o.find(b=>b.t===id);setPlan(o,t.text+', '+when({date:d,time:toHM(b.start)}),d)}
/* files dragged in from the desktop */
const hasF=e=>[...e.dataTransfer?.types||[]].includes('Files');
document.addEventListener('dragover',e=>{if(!hasF(e))return;e.preventDefault();$$('.dropon').forEach(x=>x.classList.remove('dropon'));const c=e.target.closest?.('.card,[data-side]');if(c)c.classList.add('dropon');else if($('.flow')){drag={kind:'file',isPics:true,id:''};const t=target(e.clientX,e.clientY);drag=null;$('.flow').classList.add('active');ind(t)}});
document.addEventListener('drop',e=>{if(!hasF(e))return;e.preventDefault();const c=e.target.closest?.('.card,[data-side]');let to;if(c)to={sticky:c.dataset.card||c.dataset.side};else if($('.flow')){drag={kind:'file',isPics:true,id:''};const t=target(e.clientX,e.clientY);drag=null;to=t?.set?{block:t.set}:{target:t}}$$('.dropon').forEach(x=>x.classList.remove('dropon'));ind(null);$('.flow')?.classList.remove('active');addFiles([...e.dataTransfer.files],to)});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget){$$('.dropon').forEach(x=>x.classList.remove('dropon'));ind(null);$('.flow')?.classList.remove('active')}});
document.addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].filter(f=>f.type.startsWith('image/'));if(f.length&&(open||ui.view==='stickies')){e.preventDefault();addFiles(f,open?null:{sticky:dest()})}});
/* ---------- section headers: a line of its own, in bigger type ---------- */
const caret=(id,p)=>{const e=$('[data-t="'+id+'"]');if(e){e.focus();e.setSelectionRange(p,p)}};
const plain=r=>r?.blocks.length===1&&r.blocks[0].type==='text'&&!r.blocks[0].h?r.blocks[0]:null;
/* Turns the line you're on into a header, or back. "whole" takes every line of the text. */
function header(whole){const e=document.activeElement,f=e?.dataset?.t&&findB(e.dataset.t);
 if(!f){const s=stk(open),b={...T(''),h:true};putRow(s,R([b]),curRow());save();render();caret(b.id,0);return}
 const {s,r,b,ri}=f,v=b.text,p=e.selectionStart,one=r.blocks.length===1;
 if(b.h){let at=p;mutate(()=>{delete b.h;if(!one)return;const n=plain(s.rows[ri+1]),o=plain(s.rows[ri-1]);if(n){b.text+='\n'+n.text;s.rows.splice(ri+1,1)}if(o){b.text=o.text+'\n'+b.text;at+=o.text.length+1;s.rows.splice(ri-1,1)}});caret(b.id,at);return}
 if(whole||!v.includes('\n')){mutate(()=>{b.h=true;b.text=v.replace(/\s*\n\s*/g,' ').trim()});caret(b.id,Math.min(p,b.text.length));return}
 if(!one){toast('Give this text its own line first. Its handle on the left has that choice.');return}
 const a=v.lastIndexOf('\n',p-1)+1,z=(v.indexOf('\n',p)+1||v.length+1)-1,up=v.slice(0,a).replace(/\n$/,''),dn=v.slice(z+1);
 mutate(()=>{b.h=true;b.text=v.slice(a,z);s.rows.splice(ri,1,...(up.trim()?[R([T(up)])]:[]),r,...(dn.trim()?[R([T(dn)])]:[]))});caret(b.id,p-a)}
document.addEventListener('mousedown',e=>{if(e.target.closest?.('.nbar,.addrow button'))e.preventDefault()}); /* keeps your place, and the phone's keyboard open */
/* ---------- writing ---------- */
function tail(){const s=stk(open),r=s.rows.at(-1),l=r?.blocks.length===1&&r.blocks[0].type==='text'&&!r.blocks[0].h?r.blocks[0]:null;let id=l?.id;if(!l){const b=T('');id=b.id;s.rows.push(R([b]));save();render()}const e=$('[data-t="'+id+'"]');if(l&&l.text&&!l.text.endsWith('\n')){l.text+='\n';e.value=l.text;fit1(e)}e.focus();e.setSelectionRange(e.value.length,e.value.length)}
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.t){const f=findB(t.dataset.t);if(f){if(f.b.h&&t.value.includes('\n'))t.value=t.value.replace(/\s*\n\s*/g,' ');f.b.text=t.value;fit1(t);saveSoon();const p=t.selectionStart,a=t.value.lastIndexOf('\n',p-1)+1;if(e.data===' '&&!f.b.h&&t.value.slice(a,p)==='# '&&(f.r.blocks.length===1||!t.value.includes('\n'))){t.value=f.b.text=t.value.slice(0,a)+t.value.slice(p);t.setSelectionRange(a,a);header()}}return}
 if(t.dataset.c){const [id,y,x]=t.dataset.c.split('|'),f=findB(id);if(f){f.b.cells[y][x]=t.value;fit1(t);const tf=$('tfoot tr',t.closest('table'));if(tf)tf.innerHTML=totals(f.b);saveSoon()}return}
 if(t.id==='q'){q=t.value;const p=t.selectionStart;render();const n=$('#q');n.focus();try{n.setSelectionRange(p,p)}catch{}return}
 if(t.id==='sname'){return}
 const f=t.closest('[data-form]');if(f){let h='';if(t.value.trim()){if(f.dataset.form==='plan'||f.dataset.form==='task'&&isQuick(t.value))h=hintOf(t.value,ctx(f.dataset.form,f.dataset.v));else if(f.dataset.form==='task'){const v=f.dataset.v,r=v?null:interpret(t.value,''),x=r?.items[0],p=v?parseTask(t.value,v):null;
  h=p?(p.date?when(p):''):!x||x.type==='show'?'':x.type==='event'&&Cloud.link()?'Calendar event':x.type==='note'?(x.list?'List':'Note'):[x.due||x.date?when({date:x.due||x.date,time:x.time||x.start,repeat:x.repeat&&x.repeat!=='none'?x.repeat:''}):'',stk(dest(r.s))?.name].filter(Boolean).join(', ')}}const n=$('.hint',f);if(n)n.textContent=h;if(comp&&t===compIn())paintSlot()}});
document.addEventListener('change',e=>{if(e.target.id==='s_joint'||e.target.id==='s_people'){const v=e.target.value.trim();Store.setSettings({...Store.settings,[e.target.id.slice(2)]:v});return}if(e.target.id==='sproj'){stk(sheet.v).project=e.target.value.trim();save();render();return}if(e.target.id==='sname'){const v=e.target.value.trim();if(v)mutate(()=>{stk(open).name=v});else render()}});
document.addEventListener('focusout',e=>{const id=e.target.dataset?.t;if(!id||drag)return;const f=findB(id);if(f&&/(^|\n)\/(?:todo|to-do|today|t) ?(?=\n|$)/i.test(f.b.text)){f.b.text=f.b.text.replace(/(^|\n)\/(?:todo|to-do|today|t) ?(?=\n|$)/ig,'');e.target.value=f.b.text;fit1(e.target);saveSoon()}if(f&&!f.b.text.trim())setTimeout(()=>{if(document.activeElement?.dataset?.t===id||drag||sheet)return;const g=findB(id);if(g&&!g.b.text.trim()){g.r.blocks.splice(g.bi,1);delete g.r.split;tidy();save();$('[data-b="'+id+'"]')?.closest('.row').classList.contains('multi')?render():$('[data-b="'+id+'"]')?.closest('.row')?.remove()}},150)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.dataset.form==='link'){connect(f);return}const x=$('input',f).value,k=f.dataset.form,v=f.dataset.v;if(!x.trim())return;
 if(k==='mail'){mail.q=x;searchMail();return}if(k==='link')return;
 if(k==='plan'){if(send(k,x,v))shutComp();else toast('Add a name, such as 0600 run.');return}
 const c=comp&&$('input',f)===compIn(),b=sheet?.k==='quick';if(b)hide();send(k,x,v);if(b)return;if(c&&sheet){comp=null;return}
 const i=$$('[data-form="'+k+'"] input').find(i=>i.form.dataset.v===v);if(i){i.value='';i.focus();i.dispatchEvent(new Event('input',{bubbles:true}))}});
const ctx=(k,v)=>k==='plan'?{k,d:v.split('|')[0],m:+v.split('|')[1]}:{k:'task',s:v||''};
const send=(k,x,v)=>k==='plan'||isQuick(x)?quick(x,ctx(k,v)):addTask(x,v);
function hintOf(x,c){const L=land(x,c),one=y=>y.on?when({date:y.d,time:toHM(y.start)}).replace(/^Today /,''):'To-do',w=L[0]?.scope==='work'?', Work':'';return L.length>1?L.length+': '+L.map(one).join(', '):L.length?one(L[0])+(L[0].days?', repeats':'')+w:''}
/* ---------- keyboard shortcuts: only on wide screens, and only when you aren't typing ---------- */
const KEYS=[['S','Stickies',()=>A.nav('stickies')],['T','Today',()=>A.nav('today')],['D','All to-dos',()=>A.nav('todos')],['E','Español',()=>stk('espanol')&&A.open('espanol')],['N','New sticky',()=>A.newsticky()],['A','Add a to-do',()=>A.quick()],['/','Search',()=>{if(open||ui.view!=='stickies')A.nav('stickies');$('#q').focus()}],['?','Show this list',()=>A.keys()]];
const tip=k=>' title="'+KEYS.find(x=>x[0]===k)[1]+' ('+k+')"';
/* ---------- actions ---------- */
const A={
 nav(v){hide();open=null;q='';kind=v==='todos'?'todos':'all';if(v==='todos')v='stickies';due='All';if(v==='today'){day=TODAY;comp=null;wl=-3;wh=6;if(app())app().dataset.k=''}ui.view=v;render();if(v==='today')loadNear()},
 open(v){open=v;ui.view='stickies';render()},back(){open=null;render()},
 kind(v){kind=v;due='All';render()},due(v){due=v;render()},undo,
 ck(v){const t=tsk(v);if(!t)return;
  if(!t.done&&t.repeat&&t.date){const c=newTask({...clone(t),id:uid('t'),repeat:'',done:true,doneAt:Date.now()}),n=nextDate(t);mutate(()=>{D.tasks.push(c);t.monthDay||=t.repeat==='monthly'?+t.date.slice(8):null;t.date=n;D.plans[TODAY]?.forEach(b=>{if(b.t===v){b.t=c.id;b.done=true}})},'Done. Next: '+when({...t,time:'',repeat:'',date:n}));return}
  mutate(()=>{t.done=!t.done;t.doneAt=t.done?Date.now():null;for(const d in D.plans)D.plans[d].forEach(b=>{if(b.t===v)b.done=t.done})},t.done?'Marked not done':'Done')},
 pck(v){const b=plan(dayOf(v)).find(b=>b.id===v);if(b.t&&tsk(b.t))A.ck(b.t);else mutate(()=>{b.done=!b.done},b.done?'Marked not done':'Done')},
 now(){toNow(true)},compose(v,el){compose({k:'task'})},tscope(v,el){$$('#tsc button').forEach(b=>b.classList.toggle('on',b===el));$('#tsc').dataset.set=v},toplan(v){toPlan(v)},
 edit(v){show('task',v)},event(v){show('event',v)},settings(){show('settings')},smenu(v){show('sticky',v)},quick(){show('quick')},clearplan(){if(plan().length&&!past())show('clear');else toast(past()?'That day is over.':'Nothing planned on that day.')},doclear(){hide();mutate(()=>{D.plans[day]=[]},'Plan cleared')},
 mail(){if(!Cloud.link()){show('settings');return}mail={q:'',list:[],msg:''};searchMail()},pickmail(v){const m=mail.list[+v];hide();draft=newTask({text:m.subject.replace(/^((re|fwd?):\s*)+/i,''),date:TODAY,details:m.snippet||'',source:{type:'gmail',url:m.url,subject:m.subject}});show('task','')},
 saveevent(v,el){saveEvent(el)},eventtodo(){const e=draft,t=newTask({text:$('#f1').value.trim()||e.title,date:$('#f2').value,time:$('#f3').value});hide();mutate(()=>{D.tasks.push(t)},'Added to '+stk(t.s).name);nextEvent()},
 openfile(v){openFile(v)},mic(v,el){speak(el)},dictate(){dictate()},keys(){show('keys')},copy(v,el){copyText(v,el)},unlink(){Cloud.disconnect();ES.sync();loadCalendars();drawSheet()},resync(){Cloud.sync();Cloud.flush();loadCalendars()},calscope(v){const [i,x]=v.split('|'),id=Cal.list[+i].id,st=Store.settings,no=a=>(a||[]).filter(k=>k!==id);Store.setSettings({...st,hide:x==='hide'?[...no(st.hide),id]:no(st.hide),work:x==='work'?[...no(st.work),id]:no(st.work)});render();loadNear(true)},newsticky(){show('new')},hide,
 setdate(v,el){$('#f2').value=v;if(!v)$('#f3').value='';$$('.seg button',el.closest('.sheet')).forEach(b=>b.classList.toggle('on',b===el))},
 savetask(v){const g=i=>$('#f'+i).value,x=g(1).trim();if(!x)return;const sc=$('#tsc')?.dataset.set,o={...(sc&&{scope:sc===stk(g(4))?.scope?'':sc}),text:x,date:g(2)||(g(3)||g(5)?TODAY:''),time:g(3),s:g(4),repeat:g(5),details:g(6).trim()},n=draft;hide();if(n){mutate(()=>{D.tasks.push({...n,...o})},'Added to '+stk(o.s).name);return}mutate(()=>{const t=tsk(v);if(t.date!==o.date)o.monthDay=null;Object.assign(t,o)},'Saved')},
 deltask(v){hide();mutate(()=>{D.tasks=D.tasks.filter(t=>t.id!==v);for(const k in D.plans)D.plans[k]=D.plans[k].filter(b=>b.t!==v)},'To-do deleted')},
 plen(v){const id=sheet.v,d=dayOf(id);hide();setPlan(on(d,()=>pSize(plan(),id,+v)),'Length changed',d)},
 psave(v){const m=hm($('#f1').value||'0:0'),d=dayOf(v),b=plan(d).find(b=>b.id===v);hide();if(m!==b.start)setPlan(on(d,()=>pPut(plan(),b,m)),'Moved',d)},
 prem(v){hide();unplan(v)},pdel(v){const d=dayOf(v);hide();mutate(()=>{D.plans[d]=plan(d).filter(b=>b.id!==v)},'Deleted')},pdelall(v){const g=plan(dayOf(v)).find(b=>b.id===v).g;hide();mutate(()=>{for(const d in D.plans)if(d>=TODAY)D.plans[d]=D.plans[d].filter(b=>b.g!==g||b.done)},'Deleted from every day ahead')},
 color(v){mutate(()=>{stk(sheet.v).color=+v})},ssize(v){const [w,h]=v.split('|').map(Number);mutate(()=>{Object.assign(stk(sheet.v),{w,h})})},sscope(v){mutate(()=>{stk(sheet.v).scope=v})},
 delsticky(v){const s=stk(v);hide();open=null;mutate(()=>{D.stickies=D.stickies.filter(x=>x!==s);const ids=D.tasks.filter(t=>t.s===v).map(t=>t.id);D.tasks=D.tasks.filter(t=>t.s!==v);for(const k in D.plans)D.plans[k]=D.plans[k].filter(b=>!ids.includes(b.t))},s.name+' deleted')},
 nscope(v,el){$$('#nsc button').forEach(b=>b.classList.toggle('on',b===el))},
 mksticky(){const n=$('#f1').value.trim();if(!n){$('#f1').focus();return}const s=blank(n,$('#nsc .on').dataset.v);hide();mutate(()=>{D.stickies.push(s)});if(!inS(s.scope)){ui.scope='all'}A.open(s.id)},
 logtime(){show('log')},wk(v,el){sayWeek({target:el})},lmin(v){$('#f1').value=v},lpick(v,el){$$('#lk button').forEach(b=>b.classList.toggle('on',b===el))},lday(v,el){$('#f2').value=v;$$('#ld button').forEach(b=>b.classList.toggle('on',b===el))},
 savelog(){const m=Math.round(+$('#f1').value),d=$('#f2').value,k=$('#lk .on')?.dataset.v||'Study';if(!(m>0&&m<=1440)){toast('Put in the minutes, such as 45.');$('#f1').focus();return}if(!d||d>TODAY){toast('Pick today or an earlier day.');return}ui.lastKind=k;hide();mutate(()=>{(D.logs||=[]).push({id:uid('l'),d,m,k});D.logs.sort((a,b)=>a.d.localeCompare(b.d))},'Logged '+mins(m)+' of '+k)},
 dellog(v){mutate(()=>{D.logs=D.logs.filter(l=>l.id!==v)},'Entry deleted')},
 review(v){hide();startRev(v)},rclose(){rev=null;$('.rev')?.remove();render();ES.sync()},rflip(){flipC()},rlang(){ui.esFirst=!ui.esFirst;rev.flip=false;save();drawRev();$('.rl')?.focus()},rmiss(){grade(false)},rgot(){grade(true)},
 tail,addtable(){putAt=curRow();show('table')},mktable(v){const [c,w]=v.split('|').map(Number);hide();makeTable(c,w,putAt)},
 addrow(v){hide();const b=findB(v).b,n=b.cells.length;mutate(()=>{b.cells.push(Array(b.cells[0].length).fill(''))});goCell(v,n,0)},
 addcol(v){hide();const b=findB(v).b,n=b.cells[0].length;if(n>=12){toast('Twelve columns is the most.');return}mutate(()=>{b.cells.forEach(r=>r.push(''))});goCell(v,0,n)},
 delrow(v){hide();const b=findB(v).b,i=cellAt(b)?.[0]??b.cells.length-1;mutate(()=>{b.cells.splice(i,1)},'Row deleted')},delcol(v){hide();const b=findB(v).b,i=cellAt(b)?.[1]??b.cells[0].length-1;mutate(()=>{b.cells.forEach(r=>r.splice(i,1))},'Column deleted')},
 sumrow(v){hide();const b=findB(v).b,on=!b.sum;mutate(()=>{findB(v).b.sum=on},on?sumsOf(b).some(Boolean)?'Totals are on':'Totals show once a column has numbers':'Totals hidden')},
 headrow(v){hide();mutate(()=>{const b=findB(v).b;b.head=!b.head})},ftag(v){show('ftag',v)},savetag(v){const x=$('#f1').value.trim();hide();mutate(()=>{findB(v).b.tag=x},'Tag saved')},
 color2(v){ui.color=v;save();render()},addphoto(){const r=curRow();pickTo=r?{target:{row:r,at:'after'}}:null;pick.click()},morephotos(v){hide();pickTo={block:v};pick.click()},addlink(){putAt=curRow();show('link')},header(){header()},headblock(v){hide();const e=$('[data-t="'+v+'"]');e?.focus();header(true)},
 doLink(v){hide();mutate(()=>putRow(stk(open),R([L(v)]),putAt),'Linked '+stk(v).name)},
 mktasks(v){const f=findB(v),l=f.b.text.split('\n').map(x=>x.replace(/^\s*(?:[-*•]|\[ ?\])\s*/,'').trim()).filter(Boolean);hide();if(l.length)mutate(()=>{l.forEach(x=>{const p=parseTask(x,open);D.tasks.push(newTask({text:p.text,date:p.date,time:p.time,repeat:p.repeat,s:open}))});f.r.blocks.splice(f.bi,1);delete f.r.split},l.length+(l.length>1?' to-dos made':' to-do made'))},
 splitset(v){const f=findB(v);hide();mutate(()=>{const ps=f.b.photos;f.r.blocks.splice(f.bi,1);delete f.r.split;const rows=[];for(let i=0;i<ps.length;i+=wide()?3:2)rows.push(R(ps.slice(i,i+(wide()?3:2)).map(p=>S(p)),{rh:f.r.rh}));f.s.rows.splice(f.ri+1,0,...rows)},'Split into single photos')},
 beside(v){const f=findB(v),up=f.s.rows[f.ri-1];hide();if(up.blocks.length>2){toast('Three side by side is the most that fits.');return}mutate(()=>{f.r.blocks.splice(f.bi,1);delete f.r.split;up.blocks.push(f.b);delete up.split},'Placed side by side')},
 ownrow(v){const f=findB(v);hide();mutate(()=>{f.r.blocks.splice(f.bi,1);delete f.r.split;f.s.rows.splice(f.ri+1,0,R([f.b],{rh:f.r.rh}))},'Moved')},
 moveb(v){show('moveb',v)},delb(v){hide();mutate(()=>{const f=findB(v);f.r.blocks.splice(f.bi,1);delete f.r.split},'Deleted')},
 doMove(v){const {k,v:id}=sheet,s=stk(v);hide();view=null;mutate(()=>{if(k==='movep'){const f=findP(id);f.b.photos.splice(f.i,1);s.rows.push(R([S(f.p)]))}else{const f=findB(id);f.r.blocks.splice(f.bi,1);delete f.r.split;s.rows.push(R([f.b],{rh:f.r.rh}))}},'Moved to '+s.name)},
 dark(v){ui.dark=!!+v;save();render()},fs(v){ui.fs=+v;save();render()},
 photo(v){view={id:v};drawView()},vclose(){view=null;$('.viewer')?.remove()},vgo(v){vgo(+v)},vpick(v){view={id:v};drawView()},
 vmove(){const id=view.id;view=null;$('.viewer').remove();show('movep',id)},
 vdel(){const v=viewSet(),i=v.all.findIndex(p=>p.id===view.id),n=v.all[i+1]||v.all[i-1];view=n?{id:n.id}:null;const id=v.all[i].id;mutate(()=>{const f=findP(id);f.b.photos.splice(f.i,1)},'Photo deleted')}
};
document.addEventListener('click',e=>{
 if(Date.now()-lastEnd<250){e.preventDefault();e.stopPropagation();return}
 const t=e.target;if(t.classList.contains('shade')){hide();nextEvent();return}
 let el=t.closest('[data-scope]');if(el){setScope(el.dataset.scope,el.closest('.toggle'));return}
 if(el=t.closest('.grip')){show('block',el.closest('.blk').dataset.b);return}
 if(el=t.closest('[data-a]')){A[el.dataset.a](el.dataset.v,el);return}
 if(el=t.closest('[data-bl]')){if(!past(el.closest('.tl').dataset.d))show('plan',el.dataset.bl);return}
 if(t.closest('.stage img')){zoom(e);return}
 if(el=t.closest('.card')){A.open(el.dataset.card);return}
},true);
document.addEventListener('dblclick',e=>{const g=e.target.closest('[data-gut]');if(!g){const c=e.button?null:spot(e.target,e.clientY);if(c&&matchMedia('(pointer:fine)').matches){e.preventDefault();openSpot(c)}return}if(g){ui[g.dataset.gut]={splitH:40,splitS:68}[g.dataset.gut];save();render()}});
document.addEventListener('keydown',e=>{const t=e.target,typing=/INPUT|TEXTAREA|SELECT/.test(t.tagName);
 if(rev){if(e.key==='Escape'){e.preventDefault();A.rclose()}else if(t.closest?.('.rl')&&(e.key===' '||e.key==='Enter'))return;else if(e.key===' '||e.key==='Enter'&&!t.closest?.('.rev button')){e.preventDefault();if(rev.q.length)flipC();else A.rclose()}else if(rev.flip&&(e.key==='1'||e.key==='2'))grade(e.key==='2');return}
 if(e.key==='Escape'){if(comp&&t===compIn())shutComp();else if(drag)finish(false);else if(sheet)hide();else if(view)A.vclose();else if(typing)t.blur();else if(open)A.back();return}
 if((e.metaKey||e.ctrlKey)&&e.key==='z'&&!typing){e.preventDefault();undo();return}
 if(wide()&&!typing&&!sheet&&!view&&!drag&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat){const k=KEYS.find(k=>k[0]===e.key.toUpperCase());if(k){e.preventDefault();k[2]();return}}
 if(view&&/Arrow(Left|Right)/.test(e.key)){vgo(e.key==='ArrowLeft'?-1:1);return}
 if(t.dataset?.gut&&/Arrow/.test(e.key)){e.preventDefault();const k=t.dataset.gut;ui[k]=clamp(ui[k]+(/Left|Up/.test(e.key)?-4:4),26,78);save();render();$('[data-gut]').focus();return}
 if(t.classList?.contains('grip')&&/Arrow(Up|Down)/.test(e.key)){e.preventDefault();const id=t.closest('.blk').dataset.b,f=findB(id),n=f.ri+(e.key==='ArrowUp'?-1:1);if(f.s.rows[n]){mutate(()=>{f.s.rows.splice(f.ri,1);f.s.rows.splice(n,0,f.r)});$('[data-b="'+id+'"] .grip')?.focus()}return}
 if(t.dataset?.bl&&/Arrow(Up|Down)/.test(e.key)&&!past(dayOf(t.dataset.bl))){e.preventDefault();const id=t.dataset.bl,pd=dayOf(id),b=plan(pd).find(b=>b.id===id),d=e.key==='ArrowUp'?-15:15;setPlan(on(pd,()=>e.shiftKey?pSize(plan(),id,b.duration+d):pPut(plan(),b,b.start+d)),'',pd);$('[data-bl="'+id+'"]')?.focus();return}
 if((e.key==='Enter'||e.key===' ')&&t.getAttribute?.('role')==='button'&&t.tagName!=='BUTTON'){e.preventDefault();t.click();return}
 if(e.key==='Enter'&&t.id==='f1'&&sheet?.k==='new'){A.mksticky();return}
 if(e.key==='Enter'&&t.id==='f1'&&sheet?.k==='log'){A.savelog();return}
 if(t.id==='sname'&&e.key==='Enter'){t.blur();return}
 if(t.dataset?.c&&(e.key==='Tab'||e.key==='Enter'&&!e.shiftKey)){const [id,ys,xs]=t.dataset.c.split('|'),b=findB(id).b;let y=+ys,x=+xs;const w=b.cells[0].length;if(e.key==='Enter')y++;else if(e.shiftKey){x--;if(x<0){x=w-1;y--}}else{x++;if(x>=w){x=0;y++}}if(y<0)return;e.preventDefault();if(y>=b.cells.length)mutate(()=>{findB(id).b.cells.push(Array(w).fill(''))});goCell(id,y,x);return}
 if(t.dataset?.t){const f=findB(t.dataset.t),p=t.selectionStart,flat=p===t.selectionEnd;
  if(f.b.h&&e.key==='Enter'){e.preventDefault();const rest=t.value.slice(p),n=plain(f.s.rows[f.ri+1]);if(!rest&&n){caret(n.id,0);return}const b=T(rest);f.b.text=t.value.slice(0,p);f.s.rows.splice(f.ri+1,0,R([b]));save();render();caret(b.id,0);return}
  if(f.b.h&&e.key==='Backspace'&&flat&&!p&&t.value){e.preventDefault();header();return}
  if(flat&&!e.shiftKey&&(e.key==='ArrowDown'&&p===t.value.length||e.key==='ArrowUp'&&!p)){const all=$$('.flow textarea[data-t]'),n=all[all.indexOf(t)+(e.key==='ArrowDown'?1:-1)];if(n){e.preventDefault();caret(n.dataset.t,e.key==='ArrowDown'?0:n.value.length)}return}
  if(e.key==='Enter'){const a=t.value.lastIndexOf('\n',p-1)+1,z=(t.value.indexOf('\n',p)+1||t.value.length+1)-1,tm=t.value.slice(a,z).trim().match(/^\/(?:table\s*)?(\d{1,2})\s?[x×]\s?(\d{1,2})$/i),m=t.value.slice(a,z).match(/^\s*\[ ?\]\s*(.+)/),cm=t.value.slice(a,z).match(CMD);if(cm){e.preventDefault();const line=t.value.slice(a,z),more=line.slice(cm[0].length).trim(),next=more?'/'+cm[1]+' ':'';t.value=t.value.slice(0,a)+next+t.value.slice(z);f.b.text=t.value;t.setSelectionRange(a+next.length,a+next.length);if(more)quick(line,{k:'task',s:open});else{fit1(t);saveSoon()}return}if(tm){e.preventDefault();f.b.text=(t.value.slice(0,a)+t.value.slice(z+1)).replace(/\n$/,'');const rid=f.r.id;makeTable(clamp(+tm[1],1,12),clamp(+tm[2],1,50),rid);if(!f.b.text.trim()&&findB(f.b.id)){const g=findB(f.b.id);g.r.blocks.splice(g.bi,1);tidy();save();render()}return}if(m){e.preventDefault();const x=parseTask(m[1],open);t.value=t.value.slice(0,a)+t.value.slice(z+1);f.b.text=t.value;t.setSelectionRange(a,a);mutate(()=>{D.tasks.push(newTask({text:x.text,date:x.date,time:x.time,repeat:x.repeat,s:open}))},'Made a to-do')}}
  if(e.key==='Backspace'&&!t.value){e.preventDefault();const pr=f.s.rows[f.ri-1]?.blocks.at(-1);f.r.blocks.splice(f.bi,1);delete f.r.split;tidy();save();render();const n=pr&&$('[data-t="'+pr.id+'"]');n?.focus();n?.setSelectionRange(n.value.length,n.value.length)}}
});
/* page swipes change tabs on the phone; inside a sticky, swipe right goes back. In the viewer they change photo. */
let sw=null,pin=null;const Z={z:1,x:0,y:0};
const setZ=()=>{const i=$('.stage img');if(i){i.style.setProperty('--z',Z.z);i.style.setProperty('--x',Z.x+'px');i.style.setProperty('--y',Z.y+'px')}};
function zoom(){Object.assign(Z,Z.z>1&&$('.stage img').style.getPropertyValue('--z')>1?{z:1,x:0,y:0}:{z:2.2,x:0,y:0});setZ()}
document.addEventListener('touchstart',e=>{const t=e.target,a=e.touches[0];sw=null;
 if(view&&e.touches.length===2){const b=e.touches[1];pin={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),z:+$('.stage img').style.getPropertyValue('--z')||1};return}
 if(e.touches.length>1||sheet||rev||t.closest('.toggle,.gut,.grip,.tg,.rz,.vsz,.csz,.hnd,.chips,.nbar,.strip,.tw,input'))return;const z=+($('.stage img')?.style.getPropertyValue('--z')||1);sw={x:a.clientX,y:a.clientY,ox:z>1?Z.x:0,oy:z>1?Z.y:0,z}},{passive:true});
document.addEventListener('touchmove',e=>{const a=e.touches[0];if(pin&&e.touches[1]){const b=e.touches[1];Z.z=clamp(pin.z*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pin.d,1,4);if(Z.z===1)Z.x=Z.y=0;setZ();return}if(view&&sw?.z>1){Z.x=sw.ox+a.clientX-sw.x;Z.y=sw.oy+a.clientY-sw.y;setZ()}},{passive:true});
document.addEventListener('touchend',e=>{if(pin){if(!e.touches.length)pin=null;return}if(!sw||drag?.live||Date.now()-lastEnd<250){sw=null;return}const a=e.changedTouches[0],dx=a.clientX-sw.x,dy=a.clientY-sw.y,z=sw.z;sw=null;if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.7||wide()&&!view)return;lastEnd=Date.now();
 if(view){if(z<=1)vgo(dx<0?1:-1);return}if(open){if(dx>0)A.back();return}const i=NAV.findIndex(n=>n[0]===ui.view)+(dx<0?1:-1);if(NAV[i])A.nav(NAV[i][0])},{passive:true});
let was=innerWidth,wasW=wide();addEventListener('resize',()=>{if(innerWidth===was)return;was=innerWidth;if(wide()!==wasW||!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){wasW=wide();render()}});
/* ---------- Google Calendar: events stay in memory only, never on this device or in the Sheet ---------- */
const Cal={state:'off',list:[],weeks:{},at:{},warn:''};
const netErr=(e,what)=>({not_connected:'Connect your Google account in Settings to see '+what+' here.',offline:'You’re offline. Try again when you’re back.',bad_key:'Your sync key was refused. Open Settings and connect again.',unreachable:'Your Google script didn’t answer. Try again in a minute.'}[e?.code]||'Google didn’t send '+what+'. Try again.');
const week=d=>addD(d,-((new Date(d+'T12:00').getDay()+6)%7)),dayAt=d=>new Date(d+'T00:00');
async function loadCalendars(){
 if(!Cloud.link()){Object.assign(Cal,{state:'off',list:[],weeks:{},at:{},warn:''});soft();return}
 if(!Cal.list.length)Cal.state='loading';
 try{Cal.list=(await Cloud.call('list_calendars')).calendars.map(c=>({id:String(c.id),primary:!!c.primary,canWrite:!!c.canWrite,name:c.primary?'My calendar':String(c.summary||c.id)})).filter(c=>!/holiday/.test(c.id));Cal.state='ok';Cal.warn='';await Cloud.flush();await loadNear(true);if(sheet?.k==='settings')drawSheet()}
 catch(e){Cal.state='bad';Cal.warn=netErr(e,'your calendar');soft()}}
let evRun=0;
const loadNear=again=>Promise.all([...new Set([day,addD(day,3)].map(week))].map(w=>loadEvents(again,w)));
async function loadEvents(again,w=week(day)){if(Cal.state!=='ok')return;const run=++evRun;if(!again&&Cal.weeks[w]&&Date.now()-Cal.at[w]<60000)return;
 try{const cs=Cal.list.filter(c=>!(Store.settings.hide||[]).includes(c.id)),r=await Cloud.call('list_events',{calendarIds:cs.map(c=>c.id),timeMin:dayAt(w).toISOString(),timeMax:dayAt(addD(w,7)).toISOString()}),seen=new Set();
  Cal.weeks[w]=r.events.filter(e=>{const k=(e.iCalUID||e.id)+(e.start?.dateTime||e.start?.date);if(e.status==='cancelled'||e.declined||seen.has(k))return false;seen.add(k);return true});Cal.at[w]=Date.now();if(run===evRun)Cal.warn=r.failed?'Some calendars didn’t load.':''}
 catch(e){if(run===evRun)Cal.warn=netErr(e,'your calendar')}
 soft()}
function dayEvents(d){const mine=Store.alertIds(),a0=dayAt(d),a1=dayAt(addD(d,1));
 return (Cal.weeks[week(d)]||[]).filter(e=>!mine.has(e.id)&&!mine.has(e.recurringEventId)).map(e=>{const c=Cal.list.find(c=>c.id===e.calendarId),o={id:'g'+e.calendarId+e.id,title:e.summary||'Busy',cal:c?.name||'Calendar',scope:(Store.settings.work||[]).includes(e.calendarId)?'work':'personal',free:!!e.free,url:/^https:/.test(e.htmlLink||'')?e.htmlLink:''};
  if(e.start?.date)return e.start.date<=d&&d<(e.end?.date||addD(e.start.date,1))?{...o,allDay:true}:null;
  const a=new Date(e.start?.dateTime),b=new Date(e.end?.dateTime||a);if(!(a<a1&&(b>a0||+a===+a0)))return null;if(a<=a0&&b>=a1)return {...o,allDay:true};
  const s=a<a0?0:a.getHours()*60+a.getMinutes(),z=b>=a1?1440:b.getHours()*60+b.getMinutes();return {...o,start:s,duration:Math.max(15,z-s)}}).filter(Boolean)}
const calNote=()=>Cal.warn?'<span class="cn">'+esc(Cal.warn)+' '+B('resync','Try again')+'</span>':'';
async function saveEvent(el){const g=i=>$('#f'+i).value,e=draft;Object.assign(e,{title:g(1).trim(),date:g(2),start:g(3),end:g(4),cal:g(5)});const err=$('#everr');if(!e.title||!e.date){err.textContent='It needs a name and a date.';return}
 el.disabled=true;el.textContent='Saving…';const at=(d,t,m)=>({dateTime:Store.stamp(d,t,m),timeZone:Store.TZ});let end=e.end?at(e.date,e.end):e.start&&at(e.date,e.start,60);if(e.end&&e.end<=e.start)end=at(addD(e.date,1),e.end);
 e.id||=Cloud.newEventId(); /* the same id on a retry, so a lost reply can't make a second event */
 try{await Cloud.call('create_event',{id:e.id,summary:e.title,...(e.cal&&{calendarId:e.cal}),...(e.start?{start:at(e.date,e.start),end}:{start:{date:e.date},end:{date:addD(e.date,1)}})});if(draft===e)hide();toast('On your calendar, '+when({date:e.date,time:e.start}));loadNear(true);nextEvent()}
 catch(x){if(draft===e&&$('#everr')){$('#everr').textContent=x.code==='offline'?'You’re offline, so this isn’t saved yet.':'Google Calendar didn’t confirm this. Saving again won’t make a second one.';el.disabled=false;el.textContent='Save event'}}}
/* ---------- Gmail, read only ---------- */
async function searchMail(){const m=mail;m.msg='Loading email…';show('mail');const q=m.q;try{const r=await Cloud.call('search_mail',{query:q.trim()});if(m.q!==q)return;m.list=r.threads.map(t=>({...t,url:/^https:/.test(t.url)?t.url:''}));m.msg=''}catch(e){m.msg=netErr(e,'your email')}if(sheet?.k==='mail'&&mail===m)drawSheet()}
/* ---------- files ---------- */
async function openFile(id){const b=findB(id).b;show('file',id);const me=sheet;
 try{const f=await Files.get(id);if(b.size<4e5&&(/^text\/|json|xml/.test(b.mime)||/\.(md|markdown|txt|csv|json|vtt|srt|log)$/i.test(b.name)))me.text=(await f.text()).slice(0,1e5)}
 catch(e){me.err=e.code==='missing'?'This file isn’t in Drive yet. Open the app on the device that added it, and give it a minute.':netErr(e,'the file')}
 if(sheet===me)drawSheet()}
/* ---------- mic: the words go in the box, so you see them before you add them ---------- */
let mic=null;
function speak(el){if(mic){mic.stop();return}const f=el.closest('form'),kind=f.dataset.form,v=f.dataset.v,box=()=>$$('[data-form="'+kind+'"]').find(x=>x.dataset.v===v&&x.offsetParent),base=$('input',f).value.trim();
 const on=x=>{const b=box()&&$('.mic',box());b?.classList.toggle('on',x);b?.setAttribute('aria-label',x?'Stop':'Speak')};
 mic=Cloud.mic({start:()=>on(true),text:t=>{const i=box()&&$('input',box());if(i){i.value=(base?base+' ':'')+t;i.dispatchEvent(new Event('input',{bubbles:true}))}},stop:()=>{on(false);mic=null;const i=box()&&$('input',box());i?.focus()},error:()=>{on(false);mic=null;toast(NOMIC)}});mic?.start()}
const NOMIC='Voice didn’t start. Check that your browser lets this site use the microphone.';
/* In a note or table the words land where your cursor is, until you press Stop. Typing also stops it. */
function dictate(){if(mic){mic.stop();return}
 let e=document.activeElement;if(!e?.matches?.('.flow textarea')){tail();e=document.activeElement}
 const key=e.dataset.t?'[data-t="'+e.dataset.t+'"]':'[data-c="'+e.dataset.c+'"]',snap=clone(D),pre=e.value.slice(0,e.selectionStart),post=e.value.slice(e.selectionEnd);let last=e.value,off=false,said=false;
 const on=x=>{const b=$('.dict');b?.classList.toggle('on',x);if(b)$('span',b).textContent=x?'Stop':'Speak'};
 mic=Cloud.mic({long:true,start:()=>on(true),text:t=>{const i=$(key);if(off)return;if(!i||i.value!==last){off=true;mic?.stop();return}
   t=t.replace(/\s*\bnew ?(?:line|paragraph)\b[.,]?\s*/gi,'\n').replace(/\n(\w)/g,(m,c)=>'\n'+c.toUpperCase());if(!pre.trim()||/(?:[.!?]\s*|\n)$/.test(pre))t=t.replace(/^\w/,c=>c.toUpperCase());
   const a=pre+(pre&&!/\s$/.test(pre)&&t[0]!=='\n'?' ':'')+t;i.value=a+(post&&!/^\s/.test(post)?' ':'')+post;if(document.activeElement===i)i.setSelectionRange(a.length,a.length);said=true;i.dispatchEvent(new Event('input',{bubbles:true}));last=i.value},
  stop:()=>{mic=null;on(false);if(said){undoSnap=snap;toast('Added what you said',true)}},error:()=>{mic=null;on(false);toast(NOMIC)}});
 if(mic){mic.key=key;mic.start()}}
/* ---------- settings ---------- */
const SYNC={off:'Not connected.',ok:'Synced with your Google account.',syncing:'Syncing…',offline:'Offline. Changes will sync when you’re back.',unreachable:'Your Google script didn’t answer. Changes are safe on this device.',bad_key:'Your sync key was refused. Disconnect, then connect again.',google:'Google couldn’t save your changes. They’re safe on this device.'};
function settingsHTML(){const on=Cloud.link(),st=Store.settings,sc=c=>(st.hide||[]).includes(c.id)?'hide':(st.work||[]).includes(c.id)?'work':'personal';
 return '<label>Colors</label><div class="cwl">'+cwBtns(1)+'</div><label>Appearance</label><div class="seg">'+B('dark','Light',{v:0,c:ui.dark?'':'on'})+B('dark','Dark',{v:1,c:ui.dark?'on':''})+'</div><label>Text size</label><div class="seg">'+[['Small',.93],['Regular',1],['Large',1.12]].map(([n,x])=>B('fs',n,{v:x,c:ui.fs===x?'on':''})).join('')+'</div>'+(wide()?'<div class="act2">'+act('keys','text','Keyboard shortcuts','')+'</div>':'')
 +'<h3>Google account</h3>'+(on?'<p class="note" id="syncLine">'+esc(SYNC[Cloud.status()]||'')+'</p>'+(Cloud.old()?'<p class="note"><b>Your Google script needs an update</b> to sync stickies, photos, files and Spanish. <a href="setup.html#update" target="_blank" rel="noopener">See the steps</a></p>':'')
  +act('mail','mail','Make a to-do from an email','')+act('copy','link','Copy code for another device','code')+act('copy','mic','Copy the Siri key','siri')+'<p class="note" style="padding:0 10px">The code opens everything here, so paste it only into this app. The Siri key can only add to-dos. <a href="setup.html#siri" target="_blank" rel="noopener">Siri steps</a></p>'
  +(Cal.state==='ok'?'<label>Calendars</label>'+Cal.list.map((c,i)=>'<div class="calrow"><span>'+esc(c.name)+'</span><div class="seg">'+[['Personal','personal'],['Work','work'],['Hide','hide']].map(([n,x])=>B('calscope',n,{v:i+'|'+x,c:sc(c)===x?'on':''})).join('')+'</div></div>').join('')+'<label for="s_joint">Joint calendar</label><select class="fld" id="s_joint"><option value="">Not set</option>'+Cal.list.filter(c=>!c.primary&&c.canWrite).map(c=>'<option value="'+esc(c.id)+'"'+(c.id===st.joint?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select><label for="s_people">Names that also mean the joint calendar</label><input class="fld" id="s_people" value="'+esc(st.people)+'" placeholder="Separate names with commas">':'<p class="note">'+esc(Cal.warn||'Loading calendars…')+'</p>')
  +'<div style="margin-top:12px">'+act('unlink','x','Disconnect this device','','red')+'</div>'
 :'<form data-form="link"><p class="note">Connecting turns on your calendar, alerts, Gmail, Spanish cards, and sync between your Mac and iPhone. <a href="setup.html" target="_blank" rel="noopener">Set up the Google side</a> once, then paste what it gives you. On a second device, paste the copied code in the first box.</p><label for="l_url">Web app address or copied code</label><input class="fld" id="l_url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec"><label for="l_key">Key</label><input class="fld" id="l_key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Not needed with a copied code"><p class="note" id="l_err" role="alert" style="color:var(--late)"></p><div class="foot"><span></span><button class="pill pri">Connect</button></div></form>')}
async function connect(f){const b=$('.pri',f),err=$('#l_err');b.disabled=true;b.textContent='Connecting…';err.textContent='';
 try{await Cloud.connect($('#l_url').value,$('#l_key').value);Store.addAlerts();hide();toast('Connected');refresh();loadCalendars();ES.sync()}
 catch(e){err.textContent={bad_link:'That doesn’t look right. The address starts with https://script.google.com/macros/s/ and ends with /exec, and the key is 64 letters and numbers.',bad_key:'The script answered, but the key doesn’t match. Copy it again.',offline:'You’re offline.'}[e.code]||'No answer from that address. In Apps Script, check that the web app’s access is set to Anyone.';b.disabled=false;b.textContent='Connect'}}
async function copyText(v,el){const say=t=>{const n=el.lastChild;const was=n.textContent;n.textContent=t;setTimeout(()=>{n.textContent=was},2500)};
 try{let text=Cloud.code();if(v==='siri'){const get=Cloud.call('siri_key').then(r=>r.key);if(window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'text/plain':get.then(k=>new Blob([k],{type:'text/plain'}))})]);say('Copied');return}text=await get}await navigator.clipboard.writeText(text);say('Copied')}
 catch(e){say(e?.code==='bad_action'||Cloud.old()?'Update your Google script first':'That didn’t copy. Try again.')}}
/* One line under the header, only when something needs you. */
function notice(){const s=Cloud.status(),x=s==='bad_key'?['Your sync key was refused.','settings','Fix it']:s==='google'?['Google couldn’t save your changes. They’re safe on this device.','resync','Try again']:Cloud.link()&&Cloud.old()?['Update your Google script to sync stickies, photos and files. They’re only on this device for now.','settings','See how']:null;
 return x?'<div class="notice" role="status"><span>'+x[0]+'</span>'+B(x[1],x[2])+'</div>':''}
/* ---------- start, and changes from other devices ---------- */
/* Redraw only when it can't interrupt a drag, or a form that's being filled in. */
let stale=false;
const busyUI=()=>drag||press||Date.now()-rollAt<400||comp||sheet&&!['settings','file'].includes(sheet.k)||mic||document.activeElement?.closest?.('.addrow')&&document.activeElement.value||document.activeElement?.id==='sname'||document.activeElement?.closest?.('.sheet form');
function soft(){if(busyUI()){stale=true;return}stale=false;const f=document.activeElement?.closest?.('.addrow')?.dataset.form;render();if(f)$('[data-form="'+f+'"] input')?.focus({preventScroll:true})}
function refresh(){if(drag){stale=true;return}Store.flush();Store.load();D=Store.D;undoSnap=null;if(toastS?.u){toastS=null;$('.toast')?.remove()}if(open&&!stk(open))open=null;soft()}
setInterval(()=>{if(stale&&!busyUI())refresh()},1000);
let lastSync='';
Cloud.listen({data:refresh,connect:Store.meet,status:s=>{const l=$('#syncLine');if(l)l.textContent=SYNC[s]||'';const was=lastSync;lastSync=s;if([was,s].some(x=>['off','bad_key','google'].includes(x))&&was!==s||s==='ok'&&Cloud.old()!==!!$('.notice'))soft();if(s==='ok'&&Cal.state==='bad')loadCalendars()},
 gaveUp:j=>toast(j.action==='create_event'?'The alert for “'+j.input.summary+'” wasn’t added.':/_file$/.test(j.action)?'One file change didn’t reach Drive.':'One alert on Google Calendar didn’t change.')});
/* A phone's keyboard covers the page instead of resizing it, so the app shrinks to the part that still shows. */
const VV=window.visualViewport,root=document.documentElement;let kbN='';
function keyboard(){if(!VV)return;const t=document.activeElement,typing=t?.matches?.('input,textarea'),on=!wide()&&VV.scale<1.05&&root.clientHeight-VV.height>120&&(typing||root.classList.contains('kb')&&t!==document.body),n=on?Math.round(VV.offsetTop)+'|'+Math.round(VV.height):'';if(n===kbN)return;kbN=n;root.classList.toggle('kb',on);if(comp)setTimeout(paintSlot,60);root.style.setProperty('--vt',on?Math.round(VV.offsetTop)+'px':'0px');root.style.setProperty('--vh',on?Math.round(VV.height)+'px':'100dvh');
 if(on&&typing&&t.offsetHeight<160)requestAnimationFrame(()=>t.scrollIntoView({block:'nearest'}))}
if(VV){VV.addEventListener('resize',keyboard);VV.addEventListener('scroll',keyboard);document.addEventListener('focusin',()=>setTimeout(keyboard,60));document.addEventListener('focusout',()=>setTimeout(keyboard,60))}
let told=false;Store.onNoAlert(()=>told||(told=true)&&setTimeout(()=>toast('Saved without an alert. Connect Google in Settings to get alerts.'),50));
ES.listen(()=>{if(!rev)soft()});
function wake(){if(document.hidden)return;const n=iso(new Date());if(n!==TODAY){const was=TODAY;TODAY=n;if(day===was||day<n)day=n;if(app())app().dataset.k='';soft();loadNear()}else if(!drag&&ui.view==='today'&&!open)reTL();Cloud.sync();Cloud.flush();if(Date.now()-ES.at()>6e5&&!rev)ES.sync()}
setInterval(wake,60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){Store.flush();Cloud.sync()}else{wake();loadNear()}});
addEventListener('pagehide',()=>Store.flush());
document.fonts?.ready.then(fit);
Store.load();D=Store.D;render();Cloud.sync();loadCalendars();ES.sync();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?app').catch(()=>{});
