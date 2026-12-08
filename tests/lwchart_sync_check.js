/* Runtime integration check for Chart ↔ Replay indicator parity. Uses a tiny Lightweight Charts mock so no browser binary/network is needed. */
const {JSDOM}=require('jsdom');
const fs=require('fs');
const path=require('path');
const dom=new JSDOM('<!doctype html><body><div id="chart" style="width:800px;height:400px"></div><div id="replay" style="width:800px;height:400px"></div></body>',{url:'https://sync.test/',runScripts:'outside-only',pretendToBeVisual:true});
const w=dom.window;
let pass=0,fail=0;
const ok=(name,condition)=>{if(condition){pass++;console.log('  ✓',name);}else{fail++;console.log('  ✗',name);}};
const ctx=new Proxy({}, {get:(o,k)=>k==='measureText'?(s=>({width:String(s).length*6})):k==='canvas'?null:(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
w.HTMLCanvasElement.prototype.getContext=()=>ctx;
class Series{setData(v){this.data=v;}update(){}applyOptions(){}priceToCoordinate(v){return 200-v;}createPriceLine(){return {};}removePriceLine(){}setMarkers(){}}
w.LightweightCharts={createChart:()=>{let range={from:0,to:999};const ts={getVisibleLogicalRange:()=>range,setVisibleLogicalRange:r=>{range=r;},logicalToCoordinate:i=>i*5,coordinateToLogical:x=>x/5,timeToCoordinate:t=>t/1e9,coordinateToTime:x=>x*1e9,subscribeVisibleLogicalRangeChange(){},applyOptions(){},scrollToPosition(){},scrollToRealTime(){},options:()=>({rightOffset:6,barSpacing:7}),height:()=>320};return {addCandlestickSeries:()=>new Series(),addHistogramSeries:()=>new Series(),addLineSeries:()=>new Series(),addAreaSeries:()=>new Series(),priceScale:()=>({applyOptions(){},width:()=>64}),timeScale:()=>ts,resize(){},remove(){},removeSeries(){},subscribeCrosshairMove(){},applyOptions(){},takeScreenshot(){return {};}};}};
w.requestAnimationFrame=f=>setTimeout(f,0);w.confirm=()=>true;
try{
 w.eval(fs.readFileSync(path.join(__dirname,'..','src','lwchart.js'),'utf8'));
 const bars=[];let c=100;for(let i=0;i<260;i++){const o=c;c*=1+Math.sin(i/8)*.001;bars.push({t:Date.UTC(2025,0,1)+i*3600000,o,h:Math.max(o,c)*1.005,l:Math.min(o,c)*.995,c,v:10+i%7});}
 const opts={sym:'TESTUSDT',tf:'1H',bars,periods:[],mainIndicators:['EMA'],subIndicators:['VOL']};
 const chart=w.LWChart.mount({...opts,el:'chart'}),replay=w.LWChart.mount({...opts,el:'replay'});
 chart.toggleExtra('VRVP');chart.toggleExtra('RSI');chart.toggleExtra('LONGSHORT');
 ok('Visible Range VP, RSI, and Long/Short MTF enable in Replay when enabled on Chart',replay.indOn.includes('VRVP')&&replay.indOn.includes('RSI')&&replay.indOn.includes('LONGSHORT'));
 chart.setIndCfg('RSI',{params:{len:21}});
 ok('indicator parameters are shared',replay.params('RSI').len===21);
 chart.setAllHidden(true);
 ok('global hide/show state is shared',chart.indHidden&&replay.indHidden);
 ok('profile toolbar state follows the shared indicator selection',chart._vrvp&&replay._vrvp&&replay._vrvpBtn.classList.contains('lw-on'));
 chart.destroy();replay.destroy();
}catch(e){fail++;console.error('  ✗ integration check threw:',e&&e.stack||e);}
finally{dom.window.close();}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
