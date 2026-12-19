/* ==== ind4.js (v148): chart indicators built on the Lens engine.
   PAT    — #291 price-action patterns drawn on the chart: forming (dashed grey) and confirmed (close beyond the line) with Entry / SL / TP
            (Sattam rules: double/triple → SL mid extreme↔neckline, H&S → mid shoulders↔neckline, wedge/triangle/flag/pennant → last opposite swing,
            rectangle → box mid; TP = pattern height), cancel rules (close beyond the opposite side / SL → ✗, no breakout within 60 bars → dropped),
            5-factor breakout strength 0–100 (WillyAlgoTrader: penetration, body ratio, body commitment, volume, RSI side) and the per-symbol
            replay stats of patstats.js on every label. Drawn patterns are exposed to the AI coach as DRAWN_PATTERNS (window.patDraw.text()).
   TL v2  — #294 scored trendlines (Edo Trendlines Auto): every pair of the last 8 confirmed pivots is a candidate, score = touches×10 − crossings×15,
            break = close beyond the ±0.15·ATR zone after the 2nd anchor; qualify ≥3 touches, ≤2 crossings, within 6 ATR; diamond = first usable bar.
   MACRO  — #296 ICT macro windows (NY time, DST-aware) shaded on intraday charts.
   MONDAY — #301 Monday range + previous-week high/low with the weekly AMD phase label.
   CVD    — #298 cumulative volume delta (real taker volume on Binance, close-location proxy elsewhere) with EMA 20.
   All maths are own implementations. ==== */
