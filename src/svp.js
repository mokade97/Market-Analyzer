/* Session Volume Profile chart calculations.
   Uses available chart OHLCV bars, not exchange tick/footprint data. */
(function(){
'use strict';
const DAY=86400000;
const TFMS={'1m':60000,'5m':300000,'15m':900000,'30m':1800000,'1H':3600000,'2H':7200000,'4H':14400000,'1D':DAY,'1W':7*DAY};
const DEFAULTS={session:'auto',rows:24,va:70,width:78,placement:'Right',mode:'updown',showPoc:true,showVa:false,developingPoc:false,values:false,customStart:'09:30',customEnd:'16:00',customTz:'America/New_York',upColor:'#43bfd0',downColor:'#e66c98',valueUpColor:'#14c5d9',valueDownColor:'#d74782',totalColor:'#4896bb'};
const fmtCache=new Map();
function clamp(v,a,b,d){v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;}
function parseClock(s,fallback){const m=String(s||'').match(/^(\d{1,2}):(\d{2})$/);if(!m)return fallback;const h=+m[1],n=+m[2];return h<24&&n<60?h*60+n:fallback;}
function ymd(p){return `${String(p.y).padStart(4,'0')}-${String(p.m).padStart(2,'0')}-${String(p.d).padStart(2,'0')}`;}
function shiftDay(p,n){const d=new Date(Date.UTC(p.y,p.m-1,p.d+n));return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()};}
function offsetMinutes(v){const m=String(v||'').match(/^([+-])(\d{1,2}):?(\d{2})$/);return m?(m[1]==='-'?-1:1)*(+m[2]*60+(+m[3])):null;}
function partsAt(ts,zone){
  zone=zone||'UTC';
  if(zone==='chart'){
    const pref=localStorage.getItem('fc_tz')||'utc';
    if(pref==='utc')zone='UTC';
    else if(pref==='tehran')zone='Asia/Tehran';
    else if(pref==='local')zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
    else {const off=offsetMinutes(pref);if(off!=null){const d=new Date(ts+off*60000);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),min:d.getUTCMinutes()};}zone='UTC';}
  }
  if(zone==='utc'||zone==='UTC'||zone==='Z'){
    const d=new Date(ts);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),min:d.getUTCMinutes()};
  }
  const off=offsetMinutes(zone);if(off!=null){const d=new Date(ts+off*60000);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),min:d.getUTCMinutes()};}
  try{
    let f=fmtCache.get(zone);if(!f){f=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});fmtCache.set(zone,f);}
    const p=Object.fromEntries(f.formatToParts(new Date(ts)).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
    return {y:+p.year,m:+p.month,d:+p.day,h:+p.hour,min:+p.minute};
  }catch(e){const d=new Date(ts);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours(),min:d.getUTCMinutes()};}
}
function resolve(opts={}){
  const asked=String(opts.session||'auto');
  const zones={chartDay:'chart',utcDay:'UTC',usDay:'America/New_York',usRth:'America/New_York',usPre:'America/New_York',usPost:'America/New_York',custom:opts.customTz||'America/New_York'};
  if(asked!=='auto'&&Object.prototype.hasOwnProperty.call(zones,asked))return {mode:asked,zone:zones[asked]};
  const ex=String(opts.exchange||'').toUpperCase(),s=String(opts.sym||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(/(USDT|USDC|PERP|SWAP)$/.test(s)||/^(BTC|ETH|BNB|SOL|XRP|ADA|DOGE|AVAX|LTC|XAU|XAG)$/.test(s))return {mode:'utcDay',zone:'UTC'};
  if(/^[A-Z]{1,6}$/.test(s))return {mode:'usDay',zone:'America/New_York'};
  if(/NASDAQ|NYSE|NYSEARCA|NYSEMKT|AMEX|ARCA|CBOE|BATS/.test(ex))return {mode:'usDay',zone:'America/New_York'};
  if(/BINANCE|BYBIT|OKX|OURBIT|BITGET|GATE|KUCOIN|KRAKEN|COINBASE|MEXC/.test(ex))return {mode:'utcDay',zone:'UTC'};
  return {mode:'chartDay',zone:'chart'};
}
function isCoarse(opts,bars){
  const tf=String(opts.tf||'');if(/^(1D|1W|D|W)$/i.test(tf))return true;
  const ms=TFMS[tf];if(ms)return ms>=DAY;
  return Array.isArray(bars)&&bars.length>1&&(bars[bars.length-1].t-bars[0].t)/(bars.length-1)>=DAY;
}
function sessionInfo(ts,opts,resolved,coarse){
  const p=partsAt(ts,resolved.zone),minute=p.h*60+p.min,mode=resolved.mode;
  let date={y:p.y,m:p.m,d:p.d};
  if(!coarse){const hours={usPre:[4*60,9*60+30],usRth:[9*60+30,16*60],usPost:[16*60,20*60]}[mode];if(hours&&(minute<hours[0]||minute>=hours[1]))return null;}
  if(mode==='custom'&&!coarse){
    const start=parseClock(opts.customStart,570),end=parseClock(opts.customEnd,960);
    if(start!==end){
      if(start<end){if(minute<start||minute>=end)return null;}
      else if(minute>=start)date=shiftDay(date,1);
      else if(minute>=end)return null;
    }
  }
  return {key:ymd(date),minute};
}
function build(bars,options={},profileFn){
  if(!Array.isArray(bars)||!bars.length)return {mode:'chartDay',zone:'chart',groups:[],usedBars:0};
  const opts=Object.assign({},DEFAULTS,options||{}),resolved=resolve(opts),coarse=isCoarse(opts,bars),map=new Map();
  const rows=Math.round(clamp(opts.rows,8,120,DEFAULTS.rows)),va=clamp(opts.va,50,95,DEFAULTS.va)/100;
  for(let i=0;i<bars.length;i++){
    const b=bars[i];if(!b||!Number.isFinite(+b.t)||!Number.isFinite(+b.h)||!Number.isFinite(+b.l))continue;
    const s=sessionInfo(+b.t,opts,resolved,coarse);if(!s)continue;
    let g=map.get(s.key);if(!g){g={key:s.key,startI:i,endI:i,firstT:+b.t,lastT:+b.t,items:[]};map.set(s.key,g);}
    g.startI=Math.min(g.startI,i);g.endI=Math.max(g.endI,i);g.firstT=Math.min(g.firstT,+b.t);g.lastT=Math.max(g.lastT,+b.t);g.items.push({i,b});
  }
  const calc=profileFn||(window.LWChart&&window.LWChart.math&&window.LWChart.math.volumeProfile);
  const groups=[...map.values()].sort((a,b)=>a.startI-b.startI).map(g=>Object.assign(g,{profile:typeof calc==='function'?calc(g.items.map(x=>x.b),rows,va):null})).filter(g=>g.profile);
  return {mode:resolved.mode,zone:resolved.zone,groups,usedBars:groups.reduce((n,g)=>n+g.items.length,0),coarse};
}
window.SessionVP={defaults:DEFAULTS,resolve,partsAt,build};
})();
