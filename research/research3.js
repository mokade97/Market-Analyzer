const fs=require('fs');const L=require('./lib');const T=require('./triggers');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const DIR='/home/user/.tt/bt';
const PREP={};for(const s of SY)for(const tf of ['1H','4H']){try{PREP[s+tf]=T.prep(JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${tf}.json`)));}catch(e){}}
const CFGS=[['rsi50',1,'swing'],['breakout',1,'atr'],['sweep',1,'atr'],['nr4brk',1,'atr'],['engulf',1,'atr'],['pulltouch',1,'atr']];
const X={tp:0,be:0,trail:0,maxBars:300,flip:1};
const q=t=>{const d=new Date(t);return d.getUTCFullYear()+'Q'+(Math.floor(d.getUTCMonth()/3)+1);};
for(const [trig,regime,stop] of CFGS){for(const tf of ['1H','4H']){let all=[];for(const key in PREP){if(!key.endsWith(tf))continue;const S=PREP[key];all=all.concat(L.run(S.k,T.make(S,{trig,regime,stop,minScore:3}),X,tf==='4H'?4:1).map(t=>({...t,key})));}
  const byQ={};all.forEach(t=>{const k=q(t.t);byQ[k]=byQ[k]||[];byQ[k].push(t);});const L_=all.filter(t=>t.side==='LONG'),S_=all.filter(t=>t.side==='SHORT');
  const big=all.slice().sort((a,b)=>b.rr-a.rr).slice(0,5).reduce((s,t)=>s+t.rr,0);
  console.log(`${trig.padEnd(9)} ${tf}  n${all.length}  long ${L.stats(L_).n}/${L.stats(L_).sum}R  short ${L.stats(S_).n}/${L.stats(S_).sum}R  top5 winners=${big.toFixed(0)}R of ${L.stats(all).sum}R  | `+Object.keys(byQ).sort().map(k=>`${k}:${L.stats(byQ[k]).sum}(${byQ[k].length})`).join(' '));}}
