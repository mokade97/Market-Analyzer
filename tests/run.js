/* Offline unit tests for the Market Analyzer engine. Run: cd tests && npm i && npm test  (no network needed) */
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');const newsRelay=require('../proxy/news.js');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let pass=0,fail=0;const ok=(name,cond,info='')=>{if(cond){pass++;console.log('  ✓',name);}else{fail++;console.log('  ✗',name,info);}};
// News relay input validation is pure/offline: no upstream requests are made by these checks.
{const rss=newsRelay.normalizeInput('https://feeds.example.org/market.xml'),home=newsRelay.normalizeInput('https://news.example.org/markets/'),tg=newsRelay.normalizeInput('https://t.me/s/markets_channel');
 ok('news relay accepts HTTPS RSS, site homepage discovery, and public Telegram pages',rss.kind==='rss'&&home.kind==='website'&&tg.kind==='telegram');
 let rejected=0;for(const u of ['http://feeds.example.org/feed.xml','https://127.0.0.1/feed.xml','https://feeds.example.org:9443/rss.xml','https://news.example.org/']){try{newsRelay.normalizeInput(u);}catch(_){rejected++;}}
 ok('news relay rejects non-HTTPS, literal private IP, and custom port',rejected===3);
 ok('news relay blocks private/reserved IPv4 and accepts public IPv4',!newsRelay.isPublicIPv4('10.0.0.2')&&!newsRelay.isPublicIPv4('127.0.0.1')&&!newsRelay.isPublicIPv4('169.254.1.4')&&!newsRelay.isPublicIPv4('192.168.1.1')&&newsRelay.isPublicIPv4('1.1.1.1'));
 const found=newsRelay.discoverFeed('<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml?x=1&amp;y=2"></head></html>','https://news.example.org/');
 ok('news relay discovers a site RSS link safely',found==='https://news.example.org/feed.xml?x=1&y=2',found);
}
// 1. every inline script parses
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m,i)=>{try{new Function(m[1]);ok('script block '+i+' parses',true);}catch(e){ok('script block '+i+' parses',false,e.message);}});
function synth(path,noise=0.2){const k=[];let t=0;let seed=42;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};path.forEach(([from,to,n])=>{for(let i=0;i<n;i++){const c=from+(to-from)*(i+1)/n;const o=from+(to-from)*i/n;const h=Math.max(o,c)+noise*rnd(),l=Math.min(o,c)-noise*rnd();k.push({t:t++,o,h,l,c,v:100});}});return k;}
const mk=(o,h,l,c)=>({t:0,o,h,l,c,v:1});
const d=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('fc_proxy','https://192.3.36.26:8443');w.fetch=async()=>({ok:false,status:500,json:async()=>({}),text:async()=>''});w.scrollTo=()=>{};w.matchMedia=()=>({matches:false,addEventListener(){}});w.confirm=()=>true;}});
const errs=[];d.window.addEventListener('error',e=>errs.push(e.message));
setTimeout(async()=>{const w=d.window;const $=id=>w.document.getElementById(id);
  console.log('\nCalculator');
  ok('existing raw-VPS relay setting migrates to Cloudflare hostname',w.localStorage.getItem('fc_proxy')==='https://d.mokada.ir:8443',w.localStorage.getItem('fc_proxy'));
  ok('release: app label and service-worker cache are v162', $('appVer')?.textContent==='v162'&&/const CACHE = 'fcalc-v162-[0-9a-f]{8}'/.test(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8')));
  console.log('\nFundamental news');
  {const fn=w.fundNews;ok('market AI adds news pane without removing its existing conversation',!!fn&&!!$('mkLog')&&!!$('mkIn')&&!!$('mkChatPane')&&!!$('fnNewsPane')&&!!$('fundNewsSettings'));
   $('fnSiteUrl').value='https://news.example.com/';$('fnAddSite').click();const site=fn.sources().find(x=>x.url==='https://news.example.com/');
   const feed=fn.addWebsite('https://feed.example.net/rss.xml');$('fnTgUrl').value='@markets_channel';$('fnAddTg').click();const tg=fn.sources().find(x=>x.type==='telegram');
   ok('settings buttons add a website homepage, direct RSS feed, and public Telegram channel',!!site&&feed.ok&&!!tg&&fn.sources().length===3&&$('fnSourceStatus').textContent.length>0);
   ok('news source settings are included in JSON settings backup',/'fc_fn_sources'/.test(fs.readFileSync(path.join(__dirname,'..','src','features.js'),'utf8')));
   ok('news settings reject non-HTTPS websites and private Telegram invite links',!fn.addWebsite('http://news.example.com/rss.xml').ok&&!fn.addTelegram('https://t.me/+privateInvite').ok);
   const cls=fn.classify('Bitcoin spot ETF inflows hit a record','BTC fund flows rose 5%');ok('news relevance filter keeps market-moving crypto items and rejects unrelated items',cls.relevant&&cls.categories.includes('crypto')&&!fn.classify('Celebrity opens a restaurant','A new restaurant announced').relevant);
   const feedXml='<?xml version="1.0"?><rss version="2.0"><channel><item><title>Bitcoin ETF inflows reach a record</title><link>https://news.example.com/bitcoin-etf</link><description><![CDATA[Spot Bitcoin ETF inflows rise 5% as BTC demand grows.]]></description><pubDate>Sat, 19 Sep 2026 10:00:00 GMT</pubDate><guid>bitcoin-etf-1</guid></item></channel></rss>';
   const parsed=fn.parseRSS(feedXml,{id:'test',url:'https://news.example.com/rss.xml',type:'rss'});ok('RSS parser extracts article title, source link, and publication date',parsed.length===1&&parsed[0].title.includes('Bitcoin ETF')&&parsed[0].link.includes('/bitcoin-etf')&&parsed[0].ts>0);
   const telegramHtml='<div class="tgme_widget_message" data-post="markets_channel/42"><div class="tgme_widget_message_text">Federal Reserve rate outlook shifts; gold jumps as yields fall.</div><a class="tgme_widget_message_date" href="https://t.me/markets_channel/42"><time datetime="2026-09-20T12:00:00Z"></time></a></div>';
   ok('Telegram public-page parser extracts posts without executing markup',fn.parseTelegram(telegramHtml,{id:'tg',url:'https://t.me/s/markets_channel',type:'telegram'}).length===1);
   ok('browser fallback discovers a site RSS link',fn.discoverFeedClient('<link rel="alternate" type="application/rss+xml" href="/feed.xml">','https://news.example.com/')==='https://news.example.com/feed.xml');
   const homeHtml='<html><head><link rel="alternate" type="application/rss+xml" href="/feed.xml"></head></html>';
   const prevFetch=w.fetch;w.fetch=async url=>{const u=new URL(String(url)),source=u.searchParams.get('u')||'';const isTg=source.startsWith('https://t.me/'),isHome=source==='https://news.example.com/';return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>({ok:true,url:source,kind:isTg?'telegram':isHome?'website':'rss',contentType:isTg?'text/html':isHome?'text/html':'application/rss+xml',body:isTg?telegramHtml:isHome?homeHtml:feedXml})};};
   await fn.refresh();w.fetch=prevFetch;
   ok('news refresh collects relevant RSS and Telegram items from the configured relay',fn.items().length===3&&$('fnCards')?.textContent.includes('Bitcoin ETF'));
   const newest=fn.filterItems(fn.items(),{sort:'newest'}),oldest=fn.filterItems(fn.items(),{sort:'oldest'});ok('news sort orders items chronologically and each card shows its source',newest[0].ts>oldest[0].ts&&$('fnCards').textContent.includes('منبع'));
   fn.selectSubtab(true);$('fnAssetSearch').value='gold';$('fnAssetSearch').dispatchEvent(new w.Event('input',{bubbles:true}));ok('asset-name search filters the fetched news (gold)',$('fnCards').textContent.includes('gold jumps'));
   $('fnAssetSearch').value='';$('fnAssetSearch').dispatchEvent(new w.Event('input',{bubbles:true}));$('fnSearch').value='bitcoin';$('fnSearch').dispatchEvent(new w.Event('input',{bubbles:true}));ok('free-text search works independently of the asset filter',$('fnCards').textContent.includes('Bitcoin ETF')&&!$('fnCards').textContent.includes('Federal Reserve'));
   fn.selectSubtab(false);ok('market AI conversation remains accessible after switching subtabs',$('mkChatPane').style.display!== 'none'&&$('mkLog')&&$('mkIn'));
  }
  {const B=w.beginnerBook,box=w.document.createElement('div');box.id='bookTest';w.document.body.appendChild(box);if(B)B.renderStandalone(box);ok('beginner book: 9 self-contained chapters and 9 inline SVG charts',!!B&&B.chapters.length===9&&box.querySelectorAll('.bookPage[id^=chapter-]').length===9&&box.querySelectorAll('svg').length===9);ok('beginner book: every chapter has a worked example and a local quiz',!!B&&box.querySelectorAll('.bookExample').length===9&&box.querySelectorAll('.bookQuiz').length===9);const ans=box.querySelector('[data-book-q=1][data-book-opt=1]');if(ans)ans.click();ok('beginner book: quiz feedback works without AI',!!ans&&/✅/.test(box.querySelector('[data-book-out="1"]').textContent));}
  {w.learnUI.open();const start=$('lnBeginnerBook');ok('academy home leads with the beginner-first illustrated book',!!start&&/beginner book|کتاب تصویری/i.test(start.textContent));if(start)start.click();ok('in-app beginner book opens chapter 1 with an inline diagram',!!$('learnRoot').querySelector('.bookWrap')&&$('learnRoot').querySelectorAll('.bookFigure svg').length===1);$('bookBack')?.click();ok('book can return to the academy home',!!$('lnBeginnerBook'));}
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new w.Event('input',{bubbles:true}));};set('entry',60000);set('sl',58800);set('tp',63600);set('maxloss',50);
  const txt=w.document.getElementById('page-calc').textContent;ok('R:R 1:3 shown',/1:3/.test(txt),txt.slice(0,100));
  console.log('\nChart patterns');const cp=w.lens.chartPatterns;const A=1;
  const cases=[['DOUBLE_TOP',synth([[100,100,30],[100,120,20],[120,110,15],[110,120,15],[120,108,12]]),'BREAK_DOWN'],['HEAD_AND_SHOULDERS',synth([[100,100,30],[100,115,15],[115,108,10],[108,125,15],[125,108,10],[108,115,10],[115,107,8]]),'BREAK_DOWN'],['ASCENDING_TRIANGLE',synth([[100,100,30],[100,120,15],[120,105,10],[105,120,10],[120,110,10],[110,120,10],[120,114,8],[114,120,6]]),'FORMING'],['FALLING_WEDGE',synth([[100,100,30],[100,130,15],[130,118,10],[118,126,8],[126,115,8],[115,121,6],[121,113,6],[113,118,5]]),'FORMING'],['DOUBLE_BOTTOM',synth([[120,120,30],[120,100,20],[100,110,15],[110,100,15],[100,113,12]]),'BREAK_UP'],['ASCENDING_CHANNEL',synth([[100,100,30],[100,110,10],[110,104,8],[104,116,10],[116,110,8],[110,122,10],[122,116,8],[116,126,8]]),'FORMING']];
  for(const [nm,k,st] of cases){const r=cp(k,k.length-1,A);const p=r&&r.patterns.find(x=>x.name===nm);ok(nm+' '+st,!!p&&p.status===st,JSON.stringify(r&&r.patterns.map(x=>x.name+':'+x.status)));}
  console.log('\nStructure / divergence / CHoCH');
  {const k=synth([[100,100,40],[100,120,8],[120,112,10],[112,123,25],[123,119,4]]);const S=w.lens.series(k,null);const r=w.lens.structureExtras(k,S,k.length-1,1);ok('regular bearish RSI divergence',r.divergences.some(x=>x.type==='REGULAR_BEARISH'&&x.indicator==='RSI'),JSON.stringify(r.divergences));}
  {const k=synth([[100,100,40],[100,110,10],[110,105,8],[105,116,10],[116,110,8],[110,122,10],[122,104,12]]);const S=w.lens.series(k,null);const r=w.lens.structureExtras(k,S,k.length-1,1);ok('uptrend + bearish CHoCH',r.swing_trend==='UPTREND_HH_HL'&&r.last_event&&r.last_event.type==='CHOCH_BEARISH',JSON.stringify(r.last_event));ok('fib of last leg present',!!(r.fib&&r.fib.levels[0.618]));}
  console.log('\nSweep + CHoCH + FVG');
  {const k=[];for(let i=0;i<30;i++)k.push(mk(120-i*0.5,120.5-i*0.5,119.5-i*0.5,119.6-i*0.5));k.push(mk(105,105.5,100,100.5),mk(100.5,103,100.2,102.5),mk(102.5,108,102,107.5),mk(107.5,108.2,104,104.5),mk(104.5,105,101,101.5),mk(101.5,102,98,101),mk(101,104,100.8,103.8),mk(103.8,107,103.5,106.8),mk(106.8,110,106.5,109.5),mk(109.5,110,108,108.5),mk(108.5,109,106,107.5),mk(107.5,108.5,105.5,108));for(let i=0;i<5;i++)k.push(mk(108+i,109+i,107.5+i,108.8+i));
   const Aa=new Array(k.length).fill(1);const r=w.lens.sweepSignals(k,Aa);ok('entry LONG at bar 41',r.sig[41]==='LONG',JSON.stringify(r.sig.map((s,i)=>s?i+s:null).filter(Boolean)));ok('live ENTRY_TRIGGERED expires after 3 bars (v108 entryI fix)',!(r.live&&r.live.status==='ENTRY_TRIGGERED'),JSON.stringify(r.live));{const r2=w.lens.sweepSignals(k.slice(0,44),Aa.slice(0,44));ok('live ENTRY_TRIGGERED 2 bars after entry, bars_ago=2',r2.live&&r2.live.status==='ENTRY_TRIGGERED'&&r2.live.bars_ago===2,JSON.stringify(r2.live));}ok('armed state before retest',w.lens.sweepSignals(k.slice(0,41),Aa).live.status==='ARMED_WAIT_FVG_RETEST');ok('swept state before CHoCH',w.lens.sweepSignals(k.slice(0,37),Aa).live.status==='SWEPT_WAIT_CHOCH');}
  console.log('\nSMC zones + packet');
  {const k=synth([[100,100,60],[100,130,10],[130,122,10],[122,140,10],[140,133,6]],0.3);const S=w.lens.series(k,null);const L=k.length-1;const z=w.lens.smcZones(k,L,S.atr[L]||1);ok('smcZones returns counts',!!(z&&z.counts),JSON.stringify(z&&z.counts));
   const big=synth([[100,100,120],[100,130,30],[130,122,20],[122,140,20],[140,133,10]],0.3).map((b,i)=>Object.assign(b,{t:1700000000000+i*144e5}));const p=w.lens.packet('TEST','4H',big,null,'1D');ok('packet has new sections',!!(p&&p.smc_zones&&p.chart_patterns!==undefined&&p.structure_extras&&p.regime_quadrant),p&&Object.keys(p).join(','));}
  console.log('\nv149: lens2 engine extensions');
  {const L2=w.lens2;ok('lens2 exported',!!L2&&typeof L2.extras==='function');
   /* CRT: C1 range 100-110, C2 sweeps the low (97) and closes back inside (104), C3 in progress */
   const hk=[mk(100,110,100,105),mk(105,110,100,102),mk(102,106,97,104),mk(104,107,103,106),mk(106,108,105,107)];const c=L2.crt(hk.slice(0,4),107,'4H');ok('CRT detects low sweep -> LONG',c&&c.valid&&c.direction==='LONG'&&c.swept_side==='LOW',JSON.stringify(c));
   ok('CRT T1 = 50 % of C1',c&&Math.abs(c.t1_50pct-105)<1e-6);ok('CRT KOD = far body edge of C2',c&&c.kod_level===102);
   const hk2=[mk(100,110,100,105),mk(105,110,100,102),mk(102,112,95,104),mk(104,106,103,105)];const c2=L2.crt(hk2,104,'4H');ok('CRT void when both sides swept',c2&&c2.valid===false&&c2.swept_side==='BOTH');
   /* liquidity map: two equal highs at 120 */
   const k=synth([[100,100,30],[100,120,10],[120,110,8],[110,120,10],[120,112,8],[112,115,6]],0.05).map((b,i)=>Object.assign(b,{t:1700000000000+i*9e5}));const lm=L2.liquidityMap(k,k.length-1,1,null);ok('liquidity map returns pools',!!lm&&Array.isArray(lm.pools_above),JSON.stringify(lm&&lm.pools_above));
   ok('equal highs form a SMOOTH pool',!!lm&&!!lm.nearest_smooth_above&&lm.nearest_smooth_above.touches>=2,JSON.stringify(lm&&lm.nearest_smooth_above));
   /* expected move: 15 synthetic days */
   const kd=[];for(let d=0;d<16;d++)for(let i=0;i<24;i++){const t=1700000000000+(d*24+i)*36e5;const base=100+d*0.5+Math.sin(i/4)*0.4;kd.push({t,o:base,h:base+0.3,l:base-0.3,c:base+0.1,v:10});}const em=L2.expectedMove(kd,kd.length-1,36e5);ok('expected move computed',!!em&&em.up_1>em.daily_open&&em.dn_1<em.daily_open&&em.sigma_day_pct>0,JSON.stringify(em));
   /* breakout confirm: 20 flat bars then a closing break with 3x volume */
   const kb=[];for(let i=0;i<40;i++)kb.push({t:i,o:100,h:100.5,l:99.5,c:100,v:10});kb.push({t:40,o:100,h:103,l:100,c:102.8,v:35});kb.push({t:41,o:102.8,h:103.2,l:102.2,c:103,v:12});const Sb=w.lens.series(kb,null);const bc=L2.breakoutConfirm(kb,kb.length-1,0.5,Sb,null);ok('breakout confirm active with volume check',!!bc&&bc.active&&bc.direction==='UP'&&bc.checks.volume_1_5x===true,JSON.stringify(bc));
   /* packet carries v149 block */
   const big=synth([[100,100,120],[100,130,30],[130,122,20],[122,140,20],[140,133,10]],0.3).map((b,i)=>Object.assign(b,{t:1700000000000+i*36e5}));const p=w.lens.packet('TEST','1H',big,null,'4H');ok('packet.v149 present',!!p&&!!p.v149&&/^lens2\/v1/.test(p.v149.engine)&&!p.v149.error,JSON.stringify(p&&p.v149&&p.v149.error));
   ok('setup_stack verdict present',!!p.v149.setup_stack&&/^[ABC]_/.test(p.v149.setup_stack.verdict));ok('evidence tiers present',!!p.v149.evidence&&p.v149.evidence.by_strategy.fvg==='FOLKLORE');
   ok('PAT liq_confirmed grade attached when patterns exist',!p.chart_patterns||!p.chart_patterns.patterns.length||p.chart_patterns.patterns.every(x=>!/DOUBLE|TRIPLE|HEAD/.test(x.name)||typeof x.liq_confirmed==='boolean'));
   const pn=w.lens.packet('TEST','1H',big,null,'4H',{noExtras:true});ok('noExtras opt skips v149',!!pn&&pn.v149===undefined);
   ok('pre-trade checklist helper',typeof w.preTrade==='function'&&w.checklistStats([{status:'closed',rMult:1,checklist:{score:6}},{status:'closed',rMult:-1,checklist:{skipped:true}}]).full.n===1);}
  console.log('\nv154: ledger removed + epistemic tags');
  {ok('ledger module gone',w.ledger===undefined);const big=synth([[100,100,120],[100,130,30],[130,122,20],[122,140,20],[140,133,10]],0.3).map((b,i)=>Object.assign(b,{t:1700000000000+i*36e5}));const pk=w.lens.packet('TEST','1H',big,null,'4H');const html=pk&&pk.trade?w.lensUI._decisionPanel(pk):'';ok('decision panel carries O/C tags',/>O<\/span>/.test(html)&&/>C<\/span>/.test(html),html.slice(0,80));}
  console.log('\nv125: indicator catalogue + strategies + help');
  {const IND=w.LWChart.IND;const ids=Object.keys(IND).filter(id=>IND[id].calc);ok('≥80 indicators registered',ids.length>=80,String(ids.length));
   const kb=synth([[100,100,120],[100,130,40],[130,118,30],[118,150,50],[150,140,20],[140,160,40]],0.6).map((b,i)=>Object.assign(b,{t:1700000000000+i*36e5,v:1000+((i*7919)%500)}));
   let bad=[];ids.forEach(id=>{try{const r=IND[id].calc(kb);const keys=Object.keys(r).filter(x=>x[0]!=='_');if(keys.some(x=>!Array.isArray(r[x])||(r[x].length!==kb.length&&!(IND[id].cloud&&r[x].length>kb.length))))bad.push(id+':len');if(keys.some(x=>r[x].some(v=>v!=null&&!isFinite(v))))bad.push(id+':NaN');}catch(e){bad.push(id+':'+e.message);}});ok('every indicator runs clean on synthetic data',bad.length===0,bad.join(','));
   ok('indHelp has text for every indicator',ids.every(id=>w.indHelp.data[id]),ids.filter(id=>!w.indHelp.data[id]).join(','));
   const B=w.btStudio;const SIDS=Object.keys(B.STR).filter(x=>x!=='CUSTOM');ok('≥20 strategies',SIDS.length>=20,String(SIDS.length));B.setData(kb,'TEST','1H');let sb=[];
   SIDS.forEach(id=>{const S=B.STR[id];const p={};Object.keys(S.params).forEach(q=>p[q]=S.params[q].def);try{const tr=B.runBacktest(id,p,{side:'BOTH',slMode:'atr',slAtr:1.5,swN:10,tp:2,t1:0,trail:0,maxBars:40,flip:0,fee:0.1,slip:0.03,fund:0.01,risk:1});if(!Array.isArray(tr))sb.push(id);}catch(e){sb.push(id+':'+e.message);}});ok('every strategy backtests without throwing',sb.length===0,sb.join(','));
   /* v158 #358/#362 */{const X={side:'BOTH',slMode:'atr',slAtr:1.5,swN:10,tp:2,t1:0,trail:0,maxBars:40,flip:0,fee:0.1,slip:0.03,fund:0.01,risk:1};const p={};Object.keys(B.STR.ICHI.params).forEach(q=>p[q]=B.STR.ICHI.params[q].def);const tr=B.runBacktest('ICHI',p,X),tr2=B.runBacktest('ICHI',p,Object.assign({},X,{nextOpen:1}));const st=B.stats(tr,1);let ae='';let acc=null;try{acc=B.acceptance({tr,st,p,strat:'ICHI',x:X});}catch(e){ae=e.message;}
    ok('#362 next-open entry: trades fill at the following bar open, EV split sums to avgR',tr.length>0&&tr2.length>0&&tr2.every(x=>x.entry===kb[x.i+1].o)&&st.ev&&Math.abs((st.ev.tp.p*(st.ev.tp.avg||0)+st.ev.sl.p*(st.ev.sl.avg||0)+st.ev.time.p*(st.ev.time.avg||0))-st.avg)<1e-9,JSON.stringify(st.ev));
    ok('#358 acceptance rule: five checks + verdict ACCEPTED/RESEARCH/INSUFFICIENT SAMPLE',!ae&&acc&&['ACCEPTED','RESEARCH','INSUFFICIENT SAMPLE'].includes(acc.verdict)&&Object.keys(acc.checks).length===5&&acc.checks.plateau.rows.length>0,ae||JSON.stringify(acc&&acc.verdict));}
   ok('LWChart v1.4 API exported',w.LWChart.version==='1.4'&&typeof w.LWChart.prz==='function'&&!!w.LWChart.math&&!!w.ind2&&typeof w.ind2.liqSignals==='function'); /* mount itself is covered by the Playwright smoke test (jsdom lacks matchMedia listeners) */
  console.log('\nv138 indicator params / settings');
  {const LW=w.LWChart;const ks=synth([[100,100,120],[100,130,80],[130,110,60]],0.3);
   ok('paramsOf defaults (RSI)',JSON.stringify(LW.paramsOf('RSI'))==='{"len":14,"ob":70,"os":30}',JSON.stringify(LW.paramsOf('RSI')));
   ok('paramsOf clamps & ignores junk',LW.paramsOf('BOLL',{BOLL:{params:{len:9999,mult:'x'}}}).len===500&&LW.paramsOf('BOLL',{BOLL:{params:{len:9999,mult:'x'}}}).mult===2);
   ok('labelOf follows params',LW.labelOf('EMA',{EMA:{params:{a:10,b:30,c:100}}})==='EMA 10/30/100'&&LW.labelOf('RSI',{RSI:{params:{len:9}}})==='RSI 9',LW.labelOf('EMA',{EMA:{params:{a:10,b:30,c:100}}}));
   const r14=LW.IND.RSI.calc(ks),r5=LW.IND.RSI.calc(ks,{len:5,ob:70,os:30});ok('calc(k) without P uses defaults',r14.r.filter(v=>v!=null).length===ks.length-14,String(r14.r.filter(v=>v!=null).length));
   ok('calc(k,P) honours length',r5.r.filter(v=>v!=null).length===ks.length-5&&Math.abs(r5.r[ks.length-1]-r14.r[ks.length-1])>1e-9);
   const e=LW.IND.EMA.calc(ks,{a:5,b:10,c:20});ok('EMA params change output',Math.abs(e.e200[ks.length-1]-LW.IND.EMA.calc(ks).e200[ks.length-1])>1e-9);
   ok('indCfg UI + chart-actions params exported',typeof w.indCfg.open==='function'&&typeof w.indCfg.layouts==='function'&&/params/.test(w.chartActions.promptAddendum()));
   ok('≥25 indicators declare params',Object.keys(LW.IND).filter(id=>LW.IND[id].params).length>=25);}
   ok('mscan has D27 presets + D28 indicators',w.mscan.PRESETS.some(p=>p.id==='nr7')&&w.mscan.PRESETS.some(p=>p.id==='c97')&&!!w.mscan.IND.stage&&!!w.mscan.IND.extSma50Atr);
   ok('journal grader + ind editor + indHelp exposed',!!w.journalTag&&!!w.indEditor&&!!w.indHelp.open);}
   /* v129 */
   ok('quant toolkit exposed (GARCH/FDR/Kelly)',!!w.quant&&typeof w.quant.fdrVariants==='function'&&typeof w.quant.kellyFromTrades==='function'&&typeof w.quant.garch11==='function');
   { const pe=w.quant.plantedEdgeTest?w.quant.plantedEdgeTest():null; ok('planted-edge test: FDR finds the planted edge & rejects noise',!pe||(pe.ok===true&&pe.approved.length===1&&pe.approved[0]==='planted'),JSON.stringify(pe)); }
   ok('ind2 SDZ/SCORE/LVLT + scoreSeries',typeof w.ind2.scoreSeries==='function'&&!!w.indHelp.data&&['SDZ','SCORE','LVLT'].every(k=>!!w.indHelp.data[k]));
   { const ks=[];let px=100;for(let i=0;i<400;i++){const o=px;px=px*(1+(Math.sin(i/9)*0.01)+((i*7919)%13-6)/2000);ks.push({t:i*3600e3,o,h:Math.max(o,px)*1.003,l:Math.min(o,px)*0.997,c:px,v:1000+i});} let sc=null,e=null;try{sc=w.ind2.scoreSeries(ks);}catch(x){e=x.message;} ok('scoreSeries runs on synthetic bars',!e&&sc!=null,e||''); }
   { let e=null;try{w.mscan.render();}catch(x){e=x.message;} ok('mscan universe floor + dashboard render',!e&&!!w.document.getElementById('msDash')&&!!w.document.getElementById('msMinDv'),e||'no msDash/msMinDv'); }
   ok('multi-chart card mounted on chart page',!!w.document.getElementById('mcCard'));
   ok('calculator kelly i18n present',/kellyK/.test(html));
   /* v130 */
   { let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-0.5;};const ks=[];let px=100;for(let i=0;i<600;i++){const o=px;px=px*(1+rnd()*0.03);const h=Math.max(o,px)*(1+Math.abs(rnd())*0.01),l=Math.min(o,px)*(1-Math.abs(rnd())*0.01);ks.push({t:1.6e12+i*14400e3,o,h,l,c:px,v:1000+Math.abs(rnd())*3000});}
     const IND=w.LWChart.IND;const res={};let err=null;for(const id of ['STPSR','MAFILL','DIP','STRONG','PLAN','ATRTS']){try{res[id]=IND[id].calc(ks);}catch(e){err=id+': '+e.message;}}
     ok('v130 indicators run (STPSR/MAFILL/DIP/STRONG/PLAN/ATRTS)',!err,err||'');
     ok('STPSR emits STP / STP PB markers',!!res.STPSR&&(res.STPSR._markers||[]).some(m=>m.text==='STP')&&(res.STPSR._shapes||[]).length>0);
     ok('ATRTS/MAFILL provide _barColors + fill shapes',!!res.ATRTS&&res.ATRTS._barColors.filter(Boolean).length>500&&res.ATRTS._shapes[0].k==='fill'&&!!res.MAFILL&&res.MAFILL._shapes.length===2);
     ok('PLAN draws entry/stop/targets + risk/reward boxes',!!res.PLAN&&(res.PLAN._shapes||[]).filter(s=>s.k==='box').length>=2&&(res.PLAN._shapes||[]).filter(s=>s.k==='hl').length>=5);
     ok('indHelp has v130 entries',['STPSR','MAFILL','DIP','STRONG','PLAN'].every(k=>!!w.indHelp.data[k]));
     ok('SMC watcher toggle present',!!w.document.getElementById('awSmc')); }
   /* v131 */
   { let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-0.5;};const ks=[];let px=100;for(let i=0;i<500;i++){const o=px;px=px*(1+rnd()*0.03);const h=Math.max(o,px)*(1+Math.abs(rnd())*0.01),l=Math.min(o,px)*(1-Math.abs(rnd())*0.01);ks.push({t:1.6e12+i*14400e3,o,h,l,c:px,v:1000+Math.abs(rnd())*3000});}
     const kinds=['swingH','swingL','fvg','ob','res','sup','stop','predict','trend'];const got={};let err=null;for(const k of kinds){try{const t=w.chartLab.makeTask(k,ks.slice(0,480),ks);got[k]=!!t&&typeof t.check==='function';}catch(e){err=k+': '+e.message;}}
     ok('chart lab: deterministic task generators',!err&&['swingH','swingL','res','sup','stop','predict','trend'].every(k=>got[k]),err||JSON.stringify(got));
     ok('chart lab: numeric chart description for the AI',/SYMBOL .* TF .*ATR14/.test(w.chartLab.describe(ks)));
     ok('chart tab: LWC source + loadLw',!!w.document.getElementById('srcLw')&&typeof w.loadLw==='function');
     ok('learn: chart exercises present + lab button',/type:'chart'/.test(html)&&typeof w.learnMd==='function'); }
   {const V=w.learnVisuals;const expected=['m0l1','m0l2','m0l3','m0l4','m1l1','m1l2','m1l3','m1l4','m2l1','m2l2','m2l3','m2l4','m3l1','m3l2','m3l3','m3l4','m4l1','m4l2','m4l3','m5l1','m5l2','m5l3','m6l1','m6l2','m6l4','m6l5','m7l1','m7l2','m7l3','m8l1','m8l3','m9l3','m9l5','m10l1','m10l2','m10l3','m10l4','m10l5','m10l6','m11l1','m11l2','m12l1','m12l2','m12l3'];
     const malformed=V?V.ids.filter(id=>{const h=V.render(id),s=(h.match(/<svg\b[\s\S]*?<\/svg>/)||[])[0];if(!s||!/<svg\b[^>]*viewBox=/.test(s)||!/<title>/.test(s)||!/تصویر شماتیک|Schematic/.test(h))return true;return new w.DOMParser().parseFromString(s,'image/svg+xml').getElementsByTagName('parsererror').length>0;}):[];
     ok('academy catalog has 40+ offline, labeled SVG explainers',!!V&&expected.every(id=>V.ids.includes(id))&&V.ids.length>=40&&malformed.length===0,JSON.stringify({count:V&&V.ids.length,malformed}));
     const prevLang=w.localStorage.getItem('fc_lang');w.learnUI.open();const lesson=w.document.querySelector('#learnRoot button.ghost[data-ln="m0l1"]');ok('home lesson list marks lessons with a visual',!!lesson&&lesson.querySelector('.hint').textContent.includes('🧩'));if(lesson)lesson.click();const root=$('learnRoot');
     ok('lesson renders its topic-matched visual before the lesson text',!!root.querySelector('.lrn-visual svg')&&root.querySelector('.lrn-visual').nextElementSibling.classList.contains('note'));
     ok('expanded lesson text starts collapsed to reduce density',!!root.querySelector('details.card')&&!root.querySelector('details.card').open);
     w.localStorage.setItem('fc_lang','en');w.document.dispatchEvent(new w.CustomEvent('fc:lang',{detail:'en'}));
     ok('visual explainers follow the selected language',/Spot, futures/.test(V.render('m0l1'))&&/CRT: C1 range/.test(V.render('m10l3')));
     $('lnBack')?.click();if(prevLang==null)w.localStorage.removeItem('fc_lang');else w.localStorage.setItem('fc_lang',prevLang);w.document.dispatchEvent(new w.CustomEvent('fc:lang',{detail:prevLang||'fa'})); }
   { const px=w.paperX;const st=px.state();const keep=JSON.parse(JSON.stringify(st));const T0=Date.UTC(2026,0,7,12);st.startBal=100;st.closed=[{pnl:-1,closedT:T0-3*36e5},{pnl:-1,closedT:T0-2*36e5},{pnl:-1,closedT:T0-1*36e5}];
     const b1=px._test.breaker(T0),b2=px._test.breaker(T0+30*36e5);st.closed=[{pnl:-4,closedT:T0-36e5}];const b3=px._test.breaker(T0);st.closed=[{pnl:1,closedT:T0-36e5}];const b4=px._test.breaker(T0);px._test.setState(keep);
     ok('paper: circuit breaker (streak 24h / daily loss / clear)',b1&&b1.kind==='streak'&&!b2&&b3&&b3.kind==='daily'&&!b4,JSON.stringify([b1&&b1.kind,!!b2,b3&&b3.kind,!!b4])); }
   ok('bot ui: execution audit + filter report helpers',typeof w.execAudit==='function'&&/filterReportHtml/.test(html));
   ok('review: journal tutor review module',!!w.tradeReview&&w.tradeReview._isRound(60000)&&!w.tradeReview._isRound(61234)&&w.tradeReview._qsym('btc')==='BTCUSDT'&&w.tradeReview._qsym('XAUUSD')==='XAUUSDT');
   { const J=[{id:777,ts:Date.now()-864e5,symbol:'BTC',dir:'LONG',entry:100,sl:95,tp:115,size:1,maxLoss:5,rr:3,status:'closed',pnl:10,rMult:2,closedAt:Date.now()}];w.localStorage.setItem('fc_journal',JSON.stringify(J));let rvErr='';try{const fb=w.document.querySelector('#jFilters button[data-f="closed"]');if(fb)fb.click();else w.renderJournal();}catch(e){rvErr=e.message;}try{w.tradeReview.hook();}catch(e){rvErr+=' hook:'+e.message;}ok('review: button injected on closed trades',!!w.document.querySelector('#jList .rvBtn'),rvErr+' rows='+w.document.querySelectorAll('#jList .jrow').length+' '+String((w.document.getElementById('jList')||{}).innerHTML).slice(0,120));w.localStorage.removeItem('fc_journal'); }
   { const E=w.learnExam;const m=w.LEARN_MODULES[0];const qs=E.build(m,42),qs2=E.build(m,42),qs3=E.build(m,43);ok('exam: deterministic build, shuffled options keep answer',qs.length>=4&&JSON.stringify(qs)===JSON.stringify(qs2)&&JSON.stringify(qs)!==JSON.stringify(qs3)&&qs.every(x=>x.opts[x.a]!=null));
     const svg=E.certSvg({name:'Test <User>',title:'T',sub:'S',score:'90%',date:'2026-01-01',id:'X'});ok('exam: certificate svg escapes + renders',/^<svg/.test(svg)&&svg.includes('&lt;User&gt;')&&!svg.includes('<User>')); }
   { const px=w.paperX;const st=px.state();const keep=JSON.parse(JSON.stringify(st));const mk=(f)=>{const k=[];let c=100;for(let i=0;i<40;i++){c*=1+f(i);k.push({t:1.7e12+i*864e5,o:c,h:c,l:c,c,v:1});}return k;};
     px._test.setDaily({AAAUSDT:{'1D':mk(i=>Math.sin(i)*0.02)},BBBUSDT:{'1D':mk(i=>Math.sin(i)*0.02+0.001)},CCCUSDT:{'1D':mk(i=>Math.cos(i*1.7)*0.02)}});st.positions=[{sym:'BBBUSDT',side:'LONG'},{sym:'CCCUSDT',side:'LONG'}];
     const c1=px._test.corrMult('AAAUSDT','LONG',1.7e12+45*864e5),c2=px._test.corrMult('AAAUSDT','SHORT',1.7e12+45*864e5);px._test.setState(keep);px._test.setDaily({});
     ok('paper: correlation → half risk only vs same-direction twin',c1.mult===0.5&&c1.with&&c1.with.length===1&&/BBB/.test(c1.with[0])&&c2.mult===1,JSON.stringify([c1,c2])); }
   { const d={v:1,lastRun:new Date().toISOString(),config:{symbols:['BTCUSDT'],timeframes:['4H'],account:100,riskPct:1},equityR:1.2,stats:{all:{n:3,win_rate:0.5,avg_r:0.1,profit_factor:1.2}},shadowStats:{all:{n:5},byVerdict:{},byConf:{},byAiDecision:{},byChase:{},byStrategy:{},byQuad:{}},judgeReport:null,filterReport:{generatedAt:'2026-01-01T00:00:00Z',minClusters:20,weekN:2,allN:5,week:{'ADX < 30':{all:{n:2},kept:{n:1,clusters:1,clAvg:0.5},dropped:{n:1,clusters:1,clAvg:-1},verdict:'inconclusive',why:'x'}},allTime:{}},live:{gate:'live.enabled=false',cfg:{enabled:false},events:[],errors:[],open:0},shadowIndep:null,reconcile:null,shadow:[],shadowClosed:[],positions:[{sym:'BTCUSDT',tf:'4H',side:'LONG',entry:100,stop:95,t1:105,t2:110,size:1,riskUSD:1,fillSlipPct:0.2,hourUtc:3,cls:'crypto',strategy:'VAB',openedAt:new Date().toISOString(),reasons:[]}],alerts:[],closed:[{sym:'ETHUSDT',tf:'4H',side:'SHORT',entry:100,stop:105,t1:95,t2:90,rr:1.5,out:'T2',fillSlipPct:0.1,hourUtc:14,cls:'crypto',strategy:'VAB',openedAt:new Date().toISOString(),closedAt:new Date().toISOString(),reasons:[]}],errors:[]};
     w.localStorage.setItem('fc_bot_url','https://x.test/bot.json');let be='';try{w.botUI._setData(d);}catch(e){be=e.message;}const h=(w.document.getElementById('btBox')||{}).innerHTML||'';
     ok('bot ui: renders real-shaped bot.json without exception (v132 cards)',!be&&!/render error/.test(h)&&/ممیزی اجرا|Execution audit/.test(h)&&/پل اجرای زنده|Live 1%/.test(h),be||h.slice(0,200));w.localStorage.removeItem('fc_bot_url'); }
   console.log('\nv144: pattern stats / PRZ / iFVG / VP');
   { const Z=w.LWChart.prz(100,120,107.6,117);ok('xabcd PRZ: Gartley bull, 3-family cluster near 104.3–105.0',!!Z&&Z.bull&&Z.name==='Gartley'&&Z.bot>104&&Z.top<105.2&&Z.levels.length===3,JSON.stringify(Z));
     const Zb=w.LWChart.prz(120,100,112.4,103);ok('xabcd PRZ: bearish mirror',!!Zb&&!Zb.bull&&Zb.bot>114&&Zb.top<116.2,JSON.stringify(Zb));ok('xabcd PRZ: degenerate points → null',w.LWChart.prz(100,100,100,100)===null);
     ok('xabcd tool registered (fib group, 4 points)',w.LWChart.TOOLS.some(g=>g[2].some(t=>t[0]==='xabcd'&&t[1]===4)));
     /* iFVG: bull gap at bars 1-3, then broken down fully → inverted box; then reclaimed → gone */
     const mkb=(o,h,l,c,t)=>({t,o,h,l,c,v:100});const kk=[];let T=1.7e12;for(let i=0;i<30;i++)kk.push(mkb(100,101,99,100,T+=36e5));kk.push(mkb(100,101,99,100.5,T+=36e5),mkb(100.5,106,100.4,105.5,T+=36e5),mkb(105.5,107,104,106,T+=36e5));for(let i=0;i<5;i++)kk.push(mkb(106,107,105,106,T+=36e5));kk.push(mkb(106,106,97,97.5,T+=36e5));for(let i=0;i<5;i++)kk.push(mkb(97.5,98.5,96.5,97.5,T+=36e5));
     const r1=w.LWChart.IND.FVG.calc(kk,{inv:'on'});const r0=w.LWChart.IND.FVG.calc(kk,{inv:'off'});const hasI=a=>(a._shapes||[]).some(s=>/iFVG▼/.test(s.text||''));ok('iFVG: fully-broken bull gap shown as inverted (resistance) box',hasI(r1)&&!hasI(r0),JSON.stringify((r1._shapes||[]).map(s=>s.text)));
     const kk2=kk.concat([mkb(97.5,106,97,105.5,T+=36e5),mkb(105.5,106,105,105.5,T+=36e5)]);ok('iFVG: reclaimed gap drops the inverted box',!hasI(w.LWChart.IND.FVG.calc(kk2,{inv:'on'})));
     /* VP */
     const kv=[];let pxv=100;for(let i=0;i<24*12;i++){const o=pxv;pxv=pxv*(1+Math.sin(i/7)*0.004);kv.push({t:1.7e12+i*36e5,o,h:Math.max(o,pxv)*1.002,l:Math.min(o,pxv)*0.998,c:pxv,v:50+((i*31)%40)});}
     const vp=w.LWChart.IND.VP.calc(kv,{per:'D',bins:24,va:70,hist:8});const boxes=vp._shapes.filter(s=>s.k==='box'&&s.stroke&&s.t2!=null),pocs=vp._shapes.filter(s=>s.k==='hl'&&/POC/.test(s.text||'')&&s.t2==null);
     ok('VP: 8 past daily VA boxes + developing POC ray',boxes.length===8&&pocs.length>=1,JSON.stringify([boxes.length,pocs.length]));ok('VP: VAH>VAL within day range',boxes.every(b=>b.p1>b.p2&&b.p1<=Math.max(...kv.map(x=>x.h))&&b.p2>=Math.min(...kv.map(x=>x.l))));
     /* pattern stats */
     ok('patternStats exported + synonyms both languages',!!w.patternStats&&w.patternStats.mentioned('I see a Head and Shoulders here').includes('HEAD_AND_SHOULDERS')&&w.patternStats.mentioned('یک کنج نزولی داریم').includes('FALLING_WEDGE')&&w.patternStats.mentioned('nothing').length===0);
     const kp=[];let pp=100;for(let i=0;i<600;i++){const o=pp;pp=pp*(1+Math.sin(i/11)*0.012+((i*7919)%13-6)/1500);kp.push({t:1.7e12+i*144e5,o,h:Math.max(o,pp)*1.004,l:Math.min(o,pp)*0.996,c:pp,v:100});}
     let ps=null,pe='';try{ps=w.patternStats.compute(kp,'4H','TSTUSDT');}catch(e){pe=e.message;}ok('patternStats.compute runs on 600 bars and returns grouped stats',!pe&&ps&&typeof ps.by==='object'&&ps.trades>=0,pe||JSON.stringify(ps&&{sig:ps.signals,tr:ps.trades,names:Object.keys(ps.by)}));
     const _lw=w.__tvLw;w.__tvLw={bars:kp,tf:'4H',sym:'TSTUSDT'};const txt=w.patternStats.text();const names=Object.keys(ps.by);const card=w.patternStats.card('This is a '+(names[0]||'double top').replace(/_/g,' ').toLowerCase()+' setup');w.__tvLw=_lw;
     ok('patternStats.text gives PATTERN_STATS block',/PATTERN_STATS \(TSTUSDT 4H/.test(txt));ok('patternStats.card renders for a named pattern',/📐/.test(card)&&(names.length?/PF/.test(card):/n 0/.test(card)),card.slice(0,200));
     ok('chartContext appends PATTERN_STATS',(()=>{w.__tvLw={bars:kp,tf:'4H',sym:'TSTUSDT',draw:[],ind:{},visibleRange:()=>null};try{return /PATTERN_STATS/.test(w.chartActions.stateText());}catch(e){return 'ERR '+e.message;}finally{w.__tvLw=_lw;}})()===true); }
   console.log('\nv145: symbol notebook');
   { const N=w.symNotes;w.localStorage.removeItem('fc_notes');ok('notes: empty by default',N.count('BTCUSDT')===0&&N.text('BTCUSDT')===''&&N.badge('BTCUSDT')==='');
     const a=N.add('btcusdt','Watch 95k sweep → long if CHoCH');const b=N.add('BTCUSDT','second');ok('notes: add normalises symbol + newest first',N.count('BTCUSDT')===2&&N.list('BTCUSDT')[0].id===b.id);
     ok('notes: edit',N.edit('BTCUSDT',a.id,'edited <x>')&&N.list('BTCUSDT').some(n=>n.txt==='edited <x>'));ok('notes: pin floats to top',N.pin('BTCUSDT',a.id)&&N.list('BTCUSDT')[0].id===a.id);
     ok('notes: badge/preview/text escape + content',/📝 2/.test(N.badge('BTCUSDT'))&&/edited/.test(N.preview('BTCUSDT'))&&/TRADER NOTES for BTCUSDT/.test(N.text('BTCUSDT'))&&/&lt;x&gt;/.test(N.boxHtml('BTCUSDT'))&&!/<x>/.test(N.boxHtml('BTCUSDT')));
     ok('notes: delete + empty text clears',N.del('BTCUSDT',b.id)&&N.edit('BTCUSDT',a.id,'  ')===true&&N.count('BTCUSDT')===0&&N.symbols().length===0);
     N.add('ETHUSDT','x');ok('notes: in export keys',(w.features&&w.features.KEYS?w.features.KEYS:[]).includes('fc_notes')||/'fc_notes'/.test(fs.readFileSync(path.join(__dirname,'..','src','features.js'),'utf8')));
     let oe='';try{N.open('ETHUSDT',{focus:false});ok('notes: modal opens with list + textarea',!!w.document.querySelector('.fc-notes-modal #fcnTa')&&/x/.test(w.document.querySelector('#fcnList').textContent));N.close();}catch(e){oe=e.message;}ok('notes: modal no throw',!oe,oe);w.localStorage.removeItem('fc_notes'); }
   console.log('\nv145b: Ichimoku like TradingView');
   { const kb=[];let q=100;for(let i=0;i<300;i++){const o=q;q*=1+Math.sin(i/9)*0.01;kb.push({t:1.7e12+i*36e5,o,h:Math.max(o,q)*1.002,l:Math.min(o,q)*0.998,c:q,v:1});}const r=w.LWChart.IND.ICHI.calc(kb,{t:9,kj:26,sb:52,off:26});const n=kb.length;ok('ichi: senkou arrays extend 26 bars into the future',r.sa.length===n+26&&r.sb.length===n+26&&r.sa[n+25]!=null&&r.sb[n+25]!=null);
     ok('ichi: senkou A at i = (tenkan+kijun)/2 of bar i-26',Math.abs(r.sa[n+25]-(r.ten[n-1]+r.kij[n-1])/2)<1e-9);ok('ichi: chikou = close shifted 26 back, null on last 26',r.ch[0]===kb[26].c&&r.ch[n-1]==null&&r.ch[n-27]===kb[n-1].c); }
   console.log('\nv146: notebook alerts');
   { const N=w.symNotes,A=w.noteAlerts;w.localStorage.removeItem('fc_notes');A._reset();const a=N.add('SOLUSDT','اگر کندل 4H بالای 150 بست، لانگ');N.add('SOLUSDT','plain note');
     ok('alerts: no conditions until flagged',A.conditions().length===0);N.setAlert('SOLUSDT',a.id,true,'1H');const cs=A.conditions();ok('alerts: flagged note becomes a condition with tf',cs.length===1&&cs[0].tf==='1H'&&cs[0].sym==='SOLUSDT');
     ok('alerts: TRADER NOTES marks alert notes',/🔔ALERT\(1H\)/.test(N.text('SOLUSDT')));
     const kk=[];let q=140;for(let i=0;i<120;i++){const o=q;q*=1+Math.sin(i/7)*0.006;kk.push({t:1.7e12+i*36e5,o,h:Math.max(o,q)*1.002,l:Math.min(o,q)*0.998,c:q,v:5});}
     const ctx=A.context('SOLUSDT','1H',kk);ok('alerts: context has last 40 candles + EMAs',/LAST 40 CANDLES/.test(ctx)&&ctx.split('\n').length>=44&&/EMA200/.test(ctx));
     const pr=A.prompt(ctx,cs);ok('alerts: prompt lists condition id + JSON schema',pr.includes('[id '+a.id+']')&&/"met":true\|false/.test(pr));
     const res=A.parse({candidates:[{content:{parts:[{text:'```json\n{"results":[{"id":"'+a.id+'","met":true,"confidence":88,"trigger":"1H close 151.2","reason":"ok"}]}\n```'}]}}]});ok('alerts: parse tolerates fenced JSON',res.length===1&&res[0].met===true&&res[0].confidence===88);
     ok('alerts: parse garbage → []',A.parse({candidates:[{content:{parts:[{text:'no'}]}}]}).length===0);
     ok('alerts: UI card + separate list present',!!w.document.getElementById('naCard')&&!!w.document.getElementById('naLog')&&!!w.document.getElementById('naTok'));
     N.setAlert('SOLUSDT',a.id,false);ok('alerts: unflag removes condition',A.conditions().length===0);w.localStorage.removeItem('fc_notes');A._reset(); }
   console.log('\nv147: notebook sync + alerts page');
   { const N=w.symNotes,Y=w.noteSync;w.localStorage.removeItem('fc_notes');const a=N.add('ETHUSDT','one');N.del('ETHUSDT',a.id);const raw=JSON.parse(w.localStorage.getItem('fc_notes'));
     ok('sync: delete leaves a tombstone, hidden from list/count/symbols',raw.ETHUSDT.length===1&&raw.ETHUSDT[0].del===true&&N.count('ETHUSDT')===0&&N.symbols().length===0);
     const now=Date.now();const m=Y.merge({BTC:[{id:'x',u:now-5,txt:'old'},{id:'y',u:now-9,txt:'keep'}]},{BTC:[{id:'x',u:now-1,del:true},{id:'z',u:now-3,txt:'new'}]});
     ok('sync: merge = newest wins, tombstone beats older edit, union of ids',m.BTC.length===3&&m.BTC.find(n=>n.id==='x').del===true&&!!m.BTC.find(n=>n.id==='z')&&!!m.BTC.find(n=>n.id==='y'));
     ok('sync: 31-day-old tombstones pruned',!Y.merge({A:[{id:'q',u:now-31*864e5,del:true}]},{}).A);
     ok('alerts page + header button + sync card exist (inside ⚙ settings, hidden by default)',!!w.document.getElementById('page-alerts')&&!!w.document.getElementById('alertsBtn')&&!!w.document.getElementById('nsCard')&&w.document.getElementById('naSettings').contains(w.document.getElementById('nsCard'))&&w.document.getElementById('naSettings').style.display==='none'&&!!w.document.getElementById('naGear'));
     w.localStorage.setItem('fc_bot_cache',JSON.stringify({noteAlerts:{log:[{id:'b1',ts:now,sym:'SOLUSDT',tf:'1H',note:'n',conf:80,trigger:'t',reason:'r',px:1}]}}));w.noteAlerts.render();
     ok('alerts: bot alerts from bot.json merged with 🤖 badge + unread count',w.noteAlerts.allAlerts().some(e=>e.src==='bot')&&w.noteAlerts.unread()>=1&&/🤖/.test(w.document.getElementById('naLog').innerHTML)&&/<sup/.test(w.document.getElementById('alertsBtn').innerHTML));
     w.localStorage.removeItem('fc_bot_cache');w.localStorage.removeItem('fc_notes');w.noteAlerts._reset(); }
   console.log('\nv148: patterns on chart / TL v2 / bias / VP skew / macro / AMD / CVD / OVERFIT');
   { const OB=JSON.parse(fs.readFileSync(path.join(__dirname,'oracle_bars.json'),'utf8'));const bars=OB.map((b,i)=>({t:+b.t||(Date.UTC(2026,9,5)+i*9e5),o:+b.o,h:+b.h,l:+b.l,c:+b.c,v:+(b.v||1000)}));const LN=w.lens;
     const pk=LN.packet('ORACLE','15m',bars,null,'N/A');
     ok('packet: v148 fields present',pk&&'daily_bias' in pk&&'vp_skew' in pk&&'macro_window' in pk&&'weekly_amd' in pk&&'order_flow' in pk,JSON.stringify(Object.keys(pk||{})));
     ok('daily bias: classifies with scenario + note',!!pk.daily_bias&&/BULL|BEAR|NEUTRAL/.test(pk.daily_bias.bias)&&!!pk.daily_bias.scenario,JSON.stringify(pk.daily_bias));
     const mkD=(y,p,c)=>{const k=[];const t0=Date.UTC(2026,0,5);const day=(d,h,l,cl)=>{for(let i=0;i<4;i++)k.push({t:t0+d*864e5+i*216e5,o:cl,h:h,l:l,c:cl,v:10});};day(0,110,100,105);day(1,p.h,p.l,p.c);day(2,y.h,y.l,y.c);day(3,c.h,c.l,c.c);return k;};
     const b1=LN.dailyBias(mkD({h:112,l:102,c:104},{h:110,l:100,c:105},{h:105,l:103,c:104}),15);ok('daily bias: sweep PDH + close inside = BEARISH',b1&&b1.bias==='BEARISH'&&b1.scenario==='SWEEP_HIGH_CLOSE_INSIDE',JSON.stringify(b1));
     const b2=LN.dailyBias(mkD({h:113,l:99,c:112},{h:110,l:100,c:105},{h:105,l:103,c:104}),15);ok('daily bias: sweep PDL + close above PDH = STRONG_BULLISH',b2&&b2.bias==='STRONG_BULLISH',JSON.stringify(b2));
     const b3=LN.dailyBias(mkD({h:112,l:98,c:105},{h:110,l:100,c:105},{h:105,l:103,c:104}),15);ok('daily bias: both sides swept = NEUTRAL / stay out',b3&&b3.scenario==='SWEPT_BOTH',JSON.stringify(b3));
     ok('vp skew: leg + shares sum to 100 + label',!pk.vp_skew||(pk.vp_skew.origin_share_pct+pk.vp_skew.extreme_share_pct===100&&/CONTINUATION|ACCEPTANCE_WAIT|BALANCED/.test(pk.vp_skew.label)),JSON.stringify(pk.vp_skew));
     const m1=LN.macroAt(Date.UTC(2026,6,15,13,55),6e4),m2=LN.macroAt(Date.UTC(2026,0,15,14,55),6e4),m3=LN.macroAt(Date.UTC(2026,0,15,13,55),6e4);ok('macro: 9:55 NY is inside (EDT in July, EST in January), 8:55 EST is not',m1.in_macro&&m1.window==='09:50-10:10 NY'&&m2.in_macro&&m2.window==='09:50-10:10 NY'&&m3.in_macro&&m3.window==='08:50-09:10 NY',JSON.stringify([m1,m2,m3]));
     const m4=LN.macroAt(Date.UTC(2026,0,15,14,30),6e4);ok('macro: 9:30 NY is outside',!m4.in_macro,JSON.stringify(m4));
     ok('weekly AMD: monday range + phase',!!pk.weekly_amd&&pk.weekly_amd.monday_high>pk.weekly_amd.monday_low&&/^C[123]/.test(pk.weekly_amd.phase),JSON.stringify(pk.weekly_amd));
     const cv=LN.cvdSeries(bars);ok('cvd: proxy when no taker volume, real when bar.tb present',cv.source==='close_location_proxy'&&LN.cvdSeries(bars.map(b=>({...b,tb:b.v*0.6}))).source==='taker_volume'&&cv.cvd.length===bars.length);
     const sx=pk.structure_extras;ok('structure: qml key exists; CHoCH carries grade when present',sx&&'qml' in sx&&(!sx.last_event||!/CHOCH/.test(sx.last_event.type)||/strong|weak/.test(sx.last_event.choch_grade)),JSON.stringify(sx&&sx.last_event));
     ok('smc: reaper_fvg key exists',!!pk.smc_zones&&'reaper_fvg' in pk.smc_zones);
     const bt=LN.backtest(bars,null,{loose:true});ok('time machine: IS/OOS halves + label + level hit-rates',!!bt.halves&&/OVERFIT|ROBUST|OOS_NEGATIVE|INSUFFICIENT/.test(bt.halves.label)&&('level_hits' in bt),JSON.stringify(bt.halves&&bt.halves.label));
     const cp=LN.chartPatterns(bars,bars.length-2,LN.series(bars).atr[bars.length-2]);ok('chart patterns: geo attached to every pattern',!!cp&&cp.patterns.every(x=>x.geo),JSON.stringify(cp&&cp.patterns.map(x=>x.name)));
     const I=w.LWChart.IND;ok('indicators registered: PAT, TL v2, MACRO, MONDAY, CVD',!!I.PAT&&!!I.MACRO&&!!I.MONDAY&&!!I.CVD&&/v2/.test(I.TL.label));
     w.__tvLw={sym:'ORACLE',tf:'15m',bars,indOn:['PAT']};let pe='';let pr=null;try{pr=I.PAT.calc(bars);}catch(e){pe=e.message;}ok('PAT: calc runs on oracle bars → shapes/markers arrays',!pe&&pr&&Array.isArray(pr._shapes)&&Array.isArray(pr._markers),pe);
     const dp=w.patDraw.list();ok('PAT: drawn list has entry/sl/tp for confirmed or is empty + text for AI coach',dp.every(x=>x.status==='FORMING'||(x.entry&&x.sl&&x.tp&&x.strength>=0))&&(dp.length?/DRAWN_PATTERNS/.test(w.patDraw.text()):w.patDraw.text()===''),JSON.stringify(dp.slice(0,2)));
     let te='';let tr=null;try{tr=I.TL.calc(bars);}catch(e){te=e.message;}ok('TL v2: calc runs; live lines carry score text',!te&&tr&&Array.isArray(tr._shapes)&&tr._shapes.every(s=>s.k==='seg'),te);
     let me='';try{const r=I.MACRO.calc(bars);me=r._shapes.some(s=>s.k==='vband')?'':'no vband';}catch(e){me=e.message;}ok('MACRO: 15m bars → vbands',!me,me);
     let mo='';try{const r=I.MONDAY.calc(bars);mo=r._shapes.some(s=>/Mon H/.test(s.text||''))?'':'no monday line';}catch(e){mo=e.message;}ok('MONDAY: monday high/low lines',!mo,mo);
     let ce='';try{const r=I.CVD.calc(bars);ce=r.d.length===bars.length&&r.m.length===bars.length?'':'len';}catch(e){ce=e.message;}ok('CVD: series lengths',!ce,ce);
     const LW=w.LWChart,P0=LW.paramsOf('PACF'),Pc=LW.paramsOf('PACF',{PACF:{params:{series:999,forecast:0}}});ok('PACF registered with the requested 7-bar pattern / 10-candle default and adjustable inputs',!!I.PACF&&P0.series===7&&P0.forecast===10&&Pc.series===30&&Pc.forecast===1&&/7\/10/.test(LW.labelOf('PACF')));
     const fk=[];let fpx=100,ft=Date.UTC(2026,0,1);const putDir=d=>{const o=fpx,c=o+(d>0?0.65:d<0?-0.65:0),h=Math.max(o,c)+0.25,l=Math.min(o,c)-0.25;fk.push({t:ft,o,h,l,c,v:100});fpx=c;ft+=9e5;};const pat=[1,1,-1,1,-1,-1,-1];for(let i=0;i<30;i++)putDir(1);pat.forEach(putDir);[1,-1,1].forEach(putDir);for(let i=0;i<20;i++)putDir(1);pat.forEach(putDir);
     let pfc=null,pfe='';try{pfc=I.PACF.calc(fk,{series:7,forecast:3});}catch(e){pfe=e.message;}const fshape=pfc&&pfc._shapes.find(x=>x.k==='forecast');ok('PACF finds a non-overlapping historical colour match and draws normalized future candles',!pfe&&!!fshape&&fshape.exact===1&&fshape.bars.length===3&&fshape.matchedEnds.every(e=>e+3<fk.length-7)&&fshape.bars.every(b=>isFinite(b.o)&&b.h>=Math.max(b.o,b.c)&&b.l<=Math.min(b.o,b.c))&&pfc._scale.hi.length===fk.length+3,pfe||JSON.stringify(fshape&&{samples:fshape.samples,exact:fshape.exact,bars:fshape.bars.length}));
     const fkNear=fk.slice(),last=fkNear[fkNear.length-2];fkNear[fkNear.length-2]={...last,o:last.c,c:last.o};const near=I.PACF.calc(fkNear,{series:7,forecast:3})._shapes.find(x=>x.k==='forecast');ok('PACF supplements scarce exact samples with a one-colour-off historical match',!!near&&near.exact===0&&near.nearMatches>0,JSON.stringify(near&&{exact:near.exact,near:near.nearMatches}));
     ok('PACF help explains the historical/statistical nature in both languages',!!w.indHelp.data.PACF&&/not a buy\/sell signal/.test(w.indHelp.data.PACF[3])&&/سیگنال خرید/.test(w.indHelp.data.PACF[1]));
     const html=w.lensUI&&w.lensUI._decisionPanel?w.lensUI._decisionPanel(pk):null;ok('lens UI: decision panel renders Context row (BIAS/VP chips) without error',!!html&&!/^ERR/.test(html)&&/BIAS |VP /.test(html),html?html.slice(0,120):'no hook');
     const tm=w.lensUI._tmCard(bt);ok('lens UI: Time Machine card shows IS/OOS label pill',/IS\/OOS|OVERFIT|OOS<0/.test(tm));
     const st=w.chartActions.stateText();ok('AI coach: DRAWN_PATTERNS appended when PAT is on and has patterns',!dp.length||/DRAWN_PATTERNS/.test(st));delete w.__tvLw;
     const d2={v:1,lastRun:new Date().toISOString(),config:{symbols:['BTCUSDT'],timeframes:['4H'],account:100,riskPct:1},equityR:0,stats:{all:{n:0}},shadowStats:{all:{n:0},byVerdict:{},byConf:{},byAiDecision:{},byChase:{},byStrategy:{},byQuad:{}},live:{gate:'x',cfg:{enabled:false},events:[],errors:[],open:0},positions:[],alerts:[],closed:[],errors:[],
       signals:[{v:2,id:'s1',ts:new Date().toISOString(),sym:'BTCUSDT',tf:'4H',side:'LONG',strategy:'VAB',barClose:new Date().toISOString(),expiresAt:new Date(Date.now()+36e5).toISOString(),entry:100,entryZone:[99.5,100.5],stop:95,t1:105,t2:110,rr:2,publishPolicy:'ACTIVE',status:'ACTIVE',why:['a'],warns:[],sizing:{acct:100,riskPct:1,riskUSD:1,slPct:5,notional:20,lev:1,margin:20,liqPct:99.5,qty:0.2},hold:'~2d'}],funnel:{published:1},coverage:{}};
     w.localStorage.setItem('fc_bot_url','https://x.test/bot.json');let be2='';try{w.botUI._setData(d2);}catch(e){be2=e.message;}const h2=(w.document.getElementById('btBox')||{}).innerHTML||'';
     ok('#279 bot ui: sizing signal fixture renders the 💼 sizing line without a render error',!be2&&!/render error/.test(h2)&&/💼 \$100/.test(h2),be2||h2.slice(0,200));/* v158 #357/#359/#361 panels */const d3=Object.assign({},d2,{closed:[{sym:'BTCUSDT',tf:'4H',side:'LONG',rr:1.2,openedAt:new Date().toISOString(),strategy:'VAB'}],shadowClosed:[],calibration:{n:70,minN:60,baseRate:40,brier:0.3,brierBase:0.24,skill:-0.2,bins:[{bin:'70-79',lo:70,hi:80,n:30,predicted:75,hit:40,gap:-35,avgR:-0.2}],overConfident:['70-79'],underConfident:[],sizeMult:0.7,verdict:'OVER-CONFIDENT: 70-79',byGrade:{}},drift:{window:30,paused:{'LENS|1H':{since:'2026-12-01T00:00:00Z',why:'x'}},report:{'VAB|4H':{n:120,rollAvg:-0.08,rollPF:0.86,threshold:-0.53,base:{src:'own'},status:'OK'}}}});
     w.localStorage.setItem('fc_override',JSON.stringify([{id:'s1',sym:'BTCUSDT',tf:'4H',side:'LONG',barClose:d2.signals[0].barClose,decision:'SKIP',why:'news',ts:new Date().toISOString()}]));let be3='';try{w.botUI._setData(d3);}catch(e){be3=e.message;}const h3=(w.document.getElementById('btBox')||{}).innerHTML||'';
     ok('v158 bot ui: calibration (#357), drift (#359) and override (#361) panels render; override joins the ledger outcome',!be3&&!/render error/.test(h3)&&/کالیبراسیون امتیاز|Score calibration/.test(h3)&&/کلید قطع دریفت|Drift kill-switch/.test(h3)&&/ممیزی override|Human-override/.test(h3)&&(h3.match(/data-ov=/g)||[]).length===3&&/sys \+1\.2R \/ you 0R/.test(h3),be3||h3.slice(0,200));w.localStorage.removeItem('fc_override');
     let cte='';let ct=null;try{ct=w.lens2.counterThesis(pk,pk.v149||{},bars,bars.length-2,1);}catch(e){cte=e.message;}ok('#360 counter_thesis: packet carries rival thesis with confirming events + strength',!cte&&(!pk.trade||!pk.trade.side||(ct&&ct.required&&ct.confirms_counter.length>=1&&/STRONG|MODERATE|WEAK/.test(ct.strength))),cte||JSON.stringify(ct).slice(0,100));
     let ele='';let el=null;try{el=w.lens2.entryLevel(bars,bars.length-2,1);}catch(e){ele=e.message;}ok('#363 entry_level: origin vs post-break pullback with preferred ORIGIN/POST_BREAK/NONE (or null when no recent BOS)',!ele&&(el==null||(/^(ORIGIN|POST_BREAK|NONE)$/.test(el.preferred)&&el.origin&&typeof el.origin.tested==='boolean')),ele||JSON.stringify(el).slice(0,120));
     w.localStorage.removeItem('fc_bot_url'); }
  console.log('\nv160 awesome-quant phase 1');
  {const Q=w.quant;let sd=11;const rnd=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff;};const gauss=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
   const edge=Array.from({length:200},()=>0.3+gauss()),noise=Array.from({length:200},()=>gauss());
   ok('PSR high for a real edge, low for noise',Q.psr(edge).psr>0.99&&Q.psr(noise).psr<0.9,JSON.stringify([Q.psr(edge).psr,Q.psr(noise).psr]));
   ok('DSR falls as the number of trials grows',Q.dsr(edge,1).dsr>Q.dsr(edge,200).dsr,JSON.stringify([Q.dsr(edge,1).dsr,Q.dsr(edge,200).dsr]));
   ok('expectedMaxSR(1)=0 and grows with N',Q.expectedMaxSR(1,0.01)===0&&Q.expectedMaxSR(100,0.01)>Q.expectedMaxSR(10,0.01));
   const M=Q.minTRL(edge);ok('MinTRL finite for an edge, ∞ for a losing series',isFinite(M.need)&&M.need>5&&!isFinite(Q.minTRL(noise.map(x=>x-1)).need),JSON.stringify(M));
   const wi=Q.wilson(60,100);ok('Wilson CI brackets p',wi.lo<0.6&&wi.hi>0.6&&wi.lo>0.49&&wi.hi<0.70,JSON.stringify(wi));
   ok('lift detects edge vs baseline',Q.lift(edge,noise).lift>0.15&&Q.lift(edge,noise).p<0.05,JSON.stringify(Q.lift(edge,noise)));
   ok('breakevenCost: avg +0.2R at R=1% of entry → +0.2% extra cost',Math.abs(Q.breakevenCost([{rr:0.2,entry:100,R:1},{rr:0.2,entry:100,R:1}]).extraPct-0.2)<1e-9);
   const c1=Q.nyCalendar('2026-07-03','Fri'),c2=Q.nyCalendar('2026-11-27','Fri'),c3=Q.nyCalendar('2026-09-21','Mon'),c4=Q.nyCalendar('2026-09-20','Sun');
   ok('NY calendar: Jul-3-2026 closed, Nov-27 early close, normal Monday open, Sunday closed',!c1.open&&c2.open&&c2.early&&c3.open&&!c3.early&&!c4.open);
   /* negative control (NoEdge-Bench): Lens backtest on a pure random walk must not show an edge */
   let px=100;const rw=[];for(let i=0;i<1500;i++){const o=px;const c=o*(1+0.01*gauss());const h=Math.max(o,c)*(1+0.004*rnd()),l=Math.min(o,c)*(1-0.004*rnd());rw.push({t:1700000000000+i*144e5,o,h,l,c,v:100+50*rnd()});px=c;}
   const bt=w.lens.backtest(rw,null,{costPct:0.1,loose:true,minScore:60});const avg=bt&&bt.all?bt.all.avg_r:(bt&&bt.avg_r);
   ok('negative control: random walk → |avgR| < 0.25 (n='+(bt&&(bt.all?bt.all.n:bt.n))+')',avg!=null&&Math.abs(avg)<0.25,JSON.stringify(avg));
   const lad=w.dcaLadder.ladder([{px:100,mg:100},{px:90,mg:100}],{side:'LONG',lev:10,mmr:0.5,fee:0.05,mode:'iso',wallet:0});
   ok('DCA ladder: 2 legs avg≈94.74, liq below avg and lower after leg 2 than leg 1 in price terms',lad.length===2&&Math.abs(lad[1].avg-94.7368)<0.01&&lad[1].liq<lad[1].avg&&lad[0].liq>lad[1].liq*0.9,JSON.stringify(lad));
   ok('DCA ladder leg-1 liq matches single-position formula',Math.abs(lad[0].liq-100*(1-0.1)/(1-0.005))<1e-6,String(lad[0].liq));
   const sess=w.lens2&&w.lens2.extras?null:null;ok('sessionTools exposes ny_market (via packet)',(()=>{try{const big=rw.slice(0,600).map((b,i)=>Object.assign({},b,{t:1750000000000+i*9e5}));const p=w.lens.packet('TEST','15m',big,null,'1H');return p&&p.v149&&p.v149.session&&'ny_market' in p.v149.session;}catch(e){return false;}})());
  }
  console.log('\nv160.1 phase 2');
  {const Q=w.quant;let sd=3;const rnd=()=>{sd=(sd*1103515245+12345)&0x7fffffff;return sd/0x7fffffff;};const gauss=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
   const edge=Array.from({length:150},()=>0.3+gauss());const h1=Q.haircutSharpe(edge,1),h50=Q.haircutSharpe(edge,50);ok('haircut Sharpe shrinks with trials and never exceeds raw',h50.srHaircut<h1.srHaircut&&h1.srHaircut<=h1.sr+1e-9,JSON.stringify([h1,h50]));
   /* management modes: deterministic path hits 1R, 2R then stops out at BE → t1 = 0.5, be = 0, ladder = 1/3+2/3·2 = 1.667 (rem ⅓ exits at 1R → +0.333 more)... compare orderings */
   const K=synth([[100,100,120],[100,130,40],[130,118,30],[118,150,50],[150,140,20],[140,160,40],[160,135,40],[135,170,60],[170,150,30],[150,190,50],[190,165,30],[165,200,50]],0.8).map((b,i)=>Object.assign(b,{t:1700000000000+i*36e5,v:1000+((i*7919)%500)}));
   const BT=w.btStudio;BT.setData(K,'TESTUSDT','1H');const sid=['EMAX','MACDX','DON','BBMR'].find(x=>BT.STR[x])||Object.keys(BT.STR).find(x=>x!=='CUSTOM');const pp={};Object.keys(BT.STR[sid].params).forEach(q=>pp[q]=BT.STR[sid].params[q].def);
   const runM=m=>BT.runBacktest(sid,pp,{side:'BOTH',slMode:'atr',slAtr:1.5,swN:10,tp:3,mgmt:m,t1:m==='t1'?1:0,trail:2,maxBars:60,flip:0,fee:0,slip:0,fund:0,risk:1});
   const res={};['none','t1','be','ladder','trailArm'].forEach(m=>{try{res[m]=runM(m);}catch(e){res[m]={err:e.message};}});
   ok('all management modes run and produce trades ('+sid+')',Object.values(res).every(r=>Array.isArray(r)&&r.length>=3),JSON.stringify(Object.keys(res).map(k=>k+':'+(res[k].err||res[k].length))));
   ok('t1 mode books exactly 0.5 on a BE exit; ladder BE exit books ≥1/3',res.t1.filter(x=>x.out==='BE').every(x=>Math.abs(x.rr-0.5)<1e-6)&&res.ladder.filter(x=>x.out==='BE').every(x=>x.rr>=1/3-1e-6),JSON.stringify({t1:res.t1.filter(x=>x.out==='BE').map(x=>x.rr),lad:res.ladder.filter(x=>x.out==='BE').map(x=>x.rr)}));
   const bad=Object.entries(res).filter(([m,tr])=>Array.isArray(tr)&&tr.some(x=>x.rr<-1.01||x.rr>3.01));ok('no trade outside [-1R, +3R] in any mode',!bad.length,JSON.stringify(bad.map(b=>b[0])));
   ok('cloud module exposes rules/cotSummary',!!w.cloud&&typeof w.cloud.rules==='function'&&w.cloud.cotSummary()===null);
   ok('built-in chart is the default source (fc_chartsrc=lw) and TV seg lives in the tab ⚙',w.localStorage.getItem('fc_chartsrc')==='lw'&&$('srcSeg').hasAttribute('data-tabset'));
   {w.localStorage.setItem('fc_cloud_lens',JSON.stringify([{sym:'XAU_USDT',tf:'4H',side:'LONG',min:75}]));const R=w.cloud.rules();const l=R.find(r=>r.kind==='lens');ok('cloud rules include Lens-watch rule {kind:lens,tf,side,v}',!!l&&l.tf==='4H'&&l.side==='LONG'&&l.v===75&&l.sym==='XAU_USDT');w.localStorage.removeItem('fc_cloud_lens');}
   {const q=w.quant;const sat=Date.parse('2026-09-19T12:00Z'),tue=Date.parse('2026-09-22T14:00Z');ok('refMarket: SPX500 closed on Saturday, open+full Tue 10:00 NY, null for BTC',q.refMarket('SPX500USDT',sat).state==='CLOSED'&&q.refMarket('SPX500_USDT',tue).liquidity==='FULL'&&q.refMarket('BTCUSDT',tue)===null&&q.refMarket('AVAXUSDT',tue)===null);
    ok('refMarket: NVDA after-hours closed, XAU Globex halt 17:30 NY, EUR weekend closed',q.refMarket('NVDAUSDT',Date.parse('2026-09-22T22:00Z')).state==='CLOSED'&&q.refMarket('XAU_USDT',Date.parse('2026-09-22T21:30Z')).state==='HALT'&&q.refMarket('EUR_USDT',sat).state==='CLOSED');
    const K=[];let px=100;for(let i=0;i<400;i++){K.push({t:sat-400*9e5+i*9e5,o:px,h:px+1,l:px-1,c:px+(i%3?0.3:-0.2),v:1});px=K[i].c;}const p1=w.lens.packet('SPX500USDT','15m',K,null,'1D',{noExtras:true}),p2=w.lens.packet('BTCUSDT','15m',K,null,'1D',{noExtras:true});
    ok('packet: closed reference market docks 15 points and carries reference_market; crypto untouched',p1.reference_market&&p1.reference_market.state==='CLOSED'&&p1.scores.reference_market_penalty===15&&p1.scores.long===Math.max(0,p2.scores.long-15)&&!p2.reference_market);
    ok('refMkt chip element + cloud.refChip exposed',!!$('refMkt')&&typeof w.cloud.refChip==='function');}
   {const J2=w.journal2;const K=[];let px=100;for(let i=0;i<400;i++){K.push({t:Date.now()-400*36e5+i*36e5,o:px,h:px+1,l:px-1,c:px+(i%3?0.3:-0.2),v:1});px=K[i].c;}const p=w.lens.packet('ETHUSDT','1H',K,null,'4H',{noExtras:true,flow:{d1h:{delta:120,imbalance_pct:30}}});const ev=J2.freeze(p,'LONG');
    ok('journal2.freeze: compact evidence (<2KB) with scores/regime/flow/side',!!ev&&ev.side==='LONG'&&ev.score_long===p.scores.long&&ev.quad&&ev.flow_d1h===120&&JSON.stringify(ev).length<2000);
    const closed=[{dir:'LONG',rMult:2,evidence:Object.assign({},ev,{stack:'BULLISH'})},{dir:'LONG',rMult:-1,evidence:Object.assign({},ev,{stack:'BEARISH'})},{dir:'SHORT',rMult:1,evidence:Object.assign({},ev,{side:'SHORT',stack:'BEARISH'})}];const er=J2.evidenceRules(closed);const st=er.rows.find(r=>r.id==='stack');
    ok('journal2.evidenceRules: side-aware with/without split and lift',er.n===3&&st&&st.n_with===2&&st.n_without===1&&st.avg_with===1.5&&st.avg_without===-1&&st.lift===2.5);
    w.lensLast={sym:'ETHUSDT',tf:'1H',p:Object.assign({},p,{time:new Date().toISOString()})};const J=[{id:999001,ts:Date.now(),symbol:'ETHUSDT',dir:'LONG',entry:1,sl:0.9,tp:1.3,status:'open'}];w.localStorage.setItem('fc_journal',JSON.stringify(J));if(w.renderJournal)w.renderJournal();const J3=JSON.parse(w.localStorage.getItem('fc_journal'));ok('new journal trade gets frozen evidence from the current Lens packet',!!(J3[0].evidence&&J3[0].evidence.sym==='ETHUSDT'&&J3[0].evidence.side==='LONG'));w.localStorage.removeItem('fc_journal');w.lensLast=null;}
   {const C=w.cloud.farbCompute([{ex:'Ourbit',funding:0.01},{ex:'OKX',funding:0.05},{ex:'Bybit',funding:-0.02},{ex:'x',funding:null}]);ok('farbCompute: long lowest / short highest, 8h spread + annualised',C.best&&C.best.long==='Bybit'&&C.best.short==='OKX'&&C.best.spread_8h===0.07&&C.best.annual===76.7&&C.best.worth&&!!$('farbBox'));}
   {const L=w.btStudio.lintCond;const W1=L({long:[{a:'close',al:0,op:'>',b:'ema',bl:200},{a:'close',al:0,op:'<',b:'ema',bl:200}],short:[{a:'rsi',al:14,op:'>',b:'num',bl:120},{a:'high',al:0,op:'<',b:'low',bl:0},{a:'close',al:0,op:'>',b:'num',bl:50000}]},true);const m=W1.map(x=>x.msg).join(' ');
    ok('rulelint: contradiction, out-of-range RSI, dead high<low, absolute price threshold',/contradict/.test(m)&&/outside rsi range/.test(m)&&/never true/.test(m)&&/absolute price threshold/.test(m)&&W1.filter(x=>x.lvl==='err').length>=3);
    const W2=L({long:[{a:'close',al:0,op:'>',b:'ema',bl:200},{a:'rsi',al:14,op:'xup',b:'num',bl:50}],short:[{a:'close',al:0,op:'<',b:'ema',bl:200},{a:'rsi',al:14,op:'xdn',b:'num',bl:50}]},true);ok('rulelint: default builder rules are clean',W2.filter(x=>x.lvl!=='info').length===0);}
   {const g=[[{tot:3},{tot:3},{tot:3}],[{tot:3},{tot:4},{tot:3}],[{tot:3},{tot:3},{tot:3}]];const P=w.btStudio.plateau(g);const g2=[[{tot:0},{tot:0},{tot:0}],[{tot:0},{tot:30},{tot:0}],[{tot:0},{tot:0},{tot:0}]];const P2=w.btStudio.plateau(g2);const g3=[[{tot:5},{tot:5},{tot:5}],[{tot:5},{tot:6},{tot:5}],[{tot:-9},{tot:-9},{tot:-9}]];const P3=w.btStudio.plateau(g3);
    ok('plateau: centre peak on hill = PLATEAU, isolated spike = SPIKE, smooth best avoids the cliff',P.verdict==='PLATEAU'&&P.peak.i===1&&P2.verdict==='SPIKE'&&P2.ratio<0.2&&P3.peak.i===1&&P3.smooth.i===0);}
   {const H=[[1000,0.0001],[2000,0.0002],[3000,-0.0003],[4000,0.0001]];const F=w.btStudio.fundCostPit;const L=F(H,'LONG',1000,3000),S_=F(H,'SHORT',1000,3000),N=F(H,'LONG',5000,6000);ok('fundCostPit: settlements in (t0,t1], LONG pays / SHORT receives, none outside',L.n===2&&Math.abs(L.frac-(-0.0001))<1e-12&&Math.abs(S_.frac-0.0001)<1e-12&&N.n===0&&!!$('btFundPit'));}
   {const D=w.LWChart.repaintDiff;const a=D(new Set(['up|x|','dn|y|']),new Set(['up|x|']));const b=D(new Set(['up|x|']),new Set(['up|x|']));const c=D(null,new Set(['up|x|']));ok('repaintDiff: vanished forming-bar markers are counted, kept ones are not',a.seen===2&&a.repainted===1&&b.repainted===0&&c.seen===0&&typeof w.LWChart.repaintStats==='function');}
   ok('new-listings card + renderListings exposed',!!$('newListCard')&&typeof w.cloud.renderListings==='function');
   {const m=w.LEARN_MODULES.find(x=>x.id==='m12');ok('academy m12 Wyckoff: 3 lessons, each with quiz answers in range',!!m&&m.lessons.length===3&&m.lessons.every(l=>l.ex.filter(e=>e.type==='quiz').every(e=>e.a>=0&&e.a<e.opts.length)));}
   {const D=w.journal2.deflate;const w1=Array.from({length:30},(_,i)=>1.5+(i%5)*0.1),w0=Array.from({length:30},(_,i)=>-0.5+(i%5)*0.1);const strong=D(w1,w0,12);const tiny=D([1,2,1.5],[0.9,1.1,1.0],12);const noise=D(Array.from({length:30},(_,i)=>(i%3)-1),Array.from({length:30},(_,i)=>((i+1)%3)-1),12);
    ok('evidence deflator: huge separated lift survives p×K; n<20 never survives; noise lift does not',strong.survives&&strong.pAdj<0.05&&!tiny.survives&&!noise.survives&&noise.pAdj>=0.05,{strong,tiny,noise});}
   ok('flow card + renderFlow exposed',!!$('flowLiveCard')&&typeof w.cloud.renderFlow==='function');
   {const p=w.lens.packet('TEST','4H',(()=>{const K=[];let px=100;for(let i=0;i<400;i++){K.push({t:1700000000000+i*144e5,o:px,h:px+1,l:px-1,c:px+(i%3?0.3:-0.2),v:1});px=K[i].c;}return K;})(),null,'1D',{flow:{delta_1h:5}});ok('packet carries order_flow_live when context has flow',p&&p.order_flow_live&&p.order_flow_live.delta_1h===5);}
   ok('DCA/cloud/COT/IR DOM present',!!$('cotBox')&&!!$('dcaCard')&&!!$('irBox')&&typeof w.cloud.renderIr==='function');
  }
  /* v160.4 PineTS: run the vendored browser bundle in Node against synthetic candles, convert with the app's fromPine() */
  try{require('vm').runInThisContext(fs.readFileSync(path.join(__dirname,'..','assets','pinets.min.browser.js'),'utf8').replace(/\/\/# sourceMappingURL.*$/,''));const PT=globalThis.PineTSLib;const c=[];let px=100;for(let i=0;i<200;i++){const cl=px+Math.sin(i/9)*3+(i%7?0.4:-0.9);c.push({open:px,high:Math.max(px,cl)+1,low:Math.min(px,cl)-1,close:cl,volume:1,openTime:1700000000000+i*36e5});px=cl;}
    const r=await new PT.PineTS(c).run(`//@version=5
indicator("t", overlay=false)
f = ta.ema(close, 9)
plot(f, "f", color.blue)
plot(ta.rsi(close, 14), "rsi")
plotshape(ta.crossover(close, f), "up", style=shape.triangleup, location=location.belowbar)`);
    const o=w.indEditor.fromPine(r);ok('PineTS runs in-sandbox bundle + fromPine → series/markers/sub-pane',Object.keys(o.series).length===2&&o.series.f.length===200&&typeof o.series.f[199]==='number'&&o.pane==='sub'&&o.markers.length>0&&o.markers.every(m=>m.side==='up'&&m.t>0)&&o.colors.f);
    ok('indEditor exposes runPine/fromPine; user indicators accept lang=pine',typeof w.indEditor.runPine==='function'&&(()=>{const id=w.indEditor.add({name:'p',lang:'pine',code:'//@version=5\nindicator("x")\nplot(close)'});const L=JSON.parse(w.localStorage.getItem('fc_user_ind'));const okk=L[L.length-1].lang==='pine'&&!!w.LWChart.IND[id]&&/🌲/.test(w.LWChart.IND[id].label);w.localStorage.removeItem('fc_user_ind');w.indEditor.register();return okk;})());
  }catch(e){ok('PineTS bundle runs',false,String(e&&e.message||e));}
  console.log('\nv160.6: AI provider routing + deep history');
  try{const originalFetch=w.fetch;let calls=[];const providerBody={system_instruction:{parts:[{text:'system'}]},contents:[{role:'user',parts:[{text:'ping'}]}],generationConfig:{temperature:0.2,responseMimeType:'application/json'}};
    w.localStorage.setItem('fc_gemini_provider','openrouter');w.localStorage.setItem('fc_gemini_base','https://openrouter.ai/api');w.localStorage.setItem('fc_gemini_protocol','openai');w.localStorage.setItem('fc_gemini_models',JSON.stringify({openrouter:'openai/gpt-4.1-mini'}));
    w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({choices:[{message:{content:'adapter ok'}}],usage:{prompt_tokens:2,completion_tokens:3}})};};const oi=await w.geminiCall('openai/gpt-4.1-mini','secret',providerBody);
    ok('Gemini OpenRouter routes/auths Chat Completions and normalizes response',calls[0][0]==='https://openrouter.ai/api/v1/chat/completions'&&calls[0][1].headers.Authorization==='Bearer secret'&&oi.candidates[0].content.parts[0].text==='adapter ok');
    calls=[];w.localStorage.setItem('fc_gemini_provider','anthropic');w.localStorage.setItem('fc_gemini_base','https://api.anthropic.com');w.localStorage.setItem('fc_gemini_protocol','anthropic');w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({content:[{type:'text',text:'claude ok'}]})};};const an=await w.geminiCall('claude-sonnet-4-20250514','anthropic-secret',providerBody);
    ok('Gemini Anthropic routes to Messages with x-api-key and normalizes response',calls[0][0]==='https://api.anthropic.com/v1/messages'&&calls[0][1].headers['x-api-key']==='anthropic-secret'&&!calls[0][1].headers.Authorization&&an.candidates[0].content.parts[0].text==='claude ok');
    calls=[];w.localStorage.setItem('fc_gemini_provider','gemini');w.localStorage.setItem('fc_gemini_base','https://generativelanguage.googleapis.com');w.localStorage.setItem('fc_gemini_protocol','gemini');w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'native ok'}]}}]})};};const gn=await w.geminiCall('gemini-3.6-flash','gkey',providerBody);
    ok('native Gemini request and x-goog-api-key are preserved',calls[0][0].startsWith('https://generativelanguage.googleapis.com/v1beta/models/')&&calls[0][1].headers['x-goog-api-key']==='gkey'&&gn.candidates[0].content.parts[0].text==='native ok');
    w.localStorage.removeItem('fc_gemini_provider');w.localStorage.removeItem('fc_gemini_protocol');w.localStorage.setItem('fc_gemini_base','https://openrouter.ai/api');const legacyProvider=w.gemProvider(),legacyProtocol=w.gemProtocol();w.localStorage.setItem('fc_gemini_provider','gemini');w.localStorage.setItem('fc_gemini_protocol','gemini');w.localStorage.setItem('fc_gemini_base','https://generativelanguage.googleapis.com');ok('legacy Gemini host is migrated by provider detection (not assumed native)',legacyProvider==='openrouter'&&legacyProtocol==='openai');
    const gh=$('geminiHostPick');gh.value='groq';gh.dispatchEvent(new w.Event('change',{bubbles:true}));$('apiKey').value='groq-key';$('saveKey').click();
    ok('Gemini host preset saves provider, base, protocol and model',w.localStorage.getItem('fc_gemini_provider')==='groq'&&w.localStorage.getItem('fc_gemini_base')==='https://api.groq.com/openai'&&w.localStorage.getItem('fc_gemini_protocol')==='openai'&&JSON.parse(w.localStorage.getItem('fc_gemini_models')).groq==='llama-3.3-70b-versatile');
    calls=[];w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({choices:[{message:{content:'groq ok'}}]})};};const gr=await w.geminiCall(w.getModel(),'groq-key',{contents:[{role:'user',parts:[{text:'ping'}]}]});
    ok('saved Gemini-compatible provider actually routes with its selected model',calls[0][0]==='https://api.groq.com/openai/v1/chat/completions'&&JSON.parse(calls[0][1].body).model==='llama-3.3-70b-versatile'&&gr.candidates[0].content.parts[0].text==='groq ok');
    const oh=$('openaiHostPick');oh.value='groq';oh.dispatchEvent(new w.Event('change',{bubbles:true}));$('openaiKey').value='groq-key';$('saveOpenai').click();
    ok('OpenAI-compatible host preset saves provider/base/model and builds endpoint',w.localStorage.getItem('fc_openai_provider')==='groq'&&w.localStorage.getItem('fc_openai_base')==='https://api.groq.com/openai'&&w.localStorage.getItem('fc_openai_model')==='llama-3.3-70b-versatile'&&w.oaiChatUrl()==='https://api.groq.com/openai/v1/chat/completions');
    calls=[];w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({choices:[{message:{content:'ok'}}]})};};await $('testOpenai').onclick();ok('OpenAI settings connection test uses the selected host/auth',calls[0][0]==='https://api.groq.com/openai/v1/chat/completions'&&calls[0][1].headers.Authorization==='Bearer groq-key');
    calls=[];w.fetch=async(url,opt={})=>{calls.push([String(url),opt]);return {ok:true,status:200,json:async()=>({data:[{id:'llama-3.3-70b-versatile'}]})};};await $('loadOpenaiModels').onclick();ok('OpenAI model discovery uses selected host /models endpoint',calls[0][0]==='https://api.groq.com/openai/v1/models'&&calls[0][1].headers.Authorization==='Bearer groq-key'&&$('openaiModel').value==='llama-3.3-70b-versatile');
    const th=$('tutHostPick');th.value='custom';th.dispatchEvent(new w.Event('change',{bubbles:true}));$('tutBase').value='https://relay.example/v1';$('tutKey').value='tutor-key';$('saveTut').click();
    ok('Tutor host dropdown supports saved Custom endpoint',w.localStorage.getItem('fc_tut_prov')==='custom'&&w.localStorage.getItem('fc_tut_base')==='https://relay.example/v1');
    const end=Date.now()-86400000,tfm=3600000,ours=[{t:end-2*tfm,o:10,h:12,l:9,c:11,v:4},{t:end-tfm,o:20,h:22,l:19,c:21,v:5}];w.localStorage.setItem('fc_proxy','https://relay.test');$('exchange').value='ourbit';calls=[];
    w.fetch=async(url,opt={})=>{url=String(url);calls.push([url,opt]);if(url.startsWith('https://relay.test/?u=')){const target=decodeURIComponent(new URL(url).searchParams.get('u'));if(target.includes('/api/v1/contract/kline/'))return {ok:true,status:200,json:async()=>({code:0,data:{time:ours.map(x=>x.t/1000),open:ours.map(x=>x.o),high:ours.map(x=>x.h),low:ours.map(x=>x.l),close:ours.map(x=>x.c),vol:ours.map(x=>x.v)}})};}
      if(url.startsWith('https://www.okx.com/api/v5/market/history-candles')){const after=+new URL(url).searchParams.get('after'),data=Math.abs(after-(end-1))<5?[[String(end-tfm),'20','30','10','999','100'],[String(end-3*tfm),'5','8','4','7','6']]:[];return {ok:true,status:200,json:async()=>({data})};}return {ok:false,status:404,json:async()=>({})};};
    const older=await w.klinesBefore('BTCUSDT','1H',end,600),okxReq=calls.find(x=>x[0].startsWith('https://www.okx.com/api/v5/market/history-candles')),anchor=okxReq&&+new URL(okxReq[0]).searchParams.get('after');
    ok('older OKX history request is anchored before chart cursor',!!okxReq&&Math.abs(anchor-(end-1))<5);ok('Ourbit wins timestamp overlap; OKX fills older gap',older.length===3&&older.find(x=>x.t===end-tfm).c===21&&older.some(x=>x.t===end-3*tfm)&&w.dataSrc==='ourbit+okx');w.fetch=originalFetch;
  }catch(e){ok('AI provider + historical-candle integration checks',false,e&&e.stack||e);}
  console.log('\n1m / 5m chart + backtest timeframe regression checks');
  try{
    ok('main chart selector and LWC mount expose 1m',Array.from($('tvInt').options).some(o=>o.value==='1')&&w.tfName['1']==='1m'&&String(w.loadLw).includes("periods:['1m','5m'"));
    ok('fullscreen chart selector also exposes 1m',Array.from($('fsdInt').options).some(o=>o.value==='1'));
    w.btStudio.render();const btTfs=Array.from($('btTf').options).map(o=>o.value);
    ok('backtest selector exposes both 1m and 5m',btTfs.includes('1m')&&btTfs.includes('5m'),btTfs.join(','));
    w.__rp.renderToolbar();const rpTfs=w.__rp.periods,rpStrats=Array.from($('rpStrat').options).map(o=>o.value),btIds=Object.keys(w.btStudio.STR).map(id=>'bt:'+id);
    ok('Replay chart timeframe menu exposes 1m and 5m',rpTfs.includes('1m')&&rpTfs.includes('5m'),rpTfs.join(','));
    ok('Replay strategy menu includes every Backtest strategy',btIds.every(id=>rpStrats.includes(id)),{missing:btIds.filter(id=>!rpStrats.includes(id)),count:btIds.length});
    const fund1=w.btStudio.fundingPerBar('1m',1),fund5=w.btStudio.fundingPerBar('5m',1);
    ok('flat funding is prorated correctly for 1m / 5m bars',Math.abs(fund1-(0.01/60/8))<1e-12&&Math.abs(fund5-(0.01*5/60/8))<1e-12,{fund1,fund5});
    const btBars=synth([[100,118,60],[118,88,60],[88,125,60],[125,96,60],[96,132,60]],0.25),btSavedK=w.btStudio.K,btSavedTf=w.btStudio.TF,emaParams=w.btStudio.paramsOf('EMAX'),btSignals=w.btStudio.signalSeries(btBars,'BTCUSDT','1m','EMAX',emaParams),btReplay=w.btStudio.runOnData(btBars,'BTCUSDT','1m','EMAX',emaParams,{side:'BOTH',slMode:'atr',slAtr:1.5,swN:10,tp:2,mgmt:'none',t1:0,trail:0,maxBars:20,flip:0,fee:0,slip:0,fund:0.01,fundPit:false,risk:1,timeStop:0,volStop:0,nextOpen:0});
    ok('Replay reuses Backtest signals and run without replacing the Backtest data',btSignals.length===btBars.length&&btSignals.every(s=>s==null||s==='LONG'||s==='SHORT')&&Array.isArray(btReplay.trades)&&btReplay.stats.n===btReplay.trades.length&&w.btStudio.K===btSavedK&&w.btStudio.TF===btSavedTf,{signals:btSignals.length,trades:btReplay.stats.n});
    const priorFetch=w.fetch,requests=[],ts=1700000000000;
    const row=[String(ts),'100','101','99','100.5','7'];
    w.localStorage.setItem('fc_proxy','https://relay.test');
    w.fetch=async raw=>{
      const rawUrl=String(raw),target=rawUrl.startsWith('https://relay.test/')?new URL(rawUrl).searchParams.get('u'):rawUrl;
      requests.push({raw:rawUrl,target});
      const reply=j=>({ok:true,status:200,json:async()=>j});
      if(target.includes('fapi.binance.com/fapi/v1/klines'))return reply([[ts,'100','101','99','100.5','7',0,0,0,3]]);
      if(target.includes('api.bybit.com/v5/market/kline'))return reply({result:{list:[row]}});
      if(target.includes('api.bitget.com/api/v2/mix/market/history-candles'))return reply({data:[row]});
      if(target.includes('api.bitget.com/api/v2/mix/market/candles'))return reply({data:[row]});
      if(target.includes('api.gateio.ws/api/v4/futures/usdt/candlesticks'))return reply([{t:Math.floor(ts/1000),o:'100',h:'101',l:'99',c:'100.5',v:'7'}]);
      if(target.includes('futures.ourbit.com/api/v1/contract/kline/'))return reply({code:0,data:{time:[Math.floor(ts/1000)],open:['100'],high:['101'],low:['99'],close:['100.5'],vol:['7']}});
      if(target.includes('www.okx.com/api/v5/market/history-candles'))return reply({data:[row]});
      if(target.includes('www.okx.com/api/v5/market/candles'))return reply({data:[row]});
      return {ok:false,status:404,json:async()=>({})};
    };
    const providers=[
      {name:'OKX',ex:w.EX.okx,sym:'BTC-USDT-SWAP',param:'bar',encode:tf=>tf},
      {name:'Binance',ex:w.EX.binance,sym:'BTCUSDT',param:'interval',encode:tf=>tf},
      {name:'Bybit',ex:w.EX.bybit,sym:'BTCUSDT',param:'interval',encode:tf=>tf==='1m'?'1':'5'},
      {name:'Bitget',ex:w.EX.bitget,sym:'BTCUSDT',param:'granularity',encode:tf=>tf},
      {name:'Gate',ex:w.EX.gate,sym:'BTCUSDT',param:'interval',encode:tf=>tf},
      {name:'Ourbit',ex:w.EX.ourbit,sym:'BTC_USDT',param:'interval',encode:tf=>tf==='1m'?'Min1':'Min5'}
    ];
    for(const tf of ['1m','5m'])for(const provider of providers){
      requests.length=0;let bars=[],err='';try{bars=await provider.ex.klines(provider.sym,tf,1);}catch(e){err=e.message;}
      const req=requests[0],u=req&&new URL(req.target),actual=u&&u.searchParams.get(provider.param);
      ok(`${provider.name} REST ${tf} mapping`,bars.length===1&&actual===provider.encode(tf),{actual,expected:provider.encode(tf),err});
    }
    $('exchange').value='ourbit';requests.length=0;const older=await w.klinesBefore('BTCUSDT','1m',Date.now(),1);
    const historyReq=requests.find(x=>x.target.includes('futures.ourbit.com/api/v1/contract/kline/'));
    ok('1m chart history paging uses the matching Ourbit interval',older.length===1&&!!historyReq&&new URL(historyReq.target).searchParams.get('interval')==='Min1');

    const jsonReply=j=>({ok:true,status:200,json:async()=>j});
    const bybitReqs=[],bybitStep=60000,bybitBase=Math.floor(1700000000000/bybitStep)*bybitStep;
    w.fetch=async raw=>{const u=new URL(String(raw));bybitReqs.push(u);const count=+u.searchParams.get('limit'),end=u.searchParams.get('end'),newest=end==null?1500:Math.floor((+end-bybitBase)/bybitStep),oldest=Math.max(0,newest-count+1),list=[];for(let i=newest;i>=oldest;i--)list.push([String(bybitBase+i*bybitStep),'100','101','99','100.5','7']);return jsonReply({retCode:0,result:{list}});};
    const bybitDeep=await w.EX.bybit.klines('BTCUSDT','1m',1501);
    ok('Bybit history respects the 1,000-row cap and pages backward',bybitDeep.length===1501&&bybitReqs.length===2&&bybitReqs.every(u=>+u.searchParams.get('limit')<=1000)&&+bybitReqs[1].searchParams.get('end')===bybitBase+501*bybitStep-1&&bybitDeep[0].t===bybitBase&&bybitDeep.at(-1).t===bybitBase+1500*bybitStep,{bars:bybitDeep.length,requests:bybitReqs.map(u=>Object.fromEntries(u.searchParams)),first:bybitDeep[0]?.t,last:bybitDeep.at(-1)?.t,err:w.lastKErr});

    const gateReqs=[],gateStep=60,gateBase=Math.floor(1700000000/gateStep)*gateStep;
    w.fetch=async raw=>{const u=new URL(String(raw));gateReqs.push(u);let lo,hi;if(u.searchParams.has('limit')){hi=4999;lo=Math.max(0,hi-(+u.searchParams.get('limit'))+1);}else{lo=Math.max(0,Math.ceil((+u.searchParams.get('from')-gateBase)/gateStep));hi=Math.min(4999,Math.floor((+u.searchParams.get('to')-gateBase)/gateStep));}const data=[];for(let i=lo;i<=hi;i++)data.push({t:gateBase+i*gateStep,o:'100',h:'101',l:'99',c:'100.5',v:'7'});return jsonReply(data);};
    const gateDeep=await w.EX.gate.klines('BTCUSDT','1m',5000);
    ok('Gate 1m history pages beyond the 2,000-row API cap',gateDeep.length===5000&&gateReqs.length===3&&+gateReqs[0].searchParams.get('limit')===2000&&gateReqs.slice(1).every(u=>!u.searchParams.has('limit')&&u.searchParams.has('from')&&u.searchParams.has('to'))&&gateDeep[0].t===gateBase*1000&&gateDeep.at(-1).t===(gateBase+4999*gateStep)*1000,{bars:gateDeep.length,requests:gateReqs.map(u=>Object.fromEntries(u.searchParams)),first:gateDeep[0]?.t,last:gateDeep.at(-1)?.t});

    const bitgetReqs=[],bitgetStep=300000,bitgetBase=Math.floor(1700000000000/bitgetStep)*bitgetStep;
    w.fetch=async raw=>{const u=new URL(String(raw));bitgetReqs.push(u);let lo,hi;if(u.pathname.endsWith('/history-candles')){const endIndex=Math.floor((+u.searchParams.get('endTime')-bitgetBase)/bitgetStep);hi=Math.min(4999,endIndex-1);lo=Math.max(0,hi-199);}else{hi=4999;lo=Math.max(0,hi-(+u.searchParams.get('limit'))+1);}const data=[];for(let i=lo;i<=hi;i++)data.push([String(bitgetBase+i*bitgetStep),'100','101','99','100.5','7']);return jsonReply({code:'00000',data});};
    const bitgetDeep=await w.EX.bitget.klines('BTCUSDT','5m',5000),bitgetHistory=bitgetReqs.filter(u=>u.pathname.endsWith('/history-candles'));
    ok('Bitget 5m history paginates 200-row pages through the 5,000-bar request',bitgetDeep.length===5000&&bitgetReqs.length===21&&+bitgetReqs[0].searchParams.get('limit')===1000&&bitgetHistory.length===20&&bitgetHistory.every(u=>+u.searchParams.get('limit')===200)&&bitgetDeep[0].t===bitgetBase&&bitgetDeep.at(-1).t===bitgetBase+4999*bitgetStep,{bars:bitgetDeep.length,requests:bitgetReqs.length,history:bitgetHistory.length,first:bitgetDeep[0]?.t,last:bitgetDeep.at(-1)?.t,historyLimits:bitgetHistory.map(u=>u.searchParams.get('limit'))});

    $('exchange').value='gate';const gateHistory=[];w.fetch=async raw=>{const u=new URL(String(raw));gateHistory.push(u);return jsonReply([{t:+u.searchParams.get('to'),o:'100',h:'101',l:'99',c:'100.5',v:'7'}]);};
    let gateOlderOk=true;for(const tf of ['1m','5m']){const bars=await w.klinesBefore('BTCUSDT',tf,Date.now(),1),req=gateHistory[gateHistory.length-1];gateOlderOk=gateOlderOk&&bars.length===1&&req.searchParams.get('interval')===tf&&req.searchParams.get('contract')==='BTC_USDT'&&req.searchParams.has('from')&&req.searchParams.has('to')&&!req.searchParams.has('limit');}
    ok('Gate chart history uses bounded from/to pages for 1m and 5m',gateOlderOk,gateHistory.map(u=>Object.fromEntries(u.searchParams)));
    w.fetch=priorFetch;
  }catch(e){ok('1m / 5m timeframe regression checks',false,e&&e.stack||e);}
  ok('no runtime errors',errs.filter(e=>!/createObjectURL/.test(e)).length===0,errs.join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);},900);
