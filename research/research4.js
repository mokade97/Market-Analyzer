const fs=require('fs');const L=require('./lib');const T=require('./triggers');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const DIR='/home/user/.tt/bt';const TF=process.argv[2]||'4H';
const PREP={};for(const s of SY){try{PREP[s]=T.prep(JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${TF}.json`)));}catch(e){}}
const q=t=>{const d=new Date(t);return d.getUTCFullYear()+'Q'+(Math.floor(d.getUTCMonth()/3)+1);};
function exits(S){const {k,e20,e50}=S;return {
 flip:{tp:0,trail:0,maxBars:300,flip:1},
 'flip+trail4':{tp:0,trail:4,maxBars:300,flip:1},
 'flip+trail3':{tp:0,trail:3,maxBars:300,flip:1},
 'ema20x':{tp:0,trail:0,maxBars:300,exitFn:(j,LG)=>LG?k[j].c<e20[j]&&k[j-1].c<e20[j-1]:k[j].c>e20[j]&&k[j-1].c>e20[j-1]},
 'ema50x':{tp:0,trail:0,maxBars:400,exitFn:(j,LG)=>LG?k[j].c<e50[j]:k[j].c>e50[j]},
 'ema20x after1R':{tp:0,trail:0,maxBars:300,be:0,exitFn:(j,LG,entry,R)=>{const b=k[j];const prog=LG?(b.c-entry)/R:(entry-b.c)/R;return prog>1&&(LG?b.c<e20[j]:b.c>e20[j])&&(LG?k[j-1].c<e20[j-1]:k[j-1].c>e20[j-1]);}},
};}
function evalCfg(P,exName){let all=[];const per=[];for(const s in PREP){const S=PREP[s];const X=exits(S)[exName];const tr=L.run(S.k,T.make(S,P),X,TF==='4H'?4:1).map(t=>({...t,s}));all=all.concat(tr);per.push(L.stats(tr).sum);}
 const byQ={};all.forEach(t=>{const kq=q(t.t);byQ[kq]=byQ[kq]||[];byQ[kq].push(t);});const qs=Object.keys(byQ).sort();const qsum=qs.map(kq=>L.stats(byQ[kq]).sum);
 const st=L.stats(all);const top5=all.slice().sort((a,b)=>b.rr-a.rr).slice(0,5).reduce((s,t)=>s+t.rr,0);
 return {...st,qpos:qsum.filter(x=>x>0).length+'/'+qs.length,qmin:Math.min(...qsum),spos:per.filter(x=>x>0).length+'/'+per.length,exTop5:+(st.sum-top5).toFixed(1),qs:qs.map((k_,i)=>k_.slice(2)+':'+qsum[i]).join(' ')};}
const out=[];
for(const trig of ['any','any2','nr4brk','engulf','pulltouch','breakout','rsi50'])for(const regime of [1,2,3])for(const slAtr of [1.5,2,2.5])for(const minScore of [3,4])for(const ex of ['flip','flip+trail4','ema20x','ema20x after1R','ema50x']){const P={trig,regime,stop:'atr',slAtr,minScore};out.push({trig,regime,slAtr,minScore,ex,...evalCfg(P,ex)});}
// robust ranking: quarters positive, then ΣR excluding top-5 winners
out.sort((a,b)=>(parseInt(b.qpos)-parseInt(a.qpos))||(b.exTop5-a.exTop5));
const row=r=>`${r.trig.padEnd(9)} reg${r.regime} sl${r.slAtr} sc${r.minScore} ${r.ex.padEnd(15)} n${String(r.n).padStart(4)} win${String(r.win).padStart(3)} pf${String(r.pf).padStart(5)} avg${String(r.avg).padStart(7)} ΣR${String(r.sum).padStart(7)} DD${String(r.dd).padStart(6)} exTop5${String(r.exTop5).padStart(7)} Q+${r.qpos} Qmin${String(r.qmin).padStart(6)} S+${r.spos}  ${r.qs}`;
console.log(TF+' grid',out.length,'configs');out.slice(0,25).forEach(r=>console.log(row(r)));console.log('--- by avgR');out.slice().sort((a,b)=>b.avg-a.avg).slice(0,8).forEach(r=>console.log(row(r)));
fs.writeFileSync(__dirname+`/research4_${TF}.json`,JSON.stringify(out));
