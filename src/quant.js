/* ==== quant.js (v129): statistics toolkit — own implementations of textbook formulas (MIT 18.S096 lecture topics).
   GARCH(1,1) Gaussian MLE (Nelder-Mead), GARCH volatility forecast + stop distance, Benjamini-Hochberg FDR,
   cluster-robust t-statistic, Kelly (binary + continuous) with fractional cap, planted-edge self-test.
   Pure functions; no DOM. Exposed as window.quant (browser) and module.exports (node). ==== */
(function(){
const mean=a=>a.reduce((s,v)=>s+v,0)/(a.length||1);
const variance=a=>{const m=mean(a);return a.reduce((s,v)=>s+(v-m)*(v-m),0)/Math.max(1,a.length-1);};
/* ---------- Nelder-Mead (derivative-free minimiser) ---------- */
function nelderMead(f,x0,{step=0.5,tol=1e-10,maxIter=2000}={}){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const x=x0.slice();x[i]+=step;S.push(x);}
  let F=S.map(f);for(let it=0;it<maxIter;it++){const idx=F.map((v,i)=>i).sort((a,b)=>F[a]-F[b]);S=idx.map(i=>S[i]);F=idx.map(i=>F[i]);
    if(Math.abs(F[n]-F[0])<tol&&it>20)break;const cen=new Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)cen[j]+=S[i][j]/n;
    const refl=cen.map((c,j)=>c+(c-S[n][j]));const fr=f(refl);
    if(fr<F[0]){const exp=cen.map((c,j)=>c+2*(c-S[n][j]));const fe=f(exp);if(fe<fr){S[n]=exp;F[n]=fe;}else{S[n]=refl;F[n]=fr;}continue;}
    if(fr<F[n-1]){S[n]=refl;F[n]=fr;continue;}
    const con=cen.map((c,j)=>c+0.5*(S[n][j]-c));const fc=f(con);if(fc<F[n]){S[n]=con;F[n]=fc;continue;}
    for(let i=1;i<=n;i++){S[i]=S[i].map((v,j)=>S[0][j]+0.5*(v-S[0][j]));F[i]=f(S[i]);}}
  return {x:S[0],f:F[0]};}
/* ---------- GARCH(1,1): sigma²_t = omega + alpha·r²_{t-1} + beta·sigma²_{t-1} ---------- */
function garchFilter(x,omega,alpha,beta,s2init){const vs=new Array(x.length);let v=s2init;for(let i=0;i<x.length;i++){vs[i]=v;v=omega+alpha*x[i]*x[i]+beta*v;}return vs;}
function garch11(r){r=r.filter(v=>isFinite(v));if(r.length<60)return null;const m=mean(r);const x=r.map(v=>v-m);const s2=variance(x)||1e-12;
  const unpack=p=>{const a=1/(1+Math.exp(-p[0]));const w=1/(1+Math.exp(-p[1]));const persist=0.999*a;const alpha=persist*w;const beta=persist-alpha;const lr=s2*Math.exp(Math.max(-5,Math.min(5,p[2])));return [lr*(1-persist),alpha,beta];};
  const nll=p=>{const [o,a,b]=unpack(p);const vs=garchFilter(x,o,a,b,s2);let t=0;for(let i=0;i<x.length;i++){const v=vs[i];if(!(v>0))return 1e100;t+=Math.log(v)+x[i]*x[i]/v;}return 0.5*t;};
  let best=null;for(const st of [[2.5,-2,0],[3.5,-2.5,0.3],[1.5,-1,-0.3]]){let r1=nelderMead(nll,st,{step:0.5});r1=nelderMead(nll,r1.x,{step:0.1});if(!best||r1.f<best.f)best=r1;}
  const [omega,alpha,beta]=unpack(best.x);const vs=garchFilter(x,omega,alpha,beta,s2);const last=x[x.length-1];const next=omega+alpha*last*last+beta*vs[vs.length-1];const persist=alpha+beta;
  return {omega,alpha,beta,persist,longRunVar:persist<1?omega/(1-persist):s2,nextVar:next,sigmaNext:Math.sqrt(next),sigmaLR:Math.sqrt(persist<1?omega/(1-persist):s2),nll:best.f,n:x.length,vars:vs,mean:m};}
