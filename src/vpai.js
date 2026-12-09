/* ==== In-app Volume Profile analysis for AI chart chat, vision analysis and Lens packets.
   All profile levels/shapes are estimates from closed OHLCV candles. Candle volume is spread evenly across its H-L bins;
   this is not tick/footprint data and must never be presented as exact traded-at-price volume. ==== */
(function(){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const r6=x=>x==null||!isFinite(x)?null:+(+x).toFixed(6);
const avg=a=>a&&a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const ema=(a,n)=>{const k=2/(n+1);let e=null;return a.map(v=>e=e==null?v:v*k+e*(1-k));};
function trueRanges(k){return k.map((b,i)=>i?Math.max(b.h-b.l,Math.abs(b.h-k[i-1].c),Math.abs(b.l-k[i-1].c)):b.h-b.l);}
function swings(k,left=2,right=2){const H=[],L=[];for(let i=left;i<k.length-right;i++){let hi=true,lo=true;for(let j=i-left;j<=i+right;j++){if(i===j)continue;if(k[j].h>=k[i].h)hi=false;if(k[j].l<=k[i].l)lo=false;if(!hi&&!lo)break;}if(hi)H.push({i,p:k[i].h});if(lo)L.push({i,p:k[i].l});}return {H,L};}
function volumeBetween(k,a,b){const s=k.slice(Math.max(0,a),Math.min(k.length,b+1)).map(x=>Math.max(0,+x.v||0));return avg(s);}
function profileOf(k,bins=60){
  if(!k||k.length<2)return null;
  let lo=Infinity,hi=-Infinity,total=0;for(const b of k){if(!Number.isFinite(+b.l)||!Number.isFinite(+b.h)||+b.h<+b.l)return null;lo=Math.min(lo,+b.l);hi=Math.max(hi,+b.h);total+=Math.max(0,+b.v||0);}
  if(!(hi>lo)||!(total>0))return null;
  const step=(hi-lo)/bins,vol=new Array(bins).fill(0),up=new Array(bins).fill(0),down=new Array(bins).fill(0);
  for(const b of k){const v=Math.max(0,+b.v||0);if(!v)continue;const a=clamp(Math.floor((+b.l-lo)/step),0,bins-1),z=clamp(Math.floor((+b.h-lo)/step),0,bins-1),n=z-a+1,per=v/n,bull=+b.c>=+b.o;for(let i=a;i<=z;i++){vol[i]+=per;(bull?up:down)[i]+=per;}}
  total=vol.reduce((s,x)=>s+x,0);if(!(total>0))return null;
  let poc=0;for(let i=1;i<bins;i++)if(vol[i]>vol[poc])poc=i;
  let vaLo=poc,vaHi=poc,vaVol=vol[poc];while(vaVol<0.7*total&&(vaLo>0||vaHi<bins-1)){const u=vaHi<bins-1?vol[vaHi+1]:-1,d=vaLo>0?vol[vaLo-1]:-1;if(u>=d){vaHi++;vaVol+=u;}else{vaLo--;vaVol+=d;}}
  const smooth=vol.map((_,i)=>((vol[i-1]||0)+2*vol[i]+(vol[i+1]||0))/4);
  const local=[];for(let i=1;i<bins-1;i++)if(smooth[i]>=smooth[i-1]&&smooth[i]>smooth[i+1]&&smooth[i]>=total/bins*0.85)local.push({i,v:smooth[i]});
  const mainI=local.length?local.slice().sort((a,b)=>b.v-a.v)[0].i:poc,mainV=smooth[mainI];
  const peaks=local.slice().sort((a,b)=>b.v-a.v).filter((p,i,all)=>all.findIndex(q=>q.i===p.i)===i).reduce((out,p)=>{if(out.every(q=>Math.abs(q.i-p.i)>=Math.max(5,Math.round(bins*0.1))))out.push(p);return out;},[]).slice(0,5);
  if(!peaks.some(p=>p.i===mainI))peaks.unshift({i:mainI,v:mainV});
  peaks.sort((a,b)=>b.v-a.v);
  const mean=total/bins;
  const pair=(()=>{for(const p of peaks){for(const q of peaks){if(p===q||Math.abs(p.i-q.i)<Math.max(7,Math.round(bins*0.13)))continue;const a=Math.min(p.i,q.i),z=Math.max(p.i,q.i);let valley=Infinity,vi=a;for(let i=a+1;i<z;i++)if(smooth[i]<valley){valley=smooth[i];vi=i;}if(valley<Infinity&&Math.min(p.v,q.v)>=mean*1.15&&valley<=Math.min(p.v,q.v)*0.72)return {p,q,valley,vi};}}return null;})();
  const center=vol.reduce((s,v,i)=>s+v*i,0)/total/(bins-1),middleVol=vol.slice(Math.floor(bins*0.3),Math.ceil(bins*0.7)).reduce((s,x)=>s+x,0)/total;
  const peaksOut=peaks.filter(p=>p.v>=mean*1.15).map(p=>({price:r6(lo+(p.i+0.5)*step),bin:p.i,relative_volume:r6(p.v/mean)})).sort((a,b)=>a.price-b.price).slice(0,6);
  if(!peaksOut.length)peaksOut.push({price:r6(lo+(mainI+0.5)*step),bin:mainI,relative_volume:r6(mainV/mean)});
  const lows=[];for(let i=2;i<bins-2;i++)if(smooth[i]<=smooth[i-1]&&smooth[i]<smooth[i+1]&&smooth[i]<=mean*0.62)lows.push({price:r6(lo+(i+0.5)*step),bin:i,relative_volume:r6(smooth[i]/mean)});
  const pocPrice=lo+(poc+0.5)*step,mainPct=mainI/(bins-1);let shape='UNCLASSIFIED',shapeConfidence=0,shapeEvidence=[];
  if(pair){shape='B';shapeConfidence=72;shapeEvidence=['two separated high-volume nodes with a low-volume valley'];}
  else if(mainPct>=0.62&&center>=0.53){shape='P';shapeConfidence=Math.round(clamp(52+Math.min(25,(mainPct-0.62)*90)+Math.min(15,(center-0.53)*70),50,88));shapeEvidence=['dominant node is in the upper part of the range','volume-weighted center is above the range midpoint'];}
  else if(mainPct<=0.38&&center<=0.47){shape='b';shapeConfidence=Math.round(clamp(52+Math.min(25,(0.38-mainPct)*90)+Math.min(15,(0.47-center)*70),50,88));shapeEvidence=['dominant node is in the lower part of the range','volume-weighted center is below the range midpoint'];}
  else if(mainPct>=0.32&&mainPct<=0.68&&middleVol>=0.56){shape='D';shapeConfidence=Math.round(clamp(55+Math.min(20,middleVol*25)+Math.max(0,12-Math.abs(center-0.5)*100),52,84));shapeEvidence=['dominant node is near the range center','most volume is concentrated in the middle 40% of the range'];}
  const double=pair?{detected:true,lower_hvn:r6(lo+(Math.min(pair.p.i,pair.q.i)+0.5)*step),upper_hvn:r6(lo+(Math.max(pair.p.i,pair.q.i)+0.5)*step),valley:r6(lo+(pair.vi+0.5)*step),valley_to_smaller_peak_pct:r6(100*pair.valley/Math.min(pair.p.v,pair.q.v))}:{detected:false,lower_hvn:null,upper_hvn:null,valley:null,valley_to_smaller_peak_pct:null};
  return {lo,hi,step,vol,up,down,total,poc,vaLo,vaHi,pocPrice,vah:lo+(vaHi+1)*step,val:lo+vaLo*step,pocShare:100*vol[poc]/total,shape,shapeConfidence,shapeEvidence,peaks:peaksOut,lows:lows.slice(0,6),double,middleVol:100*middleVol,centerPct:100*center};
}
function analyze(k,opts={}){
  if(!Array.isArray(k)||!k.length)return {schema:'vp-ai/v1',available:false,reason:'No OHLCV candles supplied.',limitations:'Volume Profile cannot be computed without candle volume.'};
  const end=clamp(Number.isInteger(opts.endIndex)?opts.endIndex:k.length-1,0,k.length-1),lookback=clamp(Math.round(+opts.lookback||300),30,1000),start=Math.max(0,end-lookback+1),bars=k.slice(start,end+1).filter(b=>b&&Number.isFinite(+b.o)&&Number.isFinite(+b.h)&&Number.isFinite(+b.l)&&Number.isFinite(+b.c));
  const base={schema:'vp-ai/v1',available:false,symbol:opts.symbol||null,timeframe:opts.timeframe||null,source:'closed OHLCV candles from the app exchange feed',method:'OHLCV_RANGE_ALLOCATION',limitations:'Approximate profile only: each candle volume is allocated evenly across its high-low bins. This is not tick/trade-at-price, bid/ask delta, footprint or exact TradingView data; shape labels are heuristic and depend on the selected lookback.'};
  if(bars.length<30)return Object.assign(base,{reason:'At least 30 valid candles are needed for a usable approximate profile.',scope:{bars:bars.length,requested_lookback:lookback}});
  const raw=profileOf(bars,60);if(!raw)return Object.assign(base,{reason:'Candle range or reported volume is insufficient to build a profile.',scope:{bars:bars.length,requested_lookback:lookback}});
  const closes=bars.map(b=>+b.c),e20=ema(closes,20),e50=ema(closes,50),tr=trueRanges(bars),atr14=avg(tr.slice(-14))||avg(tr),last=bars[bars.length-1],prev=bars[bars.length-2],px=+last.c;
  const mean20=avg(bars.slice(-20).map(b=>Math.max(0,+b.v||0))),volRatio=mean20>0?(+last.v||0)/mean20:null;
  const slopeBars=Math.min(5,bars.length-1),slope20=atr14?(e20.at(-1)-e20[e20.length-1-slopeBars])/atr14:null;
  const emaAlignment=bars.length<50?'INSUFFICIENT':px>e20.at(-1)&&e20.at(-1)>e50.at(-1)&&slope20>0?'BULLISH':px<e20.at(-1)&&e20.at(-1)<e50.at(-1)&&slope20<0?'BEARISH':'MIXED';
  const piv=swings(bars,2,2),h2=piv.H.slice(-2),l2=piv.L.slice(-2);let structure='UNCLEAR';if(h2.length===2&&l2.length===2){if(h2[1].p>h2[0].p&&l2[1].p>l2[0].p)structure='HH_HL';else if(h2[1].p<h2[0].p&&l2[1].p<l2[0].p)structure='LH_LL';else structure='MIXED_OR_RANGE';}
  const position=px>raw.vah?'ABOVE_VALUE':px<raw.val?'BELOW_VALUE':'INSIDE_VALUE',above2=bars.length>=2&&last.c>raw.vah&&prev.c>raw.vah,below2=bars.length>=2&&last.c<raw.val&&prev.c<raw.val;
  const breakout=last.c>raw.vah&&prev.c<=raw.vah?{direction:'UP',level:r6(raw.vah),close:r6(last.c),confirmed_by_two_closes:above2,volume_ratio_20:r6(volRatio)}:last.c<raw.val&&prev.c>=raw.val?{direction:'DOWN',level:r6(raw.val),close:r6(last.c),confirmed_by_two_closes:below2,volume_ratio_20:r6(volRatio)}:{direction:null,level:null,close:r6(last.c),confirmed_by_two_closes:false,volume_ratio_20:r6(volRatio)};
  const pad=(atr14||raw.step)*0.25;let retest=null;const from=Math.max(1,bars.length-8);
  for(let i=from;i<bars.length-1&&!retest;i++){if(bars[i-1].c<=raw.vah&&bars[i].c>raw.vah){for(let j=i+1;j<bars.length;j++)if(bars[j].l<=raw.vah+pad&&bars[j].h>=raw.vah-pad&&bars[j].c>raw.vah){retest={direction:'UP',level:r6(raw.vah),bars_after_break:bars.length-1-i,close:r6(bars[j].c),confirmed:true};break;}}
    if(bars[i-1].c>=raw.val&&bars[i].c<raw.val){for(let j=i+1;j<bars.length;j++)if(bars[j].h>=raw.val-pad&&bars[j].l<=raw.val+pad&&bars[j].c<raw.val){retest={direction:'DOWN',level:r6(raw.val),bars_after_break:bars.length-1-i,close:r6(bars[j].c),confirmed:true};break;}}}
  const lastRange=last.h-last.l||1e-12,upperWick=last.h-Math.max(last.o,last.c),lowerWick=Math.min(last.o,last.c)-last.l,rejections=[];
  if(last.h>=raw.vah&&last.c<raw.vah&&upperWick/lastRange>=0.2)rejections.push({side:'BEARISH',level:'VAH',price:r6(raw.vah),close:r6(px),wick_pct:r6(100*upperWick/lastRange)});
  if(last.l<=raw.val&&last.c>raw.val&&lowerWick/lastRange>=0.2)rejections.push({side:'BULLISH',level:'VAL',price:r6(raw.val),close:r6(px),wick_pct:r6(100*lowerWick/lastRange)});
  if(last.l<=raw.pocPrice&&last.h>=raw.pocPrice){if(last.l<raw.pocPrice&&last.c>raw.pocPrice&&lowerWick/lastRange>=0.2)rejections.push({side:'BULLISH',level:'POC',price:r6(raw.pocPrice),close:r6(px),wick_pct:r6(100*lowerWick/lastRange)});else if(last.h>raw.pocPrice&&last.c<raw.pocPrice&&upperWick/lastRange>=0.2)rejections.push({side:'BEARISH',level:'POC',price:r6(raw.pocPrice),close:r6(px),wick_pct:r6(100*upperWick/lastRange)});}
  let divergence={detected:false,type:'NONE',note:'No confirmed price/volume swing divergence found in the recent closed candles.'};
  const compare=(arr,up,opposite)=>{const two=arr.slice(-2);if(two.length<2||two[1].i-two[0].i<4)return null;const legVol=(point,prior)=>{const opts0=opposite.filter(x=>x.i<point.i&&(!prior||x.i>prior.i));const start=opts0.length?opts0[opts0.length-1]:opposite.filter(x=>x.i<point.i).at(-1);return start?volumeBetween(bars,start.i,point.i):null;};const av1=legVol(two[0],null),av2=legVol(two[1],two[0]);if(!(av1>0)||!(av2>0))return null;const ratio=av2/av1;if(up&&two[1].p>two[0].p&&ratio<=0.85)return {detected:true,type:'BEARISH_HIGHER_HIGH_WITH_LOWER_VOLUME',price_points:[r6(two[0].p),r6(two[1].p)],volume_ratio_between_swings:r6(ratio),method:'average candle volume on the two advances into confirmed swing highs'};if(!up&&two[1].p<two[0].p&&ratio<=0.85)return {detected:true,type:'BULLISH_LOWER_LOW_WITH_LOWER_VOLUME',price_points:[r6(two[0].p),r6(two[1].p)],volume_ratio_between_swings:r6(ratio),method:'average candle volume on the two declines into confirmed swing lows'};return null;};
  const divs=[compare(piv.H,true,piv.L),compare(piv.L,false,piv.H)].filter(Boolean);if(divs.length)divergence=divs.sort((a,b)=>a.volume_ratio_between_swings-b.volume_ratio_between_swings)[0];
  const av=atr14||raw.step,dist=(v)=>(px-v)/av;
  return Object.assign(base,{available:true,as_of:last.t,scope:{bars:bars.length,lookback_bars:lookback,from:bars[0].t,to:last.t,bins:60,value_area_pct:70},profile:{shape:raw.shape,shape_confidence_pct:raw.shapeConfidence,shape_confidence_is_probability:false,shape_evidence:raw.shapeEvidence,range_low:r6(raw.lo),range_high:r6(raw.hi),poc:r6(raw.pocPrice),vah:r6(raw.vah),val:r6(raw.val),poc_share_pct:r6(raw.pocShare),total_volume:r6(raw.total),hvn:raw.peaks.map(x=>x.price),lvn:raw.lows.map(x=>x.price),hvn_detail:raw.peaks,lvn_detail:raw.lows,double_distribution:raw.double,middle_40pct_volume_pct:r6(raw.middleVol),volume_weighted_center_pct:r6(raw.centerPct)},price:{last_close:r6(px),position,distance_to_poc_atr:r6(dist(raw.pocPrice)),distance_to_vah_atr:r6(dist(raw.vah)),distance_to_val_atr:r6(dist(raw.val))},trend:{ema20:r6(e20.at(-1)),ema50:r6(e50.at(-1)),ema20_slope_5_atr:r6(slope20),ema_alignment:emaAlignment,structure,last_swing_high:h2.length?r6(h2.at(-1).p):null,last_swing_low:l2.length?r6(l2.at(-1).p):null},volume:{last_closed_volume:r6(+last.v||0),mean_volume_20:r6(mean20),last_volume_ratio_20:r6(volRatio),price_volume_divergence:divergence},signals:{acceptance:{above_vah_two_closes:!!above2,below_val_two_closes:!!below2},breakout,retest,rejections:rejections.slice(0,4)}});
}
function drawingActions(p){if(!p||!p.available||!p.profile)return [];const pr=p.profile,out=[],seen=new Set();const add=a=>{const key=a.draw==='zone'?'zone:'+a.top+':'+a.bottom:'line:'+a.price;if(!seen.has(key)&&out.length<10){seen.add(key);out.push(a);}};
  if(Number.isFinite(+pr.vah)&&Number.isFinite(+pr.val)&&+pr.vah>+pr.val)add({draw:'zone',top:+pr.vah,bottom:+pr.val,label:'VP value area · '+(pr.shape||'unclassified')});
  if(Number.isFinite(+pr.vah))add({draw:'horizontal',price:+pr.vah,label:'VP VAH'});
  if(Number.isFinite(+pr.poc))add({draw:'horizontal',price:+pr.poc,label:'VP POC'});
  if(Number.isFinite(+pr.val))add({draw:'horizontal',price:+pr.val,label:'VP VAL'});
  const nodes=[...(pr.hvn||[]).map(price=>({price,label:'HVN'})),...(pr.lvn||[]).map(price=>({price,label:'LVN'}))].filter(x=>Number.isFinite(+x.price));
  const current=+(p.price&&p.price.last_close);nodes.sort((a,b)=>Math.abs(a.price-current)-Math.abs(b.price-current));for(const n of nodes)add({draw:'horizontal',price:+n.price,label:'VP '+n.label});
  return out.slice(0,10);
}
window.VPAI={analyze,profileOf,drawingActions};
})();
