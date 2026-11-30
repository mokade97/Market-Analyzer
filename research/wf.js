// walk-forward over quarters (4H basket): choose config from past quarters only, apply to the next quarter
const fs=require('fs');const L=require('./lib');const T=require('./triggers');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const DIR='/home/user/.tt/bt';const TF=process.argv[2]||'4H';
const PREP={};for(const s of SY){try{PREP[s]=T.prep(JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${TF}.json`)));}catch(e){}}
const q=t=>{const d=new Date(t);return d.getUTCFullYear()+'Q'+(Math.floor(d.getUTCMonth()/3)+1);};
const GRID=[];for(const trig of ['any2','nr4brk','engulf','pulltouch','breakout','rsi50'])for(const regime of [1,2,3])for(const slAtr of [1.5,2,2.5])for(const minScore of [3,4])GRID.push({trig,regime,stop:'atr',slAtr,minScore});
const X={tp:0,trail:0,maxBars:300,flip:1};
// precompute trades per config (trades are independent of evaluation window except the busy-chain; acceptable approximation for WF)
const TR=GRID.map(P=>{let all=[];for(const s in PREP){const S=PREP[s];all=all.concat(L.run(S.k,T.make(S,P),X,TF==='4H'?4:1).map(t=>({...t,s,q:q(t.t)})));}return all;});
const QS=[...new Set(TR.flat().map(t=>t.q))].sort();
console.log('quarters',QS.join(' '));
let oos=[],log=[];
for(let qi=2;qi<QS.length;qi++){const past=QS.slice(0,qi),cur=QS[qi];
 // rank configs by past avg R with a min-trades constraint, tie-break by quarters-positive
 const sc=GRID.map((P,gi)=>{const tr=TR[gi].filter(t=>past.includes(t.q));const st=L.stats(tr);const qp=past.filter(pq=>L.stats(tr.filter(t=>t.q===pq)).sum>0).length;return {gi,avg:st.avg,n:st.n,qp,sum:st.sum};}).filter(x=>x.n>=40).sort((a,b)=>(b.qp-a.qp)||(b.avg-a.avg));
 const best=sc[0];const cfg=GRID[best.gi];const trc=TR[best.gi].filter(t=>t.q===cur);const st=L.stats(trc);oos=oos.concat(trc);
 log.push(`${cur}: chosen ${cfg.trig} reg${cfg.regime} sl${cfg.slAtr} sc${cfg.minScore} (past avg ${best.avg}, Q+${best.qp}/${past.length}) → OOS n${st.n} ΣR ${st.sum} avg ${st.avg} win ${st.win}%`);}
log.forEach(l=>console.log(l));const O=L.stats(oos);console.log(`WALK-FORWARD OOS total: n${O.n} ΣR ${O.sum} avg ${O.avg} win ${O.win}% pf ${O.pf} DD ${O.dd}`);
// fixed reference config over all quarters for comparison
const ref=GRID.findIndex(P=>P.trig==='engulf'&&P.regime===2&&P.slAtr===2&&P.minScore===4);const R=L.stats(TR[ref]);console.log(`reference engulf reg2 sl2 sc4 (in-sample all): n${R.n} ΣR ${R.sum} avg ${R.avg}`);
// hold-time diagnostics for the reference
const hb=TR[ref].map(t=>t.bars).sort((a,b)=>a-b);console.log('hold bars median',hb[Math.floor(hb.length/2)],'p90',hb[Math.floor(hb.length*0.9)],'max',hb[hb.length-1],'| exits',JSON.stringify(TR[ref].reduce((m,t)=>(m[t.out]=(m[t.out]||0)+1,m),{})));