/* multi-step forecast: E[sigma²_{t+h}] = LR + persist^(h-1)·(sigma²_{t+1} − LR); returns sqrt of the h-step cumulative variance */
function garchForecast(g,h=1){if(!g)return null;const LR=g.longRunVar;let tot=0,v=g.nextVar;for(let i=0;i<h;i++){tot+=v;v=LR+g.persist*(v-LR);}return {sigmaH:Math.sqrt(tot),sigma1:Math.sqrt(g.nextVar),horizon:h};}
/* rolling per-bar GARCH sigma (in return units) — refit every `refit` bars on a trailing window to stay O(n) in practice */
function garchSigmaSeries(closes,{window=500,refit=50,minBars=120}={}){const n=closes.length;const out=new Array(n).fill(null);const lr=[0];for(let i=1;i<n;i++)lr.push(Math.log(closes[i]/closes[i-1]));
  let g=null,lastFit=-1e9,v=null;for(let i=minBars;i<n;i++){if(i-lastFit>=refit){const seg=lr.slice(Math.max(1,i-window+1),i+1);g=garch11(seg);lastFit=i;if(g){v=g.nextVar;}}
    if(!g){continue;}if(i!==lastFit){const x=lr[i]-g.mean;v=g.omega+g.alpha*x*x+g.beta*v;}out[i]=Math.sqrt(Math.max(v,1e-16));}
  return out;}
/* stop distance (price units) = k · sigma_h · price, where sigma_h is the h-bar GARCH vol in return units */
function garchStop(price,sigma1,{k=1.5,horizon=1,persist=0.95,longRunVar=null}={}){if(sigma1==null)return null;let tot=0,v=sigma1*sigma1;const LR=longRunVar==null?v:longRunVar;for(let i=0;i<horizon;i++){tot+=v;v=LR+persist*(v-LR);}return k*Math.sqrt(tot)*price;}
/* ---------- statistics ---------- */
function tStat(a){const n=a.length;if(n<3)return {t:0,n,mean:0,se:0};const m=mean(a);const se=Math.sqrt(variance(a)/n)||1e-12;return {t:m/se,n,mean:m,se};}
/* cluster-robust mean t: observations with the same cluster key move together (e.g. same week) */
function clusteredT(vals,keys){const n=vals.length;if(n<3)return {t:0,n,clusters:0,mean:0};const m=mean(vals);const by={};for(let i=0;i<n;i++){const k=keys[i];by[k]=(by[k]||0)+(vals[i]-m);}const G=Object.keys(by).length;if(G<2)return {t:0,n,clusters:G,mean:m};
  let s=0;for(const k in by)s+=by[k]*by[k];const se=Math.sqrt(s*(G/(G-1)))/n;return {t:se?m/se:0,n,clusters:G,mean:m,se};}
/* two-sided normal p-value from t (fine for n≳30) */
function pFromT(t){const z=Math.abs(t);const p=0.5*erfc(z/Math.SQRT2);return Math.min(1,2*p);}
function erfc(x){const z=Math.abs(x);const t=1/(1+0.5*z);const r=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));return x>=0?r:2-r;}
/* Benjamini-Hochberg: indices whose p-values pass FDR q */
function bhSelect(pvals,q=0.1){const idx=pvals.map((p,i)=>[p,i]).sort((a,b)=>a[0]-b[0]);const m=pvals.length;let k=-1;for(let r=0;r<m;r++){if(idx[r][0]<=(r+1)/m*q)k=r;}const keep=new Set();for(let r=0;r<=k;r++)keep.add(idx[r][1]);return {keep:[...keep].sort((a,b)=>a-b),threshold:k>=0?(k+1)/m*q:0,tested:m};}
/* BH over an array of variant results [{id, rs:[...R], keys:[cluster keys]}] → adds t, p, approved */
function fdrVariants(variants,{q=0.1,minN=20}={}){const rows=variants.map(v=>{const n=(v.rs||[]).length;const ct=v.keys?clusteredT(v.rs,v.keys):tStat(v.rs||[]);const p=n>=minN?pFromT(ct.t):1;return {id:v.id,n,mean:ct.mean,t:ct.t,p,clusters:ct.clusters||n};});
  const bh=bhSelect(rows.map(r=>r.p),q);rows.forEach((r,i)=>{r.approved=bh.keep.includes(i)&&r.mean>0;});return {rows,q,threshold:bh.threshold,approved:rows.filter(r=>r.approved).map(r=>r.id)};}
