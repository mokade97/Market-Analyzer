'use strict';
const assert = require('assert');

global.window = globalThis;
global.localStorage = { getItem: () => null, setItem: () => {} };
const emaA = (a, p) => { const k=2/(p+1); let e=null; return a.map(v=>(e=e==null?v:v*k+e*(1-k))); };
const smaA = (a, p) => a.map((_,i)=>i<p-1?null:a.slice(i-p+1,i+1).reduce((s,v)=>s+v,0)/p);
const rsiA = a => a.map(()=>null);
const atrA = (k, p) => k.map((b,i)=>i<p?null:b.h-b.l);
window.LWChart = { IND:{}, math:{emaA,smaA,rsiA,atrA} };
require('../src/sessions.js');
require('../src/lens2.js');
require('../src/ind4.js');

let pass=0;
function ok(name,cond){assert.ok(cond,name);pass++;console.log('✓',name);}

const SS=window.SessionSuite,L2=window.lens2,ind=window.LWChart.IND.SESSIONS;
ok('SessionSuite timezone conversion helpers are exposed and DST-aware', typeof SS.localToUtc==='function' && typeof SS.dateShift==='function' && typeof SS.analyze==='function');
const spring=SS.localToUtc('2026-03-08',120),fall=SS.localToUtc('2026-11-01',90);
ok('New York spring gap advances to first valid wall time and fall ambiguity chooses earlier occurrence', spring===Date.parse('2026-03-08T07:00:00Z') && fall===Date.parse('2026-11-01T05:30:00Z'));
const defaults=SS.config({});
ok('experimental overlays default off while SSMT display remains opt-in-by-context', defaults.display.showAsia4hProfile===false && defaults.display.showQT===false && defaults.display.showSSMT===true);
ok('chart indicator registers with the current Lightweight Chart registry', !!ind && typeof ind.calc==='function');

// 1H OHLC bars exactly aligned to the 18:00 and 22:00 New York boundaries on a DST date.
const start=Date.parse('2026-09-20T22:00:00Z');
const bars=Array.from({length:9},(_,i)=>({t:start+i*3600000,o:100+i,h:102+i,l:99+i,c:101+i,v:10+i}));
const ap=L2.asia4hProfile(bars,bars.length-1,3600000,20);
ok('Asia 4H helper builds two DST-aware New York OHLC windows without calling them volume-at-price', ap.available && ap.latest.start_date==='2026-09-20' && ap.latest.c1.bars===4 && ap.latest.c2.bars===4 && ap.latest.c1.high===105 && ap.latest.c2.low===103 && /not traded volume/i.test(ap.note));
const qt=L2.quarterlyTheory(bars,bars.length-1,3600000,'day6h');
ok('QT computes current NY quarter, completion and the Q2 True Open from aligned candles', qt.available && qt.current.quarter==='Q2' && qt.current.complete===false && qt.true_open.price===106 && qt.resolution_ok===true);
const pair=bars.map((b,i)=>({...b,h:b.h+(i>=4?2:0),l:b.l+(i>=4?2:0),sym:'ETHUSDT'}));pair.sym='ETHUSDT';
const ssmt=L2.sequentialSmt(bars,bars.length-1,pair,3600000,'day6h','BTCUSDT');
ok('SSMT withholds inference when adjacent-quarter history is incomplete instead of fabricating a side', !ssmt.available || !['BULLISH','BEARISH'].includes(ssmt.side));
const unavailable=L2.sequentialSmt(bars,bars.length-1,null,3600000,'day6h','BTCUSDT');
ok('SSMT fails closed when the pair is missing', unavailable.available===false && unavailable.status==='UNAVAILABLE');

window.__tvLw={sym:'BTCUSDT',tf:'1H'};
window.lensLast={sym:'BTCUSDT',tf:'1H',p:{v149:{ssmt:{available:true,side:'BULLISH',status:'FORMING',pair_symbol:'ETHUSDT',event_time:new Date(bars[3].t).toISOString(),current:{low:bars[3].l,high:bars[3].h}}}}};
const cfg=SS.config({display:{showAsia:false,showLondon:false,showNY:false,showBoxes:true,showRanges:true,showLabels:true,extendLevels:false,showTDO:false,showPDO:false,showAsia4hProfile:true,showQT:true,showSSMT:true,historyDays:20,mode:'history',qtCycle:'day6h'},colors:{}});
const shapes=ind.calc(bars,{_chartTf:'1H',_chartMs:3600000,_sessionConfig:cfg})._shapes;
ok('SESSIONS returns Asia C1/C2 boxes, QT band/True Open, and matching-chart Lens SSMT marker', shapes.some(x=>x.k==='box'&&String(x.text).includes('Asia 4H C1')) && shapes.some(x=>x.k==='box'&&String(x.text).includes('Asia 4H C2')) && shapes.some(x=>x.k==='vband') && shapes.some(x=>x.k==='hl'&&String(x.text).includes('QT True Open')) && shapes.some(x=>x.k==='txt'&&String(x.text).includes('SSMT Bull')));
const noLens=(()=>{window.lensLast={sym:'ETHUSDT',tf:'1H',p:{v149:{ssmt:{available:true,side:'BULLISH',pair_symbol:'BTCUSDT',event_time:new Date(bars[3].t).toISOString(),current:{low:1,high:2}}}}};return ind.calc(bars,{_chartTf:'1H',_chartMs:3600000,_sessionConfig:cfg})._shapes;})();
ok('SSMT chart overlay is suppressed when Lens packet symbol does not match the chart', !noLens.some(x=>x.k==='txt'&&String(x.text).includes('SSMT Bull')));

console.log(`\nShadow overlay checks: ${pass} passed`);
