// Coil-Reclaim ("two candles set direction", WaveKing/Allencake) simplified mechanical backtest.
// node coil.js 15m|1H   — data from ~/.tt/bt/sess/<SYM>-USDT-SWAP_<TF>.json
const fs=require('fs');const L=require('./lib');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const TF=process.argv[2]||'15m';const DIR='/home/user/.tt/bt/sess';
const TFM=TF==='15m'?15:60;const H=60/TFM; // bars per hour
const D=n=>+n.toFixed(3);
function resample(k,ms){const o=[];let cur=null;for(const b of k){const t0=Math.floor(b.t/ms)*ms;if(!cur||cur.t!==t0){if(cur)o.push(cur);cur={t:t0,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v,end:b.t+TFM*60000};}else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;cur.end=b.t+TFM*60000;}}if(cur)o.push(cur);return o;}
const lastClosed=(arr,t)=>{let lo=0,hi=arr.length-1,r=-1;while(lo<=hi){const m=(lo+hi)>>1;if(arr[m].end<=t){r=m;lo=m+1;}else hi=m-1;}return r;};
function dst(d){const y=d.getUTCFullYear();const mar=new Date(Date.UTC(y,2,31));mar.setUTCDate(31-mar.getUTCDay());const oct=new Date(Date.UTC(y,9,31));oct.setUTCDate(31-oct.getUTCDay());return d>=mar&&d<oct;}
function session(t){const d=new Date(t);const m=d.getUTCHours()*60+d.getUTCMinutes();const s=dst(d);const L0=s?7*60:8*60,N0=s?13*60+30:14*60+30;if(m>=0&&m<60)return 'ASIA';if(m>=L0&&m<L0+60)return 'LDN';if(m>=N0&&m<N0+60)return 'NY';return null;}
function sessionKey(t){return session(t)+':'+Math.floor(t/86400000);}
function test(k,P){const A=L.atr(k,14);const d1=resample(k,86400000),h4=resample(k,4*3600000);const Ad=L.atr(d1,14),A4=L.atr(h4,14);const tr=[];const n=k.length;
 let sessDir={},sessCnt={},pend=null,pos=null;
 for(let i=300;i<n-1;i++){const b=k[i];if(A[i]==null)continue;const t=b.t;const sk=P.anyTime?('ALL:'+Math.floor(t/3600000)):sessionKey(t);const inWin=P.anyTime||!!session(t);
  // ---- manage open position
  if(pos){const LG=pos.side==='LONG';let done=null;const r=(px)=>(LG?px-pos.entry:pos.entry-px)/pos.R;
   const hs=LG?b.l<=pos.sl:b.h>=pos.sl;if(hs){done={px:pos.sl,out:pos.sl===pos.entry?'BE':'SL'};}
   else{if(!pos.half&&(LG?b.h>=pos.entry+pos.R:b.l<=pos.entry-pos.R)){pos.half=true;pos.sl=pos.entry;}
    if(LG?b.h>=pos.tp:b.l<=pos.tp)done={px:pos.tp,out:'TP'};
    else{const same=LG?b.c>b.o:b.c<b.o;pos.run=same?(pos.run||0)+1:0;if(r(b.c)>=1.5&&pos.run>=3)done={px:b.c,out:'FAST'};else if(i-pos.i>=P.maxBars)done={px:b.c,out:'TO'};}}
   if(done){const rem=r(done.px);let rr=pos.half?0.5*1+0.5*rem:rem;if(done.out==='SL'&&!pos.half)rr=-1;rr-=pos.entry*P.cost/pos.R;tr.push({t:pos.t,side:pos.side,rr:D(rr),out:done.out,bars:i-pos.i,sess:pos.sess,sym:P.sym});pos=null;}
   continue;}
  // ---- pending stop order (rubber band)
  if(pend){const LG=pend.side==='LONG';pend.age++;const wick=LG?Math.min(b.o,b.c)-b.l:b.h-Math.max(b.o,b.c);const rng=b.h-b.l||1e-9;if(wick/rng>=P.wick)pend.pulled=true;
   const touch=LG?b.h>=pend.px:b.l<=pend.px;const backIn=LG?b.c<pend.rLo:b.c>pend.rHi;
   if(touch&&(pend.pulled||!P.rubber)&&!(pend.age===1&&!P.rubber&&false)){pos={side:pend.side,entry:pend.px,sl:pend.sl,R:Math.abs(pend.px-pend.sl),tp:LG?pend.px+P.tp*Math.abs(pend.px-pend.sl):pend.px-P.tp*Math.abs(pend.px-pend.sl),i,t,sess:pend.sess,half:false};sessCnt[pend.sk]=(sessCnt[pend.sk]||0)+1;pend=null;continue;}
   if(touch&&!pend.pulled&&P.rubber){pend=null;continue;} // broke straight through without pullback → void
   if(backIn||pend.age>=6){pend=null;}
   continue;}
  if(!inWin)continue;if((sessCnt[sk]||0)>=2)continue;
  // ---- direction at session start
  if(sessDir[sk]===undefined){const di=lastClosed(d1,t),hi=lastClosed(h4,t);if(di<1||hi<1){sessDir[sk]=null;}else{const dc=d1[di].c>d1[di].o?1:-1,hc=h4[hi].c>h4[hi].o?1:-1;sessDir[sk]=dc===hc?dc:(P.dirRule==='daily'?dc:null);}}
  const dir=sessDir[sk];if(!dir)continue;const LG=dir>0;
  // ---- range (coil): last m bars, 3..20, with ≥2 counter bars, height 0.5–4 ATR; breakout bar = current
  let found=null;for(let m=3;m<=20&&!found;m++){const s=i-m;if(s<0)break;let hi=-Infinity,lo=Infinity,cnt=0;for(let j=s;j<i;j++){hi=Math.max(hi,k[j].h);lo=Math.min(lo,k[j].l);if(LG?k[j].c<k[j].o:k[j].c>k[j].o)cnt++;}const hgt=hi-lo;if(cnt<2||hgt<0.5*A[i]||hgt>4*A[i])continue;
   const body=Math.abs(b.c-b.o),rng=b.h-b.l;const brk=LG?b.c>hi:b.c<lo;const okBody=rng>0&&body/rng>=0.5;const okSize=rng<=P.brkMax*hgt;const dirOk=LG?b.c>b.o:b.c<b.o;
   if(brk&&okBody&&okSize&&dirOk)found={hi,lo};}
  if(!found)continue;const px=LG?b.h:b.l,sl=LG?b.l:b.h;const R=Math.abs(px-sl);if(R<0.2*A[i])continue;
  pend={side:LG?'LONG':'SHORT',px,sl,rLo:found.lo,rHi:found.hi,age:0,pulled:false,sess:P.anyTime?'ALL':session(t),sk};}
 return tr;}
