const fs=require('fs'),L=require('./lib'),T=require('./triggers');
const SY=['BTC','ETH','SOL','XRP','DOGE','BNB','ADA','LINK','AVAX','LTC'];const DIR='/home/user/.tt/bt/deep';
const PREP={};for(const s of SY)PREP[s]=T.prep(JSON.parse(fs.readFileSync(`${DIR}/${s}-USDT-SWAP_4H.json`)));
const Y=t=>new Date(t).getUTCFullYear();const H=t=>{const d=new Date(t);return d.getUTCFullYear()+'H'+(d.getUTCMonth()<6?1:2);};
const P0={trig:'engulf',regime:2,stop:'atr',slAtr:2,minScore:0};const X0={tp:0,trail:0,maxBars:300,flip:1};
function all(P,X){let a=[];const per={};for(const s in PREP){const tr=L.run(PREP[s].k,T.make(PREP[s],P),X,4).map(t=>({...t,s}));a=a.concat(tr);per[s]=L.stats(tr);}return {a,per};}
function line(name,a){const st=L.stats(a);const top5=a.slice().sort((x,y)=>y.rr-x.rr).slice(0,5).reduce((s,t)=>s+t.rr,0);const by={};a.forEach(t=>{by[Y(t.t)]=(by[Y(t.t)]||0)+t.rr;});const Lg=L.stats(a.filter(t=>t.side==='LONG')),Sh=L.stats(a.filter(t=>t.side==='SHORT'));
 console.log(name.padEnd(26),'n',String(st.n).padStart(4),'win',st.win,'pf',st.pf,'avg',String(st.avg).padStart(6),'ΣR',String(st.sum).padStart(7),'DD',st.dd,'exTop5',(st.sum-top5).toFixed(0).padStart(5),'| L',Lg.n,Lg.sum,'S',Sh.n,Sh.sum,'| years',Object.keys(by).sort().map(y=>y+':'+by[y].toFixed(0)).join(' '));}
console.log('=== TEP 4H · 10 symbols · 2021-11 → 2026-11');
const R0=all(P0,X0);line('TEP base (flip,300)',R0.a);
console.log('per symbol:',Object.entries(R0.per).map(([s,v])=>`${s} n${v.n} ${v.sum}R pf${v.pf}`).join(' | '));
const hb=R0.a.map(t=>t.bars).sort((a,b)=>a-b);console.log('hold median',hb[hb.length>>1],'p90',hb[Math.floor(hb.length*.9)],'exits',JSON.stringify(R0.a.reduce((m,t)=>(m[t.out]=(m[t.out]||0)+1,m),{})));
// half-years
const byH={};R0.a.forEach(t=>{byH[H(t.t)]=byH[H(t.t)]||[];byH[H(t.t)].push(t);});console.log('half-years:',Object.keys(byH).sort().map(h=>`${h}:${L.stats(byH[h]).sum}(${byH[h].length})`).join(' '));
console.log('--- sensitivity');
for(const mb of [60,100,150,300,500])line('maxBars '+mb,all(P0,{...X0,maxBars:mb}).a);
for(const sl of [1.5,2,2.5,3])line('slAtr '+sl,all({...P0,slAtr:sl},X0).a);
for(const rg of [1,2,3])line('regime '+rg,all({...P0,regime:rg},X0).a);
line('ADX>=18',all({...P0,adxMin:18},X0).a);line('ADX>=25',all({...P0,adxMin:25},X0).a);
line('long only',all({...P0,side:1},X0).a);line('short only',all({...P0,side:-1},X0).a);
line('flip+be2',all(P0,{...X0,be:2}).a);line('flip+trail8',all(P0,{...X0,trail:8}).a);
for(const tg of ['pulltouch','nr4brk','rsi50','breakout','sweep'])line('trig '+tg,all({...P0,trig:tg},X0).a);
// yearly walk-forward over small grid
console.log('--- yearly walk-forward (grid: trig engulf/pulltouch/nr4brk × regime1/2/3 × sl1.5/2/2.5 × maxBars150/300 ; pick by past avgR with ≥60 trades & most positive years)');
const GRID=[];for(const trig of ['engulf','pulltouch','nr4brk'])for(const regime of [1,2,3])for(const slAtr of [1.5,2,2.5])for(const maxBars of [150,300])GRID.push({P:{...P0,trig,regime,slAtr},X:{...X0,maxBars}});
const TR=GRID.map(g=>all(g.P,g.X).a.map(t=>({...t,y:Y(t.t)})));const YS=[2022,2023,2024,2025,2026];let oos=[];
for(let yi=1;yi<YS.length;yi++){const past=YS.slice(0,yi),cur=YS[yi];const sc=GRID.map((g,gi)=>{const tr=TR[gi].filter(t=>past.includes(t.y));const st=L.stats(tr);const yp=past.filter(py=>L.stats(tr.filter(t=>t.y===py)).sum>0).length;return {gi,avg:st.avg,n:st.n,yp};}).filter(x=>x.n>=60).sort((a,b)=>(b.yp-a.yp)||(b.avg-a.avg));
 const b=sc[0];const g=GRID[b.gi];const trc=TR[b.gi].filter(t=>t.y===cur);const st=L.stats(trc);oos=oos.concat(trc);console.log(`${cur}: ${g.P.trig} reg${g.P.regime} sl${g.P.slAtr} mb${g.X.maxBars} (past avg ${b.avg}, Y+${b.yp}/${past.length}) → OOS n${st.n} ΣR ${st.sum} avg ${st.avg} win ${st.win}%`);}
const O=L.stats(oos);console.log(`WF OOS 2023–2026: n${O.n} ΣR ${O.sum} avg ${O.avg} win ${O.win}% pf ${O.pf} DD ${O.dd}`);