(function(){
const L=window.LWChart;if(!L||!L.IND)return;const IND=L.IND,M=L.math;const {emaA,smaA,rsiA,atrA}=M;const X=window.ind2||{};const piv=X.piv;
const G='#26a69a',R='#ef5350',B='#2962ff',Y='#f59e0b',P='#a78bfa',C='#22d3ee',W='#94a3b8',O='#f97316';
const nul=n=>new Array(n).fill(null);const cl=k=>k.map(x=>x.c);const add=(id,d)=>{IND[id]=d;};const fa=()=>(localStorage.getItem('fc_lang')||'fa')==='fa';
const fx=v=>v>=1000?v.toFixed(1):v>=1?v.toFixed(3):v.toPrecision(4);
const lensOK=()=>!!(window.lens&&lens.chartPatterns&&lens.series);
const TFMS={'1m':6e4,'3m':18e4,'5m':3e5,'15m':9e5,'30m':18e5,'1H':36e5,'2H':72e5,'4H':144e5,'1D':864e5,'1W':6048e5};
const tfAlias=t=>({'1':'1m','3':'3m','5':'5m','15':'15m','30':'30m','60':'1H','120':'2H','240':'4H','D':'1D','W':'1W','1h':'1H','2h':'2H','4h':'4H','1d':'1D','1w':'1W'}[String(t??'')]||String(t??''));
const tfOf=(k,P)=>{const h=window.__tvLw||{},explicit=+(P&&P._chartMs)||0,own=TFMS[tfAlias(P&&P._chartTf)]||0,live=TFMS[tfAlias(h.tf)]||0;if(explicit>0)return explicit;if(own>0)return own;if(live>0)return live;return k&&k.length>2?Math.min(k[k.length-1].t-k[k.length-2].t,k[2].t-k[1].t):36e5;};

/* ---------- PAT ---------- */
const FA={DOUBLE_TOP:'سقف دوقلو',DOUBLE_BOTTOM:'کف دوقلو',TRIPLE_TOP:'سقف سه‌قلو',TRIPLE_BOTTOM:'کف سه‌قلو',HEAD_AND_SHOULDERS:'سر و شانه',INVERSE_HEAD_AND_SHOULDERS:'سر و شانهٔ معکوس',ASCENDING_TRIANGLE:'مثلث صعودی',DESCENDING_TRIANGLE:'مثلث نزولی',SYMMETRICAL_TRIANGLE:'مثلث متقارن',RISING_WEDGE:'کنج صعودی',FALLING_WEDGE:'کنج نزولی',BROADENING_MEGAPHONE:'مگافون',ASCENDING_BROADENING_WEDGE:'کنج پهن‌شوندهٔ صعودی',DESCENDING_BROADENING_WEDGE:'کنج پهن‌شوندهٔ نزولی',RECTANGLE:'مستطیل',ASCENDING_CHANNEL:'کانال صعودی',DESCENDING_CHANNEL:'کانال نزولی',BULL_FLAG:'پرچم صعودی',BEAR_FLAG:'پرچم نزولی',BULL_PENNANT:'پنانت صعودی',BEAR_PENNANT:'پنانت نزولی'};
const nice=n=>fa()?(FA[n]||n):n.replace(/_/g,' ').toLowerCase();
/* Sattam stop rules on the engine's geometry */
function planFor(p,brkI,k,A){const up=p.status==='BREAK_UP';const g=p.geo||{};let entry,sl,tp,h;
  if(/DOUBLE|TRIPLE|HEAD/.test(p.name)){entry=p.neckline;h=Math.abs(g.extreme-p.neckline);
    if(/HEAD/.test(p.name)){const sh=g.pts?(g.pts[0].p+g.pts[4].p)/2:g.extreme;sl=(sh+p.neckline)/2;}else sl=(g.extreme+p.neckline)/2;
    tp=up?entry+h:entry-h;}
  else{entry=up?p.upper:p.lower;h=p.height;const box=/RECTANGLE/.test(p.name);
    if(box)sl=(p.upper+p.lower)/2;else sl=up?(g.lastSwingL!=null?g.lastSwingL:p.lower):(g.lastSwingH!=null?g.lastSwingH:p.upper);
    tp=up?entry+h:entry-h;}
  /* sanity: SL must be on the opposite side of entry */
  if(up?sl>=entry:sl<=entry)sl=up?entry-Math.max(0.5*A,h/2):entry+Math.max(0.5*A,h/2);
  return {entry,sl,tp,h,rr:+(Math.abs(tp-entry)/Math.max(1e-9,Math.abs(entry-sl))).toFixed(2)};}
/* 5-factor breakout strength (WillyAlgoTrader) */
function strength(k,i,line,up,A,volS,rsi){const b=k[i];const rng=b.h-b.l||1e-9;const pen=Math.min(2,Math.abs(b.c-line)/A)/2;const body=Math.abs(b.c-b.o)/rng;const mid=(b.o+b.c)/2;const commit=(up?mid>line:mid<line)?1:0.3;const vol=volS[i]&&b.v>1.5*volS[i]?1:0.4;const r=rsi[i];const mom=r==null?0.6:((up?r>50:r<50)?1:0.4);
  const s=Math.round(100*(0.25*pen+0.15*body+0.15*commit+0.25*vol+0.2*mom));return {score:s,grade:s>=65?'STRONG':s>=35?'MEDIUM':'WEAK'};}
const patCache={};
function patCompute(k){if(!lensOK()||k.length<120)return {list:[],forming:[]};const h=window.__tvLw||{};const key=(h.sym||'')+'|'+(h.tf||'')+'|'+k.length+'|'+k[k.length-1].t;if(patCache[key])return patCache[key];
  const n=k.length;const S=lens.series(k);const volS=smaA(k.map(x=>x.v||0),20),rsi=rsiA(cl(k),14);const live={};const done=[];const MAXF=60;
  for(let Lb=80;Lb<n;Lb++){const A=S.atr[Lb];if(!A)continue;let cp=null;try{cp=lens.chartPatterns(k,Lb,A);}catch(e){}const now={};
    (cp&&cp.patterns||[]).forEach(p=>{now[p.name]=1;const brk=p.status==='BREAK_UP'||p.status==='BREAK_DOWN';let x=live[p.name];
      if(!x){if(brk)return;/* never saw it forming → ignore (hindsight) */live[p.name]={name:p.name,bias:p.bias,firstI:Lb,geo:p.geo,p,status:'FORMING'};return;}
      if(x.status==='FORMING'){x.p=p;x.geo=p.geo||x.geo;if(brk){const up=p.status==='BREAK_UP';const line=/DOUBLE|TRIPLE|HEAD/.test(p.name)?p.neckline:(up?p.upper:p.lower);const plan=planFor(p,Lb,k,A);const st=strength(k,Lb,line,up,A,volS,rsi);
          Object.assign(x,{status:'CONFIRMED',brkI:Lb,side:up?'LONG':'SHORT',plan,strength:st,line,A});}
        else if(Lb-x.firstI>MAXF){delete live[p.name];}}
    });
    /* forming patterns that disappeared from the detector are dropped; confirmed ones are tracked to TP / SL / timeout */
    Object.keys(live).forEach(nm=>{const x=live[nm];if(x.status==='FORMING'){if(!now[nm])delete live[nm];return;}
      const b=k[Lb];if(Lb===x.brkI)return;const up=x.side==='LONG';const hitSL=up?b.c<x.plan.sl:b.c>x.plan.sl;const hitTP=up?b.h>=x.plan.tp:b.l<=x.plan.tp;
      if(hitSL){x.status='STOPPED';x.endI=Lb;}else if(hitTP){x.status='TARGET';x.endI=Lb;}else if(Lb-x.brkI>80){x.status='EXPIRED';x.endI=Lb;}
      if(x.status!=='CONFIRMED'){done.push(x);delete live[nm];}});}
  const open=Object.values(live);const confirmed=[...done,...open.filter(x=>x.status==='CONFIRMED')].sort((a,b)=>a.brkI-b.brkI).slice(-6);const forming=open.filter(x=>x.status==='FORMING');
  const res={list:confirmed,forming};Object.keys(patCache).forEach(c=>{if(c.startsWith((h.sym||'')+'|'+(h.tf||'')+'|'))delete patCache[c];});patCache[key]=res;return res;}
let lastDrawn=[];
add('PAT',{group:'smc',label:'Price-action patterns: Entry / SL / TP + strength (Lens engine)',fa:'الگوهای پرایس‌اکشن روی چارت: ورود / حد ضرر / هدف + قدرت شکست (موتور لنز)',pane:'main',calc:k=>{const n=k.length;const sh=[],mk=[];lastDrawn=[];if(!lensOK())return {_shapes:sh};
  const {list,forming}=patCompute(k);const stats=(()=>{try{return window.patternStats?patternStats.current():null;}catch(e){return null;}})();
  const statTxt=nm=>{const b=stats&&stats.by&&stats.by[nm];return b?` · n${b.n} ${b.avgR>0?'+':''}${b.avgR}R`:'';};
  const geoLines=(x,col,dash,endI)=>{const p=x.p,g=x.geo||{};const tE=k[Math.min(n-1,endI)].t;
    if(g.pts){for(let q=1;q<g.pts.length;q++)sh.push({k:'seg',t1:k[g.pts[q-1].i].t,p1:g.pts[q-1].p,t2:k[g.pts[q].i].t,p2:g.pts[q].p,color:col,dash,w:1});
      const t1=k[g.pts[0].i].t;if(g.neckSlope!=null){const p1=g.pts[1].p,i1=g.pts[1].i;sh.push({k:'seg',t1:k[i1].t,p1,t2:tE,p2:p1+g.neckSlope*(Math.min(n-1,endI)-i1),color:col,dash:true,w:1,text:'neck'});}
      else sh.push({k:'hl',t1,t2:tE,p:p.neckline,color:col,dash:true,w:1,text:'neck',left:true});}
    else if(g.start!=null){const t1=k[g.start].t;sh.push({k:'seg',t1,p1:g.uStart,t2:tE,p2:g.uEnd,color:col,dash,w:1});sh.push({k:'seg',t1,p1:g.dStart,t2:tE,p2:g.dEnd,color:col,dash,w:1});}};
  forming.forEach(x=>{geoLines(x,'rgba(148,163,184,.75)',true,n-1);const g=x.geo||{};const ti=g.pts?g.pts[g.pts.length-1].i:(g.start!=null?g.start:x.firstI);const pr=g.pts?g.pts[g.pts.length-1].p:(x.p.upper||x.p.neckline);
    sh.push({k:'txt',t:k[Math.min(n-1,ti)].t,p:pr,text:nice(x.name)+' '+(fa()?'در حال شکل‌گیری':'forming'),color:W,above:x.bias!=='BULLISH'});lastDrawn.push({name:x.name,status:'FORMING',bias:x.bias,upper:x.p.upper||null,lower:x.p.lower||null,neckline:x.p.neckline||null,target_if_break:x.p.target||null});});
  list.forEach(x=>{const up=x.side==='LONG';const col=up?G:R;const endI=x.endI!=null?x.endI:n-1;const ok=x.status==='TARGET',bad=x.status==='STOPPED';geoLines(x,col,false,x.brkI);
    const t1=k[x.brkI].t,t2=k[endI].t;const pl=x.plan;
    sh.push({k:'hl',t1,t2,p:pl.entry,color:col,w:2,text:'Entry '+fx(pl.entry),left:true});sh.push({k:'hl',t1,t2,p:pl.sl,color:R,dash:true,w:1,text:'SL '+fx(pl.sl),left:true});sh.push({k:'hl',t1,t2,p:pl.tp,color:G,dash:true,w:1,text:'TP '+fx(pl.tp)+' (1:'+pl.rr+')',left:true});
    sh.push({k:'box',t1,t2,p1:pl.entry,p2:pl.sl,fill:'rgba(239,83,80,.08)'});sh.push({k:'box',t1,t2,p1:pl.entry,p2:pl.tp,fill:'rgba(38,166,154,.08)'});
    const tag=(ok?'✓ TP':bad?'✗ SL':x.status==='EXPIRED'?'⌛':'●')+' '+nice(x.name)+' · '+(fa()?'قدرت':'str')+' '+x.strength.score+' '+x.strength.grade+statTxt(x.name);
    mk.push({t:t1,side:up?'up':'dn',text:tag,color:col});
    lastDrawn.push({name:x.name,status:x.status,side:x.side,breakout_time:new Date(t1).toISOString().slice(0,16),bars_since_breakout:n-1-x.brkI,entry:+pl.entry.toPrecision(7),sl:+pl.sl.toPrecision(7),tp:+pl.tp.toPrecision(7),rr:pl.rr,strength:x.strength.score,strength_grade:x.strength.grade,symbol_stats:stats&&stats.by&&stats.by[x.name]||null});});
  return {_shapes:sh,_markers:mk};},colors:{}});
window.patDraw={list:()=>lastDrawn,text:()=>{const h=window.__tvLw;if(!h||!h.indOn||!h.indOn.includes('PAT')||!lastDrawn.length)return '';
  return `\nDRAWN_PATTERNS (PAT indicator is ON — these pattern lines, Entry/SL/TP levels and breakout-strength scores are ALREADY drawn on the trader's chart; refer to them by name, do not redraw them; FORMING = dashed grey, no trade yet; strength: penetration/body/commitment/volume/RSI 0–100, STRONG ≥65): ${JSON.stringify(lastDrawn)}`;}};

/* ---------- TL v2 (scored trendlines) ---------- */
add('TL',{group:'smc',label:'Auto Trendlines v2 (scored: touches×10 − crossings×15)',fa:'خط‌روند خودکار v2 (امتیاز: تاچ ×۱۰ − عبور ×۱۵، الماس = اولین کندل قابل استفاده)',pane:'main',calc:k=>{const n=k.length;if(n<80||!piv)return {_shapes:[]};const a=atrA(k,14);const pv=piv(k,8,Math.max(0,n-300));const H=pv.filter(p=>p.t==='H').slice(-8),Lo=pv.filter(p=>p.t==='L').slice(-8);const sh=[],mk=[];const An=a[n-1]||1;
  const scoreLine=(p1,p2,isH)=>{const sl=(p2.p-p1.p)/(p2.i-p1.i);const A=a[p2.i]||An;const z=0.15*A;let touches=0,cross=0,brk=null,lastTouch=-9,accepted=p2.i+8;
    for(let i=p1.i;i<n;i++){const lv=p1.p+sl*(i-p1.i);const b=k[i];const bodyHi=Math.max(b.o,b.c),bodyLo=Math.min(b.o,b.c);
      if(isH){if(b.c>lv+z){if(i>p2.i){brk=i;break;}else{cross++;continue;}}const wick=b.h;const touch=wick>=lv-z&&wick<=lv+2*z&&bodyHi<=lv+z;const crossing=(bodyHi>lv+z)||(wick>lv+2*z);if(crossing)cross++;else if(touch){if(i-lastTouch>1)touches++;lastTouch=i;}}
      else{if(b.c<lv-z){if(i>p2.i){brk=i;break;}else{cross++;continue;}}const wick=b.l;const touch=wick<=lv+z&&wick>=lv-2*z&&bodyLo>=lv-z;const crossing=(bodyLo<lv-z)||(wick<lv-2*z);if(crossing)cross++;else if(touch){if(i-lastTouch>1)touches++;lastTouch=i;}}}
    const now=p1.p+sl*(n-1-p1.i);const dist=Math.abs(now-k[n-1].c)/An;return {p1,p2,sl,touches,cross,brk,score:touches*10-cross*15,dist,isH,accepted};};
  const best=(arr,isH)=>{let out=[];for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const r=scoreLine(arr[i],arr[j],isH);if(r.touches>=3&&r.cross<=2)out.push(r);}
    const live=out.filter(r=>r.brk==null&&r.dist<=6).sort((x,y)=>y.score-x.score||y.p2.i-x.p2.i)[0];const broken=out.filter(r=>r.brk!=null).sort((x,y)=>y.brk-x.brk)[0];return {live,broken};};
  [best(H,true),best(Lo,false)].forEach(({live,broken},q)=>{const isH=q===0;const co=isH?R:G;
    if(live){const l=live;const accI=Math.min(n-1,l.accepted);const pa=l.p1.p+l.sl*(accI-l.p1.i),pe=l.p1.p+l.sl*(n-1-l.p1.i);
      sh.push({k:'seg',t1:k[l.p1.i].t,p1:l.p1.p,t2:k[accI].t,p2:pa,color:'rgba(148,163,184,.5)',dash:true,w:1});
      sh.push({k:'seg',t1:k[accI].t,p1:pa,t2:k[n-1].t,p2:pe,color:co,w:l.score>=40?2:1,ext:true,text:(isH?'R':'S')+' ×'+l.touches+(l.cross?' ⤫'+l.cross:'')+' · '+l.score});
      mk.push({t:k[accI].t,side:isH?'up':'dn',text:'◆ usable',color:co,shape:'circle',size:0.5});}
    if(broken){const l=broken;sh.push({k:'seg',t1:k[l.p1.i].t,p1:l.p1.p,t2:k[l.brk].t,p2:l.p1.p+l.sl*(l.brk-l.p1.i),color:'rgba(148,163,184,.6)',dash:true,w:1,text:(isH?'R':'S')+' ×'+l.touches+' broken'});}});
  return {_shapes:sh,_markers:mk};},colors:{}});

/* ---------- Session Suite: native NY-time session boxes/ranges + TDO/PDO ---------- */
add('SESSIONS',{group:'smc',label:'Session Suite · Asia / London / NY + experimental Asia 4H / QT',fa:'مجموعهٔ سشن · Asia / London / NY + آزمایش Asia 4H و QT',pane:'main',
 params:{asiaStart:{d:'20:00',type:'time',fa:'شروع Asia (به‌وقت نیویورک)','en':'Asia start (New York)'},asiaEnd:{d:'00:00',type:'time',fa:'پایان Asia (به‌وقت نیویورک)','en':'Asia end (New York)'},londonStart:{d:'02:00',type:'time',fa:'شروع London (به‌وقت نیویورک)','en':'London start (New York)'},londonEnd:{d:'05:00',type:'time',fa:'پایان London (به‌وقت نیویورک)','en':'London end (New York)'},nyStart:{d:'07:00',type:'time',fa:'شروع NY (به‌وقت نیویورک)','en':'New York start'},nyEnd:{d:'10:00',type:'time',fa:'پایان NY (به‌وقت نیویورک)','en':'New York end'}},
 styleUI:{defaults:{mode:'history',historyDays:20,showAsia:true,showLondon:true,showNY:true,showBoxes:true,showRanges:true,showLabels:true,extendLevels:true,showTDO:true,showPDO:true,showAsia4hProfile:false,showQT:false,showSSMT:true,qtCycle:'day6h'},settings:[
  {type:'select',key:'mode',fa:'حالت نمایش',en:'Display mode',options:['history','today'],optionLabelsFa:{history:'تاریخچه',today:'روز جاری'},optionLabels:{history:'History',today:'Current day'}},
  {type:'number',key:'historyDays',fa:'تعداد روزهای تاریخچه',en:'History days',min:1,max:60,step:1},
  {type:'toggle',key:'showAsia',fa:'نمایش Asia',en:'Show Asia'}, {type:'toggle',key:'showLondon',fa:'نمایش London',en:'Show London'}, {type:'toggle',key:'showNY',fa:'نمایش New York',en:'Show New York'},
  {type:'toggle',key:'showBoxes',fa:'باکس‌های سشن',en:'Session boxes'}, {type:'toggle',key:'showRanges',fa:'خطوط سقف/کف رنج',en:'Session high/low lines'}, {type:'toggle',key:'showLabels',fa:'برچسب و ساعت سشن',en:'Session labels and times'},
  {type:'toggle',key:'extendLevels',fa:'امتداد خطوط تا نیمه‌شب نیویورک',en:'Extend levels to New York midnight'}, {type:'toggle',key:'showTDO',fa:'True Day Open (۰۰:۰۰ نیویورک)',en:'True Day Open (00:00 New York)'}, {type:'toggle',key:'showPDO',fa:'Previous Day Open',en:'Previous Day Open'},
  {type:'toggle',key:'showAsia4hProfile',fa:'نمایش محدودهٔ کندل‌های ۴ساعتهٔ Asia (۱۸ و ۲۲ نیویورک)',en:'Show Asia 4H ranges (18:00 and 22:00 NY)'},
  {type:'toggle',key:'showQT',fa:'نمایش QT: ربع جاری و True Open',en:'Show QT: current quarter and True Open'},
  {type:'select',key:'qtCycle',fa:'چرخهٔ QT',en:'QT cycle',options:['day6h','ny_session','ny90'],optionLabelsFa:{day6h:'روز: ۴ × ۶ ساعت',ny_session:'صبح نیویورک: ۴ × ۹۰ دقیقه',ny90:'۹۰ دقیقه: ۴ × ۲۲٫۵ دقیقه'},optionLabels:{day6h:'Day: 4 × 6h',ny_session:'NY AM: 4 × 90m',ny90:'90m: 4 × 22.5m'}},
  {type:'toggle',key:'showSSMT',fa:'نمایش نشانگر SSMT از تحلیل Lens (فقط زمینه)',en:'Show SSMT marker from Lens (context only)'}
 ],colors:[{key:'asia',fa:'رنگ Asia',en:'Asia color'},{key:'london',fa:'رنگ London',en:'London color'},{key:'ny',fa:'رنگ New York',en:'New York color'},{key:'tdo',fa:'رنگ TDO',en:'TDO color'},{key:'pdo',fa:'رنگ PDO',en:'PDO color'},{key:'asia4hC1',fa:'Asia 4H C1',en:'Asia 4H C1'},{key:'asia4hC2',fa:'Asia 4H C2',en:'Asia 4H C2'},{key:'qt',fa:'رنگ QT',en:'QT color'},{key:'ssmt',fa:'رنگ SSMT',en:'SSMT color'}]},
 calc:(k,P)=>{const n=k&&k.length||0,SS=window.SessionSuite,sh=[];if(!n||!SS)return {_shapes:sh};const tf=tfOf(k),cfg=P&&P._sessionConfig||SS.config();if(tf>36e5){sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:fa()?'برای دقت سشن از تایم‌فریم ۱H یا پایین‌تر استفاده کنید':'Use 1h or lower bars for session-range accuracy',color:W,above:true});return {_shapes:sh};}
  const a=SS.analyze(k,{config:cfg,tfMs:tf});if(!a)return {_shapes:sh};const d=cfg.display||{},all=Object.values(a.session_history||{}).flat(),dayKeys=[...new Set(all.map(x=>x.date))].sort(),visibleDays=new Set(d.mode==='today'?[a.current.date]:dayKeys.slice(-Math.max(1,+d.historyDays||20)));
  const title=(s)=>fa()?(s.labelFa||s.name):s.name;
  (cfg.sessions||[]).forEach(s=>{const show=s.id==='asia'?d.showAsia:s.id==='london'?d.showLondon:d.showNY;if(!show)return;const col=(cfg.colors&&cfg.colors[s.id])||s.color;const hist=(a.session_history&&a.session_history[s.id]||[]).filter(g=>visibleDays.has(g.date));hist.forEach(g=>{const b=SS.sessionBounds(s,g.date),live=g.date===a.current.date&&k[n-1].t<b.end;const xEnd=live?Math.max(b.start+1,Math.min(b.end,g.lastT+tf)):b.end;if(d.showBoxes&&xEnd>b.start)sh.push({k:'box',t1:b.start,t2:xEnd,p1:g.high,p2:g.low,fill:SS.rgba(col,.09),stroke:col,w:1,text:d.showLabels?`${title(s)} ${s.start}–${s.end}`:'',tc:col});if(d.showRanges){let t1,t2;if(d.extendLevels){t1=b.start;t2=live?Math.min(b.end,k[n-1].t+tf):b.dayEnd;}else{t1=b.start;t2=xEnd;}if(t2>t1){const short=title(s);sh.push({k:'hl',t1,t2,p:g.high,color:col,w:1,text:d.showLabels?short+' H':'',left:true});sh.push({k:'hl',t1,t2,p:g.low,color:col,w:1,text:d.showLabels?short+' L':'',left:true});}}});});
  const tdo=a.true_day_open,pdo=a.previous_day_open,right=k[n-1].t+tf;if(d.showTDO&&tdo)sh.push({k:'hl',t1:tdo.timestamp,t2:right,p:tdo.price,color:(cfg.colors&&cfg.colors.tdo)||'#22c55e',w:2,text:'TDO',left:true});if(d.showPDO&&pdo&&tdo)sh.push({k:'hl',t1:tdo.timestamp,t2:right,p:pdo.price,color:(cfg.colors&&cfg.colors.pdo)||'#fb7185',w:1,dash:true,text:'PDO',left:true});
  /* Experimental Asia 4H ranges: the illustrated 18:00 and 22:00 NY candles, OHLC only (not volume-at-price, not a setup). */
  if(d.showAsia4hProfile&&window.lens2&&lens2.asia4hProfile){const ap=lens2.asia4hProfile(k,n-1,tf,d.historyDays||20);(ap.history||[]).forEach(day=>[day.c1,day.c2].forEach(g=>{if(!g||!g.bars||!Number.isFinite(g.high)||!Number.isFinite(g.low))return;const key=g.part==='C1'?'asia4hC1':'asia4hC2',col=(cfg.colors&&cfg.colors[key])||(g.part==='C1'?'#22d3ee':'#a78bfa'),live=!g.complete,xEnd=live?Math.max(g.start_t+1,Math.min(g.end_t,right)):g.end_t;if(d.showBoxes&&xEnd>g.start_t)sh.push({k:'box',t1:g.start_t,t2:xEnd,p1:g.high,p2:g.low,fill:SS.rgba(col,.07),stroke:col,w:1,dash:live,text:`Asia 4H ${g.part} ${g.start_date}${live?' · developing':''}`,tc:col});let lineEnd=xEnd;if(d.extendLevels){const ext=SS.localToUtc(SS.dateShift(g.start_date,1),6*60);lineEnd=live?Math.min(ext,right):ext;}if(d.showRanges&&lineEnd>g.start_t){sh.push({k:'hl',t1:g.start_t,t2:lineEnd,p:g.high,color:col,w:1,text:`A4 ${g.part} H`,left:true});sh.push({k:'hl',t1:g.start_t,t2:lineEnd,p:g.low,color:col,w:1,text:`A4 ${g.part} L`,left:true});sh.push({k:'hl',t1:g.start_t,t2:lineEnd,p:g.mid,color:col,w:1,dash:true,text:'EQ',left:true});}}));}
  /* QT time window + Q2 True Open are visual context only. */
  if(d.showQT&&window.lens2&&lens2.quarterlyTheory){const cycle=d.qtCycle||'day6h',qt=lens2.quarterlyTheory(k,n-1,tf,cycle),col=(cfg.colors&&cfg.colors.qt)||'#facc15';if(qt.available){const q=qt.current,xEnd=Math.min(q.end_t,right);if(d.showBoxes&&xEnd>q.start_t)sh.push({k:'vband',t1:q.start_t,t2:xEnd,fill:'rgba(250,204,21,.055)'});if(d.showRanges&&qt.true_open&&qt.true_open.price!=null)sh.push({k:'hl',t1:qt.true_open.time_t,t2:right,p:qt.true_open.price,color:col,w:2,dash:true,text:`QT True Open ${qt.true_open.time_et}${qt.true_open.exact?'':' ≈'}`,left:true});sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:`QT ${q.quarter} ${q.start_et}–${q.end_et} ET · TO ${qt.true_open&&qt.true_open.price!=null?qt.true_open.price_vs_open:'pending'} · context`,color:col,above:true});}else sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:`QT ${qt.cycle_label||cycle}: ${qt.note||'unavailable'}`,color:col,above:true});}
  /* SSMT marker appears only when a fresh Lens packet matches the symbol/timeframe; never used as a signal. */
  if(d.showSSMT){const h=window.__tvLw||{},last=window.lensLast||{},ss=last.p&&last.p.v149&&last.p.v149.ssmt,same=String(h.sym||'').toUpperCase()===String(last.sym||'').toUpperCase()&&String(h.tf||'')===String(last.tf||'');if(same&&ss&&ss.available&&(ss.side==='BULLISH'||ss.side==='BEARISH')){const et=Date.parse(ss.event_time),px=ss.current&&(ss.side==='BULLISH'?ss.current.low:ss.current.high);if(Number.isFinite(et)&&Number.isFinite(+px))sh.push({k:'txt',t:et,p:+px,text:`SSMT ${ss.side==='BULLISH'?'Bull':'Bear'} · ${ss.status} · ${ss.pair_symbol||'pair'} · context`,color:(cfg.colors&&cfg.colors.ssmt)||'#f472b6',above:ss.side==='BEARISH'});}}
  return {_shapes:sh};},colors:{asia:'#38bdf8',london:'#a78bfa',ny:'#f59e0b',tdo:'#22c55e',pdo:'#fb7185',asia4hC1:'#22d3ee',asia4hC2:'#a78bfa',qt:'#facc15',ssmt:'#f472b6'}});