function agg(tr){const s=L.stats(tr);const by=(f)=>{const m={};for(const x of tr){const kk=f(x);(m[kk]=m[kk]||[]).push(x);}return Object.fromEntries(Object.entries(m).map(([a,b])=>[a,{n:b.length,sum:D(b.reduce((q,x)=>q+x.rr,0)),avg:D(b.reduce((q,x)=>q+x.rr,0)/b.length)}]));};return {n:s.n,win:s.win,pf:s.pf,avg:D(s.sum/(s.n||1)),sum:s.sum,dd:s.dd,bySess:by(x=>x.sess),byYear:by(x=>new Date(x.t).getUTCFullYear()),bySym:by(x=>x.sym),byOut:by(x=>x.out)};}
const data={};for(const s of SY){try{data[s]=JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${TF}.json`));}catch(e){}}
console.log(TF,'symbols',Object.keys(data).length,Object.values(data).map(k=>new Date(k[0].t).toISOString().slice(0,10)).join(','));
const base={cost:0.0013,tp:3,maxBars:Math.round(240/TFM),wick:0.3,rubber:true,anyTime:false,dirRule:'agree',brkMax:0.5};
const variants={
 'CR full (session, rubber, dir agree, cost .13%)':{},
 'CR cost .05%':{cost:0.0005},
 'CR cost 0':{cost:0},
 'no rubber band':{rubber:false},
 'dir = daily only':{dirRule:'daily'},
 'any time (no session)':{anyTime:true},
 'any time + no rubber':{anyTime:true,rubber:false},
 'maxBars 24h':{maxBars:Math.round(1440/TFM)},
 'tp 2R':{tp:2},
 'breakout bar size unlimited':{brkMax:9},
};
const out={};for(const [name,v] of Object.entries(variants)){const P=Object.assign({},base,v);let all=[];for(const s of SY){if(!data[s])continue;all=all.concat(test(data[s],Object.assign({sym:s},P)));}all.sort((a,b)=>a.t-b.t);out[name]=agg(all);
 const a=out[name];console.log(`${name.padEnd(52)} n=${String(a.n).padStart(5)} win=${a.win}% pf=${a.pf} avg=${a.avg} ΣR=${a.sum} DD=${a.dd}`);}
const f=out['CR full (session, rubber, dir agree, cost .13%)'];console.log('\nby session',JSON.stringify(f.bySess));console.log('by year',JSON.stringify(f.byYear));console.log('by sym',JSON.stringify(f.bySym));console.log('by outcome',JSON.stringify(f.byOut));
const z=out['CR cost 0'];console.log('\n[cost 0] by session',JSON.stringify(z.bySess),'\n[cost 0] by sym',JSON.stringify(z.bySym));
fs.writeFileSync(__dirname+`/coil_${TF}.json`,JSON.stringify(out,null,1));
