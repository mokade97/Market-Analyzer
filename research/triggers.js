// trigger families under a shared regime/score framework; returns {side, sl, score}
const L=require('./lib');
function prep(k){const c=k.map(b=>b.c),v=k.map(b=>b.v);const e20=L.ema(c,20),e50=L.ema(c,50),e200=L.ema(c,200);const m=L.ema(c,12).map((x,i)=>x-L.ema(c,26)[i]);return {k,c,e20,e50,e200,r:L.rsi(c,14),a:L.atr(k,14),ad:L.adx(k,14),vm:L.sma(v,20),macd:m,sig9:L.ema(m,9)};}
function make(S,P){const {k,e20,e50,e200,r,a,ad,vm,macd,sig9}=S;
 const regimeOK=(i,sg)=>{const b=k[i];if(P.regime>=1&&sg*(b.c-e200[i])<=0)return false;if(P.regime>=2&&sg*(e50[i]-e50[i-10])<=0)return false;if(P.regime>=3&&sg*(e20[i]-e50[i])<=0)return false;if(P.adxMin&&ad[i]<P.adxMin)return false;return true;};
 const score=(i,sg)=>{const b=k[i];const rng=b.h-b.l||1e-9;const pos=sg>0?(b.c-b.l)/rng:(b.h-b.c)/rng;const ext=Math.abs(b.c-e200[i])/a[i];return [b.v>1.2*vm[i],pos>=0.6,sg*(b.c-e20[i])>0,sg>0?r[i]>40:r[i]<60,ext<4,sg*(e20[i]-e50[i])>0].filter(Boolean).length;};
 const stop=(i,sg)=>{const b=k[i];if(P.stop==='atr')return b.c-sg*(P.slAtr||1.5)*a[i];const sw=sg>0?L.lowN(k,i+1,P.swN||5):L.highN(k,i+1,P.swN||5);let d=Math.abs(b.c-sw)+0.2*a[i];d=Math.max(0.8*a[i],Math.min(3*a[i],d));return b.c-sg*d;};
 const T={
  sweep:(i,sg)=>{const b=k[i];const lvl=sg>0?L.lowN(k,i,P.N||10):L.highN(k,i,P.N||10);return sg>0?(b.l<lvl&&b.c>lvl):(b.h>lvl&&b.c<lvl);},
  reclaim:(i,sg)=>{const b=k[i],p=k[i-1];return sg>0?(p.c<e20[i-1]&&b.c>e20[i]&&b.c>b.o):(p.c>e20[i-1]&&b.c<e20[i]&&b.c<b.o);},
  pulltouch:(i,sg)=>{const b=k[i];return sg>0?(b.l<=e20[i]&&b.c>e20[i]&&b.c>b.o):(b.h>=e20[i]&&b.c<e20[i]&&b.c<b.o);},
  breakout:(i,sg)=>{const b=k[i];const lvl=sg>0?L.highN(k,i,P.N||20):L.lowN(k,i,P.N||20);return (sg>0?b.c>lvl:b.c<lvl)&&b.v>1.2*vm[i];},
  rsi50:(i,sg)=>sg>0?(r[i]>50&&r[i-1]<=50):(r[i]<50&&r[i-1]>=50),
  macdx:(i,sg)=>sg>0?(macd[i]>sig9[i]&&macd[i-1]<=sig9[i-1]&&macd[i]<0):(macd[i]<sig9[i]&&macd[i-1]>=sig9[i-1]&&macd[i]>0),
  engulf:(i,sg)=>{const b=k[i],p=k[i-1];const nearMA=sg>0?b.l<=e20[i]*1.002||p.l<=e20[i-1]*1.002:b.h>=e20[i]*0.998||p.h>=e20[i-1]*0.998;return nearMA&&(sg>0?(b.c>b.o&&p.c<p.o&&b.c>p.o&&b.o<=p.c):(b.c<b.o&&p.c>p.o&&b.c<p.o&&b.o>=p.c));},
  nr4brk:(i,sg)=>{const p=k[i-1];const rp=p.h-p.l;for(let j=i-4;j<i-1;j++)if(k[j].h-k[j].l<=rp)return false;const b=k[i];return sg>0?b.c>p.h:b.c<p.l;},
  any:(i,sg)=>T.breakout(i,sg)||T.engulf(i,sg)||T.nr4brk(i,sg)||T.pulltouch(i,sg),
  any2:(i,sg)=>T.engulf(i,sg)||T.nr4brk(i,sg)||T.pulltouch(i,sg)||T.rsi50(i,sg),
  sweep2:(i,sg)=>{/* sweep + next-bar confirmation: previous bar swept, this bar closes beyond previous bar's high/low */const p=k[i-1],b=k[i];const lvl=sg>0?L.lowN(k,i-1,P.N||10):L.highN(k,i-1,P.N||10);const sw=sg>0?(p.l<lvl&&p.c>lvl):(p.h>lvl&&p.c<lvl);return sw&&(sg>0?b.c>p.h:b.c<p.l);}
 };
 const trig=T[P.trig];
 return i=>{if(e200[i]==null||ad[i]==null||i<60)return null;for(const sg of [1,-1]){if(P.side&&P.side!==sg)continue;if(!regimeOK(i,sg))continue;if(!trig(i,sg))continue;const sc=score(i,sg);if(sc<P.minScore)continue;return {side:sg>0?'LONG':'SHORT',sl:stop(i,sg),score:sc};}return null;};}
module.exports={prep,make,TRIGS:['any','any2','sweep','sweep2','reclaim','pulltouch','breakout','rsi50','macdx','engulf','nr4brk']};