/* ---------- MACRO windows ---------- */
add('MACRO',{group:'smc',label:'ICT macro windows (NY 7:50–16:10, DST-aware)',fa:'پنجره‌های ماکرو ICT (به وقت نیویورک، با DST)',pane:'main',calc:(k,P)=>{const n=k&&k.length||0;const sh=[];if(!n||!window.lens||!lens.macroAt)return {_shapes:sh};const tf=tfOf(k,P);if(tf>9e5)return {_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].c,text:fa()?'MACRO فقط روی ۱۵m و پایین‌تر':'MACRO: 15m and lower only',color:W,above:true}]};
  let run=null;const from=Math.max(0,n-600);for(let i=from;i<n;i++){const m=lens.macroAt(k[i].t,tf);if(m.in_macro){if(!run||run.w!==m.window){if(run)sh.push(run.sh);run={w:m.window,sh:{k:'vband',t1:k[i].t,t2:k[i].t+tf,fill:'rgba(245,158,11,.10)'}};}else run.sh.t2=k[i].t+tf;}else if(run){sh.push(run.sh);run=null;}}if(run)sh.push(run.sh);
  const last=lens.macroAt(k[n-1].t,tf);const nx=lens.nextMacro?lens.nextMacro(k[n-1].t):null;sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:last.in_macro?'MACRO '+last.window:(nx?(fa()?'ماکرو بعدی ':'next macro ')+nx.window+' ('+nx.in_minutes+'m)':''),color:Y,above:true});return {_shapes:sh};},colors:{}});

