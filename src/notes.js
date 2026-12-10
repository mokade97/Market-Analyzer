/* ==== notes.js (v145): per-symbol trader notebook. Notes live in localStorage `fc_notes` = {SYM:[{id,t,u,txt}]} and follow the
   symbol everywhere: 📝 button in the built-in chart bar, badge + preview on screener/watchlist rows, box on the detail page,
   and a TRADER NOTES block in the AI coach context. Included in settings export/import. ==== */
(function(){
const KEY='fc_notes';
const fa=()=>(typeof lang!=='undefined'?lang:(localStorage.getItem('fc_lang')||'fa'))==='fa';
const T=()=>fa()?{title:'📝 دفترچهٔ نماد',ph:'یادداشت… (سطح، سناریو، دلیل ورود، چیزی که باید یادت بماند)',add:'➕ افزودن',save:'💾 ذخیره',cancel:'انصراف',edit:'ویرایش',del:'حذف',empty:'هنوز یادداشتی برای این نماد نداری.',confirm:'این یادداشت حذف شود؟',close:'بستن',count:n=>`${n} یادداشت`,saved:'ذخیره شد',pin:'سنجاق',unpin:'برداشتن سنجاق',all:'همهٔ نمادها',alertOn:'هشدار',alertOff:'هشدار فعال',alertHint:'🔔 هشدار خودکار فقط برای یک شرط روشنِ عددیِ قیمت است؛ عبور/ورود/لمسِ تازه روی کندل بسته. شرط مبهم، اندیکاتوری یا چندبخشی عمداً رد می‌شود؛ AI فقط تأیید ثانویه است.'}
 :{title:'📝 Symbol notebook',ph:'Note… (level, scenario, entry reason, anything to remember)',add:'➕ Add',save:'💾 Save',cancel:'Cancel',edit:'Edit',del:'Delete',empty:'No notes for this symbol yet.',confirm:'Delete this note?',close:'Close',count:n=>`${n} note${n>1?'s':''}`,saved:'Saved',pin:'Pin',unpin:'Unpin',all:'all symbols',alertOn:'Alert',alertOff:'Alert on',alertHint:'🔔 Automatic alerts require one clear numeric price rule and a fresh crossing/range-entry/wick-touch on a closed candle. Vague, indicator-based, or compound rules are deliberately skipped; AI is only a secondary confirmation.'};
const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9._:\-]/g,'');
const load=()=>{try{const o=JSON.parse(localStorage.getItem(KEY)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}};
const save=o=>{localStorage.setItem(KEY,JSON.stringify(o));document.dispatchEvent(new CustomEvent('fc-notes-changed'));};
const sorted=a=>a.map((n,i)=>[n,i]).sort((x,y)=>(y[0].pin?1:0)-(x[0].pin?1:0)||(y[0].u||y[0].t)-(x[0].u||x[0].t)||y[1]-x[1]).map(x=>x[0]);
function list(sym){const o=load();return sorted((o[norm(sym)]||[]).filter(n=>!n.del));}
function count(sym){return (load()[norm(sym)]||[]).filter(n=>!n.del).length;}
function add(sym,txt){sym=norm(sym);txt=String(txt||'').trim();if(!sym||!txt)return null;const o=load();const n={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),t:Date.now(),u:Date.now(),txt};(o[sym]=o[sym]||[]).push(n);save(o);return n;}
function edit(sym,id,txt){sym=norm(sym);const o=load();const n=(o[sym]||[]).find(x=>x.id===id&&!x.del);if(!n)return false;txt=String(txt||'').trim();if(!txt)return del(sym,id);n.txt=txt;n.u=Date.now();save(o);return true;}
function del(sym,id){sym=norm(sym);const o=load();if(!o[sym])return false;const n=o[sym].find(x=>x.id===id);if(!n)return false;/* v147: tombstone so the delete syncs to other devices */n.del=true;n.u=Date.now();n.txt='';delete n.alert;delete n.pin;save(o);return true;}
function pin(sym,id){sym=norm(sym);const o=load();const n=(o[sym]||[]).find(x=>x.id===id);if(!n)return false;n.pin=!n.pin;save(o);return true;}
function setAlert(sym,id,on,tf){sym=norm(sym);const o=load();const n=(o[sym]||[]).find(x=>x.id===id);if(!n)return false;n.alert=!!on;if(tf)n.tf=tf;if(!n.alert){delete n.alert;}save(o);return true;}
function symbols(){const o=load();return Object.keys(o).filter(s=>o[s].some(n=>!n.del));}
const dt=t=>{const d=new Date(t);return d.toISOString().slice(0,10)+' '+d.toISOString().slice(11,16);};
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
/* short one-line preview for list rows */
function preview(sym,max){const a=list(sym);if(!a.length)return '';const s=a[0].txt.replace(/\s+/g,' ');return (s.length>(max||70)?s.slice(0,max||70)+'…':s)+(a.length>1?` (+${a.length-1})`:'');}
function badge(sym){const n=count(sym);if(!n)return '';return `<span class="pat n fc-notebadge" data-notes="${esc(norm(sym))}" title="${esc(T().count(n))}">📝 ${n}</span>`;}
/* text for the AI coach */
function text(sym){const a=list(sym);if(!a.length)return '';return `\nTRADER NOTES for ${norm(sym)} (the trader's own notebook, newest first — treat as the trader's plan/levels; refer to them by content when relevant, never contradict them silently):\n`+a.slice(0,8).map(n=>`- [${dt(n.u||n.t)}]${n.pin?' 📌':''}${n.alert?' 🔔ALERT('+(n.tf||'4H')+')':''} ${n.txt.replace(/\s+/g,' ').slice(0,300)}`).join('\n');}
/* ---- UI: modal panel (view / add / edit / delete) ---- */
let modal=null;
function close(){if(modal){modal.remove();modal=null;}}
function open(sym,opts){sym=norm(sym);if(!sym)return;opts=opts||{};close();const t=T();const rtl=fa();
  modal=document.createElement('div');modal.className='fc-notes-modal';modal.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:0;';
  modal.innerHTML=`<div class="fc-notes-box" style="background:var(--card,#171e2e);color:var(--txt,#e8ecf4);font-size:13px;border-radius:14px 14px 0 0;width:100%;max-width:720px;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 -4px 30px rgba(0,0,0,.5);direction:${rtl?'rtl':'ltr'}">
   <div style="display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--border,#334155)"><b style="flex:1">${t.title} · <span style="direction:ltr;unicode-bidi:isolate">${esc(sym)}</span></b><span class="hint" id="fcnCount" style="margin:0"></span><button class="ghost" id="fcnClose" style="padding:4px 10px">✕</button></div>
   <div style="padding:10px 14px;border-bottom:1px solid var(--border,#334155)"><textarea id="fcnTa" rows="3" placeholder="${esc(t.ph)}" style="width:100%;box-sizing:border-box;background:var(--card2,#1e2739);color:var(--txt);font-size:13px;border:1px solid var(--border,#334155);border-radius:8px;padding:8px;font:inherit;resize:vertical"></textarea>
    <div style="display:flex;gap:6px;margin-top:6px;align-items:center"><button class="primary" id="fcnAdd" style="padding:8px 16px;border-radius:10px;font-size:13px">${t.add}</button><button class="primary" id="fcnCancel" style="display:none;padding:8px 14px;border-radius:10px;font-size:13px;opacity:.75">${t.cancel}</button><span class="hint" style="margin:0;flex:1">${fa()?'Ctrl+Enter = ذخیره':'Ctrl+Enter = save'} · ${esc(t.alertHint)}</span></div></div>
   <div id="fcnList" style="overflow:auto;padding:8px 14px 14px;flex:1"></div></div>`;
  document.body.appendChild(modal);
  const $=id=>modal.querySelector('#'+id);const ta=$('fcnTa');let editing=null;
  const render=()=>{const a=list(sym);$('fcnCount').textContent=a.length?t.count(a.length):'';$('fcnList').innerHTML=a.length?a.map(n=>`<div class="fcn-item" data-id="${n.id}" style="background:var(--card2,#1e2739);border:1px solid var(--border,#334155);border-radius:10px;padding:8px 10px;margin-bottom:6px${n.pin?';border-color:var(--yellow,#f59e0b)':''}${n.alert?';box-shadow:inset 3px 0 0 var(--acc,#4f8cff)':''}">
     <div style="white-space:pre-wrap;word-break:break-word;line-height:1.6;color:var(--txt);font-size:13px">${n.pin?'📌 ':''}${n.alert?'🔔 ':''}${esc(n.txt)}</div>
     <div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap"><span class="hint" style="margin:0;direction:ltr;unicode-bidi:isolate;font-size:11px">${dt(n.u||n.t)}</span><span style="flex:1"></span><select data-act="tf" title="TF" style="font:inherit;font-size:12px;padding:4px 6px;border-radius:10px;background:var(--card,#171e2e);color:var(--txt);border:1px solid var(--border)">${['15m','1H','4H','1D'].map(x=>`<option${(n.tf||'4H')===x?' selected':''}>${x}</option>`).join('')}</select><button class="primary" data-act="alert" title="${esc(t.alertHint)}" style="padding:6px 12px;border-radius:10px;font-size:12px${n.alert?'':';opacity:.6'}">🔔 ${n.alert?t.alertOff:t.alertOn}</button><button class="primary" data-act="pin" style="padding:6px 12px;border-radius:10px;font-size:12px${n.pin?'':';opacity:.8'}">📌 ${n.pin?t.unpin:t.pin}</button><button class="primary" data-act="edit" style="padding:6px 12px;border-radius:10px;font-size:12px">✏️ ${t.edit}</button><button class="primary" data-act="del" style="padding:6px 12px;border-radius:10px;font-size:12px;background:var(--red,#ef4444)">🗑 ${t.del}</button></div></div>`).join(''):`<div class="hint" style="text-align:center">${t.empty}</div>`;};
  const commit=()=>{const v=ta.value.trim();if(!v)return;if(editing){edit(sym,editing,v);editing=null;$('fcnAdd').textContent=t.add;$('fcnCancel').style.display='none';}else add(sym,v);ta.value='';render();if(typeof toast==='function')toast(t.saved);};
  $('fcnAdd').onclick=commit;ta.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();commit();}};
  $('fcnCancel').onclick=()=>{editing=null;ta.value='';$('fcnAdd').textContent=t.add;$('fcnCancel').style.display='none';};
  $('fcnClose').onclick=close;modal.addEventListener('pointerdown',e=>{if(e.target===modal)close();});
  $('fcnList').onchange=e=>{const a=e.target.closest('select[data-act="tf"]');if(!a)return;const id=a.closest('.fcn-item').dataset.id;const n=list(sym).find(x=>x.id===id);if(n)setAlert(sym,id,n.alert,a.value);};
  $('fcnList').onclick=e=>{const a=e.target.closest('[data-act]');if(!a||a.tagName==='SELECT')return;e.preventDefault();const id=a.closest('.fcn-item').dataset.id;const n=list(sym).find(x=>x.id===id);if(!n)return;
    if(a.dataset.act==='alert'){const tf=a.closest('.fcn-item').querySelector('select[data-act="tf"]').value;setAlert(sym,id,!n.alert,tf);render();if(!n.alert&&typeof toast==='function')toast(t.alertHint);return;}
    if(a.dataset.act==='del'){if(confirm(t.confirm)){del(sym,id);render();}}
    else if(a.dataset.act==='pin'){pin(sym,id);render();}
    else{editing=id;ta.value=n.txt;ta.focus();$('fcnAdd').textContent=t.save;$('fcnCancel').style.display='';}};
  render();if(opts.focus!==false)setTimeout(()=>ta.focus(),50);}