/* ---------- Kelly ---------- */
const kellyBinary=(p,b)=>b<=0?0:p-(1-p)/b;                       /* win prob p, payoff b per 1 risked */
const kellyCont=(mu,sd)=>sd>0?mu/(sd*sd):0;                      /* continuous approx f* = μ/σ² (per-trade R units) */
function kellyFromTrades(rs,{fraction=0.5,cap=0.25}={}){const n=rs.length;if(n<10)return {n,fStar:0,fUse:0,note:'n<10'};const w=rs.filter(r=>r>0),l=rs.filter(r=>r<=0);const p=w.length/n;const aw=w.length?mean(w):0,al=l.length?Math.abs(mean(l)):1;const b=al?aw/al:0;const fb=kellyBinary(p,b);const fc=kellyCont(mean(rs),Math.sqrt(variance(rs)));const fStar=Math.max(0,Math.min(fb,fc));
  return {n,p,b,fBinary:fb,fCont:fc,fStar,fUse:Math.min(cap,fStar*fraction),fraction,cap};}
/* ---------- planted-edge self-test: the stats engine must approve a real edge and reject noise ---------- */
function plantedEdgeTest({n=400,edge=0.25,seed=7}={}){let s=seed;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const gauss=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
  const keys=Array.from({length:n},(_,i)=>Math.floor(i/5));const noise=Array.from({length:n},()=>gauss());const planted=noise.map(x=>x+edge);const fake=Array.from({length:8},(_,j)=>({id:'noise'+j,rs:Array.from({length:n},()=>gauss()),keys}));
  const res=fdrVariants([{id:'planted',rs:planted,keys},{id:'noise0',rs:noise,keys},...fake],{q:0.1});
  const ok=res.approved.includes('planted')&&res.approved.filter(x=>x!=='planted').length<=1;return {ok,approved:res.approved,rows:res.rows.map(r=>({id:r.id,t:+r.t.toFixed(2),p:+r.p.toFixed(4)}))};}
/* v159.3 #370 — OHLC volatility estimators (Sinclair, "Volatility Trading"): per-bar variance over a window of n bars, returned as σ per bar (not annualised).
   parkinson: range-based (ignores drift & gaps); garmanKlass: adds open/close; yangZhang: handles overnight gaps + drift (k=0.34/(1.34+(n+1)/(n-1))). Inputs: array of {o,h,l,c}. */