/* ---------- MONDAY range / weekly AMD ---------- */
add('MONDAY',{group:'smc',label:'Monday range + previous-week H/L (weekly AMD)',fa:'رنج دوشنبه + سقف/کف هفتهٔ قبل (AMD هفتگی)',pane:'main',calc:k=>{const n=k.length;const sh=[];const tf=tfOf(k);if(tf>144e5)return {_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].c,text:fa()?'MONDAY فقط روی ۴H و پایین‌تر':'MONDAY: 4H and lower only',color:W,above:true}]};
  const weeks={};k.forEach((b,i)=>{const d=new Date(b.t);const dow=(d.getUTCDay()+6)%7;const dayStart=Math.floor(b.t/864e5)*864e5;const mon=dayStart-dow*864e5;const w=weeks[mon]=weeks[mon]||{mon,mh:null,ml:null,wh:null,wl:null,i0:i,i1:i};w.i1=i;w.wh=w.wh==null?b.h:Math.max(w.wh,b.h);w.wl=w.wl==null?b.l:Math.min(w.wl,b.l);if(dow===0){w.mh=w.mh==null?b.h:Math.max(w.mh,b.h);w.ml=w.ml==null?b.l:Math.min(w.ml,b.l);}});
  const ks=Object.keys(weeks).map(Number).sort((a,b)=>a-b).slice(-8);ks.forEach((m,q)=>{const w=weeks[m];const prev=weeks[ks[q-1]];const t1=k[w.i0].t,t2=k[Math.min(n-1,w.i1)].t;
    if(w.mh!=null){sh.push({k:'hl',t1,t2,p:w.mh,color:C,w:1,text:'Mon H '+fx(w.mh),left:true});sh.push({k:'hl',t1,t2,p:w.ml,color:C,w:1,text:'Mon L '+fx(w.ml),left:true});sh.push({k:'box',t1,t2,p1:w.mh,p2:w.ml,fill:'rgba(34,211,238,.05)'});}
    if(prev){sh.push({k:'hl',t1,t2,p:prev.wh,color:P,dash:true,w:1,text:'PWH',left:true});sh.push({k:'hl',t1,t2,p:prev.wl,color:P,dash:true,w:1,text:'PWL',left:true});}});
  try{const a=window.lens&&lens.weeklyAMD?lens.weeklyAMD(k,n-1):null;if(a)sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:a.phase.replace(/_/g,' ')+(a.swept_side?' · swept '+a.swept_side:''),color:C,above:true});}catch(e){}
  return {_shapes:sh};},colors:{}});

