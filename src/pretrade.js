/* ==== pretrade.js (v149, TODO #309): execution-discipline guard. A 6-item pre-trade checklist shown before a trade is saved to the journal;
   the score is stored on the entry (entry.checklist = {items:{...}, score, skipped}) and the journal shows avg R by checklist score so the
   owner can see what skipping items costs. Items follow the jtrader self-sabotage cycle: setup in model / confirmation present / fixed risk /
   invalidation written / no revenge / no session limit hit. ==== */
(function(){
const fa=()=>(localStorage.getItem('fc_lang')||'fa')==='fa';
const ITEMS=[['model','ستاپ در مدل/پلی‌بوک من است (نه «چون حرکت کرد»)','Setup is in my playbook (not "because it moved")'],
 ['confirm','تأیید واقعی دارم (CISD/MSS/ریتست با حجم)، نه حدس','Real confirmation present (CISD/MSS/retest with volume), not a guess'],
 ['risk','ریسک ثابت و ≤ سقف تعیین‌شده؛ سایز از استاپ محاسبه شد','Fixed risk ≤ my cap; size was derived from the stop'],
 ['invalid','ابطال نوشته شده: کجا اشتباهم ثابت می‌شود و چه می‌کنم','Invalidation written: where I am wrong and what I do then'],
 ['revenge','این معامله جبران ضرر قبلی یا FOMO نیست','This is not revenge for the last loss or FOMO'],
 ['limit','به سقف روزانه (-2R / ۳ ضرر) یا سقف تعداد معاملات نرسیده‌ام','Daily stop (-2R / 3 losses) or trade-count cap not hit']];
function preTrade(cb,ctx){try{const old=document.getElementById('ptWrap');if(old)old.remove();const w=document.createElement('div');w.id='ptWrap';w.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
  const F=fa();w.innerHTML=`<div style="background:var(--card,#1c2230);color:var(--text,#eee);border-radius:12px;max-width:460px;width:100%;padding:16px;direction:${F?'rtl':'ltr'};font-size:14px"><div style="font-weight:700;margin-bottom:8px">${F?'🧭 چک‌لیست پیش از معامله':'🧭 Pre-trade checklist'}</div>
  ${ITEMS.map(it=>`<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0;cursor:pointer"><input type="checkbox" data-k="${it[0]}" style="margin-top:3px"><span>${F?it[1]:it[2]}</span></label>`).join('')}
  ${ctx&&ctx.rr!=null&&ctx.rr<2?`<div class="hint" style="color:var(--yellow,#b45309);margin-top:6px">${F?'⚠️ R:R کمتر از ۲ است — طبق TradeDesk این کارت حداکثر B است.':'⚠️ R:R below 2 — per TradeDesk this card is at most grade B.'}</div>`:''}
  <div id="ptScore" class="hint" style="margin-top:8px"></div>
  <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button id="ptOk" class="primary" style="flex:1">${F?'ذخیره':'Save'}</button><button id="ptSkip" style="flex:1">${F?'ذخیره بدون چک‌لیست':'Save without checklist'}</button><button id="ptCancel">${F?'انصراف':'Cancel'}</button></div></div>`;
  document.body.appendChild(w);const boxes=[...w.querySelectorAll('input[type=checkbox]')];const sc=()=>boxes.filter(b=>b.checked).length;const paint=()=>{const s=sc();w.querySelector('#ptScore').textContent=(F?'امتیاز: ':'Score: ')+s+'/6'+(s<6?(F?' — هر مورد تیک‌نخورده یک دلیل برای معامله نکردن است':' — every unticked item is a reason not to trade'):'');};boxes.forEach(b=>b.onchange=paint);paint();
  const done=(skip)=>{const items={};boxes.forEach(b=>items[b.dataset.k]=b.checked);const s=sc();w.remove();cb(skip?{skipped:true,score:null,items:null}:{skipped:false,score:s,items});};
  w.querySelector('#ptOk').onclick=()=>done(false);w.querySelector('#ptSkip').onclick=()=>done(true);w.querySelector('#ptCancel').onclick=()=>w.remove();}catch(e){cb(null);}}
/* stats helper for the journal: avg R by checklist score bucket */
function checklistStats(J){const b={full:[],partial:[],skipped:[]};(J||[]).forEach(x=>{if(x.status!=='closed'||x.rMult==null)return;const c=x.checklist;if(!c||c.skipped)b.skipped.push(+x.rMult);else if(c.score===6)b.full.push(+x.rMult);else b.partial.push(+x.rMult);});const agg=a=>a.length?{n:a.length,avgR:+(a.reduce((s,v)=>s+v,0)/a.length).toFixed(2)}:{n:0,avgR:null};return {full:agg(b.full),partial:agg(b.partial),skipped:agg(b.skipped)};}
window.preTrade=preTrade;window.checklistStats=checklistStats;window.PRETRADE_ITEMS=ITEMS;
})();