function volParkinson(k,n=20){const out=new Array(k.length).fill(null);for(let i=n-1;i<k.length;i++){let s=0;for(let j=i-n+1;j<=i;j++){const r=Math.log(k[j].h/k[j].l);s+=r*r;}out[i]=Math.sqrt(s/(4*Math.LN2*n));}return out;}
function volGarmanKlass(k,n=20){const out=new Array(k.length).fill(null);for(let i=n-1;i<k.length;i++){let s=0;for(let j=i-n+1;j<=i;j++){const hl=Math.log(k[j].h/k[j].l),co=Math.log(k[j].c/k[j].o);s+=0.5*hl*hl-(2*Math.LN2-1)*co*co;}out[i]=Math.sqrt(Math.max(0,s/n));}return out;}
function volYangZhang(k,n=20){const out=new Array(k.length).fill(null);if(k.length<n+1)return out;const kk=0.34/(1.34+(n+1)/(n-1));for(let i=n;i<k.length;i++){let so=0,sc=0,srs=0,mo=0,mc=0;const O=[],C=[];for(let j=i-n+1;j<=i;j++){const o=Math.log(k[j].o/k[j-1].c),c=Math.log(k[j].c/k[j].o);O.push(o);C.push(c);mo+=o;mc+=c;const u=Math.log(k[j].h/k[j].o),d=Math.log(k[j].l/k[j].o);srs+=u*(u-c)+d*(d-c);}mo/=n;mc/=n;O.forEach(o=>so+=(o-mo)*(o-mo));C.forEach(c=>sc+=(c-mc)*(c-mc));so/=(n-1);sc/=(n-1);srs/=n;out[i]=Math.sqrt(Math.max(0,so+kk*sc+(1-kk)*srs));}return out;}
const pctRank=(arr,i,look=100)=>{const h=arr.slice(Math.max(0,i-look),i+1).filter(x=>x!=null);if(!h.length||arr[i]==null)return null;return Math.round(100*h.filter(x=>x<=arr[i]).length/h.length);};

