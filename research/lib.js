// pure helpers + engine (mirrors app costs: 0.13% round trip, funding 0.01%/8h)
const ema=(a,n)=>{const k=2/(n+1);let e=null;return a.map(v=>v==null?null:(e=e==null?v:v*k+e*(1-k)));};
const sma=(a,n)=>a.map((_,i)=>{if(i<n-1)return null;let s=0;for(let j=i-n+1;j<=i;j++)s+=a[j];return s/n;});
const rsi=(c,n)=>{const o=new Array(c.length).fill(null);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1];if(i<=n){d>0?g+=d:l-=d;if(i===n){g/=n;l/=n;o[i]=l?100-100/(1+g/l):100;}}else{g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l?100-100/(1+g/l):100;}}return o;};
const atr=(k,n)=>{const o=new Array(k.length).fill(null);let a=null;for(let i=1;i<k.length;i++){const tr=Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c));a=a==null?tr:(a*(n-1)+tr)/n;if(i>=n)o[i]=a;}return o;};
const adx=(k,n)=>{const m=k.length,out=new Array(m).fill(null);const tr=[],pd=[],md=[];for(let i=1;i<m;i++){const up=k[i].h-k[i-1].h,dn=k[i-1].l-k[i].l;pd.push(up>dn&&up>0?up:0);md.push(dn>up&&dn>0?dn:0);tr.push(Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c)));}
 let st=0,sp=0,sm=0;for(let i=0;i<n&&i<tr.length;i++){st+=tr[i];sp+=pd[i];sm+=md[i];}const dx=[];for(let i=n;i<tr.length;i++){st=st-st/n+tr[i];sp=sp-sp/n+pd[i];sm=sm-sm/n+md[i];const dp=100*sp/st,dm=100*sm/st;dx.push(100*Math.abs(dp-dm)/((dp+dm)||1));}
 let a=null;for(let i=0;i<dx.length;i++){if(i<n-1)continue;if(a===null){let s=0;for(let j=0;j<n;j++)s+=dx[j];a=s/n;}else a=(a*(n-1)+dx[i])/n;out[i+n+1]=a;}return out;};
const lowN=(k,i,n)=>{let m=Infinity;for(let j=Math.max(0,i-n);j<i;j++)m=Math.min(m,k[j].l);return m;};
const highN=(k,i,n)=>{let m=-Infinity;for(let j=Math.max(0,i-n);j<i;j++)m=Math.max(m,k[j].h);return m;};
function run(k,sigFn,X,tfH,from,to){const A=atr(k,14);const tr=[];let busy=-1;const cost=0.0013,fund=0.0001*tfH/8;const n=k.length;from=Math.max(200,from||0);to=to==null?n-1:Math.min(n-1,to);
 for(let i=from;i<to;i++){if(i<=busy)continue;const s=sigFn(i);if(!s||A[i]==null)continue;const LG=s.side==='LONG',entry=k[i].c;const R=Math.abs(entry-s.sl);if(!(R>0.3*A[i])||R>4*A[i])continue;
  let sl=s.sl;const tp=X.tp?(LG?entry+X.tp*R:entry-X.tp*R):null;let beDone=false,hl=LG?-Infinity:Infinity,rr=0,out='TO',end=Math.min(n-1,i+X.maxBars),exitPx=null;
  for(let j=i+1;j<=end;j++){const b=k[j];const hs=LG?b.l<=sl:b.h>=sl,ht=tp!=null&&(LG?b.h>=tp:b.l<=tp);
   if(hs){rr=(LG?sl-entry:entry-sl)/R;out=sl===entry?'BE':(rr>0?'TR':'SL');exitPx=sl;end=j;break;}
   if(ht){rr=X.tp;out='TP';exitPx=tp;end=j;break;}
   if(X.be&&!beDone&&(LG?b.h>=entry+X.be*R:b.l<=entry-X.be*R)){beDone=true;sl=entry;}
   if(X.trail>0){hl=LG?Math.max(hl,b.h):Math.min(hl,b.l);const t=LG?hl-X.trail*A[j]:hl+X.trail*A[j];if(LG?t>sl:t<sl)sl=t;}
   if(X.exitFn&&X.exitFn(j,LG,entry,R)){rr=(LG?b.c-entry:entry-b.c)/R;out='EX';exitPx=b.c;end=j;break;}
   if(X.flip){const o=sigFn(j);if(o&&o.side!==s.side){rr=(LG?b.c-entry:entry-b.c)/R;out='FL';exitPx=b.c;end=j;break;}}
   if(j===end){rr=(LG?b.c-entry:entry-b.c)/R;out='TO';exitPx=b.c;}}
  rr-=entry*(cost+fund*(end-i))/R;tr.push({i,j:end,t:k[i].t,side:s.side,rr:+rr.toFixed(3),out,bars:end-i,score:s.score});busy=end;}
 return tr;}
function stats(tr){const n=tr.length;if(!n)return {n:0,sum:0,win:0,pf:0,dd:0,avg:0};const w=tr.filter(x=>x.rr>0).length,sum=tr.reduce((s,x)=>s+x.rr,0),g=tr.filter(x=>x.rr>0).reduce((s,x)=>s+x.rr,0),l=-tr.filter(x=>x.rr<0).reduce((s,x)=>s+x.rr,0);let eq=0,pk=0,dd=0;for(const x of tr){eq+=x.rr;pk=Math.max(pk,eq);dd=Math.max(dd,pk-eq);}return {n,sum:+sum.toFixed(1),win:+(100*w/n).toFixed(0),pf:+(l?g/l:(g?9.99:0)).toFixed(2),dd:+dd.toFixed(1),avg:+(sum/n).toFixed(3)};}
module.exports={ema,sma,rsi,atr,adx,lowN,highN,run,stats};
