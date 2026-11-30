const fs=require('fs');const L=require('./lib');const C=require('./csw');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const TFS=['1H','4H'];const DIR=process.env.DATA||'/home/user/.tt/bt';
const DATA={};for(const s of SY)for(const tf of TFS){try{DATA[s+tf]=JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_${tf}.json`));}catch(e){}}
const PREP={};for(const key in DATA)PREP[key]=C.prep(DATA[key]);
const base={N:10,minScore:3,regime:2,pull:1,adxMin:0,confirm:0};
const EXITS={'2R':{tp:2,be:0,trail:0,maxBars:40},'1R-BE+trail2':{tp:0,be:1,trail:2,maxBars:120},'trail3':{tp:0,be:0,trail:3,maxBars:160},'3R+BE1':{tp:3,be:1,trail:0,maxBars:60}};
function evalCfg(P,X,label){const rows=[];let agg=[],isAgg=[],oosAgg=[];for(const key in PREP){const S=PREP[key];const k=S.k;const tfH=key.endsWith('4H')?4:1;const tr=L.run(k,C.sig(S,P),X,tfH);const cut=Math.floor(k.length*0.7);const is=tr.filter(t=>t.i<cut),oos=tr.filter(t=>t.i>=cut);rows.push({key,...L.stats(tr),oos:L.stats(oos).sum,oosN:oos.length});agg=agg.concat(tr);isAgg=isAgg.concat(is);oosAgg=oosAgg.concat(oos);}
 const A=L.stats(agg),I=L.stats(isAgg),O=L.stats(oosAgg);const pos=rows.filter(r=>r.sum>0).length,posO=rows.filter(r=>r.oos>0).length;
 return {label,rows,n:A.n,sum:A.sum,win:A.win,pf:A.pf,avg:A.avg,dd:A.dd,pos:pos+'/'+rows.length,oosSum:O.sum,oosAvg:O.avg,oosPos:posO+'/'+rows.length,isAvg:I.avg};}
function print(out){console.log('label'.padEnd(30)+'n'.padStart(6)+'win'.padStart(5)+'pf'.padStart(6)+'avgR'.padStart(7)+'ΣR'.padStart(8)+'pos'.padStart(7)+'IS avg'.padStart(8)+'OOS avg'.padStart(8)+'OOS ΣR'.padStart(8)+'OOS pos'.padStart(8));
 for(const r of out)console.log(r.label.padEnd(30)+String(r.n).padStart(6)+String(r.win).padStart(5)+String(r.pf).padStart(6)+String(r.avg).padStart(7)+String(r.sum).padStart(8)+r.pos.padStart(7)+String(r.isAvg).padStart(8)+String(r.oosAvg).padStart(8)+String(r.oosSum).padStart(8)+r.oosPos.padStart(8));}
module.exports={evalCfg,base,EXITS,PREP,print,L,C};
if(require.main===module){const out=[];
 for(const ex in EXITS)out.push(evalCfg(base,EXITS[ex],'base · '+ex));
 const bestEx=out.slice().sort((a,b)=>b.avg-a.avg)[0];const X=EXITS[bestEx.label.split(' · ')[1]];console.log('best exit:',bestEx.label);
 out.push(evalCfg({...base,regime:0},X,'no regime'));out.push(evalCfg({...base,regime:1},X,'regime ema200 only'));out.push(evalCfg({...base,pull:0},X,'no pullback ctx'));out.push(evalCfg({...base,minScore:0},X,'no score'));out.push(evalCfg({...base,minScore:4},X,'score≥4'));out.push(evalCfg({...base,minScore:5},X,'score≥5'));out.push(evalCfg({...base,confirm:1},X,'+confirm close>prev high'));out.push(evalCfg({...base,adxMin:18},X,'+ADX≥18'));out.push(evalCfg({...base,N:20},X,'N=20'));out.push(evalCfg({...base,N:6},X,'N=6'));
 print(out);fs.writeFileSync(__dirname+'/research1.json',JSON.stringify(out));}