/* ==== v160 awesome-quant phase 1: backtest-significance helpers (PSR/DSR/MinTRL — Bailey & López de Prado; breakeven cost — TokIO; OOS decay — EdgeProof) ==== */
function normCdf(z){return 0.5*erfc(-z/Math.SQRT2);}
function normInv(p){/* Acklam */if(p<=0)return -8;if(p>=1)return 8;const a=[-3.969683028665376e+01,2.209460984245205e+02,-2.759285104469687e+02,1.383577518672690e+02,-3.066479806614716e+01,2.506628277459239e+00],b=[-5.447609879822406e+01,1.615858368580409e+02,-1.556989798598866e+02,6.680131188771972e+01,-1.328068155288572e+01],c=[-7.784894002430293e-03,-3.223964580411365e-01,-2.400758277161838e+00,-2.549732539343734e+00,4.374664141464968e+00,2.938163982698783e+00],d=[7.784695709041462e-03,3.224671290700398e-01,2.445134137142996e+00,3.754408661907416e+00];const pl=0.02425,ph=1-pl;let q,r;if(p<pl){q=Math.sqrt(-2*Math.log(p));return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}if(p<=ph){q=p-0.5;r=q*q;return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);}q=Math.sqrt(-2*Math.log(1-p));return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
function moments(rs){const n=rs.length;if(n<3)return null;const m=mean(rs);let v=0,s3=0,s4=0;rs.forEach(x=>{const d=x-m;v+=d*d;s3+=d*d*d;s4+=d*d*d*d;});v/=n;const sd=Math.sqrt(v)||1e-12;return {n,mean:m,sd,skew:s3/n/(sd**3),kurt:s4/n/(sd**4)};}
/* PSR: probability that the true per-trade Sharpe exceeds srRef, given skew/kurtosis of the trade R series */
function psr(rs,srRef=0){const M=moments(rs);if(!M)return null;const sr=M.mean/M.sd;const den=Math.sqrt(Math.max(1e-9,1-M.skew*sr+(M.kurt-1)/4*sr*sr));const z=(sr-srRef)*Math.sqrt(M.n-1)/den;return {sr,psr:normCdf(z),z,...M};}
/* expected max Sharpe among N independent trials with zero true edge (Euler–Mascheroni approximation); DSR = PSR against that benchmark */
function expectedMaxSR(nTrials,srVar){if(nTrials<=1)return 0;const g=0.5772156649;return Math.sqrt(srVar)*((1-g)*normInv(1-1/nTrials)+g*normInv(1-1/(nTrials*Math.E)));}
function dsr(rs,nTrials=1,srVar=null){const M=moments(rs);if(!M)return null;const sr=M.mean/M.sd;const v=srVar==null?1/Math.max(1,M.n):srVar;const ref=expectedMaxSR(nTrials,v);const r=psr(rs,ref);return {sr,srRef:ref,dsr:r.psr,nTrials,n:M.n};}
/* MinTRL: trades needed for PSR ≥ conf at this per-trade Sharpe */
function minTRL(rs,srRef=0,conf=0.95){const M=moments(rs);if(!M)return null;const sr=M.mean/M.sd;if(sr<=srRef)return {sr,need:Infinity,have:M.n};const z=normInv(conf);const need=1+(1-M.skew*sr+(M.kurt-1)/4*sr*sr)*Math.pow(z/(sr-srRef),2);return {sr,need:Math.ceil(need),have:M.n,enough:M.n>=need};}
/* breakeven extra cost: additional round-trip cost (% of entry) per trade that drives the net R to zero. tr items need rr, entry, R */
function breakevenCost(tr){if(!tr||!tr.length)return null;const avgR=mean(tr.map(x=>x.rr));const k=mean(tr.map(x=>x.R&&x.entry?x.entry/x.R:0));if(!k)return null;return {avgR,extraPct:avgR/k*100};}
/* OOS decay: ratio of second-half avg R to first-half avg R (1 = holds, <0.5 = decays, <0 = flips) */
function oosDecay(tr,halfIdx){const a=tr.filter(x=>x.i<halfIdx).map(x=>x.rr),b=tr.filter(x=>x.i>=halfIdx).map(x=>x.rr);if(a.length<5||b.length<5)return null;const ma=mean(a),mb=mean(b);return {isAvg:ma,oosAvg:mb,ratio:ma>0?mb/ma:null,isN:a.length,oosN:b.length};}
/* Harvey–Liu haircut Sharpe (Bonferroni): p-value of the per-trade SR t-stat multiplied by #trials, mapped back to a Sharpe */
function haircutSharpe(rs,nTrials=1){const M=moments(rs);if(!M)return null;const sr=M.mean/M.sd;const t=sr*Math.sqrt(M.n);const p=Math.min(1,2*(1-normCdf(Math.abs(t))));const pAdj=Math.min(1,p*Math.max(1,nTrials));const tAdj=pAdj>=1?0:normInv(1-pAdj/2);const srH=Math.sign(sr)*tAdj/Math.sqrt(M.n);return {sr,srHaircut:srH,haircutPct:sr?Math.max(0,Math.min(100,100*(1-srH/sr))):0,p,pAdj,nTrials};}
/* Wilson score interval for a proportion */
function wilson(k,n,z=1.96){if(!n)return {lo:0,hi:0,p:0};const p=k/n,d=1+z*z/n,c=p+z*z/(2*n),h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return {p,lo:Math.max(0,(c-h)/d),hi:Math.min(1,(c+h)/d)};}
/* honest-signals style lift: pattern avgR vs a baseline of entries at the same bars but with no pattern (shuffled sides) — caller supplies both arrays */
function lift(sig,base){if(!sig||sig.length<5||!base||base.length<5)return null;const ms=mean(sig),mb=mean(base);const se=Math.sqrt(variance(sig)/sig.length+variance(base)/base.length)||1e-9;const t=(ms-mb)/se;return {lift:ms-mb,sigAvg:ms,baseAvg:mb,t,p:pFromT(t),n:sig.length,nBase:base.length};}
/* NYSE holiday & early-close calendar 2025-2027 (us-equity-market-calendar); day = 'YYYY-MM-DD' in New York time */
const NY_HOL={'2025-01-01':1,'2025-01-09':1,'2025-01-20':1,'2025-02-17':1,'2025-04-18':1,'2025-05-26':1,'2025-06-19':1,'2025-07-04':1,'2025-09-01':1,'2025-11-27':1,'2025-12-25':1,
 '2026-01-01':1,'2026-01-19':1,'2026-02-16':1,'2026-04-03':1,'2026-05-25':1,'2026-06-19':1,'2026-07-03':1,'2026-09-07':1,'2026-11-26':1,'2026-12-25':1,
 '2027-01-01':1,'2027-01-18':1,'2027-02-15':1,'2027-03-26':1,'2027-05-31':1,'2027-06-18':1,'2027-07-05':1,'2027-09-06':1,'2027-11-25':1,'2027-12-24':1};
