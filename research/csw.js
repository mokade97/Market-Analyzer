// Confluence Sweep (CSW): regime + pullback context + liquidity-sweep trigger + confluence score
const L=require('./lib');
function prep(k){const c=k.map(b=>b.c),v=k.map(b=>b.v);return {k,c,e20:L.ema(c,20),e50:L.ema(c,50),e200:L.ema(c,200),r:L.rsi(c,14),a:L.atr(k,14),ad:L.adx(k,14),vm:L.sma(v,20)};}
function sig(S,P){const {k,e20,e50,e200,r,a,ad,vm}=S;return i=>{if(e200[i]==null||ad[i]==null||i<P.N+12)return null;const b=k[i];const rng=b.h-b.l||1e-9;
 for(const LG of [true,false]){const sg=LG?1:-1;
  if(P.regime>=1&&sg*(b.c-e200[i])<=0)continue;if(P.regime>=2&&sg*(e50[i]-e50[i-10])<=0)continue;if(P.adxMin&&ad[i]<P.adxMin)continue;
  const lvl=LG?L.lowN(k,i,P.N):L.highN(k,i,P.N);const swept=LG?(b.l<lvl&&b.c>lvl):(b.h>lvl&&b.c<lvl);if(!swept)continue;
  if(P.confirm&&(LG?b.c<=k[i-1].h:b.c>=k[i-1].l))continue;
  if(P.pull){let okp=false;for(let j=i-10;j<=i;j++){if(LG?(r[j]<45||k[j].l<=Math.max(e20[j],e50[j])):(r[j]>55||k[j].h>=Math.min(e20[j],e50[j]))){okp=true;break;}}if(!okp)continue;}
  const pos=LG?(b.c-b.l)/rng:(b.h-b.c)/rng;const ext=Math.abs(b.c-e200[i])/a[i];
  const sc=[b.v>1.2*vm[i],pos>=0.6,sg*(b.c-e20[i])>0,LG?r[i]>40:r[i]<60,ext<4,sg*(e20[i]-e50[i])>0].filter(Boolean).length;
  if(sc<P.minScore)continue;
  const sl=LG?b.l-0.2*a[i]:b.h+0.2*a[i];return {side:LG?'LONG':'SHORT',sl,score:sc};}
 return null;};}
module.exports={prep,sig};
