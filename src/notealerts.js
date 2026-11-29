/* ==== notealerts.js (v146): AI-confirmed alerts from the symbol notebook.
   A note flagged 🔔 (note.alert=true, note.tf) is a CONDITION. Every `every` minutes (and on demand) the engine fetches closed
   candles for each symbol that has alert-notes, builds a compact market context (last 40 candles, EMA20/50/200, RSI, ATR, swing
   highs/lows, last candle pattern) and asks Gemini — JSON only — whether each condition is MET right now. A match with
   confidence ≥ `minConf` becomes an alert: in-app list (only these alerts), toast + system notification, and Telegram (Bot API,
   token/chat stored locally in fc_tg_token / fc_tg_chat). De-dup: one alert per note per closed bar + cooldown (default 6 bars).
   Report-only: it never trades. ==== */
(function(){
const $=id=>document.getElementById(id);
const LS=k=>localStorage.getItem(k);
const fa=()=>(typeof lang!=='undefined'?lang:(LS('fc_lang')||'fa'))==='fa';
const T=()=>fa()?{title:'🔔 هشدارهای دفترچه (تأیید AI)',hint:'یادداشت‌هایی که در دفترچهٔ نماد با 🔔 علامت زده‌اید به‌عنوان «شرط» هر چند دقیقه با کندل‌های بسته بررسی می‌شوند؛ هوش مصنوعی فقط وقتی تطابق را تأیید کند، اینجا، با نوتیفیکیشن و در تلگرام هشدار می‌گیرید. بدون معامله.',on:'فعال',every:'هر چند دقیقه',minConf:'حداقل اطمینان AI ٪',cool:'سکوت بعد از هشدار (کندل)',tgTok:'توکن ربات تلگرام',tgChat:'chat_id تلگرام',tgTest:'📨 تست تلگرام',check:'🔍 بررسی الان',clear:'پاک کردن فهرست',empty:'هنوز هشداری ثبت نشده. در دفترچهٔ نماد یک یادداشت را 🔔 کنید.',noCond:'هیچ یادداشتِ 🔔 نداری.',noKey:'کلید Gemini در تنظیمات نیست.',checking:'در حال بررسی',done:'بررسی شد',conds:'شرط فعال',open:'چارت',matched:'✅ تطابق',sent:'تلگرام ارسال شد',tgFail:'ارسال تلگرام ناموفق',tgMissing:'توکن/چت تلگرام خالی است',seenBtn:'دیده شد',ack:'همه دیده شد'}
 :{title:'🔔 Notebook alerts (AI-confirmed)',hint:'Notes you flag with 🔔 in a symbol notebook are treated as CONDITIONS and checked every few minutes on closed candles; only when the AI confirms a match you get an alert here, as a notification and on Telegram. No trading.',on:'Enabled',every:'Every N minutes',minConf:'Min AI confidence %',cool:'Quiet after alert (bars)',tgTok:'Telegram bot token',tgChat:'Telegram chat_id',tgTest:'📨 Test Telegram',check:'🔍 Check now',clear:'Clear list',empty:'No alerts yet. Flag a note with 🔔 in a symbol notebook.',noCond:'No 🔔 notes.',noKey:'No Gemini key in settings.',checking:'Checking',done:'Checked',conds:'active conditions',open:'Chart',matched:'✅ match',sent:'Telegram sent',tgFail:'Telegram send failed',tgMissing:'Telegram token/chat empty',seenBtn:'Seen',ack:'Mark all seen'};
const cfg=()=>({on:LS('fc_na_on')==='1',every:Math.max(5,+(LS('fc_na_every')||15)),minConf:Math.min(100,Math.max(50,+(LS('fc_na_conf')||70))),cool:Math.max(1,+(LS('fc_na_cool')||6)),tok:(LS('fc_tg_token')||'').trim(),chat:(LS('fc_tg_chat')||'').trim()});
let log=(()=>{try{const a=JSON.parse(LS('fc_na_log')||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}})();
let seen=(()=>{try{const o=JSON.parse(LS('fc_na_seen')||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}})();   /* noteId -> {bar, until} */
const save=()=>{log=log.slice(0,100);try{localStorage.setItem('fc_na_log',JSON.stringify(log));localStorage.setItem('fc_na_seen',JSON.stringify(seen));}catch(e){}};
let timer=null,running=false;
/* ---- conditions = alert-flagged notes grouped by symbol|tf ---- */
function conditions(){const N=window.symNotes;if(!N)return [];const out=[];N.symbols().forEach(s=>N.list(s).forEach(n=>{if(n.alert)out.push({sym:s,tf:n.tf||'4H',id:n.id,txt:n.txt});}));return out;}
function groups(){const g={};conditions().forEach(c=>{(g[c.sym+'|'+c.tf]=g[c.sym+'|'+c.tf]||[]).push(c);});return g;}
/* ---- compact market context (closed candles only) ---- */
const emaA=(a,p)=>{const k=2/(p+1);let e=null;return a.map(v=>e=e==null?v:v*k+e*(1-k));};
const rsiA=(c,p=14)=>{let g=0,l=0;const out=[];for(let i=1;i<c.length;i++){const d=c[i]-c[i-1];if(i<=p){g+=Math.max(d,0);l+=Math.max(-d,0);if(i===p){g/=p;l/=p;}out.push(null);continue;}g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p;out.push(l?100-100/(1+g/l):100);}out.unshift(null);return out;};
function context(sym,tf,k){const n=k.length;const c=k.map(x=>x.c);const e20=emaA(c,20),e50=emaA(c,50),e200=emaA(c,200),r=rsiA(c);let atr=0;for(let i=n-14;i<n;i++)atr+=Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c));atr/=14;
  const piv=[];for(let i=n-60;i<n-2;i++){if(i<2)continue;if(k[i].h>k[i-1].h&&k[i].h>k[i-2].h&&k[i].h>k[i+1].h&&k[i].h>k[i+2].h)piv.push('H '+k[i].h+' ('+(n-1-i)+' bars ago)');if(k[i].l<k[i-1].l&&k[i].l<k[i-2].l&&k[i].l<k[i+1].l&&k[i].l<k[i+2].l)piv.push('L '+k[i].l+' ('+(n-1-i)+' bars ago)');}
  const last=k[n-1];const p=x=>+(+x).toPrecision(7);const rows=k.slice(-40).map(x=>`${new Date(x.t).toISOString().slice(0,16).replace('T',' ')} O${p(x.o)} H${p(x.h)} L${p(x.l)} C${p(x.c)} V${Math.round(x.v)}`).join('\n');
  const hi20=Math.max(...k.slice(-20).map(x=>x.h)),lo20=Math.min(...k.slice(-20).map(x=>x.l));
  return `SYMBOL ${sym} TF ${tf} (UTC, closed candles only; the LAST row is the most recent CLOSED candle)\nlast_close ${p(last.c)} · EMA20 ${p(e20[n-1])} · EMA50 ${p(e50[n-1])} · EMA200 ${p(e200[n-1])} · RSI14 ${r[n-1]==null?'-':r[n-1].toFixed(1)} · ATR14 ${p(atr)} · 20-bar high ${p(hi20)} low ${p(lo20)}\nrecent swing pivots: ${piv.slice(-8).join('; ')||'-'}\nLAST 40 CANDLES:\n${rows}`;}
function prompt(ctx,conds){return `You are a strict trade-alert checker. Below is the market context and a list of CONDITIONS written by the trader in their notebook (Persian or English, free text — levels, scenarios, "if X then Y", invalidation rules). For EACH condition decide whether it is MET RIGHT NOW on the closed candles (not "might be soon"). Rules: a close-above/below condition needs an actual CLOSE beyond the level; "touch/test" needs a wick reaching it; a level given approximately (e.g. "around 61k") tolerates ±0.3%; a condition that describes a plan with no checkable trigger → met=false, reason "no trigger". Never infer levels that are not in the note. Be conservative: when unsure, met=false.\n\n${ctx}\n\nCONDITIONS:\n${conds.map((c,i)=>`${i+1}. [id ${c.id}] ${c.txt.replace(/\s+/g,' ').slice(0,400)}`).join('\n')}\n\nReturn ONLY JSON: {"results":[{"id":"...","met":true|false,"confidence":0-100,"trigger":"what exactly happened with prices and candle time","reason":"one short sentence in the language of the note"}]}`;}
function parse(j){try{const txt=(j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('');const m=txt.match(/\{[\s\S]*\}/);const o=JSON.parse(m?m[0]:txt);return Array.isArray(o.results)?o.results:[];}catch(e){return [];}}
/* ---- Telegram (browser → Bot API; CORS is allowed by api.telegram.org) ---- */
async function tg(text){const c=cfg();if(!c.tok||!c.chat)throw new Error(T().tgMissing);const r=await fetch(`https://api.telegram.org/bot${c.tok}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:c.chat,text,disable_web_page_preview:true})});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.description||('HTTP '+r.status));return true;}
function notify(title,body){try{if(!('Notification' in window)||Notification.permission!=='granted')return;navigator.serviceWorker?.ready.then(r=>r.showNotification(title,{body,icon:'./icon-192.png',tag:'na-'+Date.now()})).catch(()=>{try{new Notification(title,{body});}catch(e){}});}catch(e){}}
/* ---- one evaluation pass ---- */
async function checkOnce(manual){if(running)return;const G=groups();const keys=Object.keys(G);const st=$('naStatus');const t=T();if(!keys.length){if(st)st.textContent=t.noCond;return;}
  const key=typeof getKey==='function'?getKey():'';if(!key){if(st)st.textContent=t.noKey;if(manual&&window.toast)toast(t.noKey);return;}
  running=true;const c=cfg();let hits=0,checked=0;const started=Date.now();
  for(const gk of keys){const [sym,tf]=gk.split('|');const conds=G[gk];if(st)st.textContent=`${t.checking} ${sym} ${tf}…`;
    try{const raw=await (window.klinesAny?klinesAny(sym,tf,260):null);if(!raw||raw.length<60)continue;const k=raw.slice(0,-1);const barT=k[k.length-1].t;
      /* skip conditions still in cooldown / already alerted on this bar */
      const due=conds.filter(cd=>{const s=seen[cd.id];return !(s&&(s.bar===barT||(s.until&&barT<s.until)));});if(!due.length)continue;
      const body={system_instruction:{parts:[{text:'Answer with JSON only.'}]},contents:[{role:'user',parts:[{text:prompt(context(sym,tf,k),due)}]}],generationConfig:{temperature:0.1,response_mime_type:'application/json'}};
      let j;try{j=(await geminiWithRetry(key,typeof getModel==='function'?getModel():'gemini-2.5-flash',body,()=>{})).j;}catch(e){j=await geminiCall(typeof getModel==='function'?getModel():'gemini-2.5-flash',key,body);}
      const res=parse(j);checked+=due.length;const tfms={'15m':9e5,'1H':36e5,'4H':144e5,'1D':864e5}[tf]||144e5;
      res.forEach(r=>{const cd=due.find(x=>x.id===r.id);if(!cd)return;const conf=+r.confidence||0;seen[cd.id]={bar:barT,until:seen[cd.id]?.until||0};if(!(r.met===true&&conf>=c.minConf))return;
        seen[cd.id]={bar:barT,until:barT+c.cool*tfms};hits++;const px=k[k.length-1].c;const e={id:cd.id+'|'+barT,ts:Date.now(),bar:barT,sym,tf,note:cd.txt,conf,trigger:String(r.trigger||'').slice(0,300),reason:String(r.reason||'').slice(0,300),px,tg:null,ack:false};log.unshift(e);
        const title=`🔔 ${sym} ${tf} · ${t.matched} ${conf}%`;const body2=`${cd.txt.replace(/\s+/g,' ').slice(0,140)}\n→ ${e.trigger||e.reason}`;notify(title,body2);if(window.toast)toast(title);
        if(c.tok&&c.chat){tg(`${title}\n📝 ${cd.txt.replace(/\s+/g,' ').slice(0,300)}\n✅ ${e.trigger}\n💬 ${e.reason}\n💵 ${px} · ${new Date(barT).toISOString().slice(0,16).replace('T',' ')} UTC`).then(()=>{e.tg='ok';save();render();}).catch(err=>{e.tg='fail: '+err.message;save();render();});}});
    }catch(e){console.warn('notealerts',sym,tf,e);}
    await new Promise(r=>setTimeout(r,300));}
  save();render();if(st)st.textContent=`${t.done} ${checked} · ${hits} 🔔 · ${Math.round((Date.now()-started)/1000)}s · ${new Date().toLocaleTimeString()}`;localStorage.setItem('fc_na_last',String(Date.now()));running=false;}
/* ---- UI ---- */
function render(){const box=$('naLog');if(!box)return;const t=T();const cnt=$('naCount');if(cnt)cnt.textContent=`${conditions().length} ${t.conds}`;
  if(!log.length){box.innerHTML=`<div class="hint">${t.empty}</div>`;return;}
  const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  box.innerHTML=log.map(e=>`<div class="item wide" style="padding:8px 10px;border-${fa()?'right':'left'}:3px solid ${e.ack?'var(--border)':'var(--yellow)'}">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><b>🔔 ${esc(e.sym)}</b><span class="pill">${esc(e.tf)}</span><span class="pill" style="color:var(--green)">${t.matched} ${e.conf}%</span><span class="hint" style="margin:0;direction:ltr;unicode-bidi:isolate">${typeof fmtDT==='function'?fmtDT(e.ts):new Date(e.ts).toISOString()}</span><span style="flex:1"></span>${e.tg==='ok'?'<span class="pill">📨</span>':e.tg?`<span class="pill" style="color:var(--red)" title="${esc(e.tg)}">📨✗</span>`:''}</div>
    <div style="margin-top:4px;white-space:pre-wrap;word-break:break-word">📝 ${esc(e.note)}</div>
    <div class="hint" style="margin:4px 0 0">✅ ${esc(e.trigger)}${e.reason?` · ${esc(e.reason)}`:''} · <span style="direction:ltr;unicode-bidi:isolate">${e.px}</span></div>
    <div class="btns" style="margin-top:6px"><button class="primary" data-na-open="${esc(e.sym)}" data-tf="${esc(e.tf)}" style="padding:6px 12px;font-size:12px;border-radius:10px">📈 ${t.open}</button>${e.ack?'':`<button class="primary" data-na-ack="${esc(e.id)}" style="padding:6px 12px;font-size:12px;border-radius:10px;opacity:.8">${t.seenBtn}</button>`}</div></div>`).join('');
  box.querySelectorAll('[data-na-open]').forEach(b=>b.onclick=()=>{try{$('tvSym').value=b.dataset.naOpen.replace(/USDT$/,'');const tfv={'15m':'15','1H':'60','4H':'240','1D':'D'}[b.dataset.tf];if(tfv)$('tvInt').value=tfv;$('tvLoad').click();document.querySelector('[data-page="chart"],[data-tab="chart"]')?.click();}catch(e){}});
  box.querySelectorAll('[data-na-ack]').forEach(b=>b.onclick=()=>{const e=log.find(x=>x.id===b.dataset.naAck);if(e)e.ack=true;save();render();});}
function schedule(){clearInterval(timer);timer=null;const c=cfg();if(!c.on)return;timer=setInterval(()=>{if(navigator.onLine)checkOnce(false);},c.every*60000);const last=+(LS('fc_na_last')||0);if(Date.now()-last>c.every*60000)setTimeout(()=>checkOnce(false),8000);}
function init(){const host=$('awCard');if(!host||$('naCard'))return;const t=T();const c=cfg();const card=document.createElement('div');card.className='card';card.id='naCard';
  card.innerHTML=`<h2>${t.title}</h2><div class="hint">${t.hint}</div>
   <label class="chk" style="margin:8px 0"><input type="checkbox" id="naOn"${c.on?' checked':''}> <b>${t.on}</b> <span class="hint" id="naCount" style="margin:0 8px"></span></label>
   <div class="row3"><div class="field"><label>${t.every}</label><input type="number" id="naEvery" value="${c.every}" min="5" max="240" inputmode="numeric"></div><div class="field"><label>${t.minConf}</label><input type="number" id="naConf" value="${c.minConf}" min="50" max="100" inputmode="numeric"></div><div class="field"><label>${t.cool}</label><input type="number" id="naCool" value="${c.cool}" min="1" max="100" inputmode="numeric"></div></div>
   <div class="row3"><div class="field"><label>${t.tgTok}</label><input type="password" id="naTok" value="${c.tok.replace(/"/g,'&quot;')}" placeholder="123456:ABC…" style="direction:ltr" autocomplete="off"></div><div class="field"><label>${t.tgChat}</label><input type="text" id="naChat" value="${c.chat.replace(/"/g,'&quot;')}" placeholder="57151944" style="direction:ltr" inputmode="numeric"></div><div class="field"><label>&nbsp;</label><button class="ghost" id="naTgTest">${t.tgTest}</button></div></div>
   <div class="btns" style="margin-top:6px"><button class="primary" id="naCheck">${t.check}</button><button class="ghost" id="naAck">${t.ack}</button><button class="ghost" id="naClear">${t.clear}</button></div>
   <div class="hint" id="naStatus" style="margin:6px 0"></div><div id="naLog" style="display:flex;flex-direction:column;gap:6px"></div>`;
  host.parentNode.insertBefore(card,host);
  $('naOn').onchange=()=>{localStorage.setItem('fc_na_on',$('naOn').checked?'1':'0');if($('naOn').checked&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission();schedule();};
  [['naEvery','fc_na_every'],['naConf','fc_na_conf'],['naCool','fc_na_cool'],['naTok','fc_tg_token'],['naChat','fc_tg_chat']].forEach(([id,k])=>{$(id).onchange=()=>{localStorage.setItem(k,$(id).value.trim());if(id==='naEvery')schedule();};});
  $('naCheck').onclick=()=>checkOnce(true);$('naClear').onclick=()=>{log=[];save();render();};$('naAck').onclick=()=>{log.forEach(e=>e.ack=true);save();render();};
  $('naTgTest').onclick=async()=>{const b=$('naTgTest');b.disabled=true;try{localStorage.setItem('fc_tg_token',$('naTok').value.trim());localStorage.setItem('fc_tg_chat',$('naChat').value.trim());await tg('✅ Market Analyzer: notebook alerts connected.');toast(T().sent);}catch(e){toast(T().tgFail+': '+e.message);}b.disabled=false;};
  document.addEventListener('fc-notes-changed',render);render();schedule();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else setTimeout(init,0);
window.noteAlerts={conditions,context,prompt,parse,checkOnce,render,tg,_log:()=>log,_seen:()=>seen,_reset:()=>{log=[];seen={};save();}};
})();