/* inline read-only box (detail page): newest 3 + open button */
function boxHtml(sym){const a=list(sym);const t=T();return `<div class="item wide" style="margin-top:8px;padding:8px 10px"><div style="display:flex;align-items:center;gap:6px"><b style="flex:1">${t.title}</b><span class="hint" style="margin:0">${a.length?t.count(a.length):''}</span><button class="ghost" data-notes-open="${esc(norm(sym))}" style="padding:3px 10px;font-size:12px">${a.length?'✏️':t.add}</button></div>${a.length?a.slice(0,3).map(n=>`<div class="hint" style="margin:4px 0 0;white-space:pre-wrap;word-break:break-word">${n.pin?'📌 ':''}${esc(n.txt.length>160?n.txt.slice(0,160)+'…':n.txt)} <span style="opacity:.6;direction:ltr;unicode-bidi:isolate;font-size:10px">${dt(n.u||n.t).slice(0,10)}</span></div>`).join(''):`<div class="hint" style="margin:4px 0 0">${t.empty}</div>`}</div>`;}
/* delegated click for any [data-notes] / [data-notes-open] element anywhere in the app */
document.addEventListener('click',e=>{const el=e.target.closest('[data-notes-open],[data-notes]');if(!el)return;e.preventDefault();e.stopPropagation();open(el.dataset.notesOpen||el.dataset.notes);},true);
window.symNotes={KEY,list,count,add,edit,del,pin,setAlert,symbols,preview,badge,text,open,close,boxHtml,norm};
})();