/* ---------- CVD ---------- */
add('CVD',{group:'vol',label:'Cumulative Volume Delta (taker volume / proxy) + EMA 20',fa:'دلتای تجمعی حجم (حجم تیکر بایننس / تقریب) + EMA 20',pane:'sub',calc:k=>{if(!window.lens||!lens.cvdSeries)return {d:nul(k.length)};const {cvd,source}=lens.cvdSeries(k);const m=emaA(cvd,20);const n=k.length;const sh=[{k:'txt',t:k[n-1].t,p:cvd[n-1],text:source==='taker_volume'?'CVD (taker)':'CVD (proxy)',color:W,above:true}];return {d:cvd,m,_shapes:sh};},colors:{d:'#38bdf8',m:'#f59e0b'},levels:[]});
/* ---------- Price Action Color Forecast (Expo): native, ATR-normalized historical scenario ----------
   Matches the latest candle-colour sequence against up to 1,000 earlier bars. Exact matches are preferred;
   if fewer than three exist, nearest one-colour-off sequences can supplement the sample. Their subsequent
   OHLC paths are ATR-normalized and averaged. This is a statistical scenario, not a directional signal. */
const PACF_LOOKBACK=1000,PACF_MAX_MATCHES=8;
add('PACF',{group:'sig',label:'Price Action Color Forecast (Expo)',fa:'پیش‌بینی رنگ پرایس‌اکشن (نسخهٔ بومی)',pane:'main',
 params:{series:{d:7,min:3,max:30,step:1,fa:'Candle Series · طول الگوی رنگ',en:'Candle Series · colour-pattern length'},forecast:{d:10,min:1,max:30,step:1,fa:'Forecast Candles · افق پیش‌بینی',en:'Forecast Candles · projection horizon'}},
 calc:(k,P)=>{const n=k&&k.length||0;P=P||{};const Lb=Math.max(3,Math.min(30,Math.round(+P.series||7))),h=Math.max(1,Math.min(30,Math.round(+P.forecast||10)));const scale={hi:new Array(n+h).fill(null),lo:new Array(n+h).fill(null)};if(!n)return {_shapes:[],_scale:scale};
  const note=txt=>({_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].h,text:txt,color:W,above:true}],_scale:scale});if(n<Lb)return note(fa()?'کندل کافی برای الگو نیست':'Not enough bars for the pattern');
  const patternStart=n-Lb,lastStart=patternStart-Lb-h;if(lastStart<0)return note(fa()?'برای پیش‌بینی، تاریخچهٔ بیشتری لازم است':'More history is needed for a forecast');
  const color=i=>k[i].c>k[i].o?1:k[i].c<k[i].o?-1:0;const target=[];for(let i=patternStart;i<n;i++)target.push(color(i));
  const firstStart=Math.max(0,lastStart-PACF_LOOKBACK+1),found=[];for(let st=firstStart;st<=lastStart;st++){let miss=0;for(let j=0;j<Lb;j++){if(color(st+j)!==target[j]&&++miss>1)break;}if(miss<=1)found.push({start:st,end:st+Lb-1,miss});}
  found.sort((a,b)=>a.miss-b.miss||b.end-a.end);const exact=found.filter(x=>x.miss===0),near=found.filter(x=>x.miss===1),chosen=[];const addSpaced=x=>{if(chosen.length<PACF_MAX_MATCHES&&chosen.every(y=>Math.abs(y.start-x.start)>=Lb+h))chosen.push(x);};exact.forEach(addSpaced);if(chosen.length<3)near.forEach(addSpaced);
  if(!chosen.length)return note(fa()?'نمونهٔ تاریخی مشابه پیدا نشد':'No similar historical sample found');
  const atr=atrA(k,14),avgRange=(a,b)=>{let z=0,q=0;for(let i=a;i<=b;i++){const v=k[i].h-k[i].l;if(isFinite(v)&&v>0){z+=v;q++;}}return q?z/q:1;};
  const currentVol=atr[n-1]||avgRange(patternStart,n-1),step=tfOf(k),baseNow=k[n-1].c,paths=chosen.map(m=>{const sampleVol=atr[m.end]||avgRange(m.start,m.end);const factor=Math.max(0.25,Math.min(4,currentVol/(sampleVol||currentVol||1)));let histPrev=k[m.end].c,predPrev=baseNow;const path=[];
   for(let q=1;q<=h;q++){const b=k[m.end+q],o=predPrev+(b.o-histPrev)*factor,c=predPrev+(b.c-histPrev)*factor,hh=predPrev+(b.h-histPrev)*factor,ll=predPrev+(b.l-histPrev)*factor;path.push({o,h:Math.max(o,c,hh,ll),l:Math.min(o,c,hh,ll),c});histPrev=b.c;predPrev=c;}
   const age=Math.max(0,patternStart-m.end);return {m,path,w:(m.miss===0?1:0.55)*Math.exp(-age/(PACF_LOOKBACK*0.85))};});
  const weight=paths.reduce((a,x)=>a+x.w,0)||1,bars=[];for(let q=0;q<h;q++){let o=0,hh=0,ll=0,c=0;paths.forEach(x=>{o+=x.path[q].o*x.w;hh+=x.path[q].h*x.w;ll+=x.path[q].l*x.w;c+=x.path[q].c*x.w;});o/=weight;hh/=weight;ll/=weight;c/=weight;const b={t:k[n-1].t+(q+1)*step,o,h:Math.max(o,c,hh,ll),l:Math.min(o,c,hh,ll),c};bars.push(b);scale.hi[n+q]=b.h;scale.lo[n+q]=b.l;}
  const exactCount=chosen.filter(x=>x.miss===0).length,nearCount=chosen.filter(x=>x.miss===1).length,label=fa()?`برآورد آماری · ${chosen.length} نمونه (${exactCount} دقیق)`:`PA forecast · ${chosen.length} samples (${exactCount} exact)`;
  return {_shapes:[{k:'forecast',bars,label,samples:chosen.length,exact:exactCount,nearMatches:nearCount,matchedEnds:chosen.map(x=>x.end),origin:k[n-1].t,base:baseNow}],_scale:scale};},colors:{}});

})();
