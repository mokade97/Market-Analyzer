// Volume-profile strategies test: 5y, 10 symbols, 4H. Rolling profile of W bars, bins by price; POC + 70% value area.
const fs=require('fs'),L=require('./lib');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const DIR='/home/user/.tt/bt/deep';
const K={};for(const s of SY)K[s]=JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_4H.json`));
const Y=t=>new Date(t).getUTCFullYear();
function profile(k,W,nb){const n=k.length;const poc=new Array(n).fill(null),vah=new Array(n).fill(null),val=new Array(n).fill(null);
 for(let i=W;i<n;i++){let lo=Infinity,hi=-Infinity;for(let j=i-W;j<i;j++){if(k[j].l<lo)lo=k[j].l;if(k[j].h>hi)hi=k[j].h;}const bw=(hi-lo)/nb||1e-9;const bins=new Float64Array(nb);
  for(let j=i-W;j<i;j++){const b=k[j];const a=Math.max(0,Math.floor((b.l-lo)/bw)),z=Math.min(nb-1,Math.floor((b.h-lo)/bw));const per=b.v/(z-a+1);for(let q=a;q<=z;q++)bins[q]+=per;}
  let p=0;for(let q=1;q<nb;q++)if(bins[q]>bins[p])p=q;let tot=0;for(let q=0;q<nb;q++)tot+=bins[q];let acc=bins[p],u=p,d=p;while(acc<0.7*tot&&(u<nb-1||d>0)){const up=u<nb-1?bins[u+1]:-1,dn=d>0?bins[d-1]:-1;if(up>=dn){u++;acc+=up;}else{d--;acc+=dn;}}
  poc[i]=lo+(p+0.5)*bw;vah[i]=lo+(u+1)*bw;val[i]=lo+d*bw;}
 return {poc,vah,val};}
function prep(k,W,nb){const c=k.map(b=>b.c);return {k,c,e200:L.ema(c,200),e50:L.ema(c,50),a:L.atr(k,14),vm:L.sma(k.map(b=>b.v),20),...profile(k,W,nb)};}
function sig(S,P){const {k,e200,e50,a,poc,vah,val,vm}=S;return i=>{if(i<260||poc[i]==null||e200[i]==null)return null;const b=k[i],q=k[i-1];const ok=(sg)=>{if(P.regime&&sg*(b.c-e200[i])<=0)return false;if(P.slope&&sg*(e50[i]-e50[i-10])<=0)return false;return true;};
 const mk=(sg,slPx)=>P.side&&P.side!==sg?null:({side:sg>0?'LONG':'SHORT',sl:slPx});
 if(P.mode==='edge'){// fade value-area edge back toward POC: wick beyond VAL/VAH, close back inside
  const inBal=P.balance?Math.abs(vah[i]-val[i])<P.balance*a[i]*10:true;
  if(inBal&&b.l<val[i]&&b.c>val[i]&&(!P.regime||ok(1)))return mk(1,Math.min(b.l,val[i])-P.slAtr*a[i]);
  if(inBal&&b.h>vah[i]&&b.c<vah[i]&&(!P.regime||ok(-1)))return mk(-1,Math.max(b.h,vah[i])+P.slAtr*a[i]);return null;}
 if(P.mode==='poc'){// trend pullback to POC: regime + touch POC + close back on the trend side
  if(ok(1)&&b.l<=poc[i]&&b.c>poc[i]&&q.c>poc[i-1])return mk(1,b.c-P.slAtr*a[i]);
  if(ok(-1)&&b.h>=poc[i]&&b.c<poc[i]&&q.c<poc[i-1])return mk(-1,b.c+P.slAtr*a[i]);return null;}
 if(P.mode==='accept'){// value-area breakout with acceptance: prev bar inside value, this bar closes outside with volume
  const inside=q.c<=vah[i-1]&&q.c>=val[i-1];const volOK=P.noVol?true:b.v>1.2*vm[i];
  if(inside&&volOK&&b.c>vah[i]&&(!P.regime||ok(1)))return mk(1,b.c-P.slAtr*a[i]);
  if(inside&&volOK&&b.c<val[i]&&(!P.regime||ok(-1)))return mk(-1,b.c+P.slAtr*a[i]);return null;}
 return null;};}
function ev(name,P,X,W=120,nb=40){let all=[];let sp=0;for(const s of SY){const S=PREP[s][W]||(PREP[s][W]=prep(K[s],W,nb));let x=X;if(X.toPOC){x={...X,exitFn:(j,LG)=>LG?K[s][j].h>=S.poc[j]:K[s][j].l<=S.poc[j]};}const tr=L.run(K[s],sig(S,P),x,4);all=all.concat(tr);if(L.stats(tr).sum>0)sp++;}
 const st=L.stats(all);const by={};all.forEach(t=>{by[Y(t.t)]=(by[Y(t.t)]||0)+t.rr;});const top5=all.slice().sort((a,b)=>b.rr-a.rr).slice(0,5).reduce((s,t)=>s+t.rr,0);
 console.log(name.padEnd(40),'n',String(st.n).padStart(5),'win',String(st.win).padStart(3),'pf',String(st.pf).padStart(5),'avg',String(st.avg).padStart(7),'ΣR',String(st.sum).padStart(7),'DD',String(st.dd).padStart(6),'exTop5',(st.sum-top5).toFixed(0).padStart(5),'S+',sp+'/10','|',Object.keys(by).sort().map(y=>y+':'+by[y].toFixed(0)).join(' '));}


const PREP={};for(const s of SY)PREP[s]={};
module.exports={SY,K,Y,prep,sig,PREP,L};
