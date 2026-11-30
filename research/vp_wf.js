const fs=require('fs'),L=require('./lib');
// reuse vp.js internals by requiring a stripped copy
const {SY,K,Y,prep,sig,PREP}=require('./vp_lib.js');
const GRID=[];for(const W of [60,90,120,180,240])for(const trail of [2,3,4])for(const slAtr of [1,1.5,2])GRID.push({W,trail,slAtr});
const TR=GRID.map(g=>{let a=[];for(const s of SY){const S=PREP[s][g.W]||(PREP[s][g.W]=prep(K[s],g.W,40));a=a.concat(L.run(K[s],sig(S,{mode:'accept',slAtr:g.slAtr,regime:1}),{tp:0,trail:g.trail,maxBars:160},4).map(t=>({...t,y:Y(t.t)})));}return a;});
const YS=[2022,2023,2024,2025,2026];let oos=[];
for(let yi=1;yi<YS.length;yi++){const past=YS.slice(0,yi),cur=YS[yi];const sc=GRID.map((g,gi)=>{const tr=TR[gi].filter(t=>past.includes(t.y));const st=L.stats(tr);const yp=past.filter(py=>L.stats(tr.filter(t=>t.y===py)).sum>0).length;return {gi,avg:st.avg,n:st.n,yp,sh:st.sum/(st.dd||1)};}).filter(x=>x.n>=100).sort((a,b)=>(b.yp-a.yp)||(b.sh-a.sh));
 const b=sc[0];const g=GRID[b.gi];const trc=TR[b.gi].filter(t=>t.y===cur);const st=L.stats(trc);oos=oos.concat(trc);console.log(`${cur}: W${g.W} trail${g.trail} sl${g.slAtr} (past avg ${b.avg}, Y+${b.yp}/${past.length}) → OOS n${st.n} ΣR ${st.sum} avg ${st.avg} win ${st.win}% DD ${st.dd}`);}
const O=L.stats(oos);console.log(`WF OOS 2023–2026: n${O.n} ΣR ${O.sum} avg ${O.avg} win ${O.win}% pf ${O.pf} DD ${O.dd}`);
console.log('grid positive configs:',TR.filter(a=>L.stats(a).sum>0).length+'/'+GRID.length,'| min ΣR',Math.min(...TR.map(a=>L.stats(a).sum)),'| median avgR',TR.map(a=>L.stats(a).avg).sort((x,y)=>x-y)[Math.floor(GRID.length/2)]);
