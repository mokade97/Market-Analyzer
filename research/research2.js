const fs=require('fs');const L=require('./lib');const T=require('./triggers');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const TFS=['1H','4H'];const DIR='/home/user/.tt/bt';
const PREP={};for(const s of SY)for(const tf of TFS){try{PREP[s+tf]=T.prep(JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${tf}.json`)));}catch(e){}}
const EXITS={'2R':{tp:2,be:0,trail:0,maxBars:40},'trail3':{tp:0,be:0,trail:3,maxBars:160},'flip':{tp:0,be:0,trail:0,maxBars:300,flip:1},'trail3+flip':{tp:0,be:0,trail:3,maxBars:300,flip:1}};
function evalCfg(P,X){const rows=[];let agg=[],oosAgg=[];for(const key in PREP){const S=PREP[key];const k=S.k;const tfH=key.endsWith('4H')?4:1;const f=T.make(S,P);const tr=L.run(k,f,X,tfH);const cut=Math.floor(k.length*0.7);const oos=tr.filter(t=>t.i>=cut);rows.push({key,sum:L.stats(tr).sum,oos:L.stats(oos).sum,n:tr.length});agg=agg.concat(tr);oosAgg=oosAgg.concat(oos);}
 const A=L.stats(agg),O=L.stats(oosAgg);return {n:A.n,win:A.win,pf:A.pf,avg:A.avg,sum:A.sum,dd:A.dd,pos:rows.filter(r=>r.sum>0).length,oosAvg:O.avg,oosSum:O.sum,oosPos:rows.filter(r=>r.oos>0).length,rows};}
const out=[];
for(const trig of T.TRIGS)for(const regime of [1,2])for(const stop of ['atr','swing'])for(const ex in EXITS){const P={trig,regime,stop,minScore:3,adxMin:0};const r=evalCfg(P,EXITS[ex]);out.push({trig,regime,stop,ex,...r});}
out.sort((a,b)=>(b.oosAvg+b.avg)-(a.oosAvg+a.avg));
const hd='trig'.padEnd(10)+'reg'.padStart(4)+'stop'.padStart(6)+'exit'.padStart(12)+'n'.padStart(6)+'win'.padStart(5)+'pf'.padStart(6)+'avgR'.padStart(7)+'ΣR'.padStart(8)+'pos'.padStart(6)+'OOSavg'.padStart(8)+'OOSΣ'.padStart(7)+'OOSpos'.padStart(7);console.log(hd);
for(const r of out.slice(0,30))console.log(r.trig.padEnd(10)+String(r.regime).padStart(4)+r.stop.padStart(6)+r.ex.padStart(12)+String(r.n).padStart(6)+String(r.win).padStart(5)+String(r.pf).padStart(6)+String(r.avg).padStart(7)+String(r.sum).padStart(8)+(r.pos+'/20').padStart(6)+String(r.oosAvg).padStart(8)+String(r.oosSum).padStart(7)+(r.oosPos+'/20').padStart(7));
console.log('--- worst 5');for(const r of out.slice(-5))console.log(r.trig.padEnd(10)+String(r.regime).padStart(4)+r.stop.padStart(6)+r.ex.padStart(12)+String(r.n).padStart(6)+String(r.win).padStart(5)+String(r.pf).padStart(6)+String(r.avg).padStart(7)+String(r.sum).padStart(8)+(r.pos+'/20').padStart(6)+String(r.oosAvg).padStart(8)+String(r.oosSum).padStart(7)+(r.oosPos+'/20').padStart(7));
fs.writeFileSync(__dirname+'/research2.json',JSON.stringify(out.map(o=>({...o,rows:undefined}))));
