/* ==== obre.js: independent Order Block Retest Entry Engine.
   Re-implements the publicly described BOS → displacement → OB → retest → rejection → trade/exit workflow.
   It is not copied from, or claimed to match, the TradingView author's Pine implementation. ==== */
(function(){
'use strict';
const L=window.LWChart;
if(!L||!L.IND||!L.math)return;
const M=L.math, FOUR_HOURS=4*60*60*1000;
const GREEN='#26a69a',RED='#ef5350',AMBER='#f59e0b',GRAY='#94a3b8';
const finite=x=>x!=null&&x!==''&&Number.isFinite(+x);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const add=(id,d)=>{L.IND[id]=d;};
function fmtPrice(x){
 if(!finite(x))return '—';
 const a=Math.abs(+x),d=a>=1000?2:a>=1?4:a>=0.01?6:8;
 return (+x).toFixed(d).replace(/\.?0+$/,'');
}
function alphaColor(color,a){
 const m=/^#([0-9a-f]{6})$/i.exec(String(color||''));
 if(!m)return color||'rgba(148,163,184,.15)';
 const n=parseInt(m[1],16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;
}
function tfMs(tf,bars){
 const map={'1m':6e4,'5m':3e5,'15m':9e5,'30m':18e5,'1H':36e5,'2H':72e5,'4H':FOUR_HOURS,'1D':864e5,'1W':6048e5};
 if(map[tf])return map[tf];
 const ds=[];for(let i=1;i<(bars||[]).length;i++){const d=+bars[i].t-(+bars[i-1].t);if(d>0&&Number.isFinite(d))ds.push(d);}
 ds.sort((a,b)=>a-b);return ds.length?ds[Math.floor(ds.length/2)]:6e4;
}
function aggregate4h(bars){
 const out=[];let cur=null,lastKey=null;
 for(const b of bars||[]){
  if(!b||!finite(b.t)||![b.o,b.h,b.l,b.c].every(finite))continue;
  const key=Math.floor(+b.t/FOUR_HOURS)*FOUR_HOURS;
  if(key!==lastKey){if(cur)out.push(cur);cur={t:key,o:+b.o,h:+b.h,l:+b.l,c:+b.c,v:+b.v||0};lastKey=key;}
  else{cur.h=Math.max(cur.h,+b.h);cur.l=Math.min(cur.l,+b.l);cur.c=+b.c;cur.v+=(+b.v||0);}
 }
 if(cur)out.push(cur);return out;
}
function confirmedPivots(k,len){
 const at=new Array(k.length);
 for(let p=len;p<k.length-len;p++){
  let high=true,low=true;
  for(let j=p-len;j<=p+len;j++){
   if(j===p)continue;
   if(+k[j].h>=+k[p].h)high=false;
   if(+k[j].l<=+k[p].l)low=false;
   if(!high&&!low)break;
  }
  const confirmedAt=p+len;
  if(high)(at[confirmedAt]=at[confirmedAt]||[]).push({i:p,t:'H',p:+k[p].h,broken:false});
  if(low)(at[confirmedAt]=at[confirmedAt]||[]).push({i:p,t:'L',p:+k[p].l,broken:false});
 }
 return at;
}
function latestOpen(a){for(let i=a.length-1;i>=0;i--)if(!a[i].broken)return a[i];return null;}
function makeOrderBlock(k,dispI,side,atrAtDisp,lookback,maxBase,minHeightAtr){
 const firstAllowed=Math.max(0,dispI-lookback);let opposing=-1;
 for(let j=dispI-1;j>=firstAllowed;j--){
  const b=k[j],opposite=side==='LONG'?b.c<b.o:b.c>b.o;
  if(opposite){opposing=j;break;}
 }
 if(opposing<0||!finite(atrAtDisp)||atrAtDisp<=0)return null;
 let top=-Infinity,bot=Infinity,first=opposing,lastCount=0;
 for(let count=1;count<=maxBase;count++){
  const j=opposing-count+1;if(j<firstAllowed)break;
  top=Math.max(top,+k[j].h);bot=Math.min(bot,+k[j].l);first=j;lastCount=count;
  if(top-bot>=minHeightAtr*atrAtDisp)return {obStartI:first,opposingI:opposing,obHigh:top,obLow:bot,baseCount:lastCount,atr:atrAtDisp};
 }
 return null;
}
function getNumber(P,key,d,lo,hi,integer){
 let v=P[key]==null?d:+P[key];if(!Number.isFinite(v))v=d;v=clamp(v,lo,hi);return integer?Math.round(v):v;
}
function get4hEma(P,k,chartMs,now){
 let htf=Array.isArray(P._htfBars)&&P._htfBars.length?P._htfBars.slice():null;
 if(htf)htf.sort((a,b)=>+a.t-+b.t);
 else if(chartMs<=FOUR_HOURS)htf=aggregate4h(k);
 else htf=[];
 if(!htf.length)return new Array(k.length).fill(null);
 const ema=M.emaA(htf.map(b=>+b.c),200),out=new Array(k.length).fill(null);let j=-1;
 for(let i=0;i<k.length;i++){
  const b=k[i];let cut=(+b.t||0)+chartMs;
  if(i===k.length-1&&finite(now)&&now>=+b.t&&now<cut)cut=+now;
  while(j+1<htf.length&&(+htf[j+1].t+FOUR_HOURS)<=cut)j++;
  if(j>=0&&(+htf[j].t+FOUR_HOURS)<=cut)out[i]=ema[j];
 }
 return out;
}
function calc(bars,P){
 P=P||{};const raw=Array.isArray(bars)?bars:[];
 const k=raw.filter(b=>b&&finite(b.t)&&[b.o,b.h,b.l,b.c].every(finite));
 const n=k.length;if(!n)return {_shapes:[],_markers:[],_stats:{setups:0,entered:0,closed:0,wins:0,losses:0,winRate:0,profitFactor:0,netR:0,openR:0},_setups:[],_trades:[],_events:[]};
 const pivotLen=getNumber(P,'pivot',5,2,15,true),displaceAtr=getNumber(P,'displaceAtr',1,0.3,4,false),obLookback=getNumber(P,'obLookback',5,2,15,true),maxBase=getNumber(P,'maxBase',3,1,5,true),minObAtr=getNumber(P,'minObAtr',1,0.3,3,false),retestBars=getNumber(P,'retestBars',48,1,200,true),rejectionBars=getNumber(P,'rejectionBars',12,1,100,true),bufferAtr=getNumber(P,'bufferAtr',0.5,0,2,false),riskMinAtr=getNumber(P,'riskMinAtr',0.3,0.1,2,false),riskMaxAtr=getNumber(P,'riskMaxAtr',4,0.5,20,false);
 const filter=['Off','Chart EMA 200','4H EMA 200'].includes(P.emaFilter)?P.emaFilter:'Off';
 const exitMode=['Runner','Fixed R','Leg Target','Time Exit'].includes(P.exitMode)?P.exitMode:'Runner';
 const fixedR=getNumber(P,'fixedR',2,0.5,10,false),legR=getNumber(P,'legR',2,1,3,false),timeExit=getNumber(P,'timeExit',96,1,1000,true),trailStartR=getNumber(P,'trailStartR',3,0.5,10,false),trailGapR=getNumber(P,'trailGapR',4,1,20,false);
 const atr=M.atrA(k,14),emaChart=M.emaA(k.map(b=>+b.c),200),chartMs=+P._chartMs||tfMs(P._chartTf,k),now=finite(P._now)?+P._now:Date.now();
 const ema4h=filter==='4H EMA 200'?get4hEma(P,k,chartMs,now):null,pvAt=confirmedPivots(k,pivotLen);
 const highs=[],lows=[],setups=[],trades=[],events=[],markers=[];let pending=null,active=null;
 const sigColor=side=>side==='LONG'?((P._styleColors&&P._styleColors.long)||GREEN):((P._styleColors&&P._styleColors.short)||RED);
 const mark=(i,side,text,color,shape,size)=>{if(i<0||i>=n)return;markers.push({t:k[i].t,side:side==='LONG'?'up':'dn',text,color:color||sigColor(side),shape:shape||(side==='LONG'?'arrowUp':'arrowDown'),size:size||1});};
 const closeTrade=(s,tr,i,price,reason)=>{
  const sign=tr.side==='LONG'?1:-1;tr.exitI=i;tr.exitT=k[i].t;tr.exit=+price;tr.exitReason=reason;tr.realizedR=sign*(tr.exit-tr.entry)/tr.risk;tr.status='CLOSED';tr.endI=i;s.status='CLOSED';s.endI=i;s.exitReason=reason;s.realizedR=tr.realizedR;
  const win=tr.realizedR>0;mark(i,win?'LONG':'SHORT',(win?'+':'')+tr.realizedR.toFixed(1)+'R',win?((P._styleColors&&P._styleColors.reward)||GREEN):((P._styleColors&&P._styleColors.risk)||RED),'circle',0.9);
 };
 const rejectSetup=(s,i,state,reason)=>{s.status=state;s.endI=i;s.reason=reason||state;mark(i,s.side,'OB '+(state==='EXPIRED'?'EXP':'X'),state==='EXPIRED'?AMBER:GRAY,'circle',0.75);};
 const invalidated=(s,b)=>s.side==='LONG'?+b.l<=s.invalidation:+b.h>=s.invalidation;
 const overlaps=(s,b)=>+b.h>=s.obLow&&+b.l<=s.obHigh;
 function acceptEntry(s,i,b){
  const sign=s.side==='LONG'?1:-1,A=atr[i];
  if(!finite(A)||A<=0){rejectSetup(s,i,'RISK_REJECTED','ATR unavailable');return false;}
  if(filter!=='Off'){
   const ref=filter==='Chart EMA 200'?emaChart[i]:ema4h&&ema4h[i];
   if(!finite(ref)){rejectSetup(s,i,'FILTERED','EMA data unavailable');return false;}
   const ok=s.side==='LONG'?+b.c>ref:+b.c<ref;
   if(!ok){rejectSetup(s,i,'FILTERED','EMA filter');return false;}
  }
  const entry=+b.c,stop=s.invalidation,risk=sign*(entry-stop),riskAtr=risk/A;
  if(!(risk>0)||riskAtr<riskMinAtr||riskAtr>riskMaxAtr){s.risk=risk;s.riskAtr=riskAtr;rejectSetup(s,i,'RISK_REJECTED','risk outside ATR limits');return false;}
  const targetR=exitMode==='Fixed R'?fixedR:exitMode==='Leg Target'?legR:null;
  const tr={side:s.side,entry,entryI:i,entryT:b.t,initialStop:stop,stop,risk,riskAtr,exitMode,targetR,target:targetR==null?null:entry+sign*risk*targetR,best:entry,mfeR:0,maeR:0,stopSteps:[{t:b.t,price:stop,kind:'SL'}],status:'OPEN',setupId:s.id};
  s.entryI=i;s.entry=entry;s.stop=stop;s.risk=risk;s.riskAtr=riskAtr;s.target=tr.target;s.trade=tr;s.status='ACTIVE';trades.push(tr);mark(i,s.side,'OBR',sigColor(s.side),null,1.2);return true;
 }
 function processSetup(s,i,b){
  if(i<=s.createdI)return;
  if(s.status==='WAIT_RETEST'){
   if(i-s.createdI>retestBars){rejectSetup(s,i,'EXPIRED','retest timeout');return;}
   if(invalidated(s,b)){rejectSetup(s,i,'INVALIDATED','invalidation before retest');return;}
   if(overlaps(s,b)){s.status='WAIT_REJECTION';s.touchI=i;s.touchT=b.t;}
  }
  if(s.status==='WAIT_REJECTION'){
   if(i-s.touchI>rejectionBars){rejectSetup(s,i,'EXPIRED','rejection timeout');return;}
   if(invalidated(s,b)){rejectSetup(s,i,'INVALIDATED','invalidation before rejection');return;}
   const rejected=s.side==='LONG'?(+b.c>+b.o&&+b.c>s.obHigh):(+b.c<+b.o&&+b.c<s.obLow);
   if(rejected)acceptEntry(s,i,b);
  }
 }
 function advanceTrade(s,i,b){
  const tr=s.trade,sign=tr.side==='LONG'?1:-1,oldStop=tr.stop;
  const gapStop=tr.side==='LONG'?+b.o<=oldStop:+b.o>=oldStop;
  if(gapStop){closeTrade(s,tr,i,+b.o,oldStop!==tr.initialStop?'TRAIL':'SL');return true;}
  const target=tr.target;
  const gapTarget=target!=null&&(tr.side==='LONG'?+b.o>=target:+b.o<=target);
  if(gapTarget){closeTrade(s,tr,i,+b.o,tr.exitMode==='Leg Target'?'LEG':'TP');return true;}
  const stopHit=tr.side==='LONG'?+b.l<=oldStop:+b.h>=oldStop;
  const targetHit=target!=null&&(tr.side==='LONG'?+b.h>=target:+b.l<=target);
  if(stopHit){closeTrade(s,tr,i,oldStop,oldStop!==tr.initialStop?'TRAIL':'SL');return true;}
  if(targetHit){closeTrade(s,tr,i,target,tr.exitMode==='Leg Target'?'LEG':'TP');return true;}
  if(tr.exitMode==='Time Exit'&&i-tr.entryI>=timeExit){closeTrade(s,tr,i,+b.c,'TIME');return true;}
  const favorable=tr.side==='LONG'?Math.max(tr.best,+b.h):Math.min(tr.best,+b.l);
  tr.best=favorable;tr.mfeR=Math.max(0,sign*(favorable-tr.entry)/tr.risk);
  const adverse=tr.side==='LONG'?Math.min(tr.entry,+b.l):Math.max(tr.entry,+b.h);
  tr.maeR=Math.min(tr.maeR,sign*(adverse-tr.entry)/tr.risk);
  if(tr.exitMode==='Runner'&&tr.mfeR>=trailStartR){
   const candidate=tr.side==='LONG'?tr.best-trailGapR*tr.risk:tr.best+trailGapR*tr.risk;
   const tighter=tr.side==='LONG'?candidate>tr.stop:candidate<tr.stop;
   if(tighter){tr.stop=candidate;const nextT=i+1<n?k[i+1].t:k[i].t+chartMs;tr.stopSteps.push({t:nextT,price:candidate,kind:'TRAIL'});}
  }
  return false;
 }
 for(let i=0;i<n;i++){
  const b=k[i],prev=k[i-1];
  (pvAt[i]||[]).forEach(p=>(p.t==='H'?highs:lows).push(p));
  const wasBusy=!!active;let bos=null;
  if(prev){
   const sh=latestOpen(highs),sl=latestOpen(lows);
   const bull=!!sh&&+prev.c<=sh.p&&+b.c>sh.p,bear=!!sl&&+prev.c>=sl.p&&+b.c<sl.p;
   if(bull){bos={side:'LONG',level:sh.p,pivotI:sh.i};}
   else if(bear){bos={side:'SHORT',level:sl.p,pivotI:sl.i};}
   if(bull)highs.forEach(x=>{if(!x.broken&&+b.c>x.p)x.broken=true;});
   if(bear)lows.forEach(x=>{if(!x.broken&&+b.c<x.p)x.broken=true;});
  }
  if(bos){events.push({type:'BOS',i,t:b.t,side:bos.side,level:bos.level,pivotI:bos.pivotI,accepted:!wasBusy});mark(i,bos.side,'BOS',sigColor(bos.side),'circle',0.85);if(!wasBusy)pending={side:bos.side,bosI:i,level:bos.level};}
  if(wasBusy&&active){
   if(active.status==='ACTIVE'){
    if(i>active.entryI&&advanceTrade(active,i,b)){active=null;}
   }else{
    processSetup(active,i,b);
    if(['CLOSED','INVALIDATED','EXPIRED','RISK_REJECTED','FILTERED'].includes(active.status))active=null;
   }
   continue;
  }
  if(active)continue;
  if(pending&&i-pending.bosI>obLookback)pending=null;
  if(pending){
   const side=pending.side,A=atr[i],direction=side==='LONG'?+b.c>+b.o:+b.c<+b.o,body=Math.abs(+b.c-+b.o);
   if(finite(A)&&A>0&&direction&&body>=displaceAtr*A){
    const ob=makeOrderBlock(k,i,side,A,obLookback,maxBase,minObAtr);
    if(ob){
     const setup={id:'OBRE-'+i,side,status:'WAIT_RETEST',bosI:pending.bosI,bosLevel:pending.level,displacementI:i,createdI:i,createdT:b.t,obStartI:ob.obStartI,opposingI:ob.opposingI,obHigh:ob.obHigh,obLow:ob.obLow,baseCount:ob.baseCount,atrAtCreate:A,invalidation:side==='LONG'?ob.obLow-bufferAtr*A:ob.obHigh+bufferAtr*A,trade:null};
     setups.push(setup);active=setup;pending=null;
    }
   }
  }
 }
 const closed=trades.filter(t=>t.status==='CLOSED'),wins=closed.filter(t=>t.realizedR>0).length,losses=closed.filter(t=>t.realizedR<0).length,gp=closed.reduce((s,t)=>s+Math.max(0,t.realizedR),0),gl=closed.reduce((s,t)=>s+Math.max(0,-t.realizedR),0),netR=closed.reduce((s,t)=>s+t.realizedR,0),openTrade=trades.find(t=>t.status==='OPEN')||null;
 let eq=0,peak=0,maxDrawdownR=0;closed.forEach(t=>{eq+=t.realizedR;peak=Math.max(peak,eq);maxDrawdownR=Math.max(maxDrawdownR,peak-eq);});
 const stats={setups:setups.length,entered:trades.length,closed:closed.length,wins,losses,winRate:closed.length?100*wins/closed.length:0,profitFactor:gl?gp/gl:(gp?Infinity:0),grossWinR:gp,grossLossR:gl,netR,avgR:closed.length?netR/closed.length:0,maxDrawdownR,openSide:openTrade&&openTrade.side||null,openR:openTrade?(openTrade.side==='LONG'?1:-1)*(+k[n-1].c-openTrade.entry)/openTrade.risk:0,openMfeR:openTrade?openTrade.mfeR:0,exitMode,filter,counts:{expired:setups.filter(s=>s.status==='EXPIRED').length,invalidated:setups.filter(s=>s.status==='INVALIDATED').length,filtered:setups.filter(s=>s.status==='FILTERED').length,riskRejected:setups.filter(s=>s.status==='RISK_REJECTED').length}};
 const d=L.IND.OBRE,cfg=P._display||{},colors=P._styleColors||{};
 const color=(key,fallback)=>colors[key]||d.colors[key]||fallback;
 const display=Object.assign({},d.styleUI.defaults,cfg);
 let drawn=setups;
 if(!display.history)drawn=active?[active]:[];
 else drawn=setups.slice(-8);
 const shapes=[];
 if(display.zones!==false){
  drawn.forEach(s=>{
   const endT=s.endI!=null&&k[s.endI]?k[s.endI].t:null,sideColor=color(s.side==='LONG'?'obLong':'obShort',s.side==='LONG'?GREEN:RED),openNow=s.status==='WAIT_RETEST'||s.status==='WAIT_REJECTION'||s.status==='ACTIVE';
   shapes.push({k:'box',t1:k[s.obStartI].t,t2:endT,p1:s.obHigh,p2:s.obLow,fill:alphaColor(sideColor,openNow?0.14:0.07),stroke:openNow?sideColor:alphaColor(sideColor,0.52),dash:!openNow,text:'OB '+(s.side==='LONG'?'LONG':'SHORT')+(s.status==='WAIT_RETEST'?' · RETEST':s.status==='WAIT_REJECTION'?' · REJECT':s.status==='ACTIVE'?' · ACTIVE':''),tc:sideColor});
   if(s.trade){
    const tr=s.trade,t1=tr.entryT,t2=tr.exitT==null?null:tr.exitT,riskColor=color('risk',RED),rewardColor=color('reward',GREEN);
    shapes.push({k:'box',t1,t2,p1:tr.entry,p2:tr.initialStop,fill:alphaColor(riskColor,0.12),stroke:tr.status==='CLOSED'?alphaColor(riskColor,0.45):undefined,text:'SL',tc:riskColor});
    if(tr.target!=null)shapes.push({k:'box',t1,t2,p1:tr.target,p2:tr.entry,fill:alphaColor(rewardColor,0.11),stroke:tr.status==='CLOSED'?alphaColor(rewardColor,0.45):undefined,text:(tr.exitMode==='Leg Target'?'LEG ':'TP ')+tr.targetR+'R',tc:rewardColor});
    if(tr.exitMode==='Runner'){
     const steps=tr.stopSteps||[{t:t1,price:tr.initialStop,kind:'SL'}];
     steps.slice(-24).forEach((st,j,arr)=>{const actualIndex=Math.max(0,steps.length-arr.length+j),next=steps[actualIndex+1];const end=next?next.t:t2;shapes.push({k:'hl',t1:st.t,t2:end,p:st.price,color:st.kind==='TRAIL'?riskColor:alphaColor(riskColor,0.75),dash:st.kind==='TRAIL',text:actualIndex===0?'SL':(j===0?'TRAIL':''),w:st.kind==='TRAIL'?1.4:1});});
     if(tr.best!==tr.entry){const top=Math.max(tr.entry,tr.best),bot=Math.min(tr.entry,tr.best);shapes.push({k:'box',t1,t2,p1:top,p2:bot,fill:alphaColor(rewardColor,0.055),text:'MFE '+tr.mfeR.toFixed(1)+'R',tc:rewardColor});}
    }else{
     shapes.push({k:'hl',t1,t2,p:tr.initialStop,color:riskColor,text:'SL'});
     if(tr.target!=null)shapes.push({k:'hl',t1,t2,p:tr.target,color:rewardColor,dash:true,text:(tr.exitMode==='Leg Target'?'LEG ':'TP ')+tr.targetR+'R'});
    }
    if(tr.status==='CLOSED'&&tr.exitT!=null)shapes.push({k:'txt',t:tr.exitT,p:tr.exit,text:(tr.realizedR>0?'✓ +':'✗ ')+tr.realizedR.toFixed(1)+'R',color:tr.realizedR>0?rewardColor:riskColor,above:tr.side==='LONG',bg:'rgba(15,20,32,.72)'});
   }
  });
 }
 const markerCut=active&&active.bosI!=null&&k[active.bosI]?k[active.bosI].t:null;
 const eligibleMarkers=display.markers===false?[]:!display.history?(markerCut==null?[]:markers.filter(m=>m.t>=markerCut)):markers;
 const visibleMarkers=eligibleMarkers.slice(-120);
 let focus=active||setups[setups.length-1]||null,side=(pending&&pending.side)||(focus&&focus.side)||'WAIT';
 let stage=pending?'WAIT DISP':focus?focus.status.replace(/_/g,' '):'NO SETUP';
 const shown=pending?null:focus,zoneText=shown?fmtPrice(shown.obLow)+'–'+fmtPrice(shown.obHigh):'—';
 const trade=shown&&shown.trade,entryText=trade?fmtPrice(trade.entry)+' / '+fmtPrice(trade.stop):'—';
 let exitText=exitMode==='Runner'?`Runner ${trailStartR}→${trailGapR}R`:exitMode==='Fixed R'?`Fixed ${fixedR}R`:exitMode==='Leg Target'?`Leg ${legR}R`:`Time ${timeExit} bars`;
 if(trade&&trade.target!=null)exitText+=' · '+fmtPrice(trade.target);
 const panelRows=[
  {tf:'Stage',valueText:stage,status:side},
  {tf:'OB zone',valueText:zoneText,status:shown?shown.side:'WAIT'},
  {tf:'Entry / SL',valueText:entryText,status:trade?'OPEN':'WAIT'},
  {tf:'Exit',valueText:exitText,status:trade?'ACTIVE':'WAIT'}
 ];
 if(display.table!==false){
  const tableStats={closed:stats.closed,wins:stats.wins,winRate:stats.winRate,profitFactor:stats.profitFactor,netPct:stats.netR,openSide:stats.openSide,openPct:stats.openR};
  shapes.push({k:'table',title:'Order Block Retest Engine',titleFa:'موتور ری‌تست اردربلاک',subtitle:`BOS → displacement → OB · ${pivotLen}/${displaceAtr} ATR · ${exitMode}`,subtitleFa:`BOS ← جابه‌جایی ← اردربلاک · پیوت ${pivotLen} · ${exitMode}`,columns:{left:'STEP',middle:'DETAIL',right:'STATE',leftFa:'مرحله',middleFa:'جزئیات',rightFa:'وضعیت'},rows:panelRows,signal:side,signalLabel:`SETUP: ${side}`,signalLabelFa:`ستاپ: ${side}`,stats:tableStats,track:true,footerUnit:'R',footerNote:'Independent OHLC model · no fees/slippage',footerNoteFa:'مدل OHLC مستقل · بدون کارمزد/لغزش',position:display.position||'Top-left',light:!!P._light,colors:{long:color('long',GREEN),short:color('short',RED),wait:color('wait',AMBER)}});
 }
 return {_shapes:shapes,_markers:visibleMarkers,_stats:stats,_setups:setups,_trades:trades,_events:events,_active:active,_pending:pending,_ema200:filter==='Chart EMA 200'?emaChart:ema4h};
}
add('OBRE',{group:'smc',label:'Order Block Retest Engine',fa:'موتور ورود با ری‌تست اردربلاک',pane:'main',labelParams:[],
 params:{
  pivot:{d:5,min:2,max:15,step:1,fa:'پیوت تأییدشده (هر سمت)','en':'Confirmed pivot (each side)'},
  displaceAtr:{d:1,min:0.3,max:4,step:0.1,fa:'حداقل بدنهٔ جابه‌جایی، ATR','en':'Minimum displacement body, ATR'},
  obLookback:{d:5,min:2,max:15,step:1,fa:'پنجرهٔ جست‌وجوی OB (کندل)','en':'OB search window (bars)'},
  maxBase:{d:3,min:1,max:5,step:1,fa:'حداکثر کندل پایهٔ OB','en':'Maximum OB base candles'},
  minObAtr:{d:1,min:0.3,max:3,step:0.1,fa:'حداقل ارتفاع OB، ATR','en':'Minimum OB height, ATR'},
  retestBars:{d:48,min:1,max:200,step:1,fa:'مهلت اولین ری‌تست (کندل)','en':'First-retest window (bars)'},
  rejectionBars:{d:12,min:1,max:100,step:1,fa:'مهلت تأیید rejection (کندل)','en':'Rejection confirmation window (bars)'},
  bufferAtr:{d:0.5,min:0,max:2,step:0.1,fa:'بافر ابطال، ATR','en':'Invalidation buffer, ATR'},
  riskMinAtr:{d:0.3,min:0.1,max:2,step:0.1,fa:'حداقل ریسک ورود، ATR','en':'Minimum entry risk, ATR'},
  riskMaxAtr:{d:4,min:0.5,max:20,step:0.1,fa:'حداکثر ریسک ورود، ATR','en':'Maximum entry risk, ATR'},
  emaFilter:{d:'Off',opts:['Off','Chart EMA 200','4H EMA 200'],fa:'فیلتر روند EMA','en':'EMA trend filter'},
  exitMode:{d:'Runner',opts:['Runner','Fixed R','Leg Target','Time Exit'],fa:'مدل خروج','en':'Exit model'},
  fixedR:{d:2,min:0.5,max:10,step:0.1,fa:'هدف Fixed R','en':'Fixed-R target'},
  legR:{d:2,min:1,max:3,step:1,fa:'هدف Leg (۱ تا ۳R)','en':'Leg target (1–3R)'},
  timeExit:{d:96,min:1,max:1000,step:1,fa:'خروج زمانی (کندل)','en':'Time exit (bars)'},
  trailStartR:{d:3,min:0.5,max:10,step:0.1,fa:'شروع تریل Runner، R','en':'Runner trail start, R'},
  trailGapR:{d:4,min:1,max:20,step:0.1,fa:'فاصلهٔ تریل Runner، R','en':'Runner trail distance, R'}
 },
 colors:{long:GREEN,short:RED,wait:AMBER,obLong:GREEN,obShort:RED,risk:RED,reward:GREEN},
 styleUI:{defaults:{table:true,zones:true,history:true,markers:true,position:'Top-left'},settings:[
  {type:'toggle',key:'table',fa:'پنل وضعیت و نتایج',en:'Status and results panel'},
  {type:'toggle',key:'zones',fa:'نمایش OB و ناحیه‌های معامله',en:'Show OB and trade zones'},
  {type:'toggle',key:'history',fa:'نمایش تاریخچه روی چارت',en:'Show chart history'},
  {type:'toggle',key:'markers',fa:'نمایش مارکرها',en:'Show BOS/entry/exit markers'},
  {type:'select',key:'position',fa:'جایگاه پنل',en:'Panel position',options:['Top-left','Top-right','Bottom-left','Bottom-right']}
 ],colors:[
  {key:'long',fa:'سیگنال لانگ',en:'Long signal'},{key:'short',fa:'سیگنال شورت',en:'Short signal'},
  {key:'wait',fa:'انتظار',en:'Wait'}, {key:'obLong',fa:'باکس OB صعودی',en:'Bullish OB box'},
  {key:'obShort',fa:'باکس OB نزولی',en:'Bearish OB box'}, {key:'risk',fa:'ریسک / استاپ',en:'Risk / stop'},
  {key:'reward',fa:'هدف / پاداش',en:'Target / reward'}
 ]},
 calc
});
window.obRetestEngine={calc,confirmedPivots,makeOrderBlock,aggregate4h};
})();