const NY_EARLY={'2025-07-03':1,'2025-11-28':1,'2025-12-24':1,'2026-11-27':1,'2026-12-24':1,'2027-11-26':1};
function nyCalendar(day,wd){const wk=wd?/^(Sat|Sun)/.test(wd):false;if(wk)return {open:false,reason:'weekend'};if(NY_HOL[day])return {open:false,reason:'holiday'};if(NY_EARLY[day])return {open:true,early:true,closeMin:13*60,reason:'early_close_13:00'};return {open:true,closeMin:16*60};}
/* ==== v160.4 #378: reference-market clock (Futures Clock idea, self-contained — no external API).
   Ourbit perps on indices/oil/gas/metals/FX/tokenized stocks keep trading while the REAL market that prices them is shut;
   those hours are a ghost session (thin book, gap risk at the reopen). Pure function of (symbol, time) → open/closed + liquidity. ==== */
const _RM_STK=/^(SPY|QQQ|TQQQ|SQQQ|NVDA|AMD|TSLA|AAPL|MSFT|META|AMZN|GOOGL?|NFLX|COIN|MSTR|HOOD|PLTR|CRCL|GME|GMEX|AMC|INTC|BABA|SMSN|SAMSUNG|TSMC|BYD|RELIANCE|DIS|UBER|EBAY|SOXS|SOXSX|SOXL|TSLL|NVDL|CONL|MSTU|IBIT|GLD|SLV|TLT|USO|UNG|ARKK|IWM|DIA|XLF|XLE|SMH|VOO|VTI)(_?USDT)?$/;
const _RM_IDX=/^(SPX500|NAS100|US30|US100|US500|DJ30|SP500|RUT2000|KODEX200|NIKKEI|DAX|FTSE)(_?USDT)?$/;
const _RM_CMD=/^(XAU|XAUT|XAG|XPT|XPD|PAXG|BRENTOIL|BRENT|CL|WTI|OIL|CRUDEOIL|NG|NATGAS|COPPER|HG)(_?USDT)?$/;
const _RM_FX=/^(EUR|JPY|GBP|AUD|NZD|CAD|CHF|TRY|BRL|MXN|CNH|ZAR|DXY|USDJPY|EURUSD|GBPUSD)(_?USDT)?$/;
function refClass(sym){const s=String(sym||'').toUpperCase().replace(/[-\/:]/g,'').replace(/USDTSWAP$|USDTPERP$/,'USDT');if(_RM_IDX.test(s))return 'idx';if(_RM_CMD.test(s))return 'cmd';if(_RM_FX.test(s))return 'fx';if(_RM_STK.test(s)&&!/^(BTC|ETH|SOL|XRP|BNB|ADA|DOT|LINK|AVAX|TRX|TON|SUI|DOGE|LTC|BCH|NEAR|APT|UNI|ARB|OP|ATOM|FIL|ETC|XLM|HBAR|AAVE|INJ|WIF|TIA|SEI|ORDI|FET|WLD|TAO|ENA|ONDO|JUP|POL|ALGO|PEPE|SHIB)(_?USDT)?$/.test(s))return 'stk';return 'crypto';}
let _rmFmt=null;function _nyParts(t){_rmFmt=_rmFmt||new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour12:false,hour:'2-digit',minute:'2-digit',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit'});const p=_rmFmt.formatToParts(new Date(t));const g=n=>(p.find(x=>x.type===n)||{}).value;return {min:(+g('hour')%24)*60+ +g('minute'),wd:g('weekday'),day:g('year')+'-'+g('month')+'-'+g('day')};}
function _rmState(cls,t){const n=_nyParts(t);const cal=nyCalendar(n.day,n.wd);const wd=n.wd,m=n.min;const wk=/^(Sat|Sun)/.test(wd);
  if(cls==='stk'){const close=cal.closeMin||960;if(!cal.open)return {state:'CLOSED',liq:'THIN',why:cal.reason};if(m>=570&&m<close)return {state:'OPEN',liq:'FULL',why:'US cash session'};if(m>=240&&m<570)return {state:'CLOSED',liq:'THIN',why:'pre-market'};if(m>=close&&m<1200)return {state:'CLOSED',liq:'THIN',why:'after-hours'};return {state:'CLOSED',liq:'THIN',why:'overnight'};}
  if(cls==='idx'||cls==='cmd'){/* CME Globex: Sun 18:00 → Fri 17:00 NY, daily halt 17:00–18:00 */if(wd==='Sat'||(wd==='Sun'&&m<1080)||(wd==='Fri'&&m>=1020))return {state:'CLOSED',liq:'THIN',why:'weekend (Globex closed)'};if(m>=1020&&m<1080)return {state:'HALT',liq:'THIN',why:'Globex daily maintenance 17:00–18:00 NY'};const hol=!cal.open&&cal.reason==='holiday';const rth=cls==='idx'?(m>=570&&m<960):(m>=500&&m<870);/* COMEX/NYMEX floor-hours proxy 08:20–14:30 */return rth&&!hol?{state:'OPEN',liq:'FULL',why:cls==='idx'?'US cash session':'COMEX/NYMEX core hours'}:{state:'OPEN',liq:'THIN',why:hol?'US holiday (reduced hours)':'Globex overnight'};}
  if(cls==='fx'){if(wd==='Sat'||(wd==='Sun'&&m<1020)||(wd==='Fri'&&m>=1020))return {state:'CLOSED',liq:'THIN',why:'FX weekend'};const core=m>=180&&m<720;return {state:'OPEN',liq:core?'FULL':'THIN',why:core?'London/NY overlap':'Asia/late-NY'};}
  return null;}
function refMarket(sym,t){const cls=refClass(sym);if(cls==='crypto')return null;const now=t==null?Date.now():+t;const cur=_rmState(cls,now);if(!cur)return null;let next=null;for(let i=1;i<=3*288;i++){const s2=_rmState(cls,now+i*300000);if(s2.state!==cur.state||s2.liq!==cur.liq){next={in_min:i*5,state:s2.state,liquidity:s2.liq};break;}}
  const ref={stk:'NYSE/Nasdaq',idx:'CME Globex',cmd:'COMEX/NYMEX (Globex)',fx:'FX interbank'}[cls];const n=_nyParts(now);return {asset_class:cls,reference:ref,state:cur.state,liquidity:cur.liquidity||cur.liq,reason:cur.why,ny_time:String(Math.floor(n.min/60)).padStart(2,'0')+':'+String(n.min%60).padStart(2,'0')+' '+n.wd,next_change:next,note:cur.state!=='OPEN'?'Reference market closed: this perp is a ghost session — thin book, wide spreads, and the reopen can gap through stops. Prefer waiting for '+ref+' to open.':cur.liq==='THIN'?'Reference market open but outside core hours — moves are less reliable than during the cash session.':'Reference market in core hours — normal liquidity.'};}
const api={refMarket,refClass,haircutSharpe,normCdf,normInv,moments,psr,dsr,expectedMaxSR,minTRL,breakevenCost,oosDecay,wilson,lift,nyCalendar,NY_HOL,NY_EARLY,volParkinson,volGarmanKlass,volYangZhang,pctRank,nelderMead,garch11,garchForecast,garchSigmaSeries,garchStop,tStat,clusteredT,pFromT,bhSelect,fdrVariants,kellyBinary,kellyCont,kellyFromTrades,plantedEdgeTest};
if(typeof window!=='undefined')window.quant=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
