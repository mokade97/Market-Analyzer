/* Auto-generated formula source pack for the 105 built-in chart indicators.
   Load after the Market Analyzer chart engine and indicator modules. FORMULAS contains each
   exact registered calc function as readable JavaScript source. calculate() runs the live
   registry implementation with the supplied input overrides. */
export const FORMULAS = {
  "EMA": {
    "nameFa": "EMA 20/50/200",
    "label": "EMA 20/50/200",
    "group": "trend",
    "pane": "main",
    "params": {
      "a": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA کوتاه",
        "en": "Fast EMA"
      },
      "b": {
        "d": 50,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA میانی",
        "en": "Mid EMA"
      },
      "c": {
        "d": 200,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA بلند",
        "en": "Slow EMA"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c);return {e20:emaA(c,P.a),e50:emaA(c,P.b),e200:emaA(c,P.c)};}",
    "pineFile": "pine/EMA.pine",
    "pineParity": "reference"
  },
  "EMA9": {
    "nameFa": "EMA 9/21",
    "label": "EMA 9/21",
    "group": "trend",
    "pane": "main",
    "params": {
      "a": {
        "d": 9,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA سریع",
        "en": "Fast EMA"
      },
      "b": {
        "d": 21,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA کند",
        "en": "Slow EMA"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c);return {e9:emaA(c,P.a),e21:emaA(c,P.b)};}",
    "pineFile": "pine/EMA9.pine",
    "pineParity": "reference"
  },
  "KAMA": {
    "nameFa": "KAMA 10/2/30",
    "label": "KAMA 10/2/30",
    "group": "trend",
    "pane": "main",
    "params": {
      "period": {
        "d": 10,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول ER",
        "en": "ER length"
      },
      "fast": {
        "d": 2,
        "min": 1,
        "max": 100,
        "step": 1,
        "fa": "دورهٔ سریع",
        "en": "Fast period"
      },
      "slow": {
        "d": 30,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "دورهٔ کند",
        "en": "Slow period"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c),n=P.period,out=new Array(c.length);if(!c.length)return {k:out};out[0]=c[0];const f=2/(P.fast+1),s=2/(P.slow+1);for(let i=1;i<c.length;i++){if(i<n){out[i]=c[i];continue;}const direction=Math.abs(c[i]-c[i-n]);let volatility=0;for(let j=i-n+1;j<=i;j++)volatility+=Math.abs(c[j]-c[j-1]);const er=volatility===0?0:Math.min(1,direction/volatility),sc=Math.pow(er*(f-s)+s,2);out[i]=out[i-1]+sc*(c[i]-out[i-1]);}return {k:out};}",
    "pineFile": "pine/KAMA.pine",
    "pineParity": "reference"
  },
  "SMA": {
    "nameFa": "SMA 50/150/200",
    "label": "SMA 50/150/200",
    "group": "trend",
    "pane": "main",
    "params": {
      "a": {
        "d": 50,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "SMA کوتاه",
        "en": "Fast SMA"
      },
      "b": {
        "d": 150,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "SMA میانی",
        "en": "Mid SMA"
      },
      "c": {
        "d": 200,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "SMA بلند",
        "en": "Slow SMA"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c);return {s50:smaA(c,P.a),s150:smaA(c,P.b),s200:smaA(c,P.c)};}",
    "pineFile": "pine/SMA.pine",
    "pineParity": "reference"
  },
  "BOLL": {
    "nameFa": "Bollinger 20/2",
    "label": "Bollinger 20/2",
    "group": "vola",
    "pane": "main",
    "params": {
      "horizon": {
        "d": "auto",
        "opts": [
          "auto",
          "manual",
          "scalp 10/1.5",
          "intraday 20/2",
          "swing 50/2.5",
          "position 200/2.5"
        ],
        "fa": "افق (v156: تنظیم بر اساس تایم‌فریم)",
        "en": "Horizon (v156: setting by timeframe)"
      },
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      },
      "mult": {
        "d": 2,
        "min": 0.5,
        "max": 5,
        "step": 0.1,
        "fa": "ضریب انحراف معیار",
        "en": "StdDev multiplier"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{/* v156 #353: BB setting scales with horizon — auto picks from bar spacing: ≤15m 10/1.5, ≤4H 20/2, 1D 50/2.5, ≥1W 200/2.5 */const HZ={'scalp 10/1.5':[10,1.5],'intraday 20/2':[20,2],'swing 50/2.5':[50,2.5],'position 200/2.5':[200,2.5]};let n=P.len,mult=P.mult;if(P.horizon&&P.horizon!=='manual'){if(HZ[P.horizon]){[n,mult]=HZ[P.horizon];}else if(k.length>2){const ms=k[k.length-1].t-k[k.length-2].t;[n,mult]=ms<=9e5?[10,1.5]:ms<=144e5?[20,2]:ms<=864e5?[50,2.5]:[200,2.5];}}P=Object.assign({},P,{len:n,mult});const c=k.map(x=>x.c),m=smaA(c,n);const u=[],l=[];for(let i=0;i<c.length;i++){if(m[i]==null){u.push(null);l.push(null);continue;}let v=0;for(let j=i-n+1;j<=i;j++)v+=(c[j]-m[i])**2;const sd=Math.sqrt(v/n);u.push(m[i]+P.mult*sd);l.push(m[i]-P.mult*sd);}return {u,m,l};}",
    "pineFile": "pine/BOLL.pine",
    "pineParity": "reference"
  },
  "VWAP": {
    "nameFa": "VWAP (daily)",
    "label": "VWAP (daily)",
    "group": "trend",
    "pane": "main",
    "params": {
      "src": {
        "d": "hlc3",
        "opts": [
          "hlc3",
          "close",
          "ohlc4"
        ],
        "fa": "منبع قیمت",
        "en": "Price source"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{let pv=0,vv=0,day=null;return {vw:k.map(b=>{const d=new Date(b.t).getUTCDate();if(d!==day){day=d;pv=0;vv=0;}const tp=P.src==='close'?b.c:P.src==='ohlc4'?(b.o+b.h+b.l+b.c)/4:(b.h+b.l+b.c)/3;pv+=tp*(b.v||0);vv+=(b.v||0);return vv?pv/vv:null;})};}",
    "pineFile": "pine/VWAP.pine",
    "pineParity": "reference"
  },
  "ST": {
    "nameFa": "Supertrend 10/3",
    "label": "Supertrend 10/3",
    "group": "trend",
    "pane": "main",
    "params": {
      "len": {
        "d": 10,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول ATR",
        "en": "ATR length"
      },
      "mult": {
        "d": 3,
        "min": 0.5,
        "max": 10,
        "step": 0.1,
        "fa": "ضریب ATR",
        "en": "ATR multiplier"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const {st,dir}=superA(k,P.len,P.mult);return {up:st.map((v,i)=>dir[i]===1?v:null),dn:st.map((v,i)=>dir[i]===-1?v:null)};}",
    "pineFile": "pine/ST.pine",
    "pineParity": "reference"
  },
  "DON": {
    "nameFa": "Donchian 20",
    "label": "Donchian 20",
    "group": "vola",
    "pane": "main",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len;return {hh:k.map((_,i)=>i<n?null:hlN(k,i-n,i-1,'h')),ll:k.map((_,i)=>i<n?null:hlN(k,i-n,i-1,'l'))};}",
    "pineFile": "pine/DON.pine",
    "pineParity": "reference"
  },
  "ICHI": {
    "nameFa": "Ichimoku 9/26/52",
    "label": "Ichimoku 9/26/52",
    "group": "trend",
    "pane": "main",
    "params": {
      "t": {
        "d": 9,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "تنکان",
        "en": "Tenkan"
      },
      "kj": {
        "d": 26,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "کیجون",
        "en": "Kijun"
      },
      "sb": {
        "d": 52,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "سنکو B",
        "en": "Senkou B"
      },
      "off": {
        "d": 26,
        "min": 1,
        "max": 100,
        "step": 1,
        "fa": "جابه‌جایی ابر",
        "en": "Cloud displacement"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const mid=(i,p)=>i<p-1?null:(hlN(k,i-p+1,i,'h')+hlN(k,i-p+1,i,'l'))/2;const ten=k.map((_,i)=>mid(i,P.t)),kij=k.map((_,i)=>mid(i,P.kj));/* v145b: like TradingView — Senkou A/B are plotted `off` bars AHEAD (arrays are n+off long; the tail beyond the last candle is the forward cloud) and Chikou = close plotted `off` bars BACK */const n=k.length,N=n+P.off;const sa=[],sb=[];for(let i=0;i<N;i++){const j=i-P.off;sa.push(j>=0&&ten[j]!=null&&kij[j]!=null?(ten[j]+kij[j])/2:null);sb.push(j>=P.sb-1?mid(j,P.sb):null);}const ch=k.map((_,i)=>i+P.off<n?k[i+P.off].c:null);return {ten,kij,ch,sa,sb};}",
    "pineFile": "pine/ICHI.pine",
    "pineParity": "reference"
  },
  "VOL": {
    "nameFa": "Volume",
    "label": "Volume",
    "group": "vol",
    "pane": "vol",
    "params": {},
    "calcKind": "native-volume-series",
    "formulaJS": "function calc(bars) { return { v: bars.map(bar => Number(bar.v) || 0) }; }",
    "pineFile": "pine/VOL.pine",
    "pineParity": "reference"
  },
  "ADL": {
    "nameFa": "خط انباشت/توزیع",
    "label": "Accumulation/Distribution",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{let a=0;return {a:k.map(b=>{const m=b.h===b.l?0:((b.c-b.l)-(b.h-b.c))/(b.h-b.l);a+=m*(b.v||0);return a;})};}",
    "pineFile": "pine/ADL.pine",
    "pineParity": "reference"
  },
  "RSI": {
    "nameFa": "RSI 14",
    "label": "RSI 14",
    "group": "mom",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      },
      "ob": {
        "d": 70,
        "min": 50,
        "max": 100,
        "step": 1,
        "fa": "سطح اشباع خرید",
        "en": "Overbought level"
      },
      "os": {
        "d": 30,
        "min": 0,
        "max": 50,
        "step": 1,
        "fa": "سطح اشباع فروش",
        "en": "Oversold level"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>({r:rsiA(k.map(x=>x.c),P.len)})",
    "pineFile": "pine/RSI.pine",
    "pineParity": "reference"
  },
  "CRSI": {
    "nameFa": "Connors RSI 3/2/100",
    "label": "Connors RSI 3/2/100",
    "group": "mom",
    "pane": "sub",
    "params": {
      "rsi": {
        "d": 3,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول RSI قیمت",
        "en": "Price RSI length"
      },
      "streak": {
        "d": 2,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول RSI رگه",
        "en": "Streak RSI length"
      },
      "rank": {
        "d": 100,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "دورهٔ رتبهٔ درصدی",
        "en": "Percent-rank period"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c),n=c.length;const rsiSma=(a,p)=>{const out=new Array(a.length).fill(null);if(a.length<=p)return out;let g=0,l=0;for(let i=1;i<=p;i++){const d=a[i]-a[i-1];if(d>0)g+=d;else l-=d;}g/=p;l/=p;const value=()=>g===0&&l===0?50:l===0?100:100-100/(1+g/l);out[p]=value();for(let i=p+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(p-1)+(d>0?d:0))/p;l=(l*(p-1)+(d<0?-d:0))/p;out[i]=value();}return out;};const priceRsi=rsiSma(c,P.rsi),streak=new Array(n).fill(null);for(let i=1;i<n;i++){const prev=i===1?0:streak[i-1];streak[i]=c[i]>c[i-1]?(prev>0?prev+1:1):c[i]<c[i-1]?(prev<0?prev-1:-1):0;}const sr=[null,...rsiSma(streak.slice(1),P.streak)].slice(0,n),roc=new Array(n).fill(null),rank=new Array(n).fill(null);for(let i=1;i<n;i++)if(c[i-1]!==0)roc[i]=100*(c[i]/c[i-1]-1);for(let i=P.rank+1;i<n;i++){const cur=roc[i];if(cur==null||!isFinite(cur))continue;let below=0,valid=true;for(let j=i-P.rank;j<i;j++){if(roc[j]==null||!isFinite(roc[j])){valid=false;break;}if(roc[j]<cur)below++;}if(valid)rank[i]=100*below/P.rank;}const cr=rank.map((v,i)=>v==null||priceRsi[i]==null||sr[i]==null?null:(priceRsi[i]+sr[i]+v)/3);return {cr};}",
    "pineFile": "pine/CRSI.pine",
    "pineParity": "reference"
  },
  "MACD": {
    "nameFa": "MACD 12/26/9",
    "label": "MACD 12/26/9",
    "group": "mom",
    "pane": "sub",
    "params": {
      "f": {
        "d": 12,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA سریع",
        "en": "Fast EMA"
      },
      "s": {
        "d": 26,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA کند",
        "en": "Slow EMA"
      },
      "sig": {
        "d": 9,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "خط سیگنال",
        "en": "Signal length"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c),f=emaA(c,P.f),s=emaA(c,P.s),w=P.s-1,m=f.map((v,i)=>i<w?null:v-s[i]),sg=emaA(m.map(v=>v==null?null:v),P.sig),w2=w+P.sig-1;return {h:m.map((v,i)=>v==null||sg[i]==null||i<w2?null:v-sg[i]),m,s:sg.map((v,i)=>i<w2?null:v)};}",
    "pineFile": "pine/MACD.pine",
    "pineParity": "reference"
  },
  "PPO": {
    "nameFa": "PPO 12/26/9",
    "label": "PPO 12/26/9",
    "group": "mom",
    "pane": "sub",
    "params": {
      "fast": {
        "d": 12,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA سریع",
        "en": "Fast EMA"
      },
      "slow": {
        "d": 26,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA کند",
        "en": "Slow EMA"
      },
      "signal": {
        "d": 9,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "EMA سیگنال",
        "en": "Signal EMA"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c),f=emaA(c,P.fast),s=emaA(c,P.slow),p=f.map((v,i)=>!s[i]?null:100*(v-s[i])/s[i]),sig=emaA(p,P.signal),h=p.map((v,i)=>v==null||sig[i]==null?null:v-sig[i]);return {p,s:sig,h};}",
    "pineFile": "pine/PPO.pine",
    "pineParity": "reference"
  },
  "ATR": {
    "nameFa": "ATR 14",
    "label": "ATR 14",
    "group": "vola",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>({a:atrA(k,P.len)})",
    "pineFile": "pine/ATR.pine",
    "pineParity": "reference"
  },
  "ULCER": {
    "nameFa": "Ulcer Index 14",
    "label": "Ulcer Index 14",
    "group": "vola",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "دورهٔ شاخص",
        "en": "Index period"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len,c=k.map(x=>x.c),hi=c.map((_,i)=>{if(i<n-1)return null;let h=-Infinity;for(let j=i-n+1;j<=i;j++)h=Math.max(h,c[j]);return h;});const dd=c.map((v,i)=>hi[i]==null||hi[i]===0?null:100*(v-hi[i])/hi[i]),sq=smaA(dd.map(v=>v==null?0:v*v),n).map((v,i)=>i<2*n-2?null:v);return {u:sq.map(v=>v==null?null:Math.sqrt(v))};}",
    "pineFile": "pine/ULCER.pine",
    "pineParity": "reference"
  },
  "ADX": {
    "nameFa": "ADX 14",
    "label": "ADX 14",
    "group": "trend",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      },
      "lvl": {
        "d": 25,
        "min": 10,
        "max": 50,
        "step": 1,
        "fa": "آستانهٔ روند",
        "en": "Trend threshold"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>({a:adxA(k,P.len)})",
    "pineFile": "pine/ADX.pine",
    "pineParity": "reference"
  },
  "KC": {
    "nameFa": "Keltner 20/2",
    "label": "Keltner 20/2",
    "group": "vola",
    "pane": "main",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول EMA",
        "en": "EMA length"
      },
      "atr": {
        "d": 10,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول ATR",
        "en": "ATR length"
      },
      "mult": {
        "d": 2,
        "min": 0.5,
        "max": 5,
        "step": 0.1,
        "fa": "ضریب ATR",
        "en": "ATR multiplier"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const m=emaA(k.map(x=>x.c),P.len),a=atrA(k,P.atr);return {u:m.map((v,i)=>a[i]==null?null:v+P.mult*a[i]),m,l:m.map((v,i)=>a[i]==null?null:v-P.mult*a[i])};}",
    "pineFile": "pine/KC.pine",
    "pineParity": "reference"
  },
  "ENV": {
    "nameFa": "Envelope 20/2.5%",
    "label": "Envelope 20/2.5%",
    "group": "vola",
    "pane": "main",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      },
      "pct": {
        "d": 2.5,
        "min": 0.1,
        "max": 20,
        "step": 0.1,
        "fa": "درصد فاصله",
        "en": "Percent offset"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const m=smaA(k.map(x=>x.c),P.len),f=P.pct/100;return {u:m.map(v=>v==null?null:v*(1+f)),m,l:m.map(v=>v==null?null:v*(1-f))};}",
    "pineFile": "pine/ENV.pine",
    "pineParity": "reference"
  },
  "HMA": {
    "nameFa": "HMA 55",
    "label": "HMA 55",
    "group": "trend",
    "pane": "main",
    "params": {
      "len": {
        "d": 55,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c);const w=(a,p)=>a.map((_,i)=>{if(i<p-1)return null;let s=0,d=0;for(let j=0;j<p;j++){const v=a[i-j];if(v==null)return null;s+=v*(p-j);d+=p-j;}return s/d;});const n=P.len,h=Math.max(1,Math.round(n/2)),q=Math.max(1,Math.round(Math.sqrt(n)));const w1=w(c,h),w2=w(c,n);const diff=c.map((_,i)=>w1[i]==null||w2[i]==null?null:2*w1[i]-w2[i]);return {h:w(diff,q)};}",
    "pineFile": "pine/HMA.pine",
    "pineParity": "reference"
  },
  "WMA": {
    "nameFa": "WMA 20",
    "label": "WMA 20",
    "group": "trend",
    "pane": "main",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const c=k.map(x=>x.c),n=P.len;return {w:c.map((_,i)=>{if(i<n-1)return null;let s=0,d=0;for(let j=0;j<n;j++){s+=c[i-j]*(n-j);d+=n-j;}return s/d;})};}",
    "pineFile": "pine/WMA.pine",
    "pineParity": "reference"
  },
  "SAR": {
    "nameFa": "Parabolic SAR",
    "label": "Parabolic SAR",
    "group": "trend",
    "pane": "main",
    "params": {
      "step": {
        "d": 0.02,
        "min": 0.001,
        "max": 0.2,
        "step": 0.001,
        "fa": "گام شتاب (AF)",
        "en": "Acceleration step"
      },
      "max": {
        "d": 0.2,
        "min": 0.02,
        "max": 1,
        "step": 0.01,
        "fa": "حداکثر شتاب",
        "en": "Max acceleration"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=k.length,o=new Array(n).fill(null);if(n<3)return {s:o};const ST=P.step,MX=P.max;let up=k[1].c>k[0].c,af=ST,ep=up?k[0].h:k[0].l,sar=up?k[0].l:k[0].h;for(let i=1;i<n;i++){sar=sar+af*(ep-sar);if(up){sar=Math.min(sar,k[i-1].l,i>1?k[i-2].l:k[i-1].l);if(k[i].l<sar){up=false;sar=ep;ep=k[i].l;af=ST;}else if(k[i].h>ep){ep=k[i].h;af=Math.min(MX,af+ST);}}else{sar=Math.max(sar,k[i-1].h,i>1?k[i-2].h:k[i-1].h);if(k[i].h>sar){up=true;sar=ep;ep=k[i].h;af=ST;}else if(k[i].l<ep){ep=k[i].l;af=Math.min(MX,af+ST);}}o[i]=sar;}return {s:o};}",
    "pineFile": "pine/SAR.pine",
    "pineParity": "reference"
  },
  "OBV": {
    "nameFa": "OBV",
    "label": "OBV",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{let o=0;return {o:k.map((b,i)=>{if(i)o+=b.c>k[i-1].c?(b.v||0):b.c<k[i-1].c?-(b.v||0):0;return o;})};}",
    "pineFile": "pine/OBV.pine",
    "pineParity": "reference"
  },
  "STOCH": {
    "nameFa": "Stochastic 14/3/3",
    "label": "Stochastic 14/3/3",
    "group": "mom",
    "pane": "sub",
    "params": {
      "k": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول %K",
        "en": "%K length"
      },
      "sm": {
        "d": 3,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "هموارسازی %K",
        "en": "%K smoothing"
      },
      "d": {
        "d": 3,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول %D",
        "en": "%D length"
      },
      "ob": {
        "d": 80,
        "min": 50,
        "max": 100,
        "step": 1,
        "fa": "اشباع خرید",
        "en": "Overbought"
      },
      "os": {
        "d": 20,
        "min": 0,
        "max": 50,
        "step": 1,
        "fa": "اشباع فروش",
        "en": "Oversold"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.k;const raw=k.map((b,i)=>{if(i<n-1)return null;const h=hlN(k,i-n+1,i,'h'),l=hlN(k,i-n+1,i,'l');return h===l?50:100*(b.c-l)/(h-l);});const w1=n-1+P.sm-1,kk=smaA(raw.map(v=>v==null?0:v),P.sm).map((v,i)=>i<w1?null:v);return {k:kk,d:smaA(kk.map(v=>v==null?0:v),P.d).map((v,i)=>i<w1+P.d-1?null:v)};}",
    "pineFile": "pine/STOCH.pine",
    "pineParity": "reference"
  },
  "STOCHRSI": {
    "nameFa": "Stoch RSI 14",
    "label": "Stoch RSI 14",
    "group": "mom",
    "pane": "sub",
    "params": {
      "rsi": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول RSI",
        "en": "RSI length"
      },
      "st": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول استوکاستیک",
        "en": "Stochastic length"
      },
      "k": {
        "d": 3,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "هموارسازی %K",
        "en": "%K smoothing"
      },
      "d": {
        "d": 3,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول %D",
        "en": "%D length"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const r=rsiA(k.map(x=>x.c),P.rsi),n=P.st;const w0=P.rsi+n-1;const raw=r.map((v,i)=>{if(i<w0||v==null)return null;let h=-Infinity,l=Infinity;for(let j=i-n+1;j<=i;j++){if(r[j]==null)return null;h=Math.max(h,r[j]);l=Math.min(l,r[j]);}return h===l?50:100*(v-l)/(h-l);});const w1=w0+P.k-1,kk=smaA(raw.map(v=>v==null?0:v),P.k).map((v,i)=>i<w1?null:v);return {k:kk,d:smaA(kk.map(v=>v==null?0:v),P.d).map((v,i)=>i<w1+P.d-1?null:v)};}",
    "pineFile": "pine/STOCHRSI.pine",
    "pineParity": "reference"
  },
  "CCI": {
    "nameFa": "CCI 20",
    "label": "CCI 20",
    "group": "mom",
    "pane": "sub",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len,tp=k.map(b=>(b.h+b.l+b.c)/3),m=smaA(tp,n);return {c:tp.map((v,i)=>{if(m[i]==null)return null;let d=0;for(let j=i-n+1;j<=i;j++)d+=Math.abs(tp[j]-m[i]);d/=n;return d?(v-m[i])/(0.015*d):0;})};}",
    "pineFile": "pine/CCI.pine",
    "pineParity": "reference"
  },
  "WPR": {
    "nameFa": "Williams %R 14",
    "label": "Williams %R 14",
    "group": "mom",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len;return {w:k.map((b,i)=>{if(i<n-1)return null;const h=hlN(k,i-n+1,i,'h'),l=hlN(k,i-n+1,i,'l');return h===l?-50:-100*(h-b.c)/(h-l);})};}",
    "pineFile": "pine/WPR.pine",
    "pineParity": "reference"
  },
  "MFI": {
    "nameFa": "MFI 14",
    "label": "MFI 14",
    "group": "vol",
    "pane": "sub",
    "params": {
      "len": {
        "d": 14,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len,tp=k.map(b=>(b.h+b.l+b.c)/3);return {m:k.map((b,i)=>{if(i<n)return null;let pos=0,neg=0;for(let j=i-n+1;j<=i;j++){const f=tp[j]*(k[j].v||0);if(tp[j]>tp[j-1])pos+=f;else if(tp[j]<tp[j-1])neg+=f;}return neg===0?100:100-100/(1+pos/neg);})};}",
    "pineFile": "pine/MFI.pine",
    "pineParity": "reference"
  },
  "CMF": {
    "nameFa": "Chaikin MF 20",
    "label": "Chaikin MF 20",
    "group": "vol",
    "pane": "sub",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len;return {c:k.map((_,i)=>{if(i<n-1)return null;let a=0,v=0;for(let j=i-n+1;j<=i;j++){const b=k[j];const m=b.h===b.l?0:((b.c-b.l)-(b.h-b.c))/(b.h-b.l);a+=m*(b.v||0);v+=b.v||0;}return v?a/v:0;})};}",
    "pineFile": "pine/CMF.pine",
    "pineParity": "reference"
  },
  "AROON": {
    "nameFa": "Aroon 25",
    "label": "Aroon 25",
    "group": "trend",
    "pane": "sub",
    "params": {
      "len": {
        "d": 25,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len;return {up:k.map((_,i)=>{if(i<n)return null;let hi=-Infinity,hj=i;for(let j=i-n;j<=i;j++)if(k[j].h>=hi){hi=k[j].h;hj=j;}return 100*(n-(i-hj))/n;}),dn:k.map((_,i)=>{if(i<n)return null;let lo=Infinity,lj=i;for(let j=i-n;j<=i;j++)if(k[j].l<=lo){lo=k[j].l;lj=j;}return 100*(n-(i-lj))/n;})};}",
    "pineFile": "pine/AROON.pine",
    "pineParity": "reference"
  },
  "ROC": {
    "nameFa": "ROC 12",
    "label": "ROC 12",
    "group": "mom",
    "pane": "sub",
    "params": {
      "len": {
        "d": 12,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len;return {r:k.map((b,i)=>i<n?null:100*(b.c/k[i-n].c-1))};}",
    "pineFile": "pine/ROC.pine",
    "pineParity": "reference"
  },
  "SQZ": {
    "nameFa": "Squeeze Momentum (TTM)",
    "label": "Squeeze Momentum (TTM)",
    "group": "vola",
    "pane": "sub",
    "params": {
      "len": {
        "d": 20,
        "min": 2,
        "max": 500,
        "step": 1,
        "fa": "طول (تعداد کندل)",
        "en": "Length (bars)"
      },
      "bb": {
        "d": 2,
        "min": 0.5,
        "max": 5,
        "step": 0.1,
        "fa": "ضریب بولینگر",
        "en": "BB multiplier"
      },
      "kc": {
        "d": 1.5,
        "min": 0.5,
        "max": 5,
        "step": 0.1,
        "fa": "ضریب کلتنر",
        "en": "KC multiplier"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=P.len,c=k.map(x=>x.c),m=smaA(c,n),a=atrA(k,n);const sd=c.map((_,i)=>{if(m[i]==null)return null;let v=0;for(let j=i-n+1;j<=i;j++)v+=(c[j]-m[i])**2;return Math.sqrt(v/n);});const on=c.map((_,i)=>m[i]==null||a[i]==null?null:(P.bb*sd[i]<P.kc*a[i]?1:0));const mom=c.map((_,i)=>{if(i<n-1)return null;const hh=hlN(k,i-n+1,i,'h'),ll=hlN(k,i-n+1,i,'l');const mid=((hh+ll)/2+m[i])/2;return c[i]-mid;});/* linear regression of mom over n */const lr=mom.map((_,i)=>{if(i<2*n-2)return null;let q=0,sx=0,sy=0,sxx=0,sxy=0;for(let j=i-n+1;j<=i;j++){const y=mom[j];if(y==null)return null;q++;sx+=j;sy+=y;sxx+=j*j;sxy+=j*y;}const b=(q*sxy-sx*sy)/(q*sxx-sx*sx||1),a0=(sy-b*sx)/q;return a0+b*i;});return {h:lr,_sqz:on};}",
    "pineFile": "pine/SQZ.pine",
    "pineParity": "reference"
  },
  "DEMA": {
    "nameFa": "میانگین نمایی دوگانه",
    "label": "DEMA 20",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),e=emaA(c,20),ee=emaA(e,20);return {d:e.map((v,i)=>v==null||ee[i]==null?null:2*v-ee[i])};}",
    "pineFile": "pine/DEMA.pine",
    "pineParity": "reference"
  },
  "TEMA": {
    "nameFa": "میانگین نمایی سه‌گانه",
    "label": "TEMA 20",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),e1=emaA(c,20),e2=emaA(e1,20),e3=emaA(e2,20);return {t:e1.map((v,i)=>v==null||e3[i]==null?null:3*v-3*e2[i]+e3[i])};}",
    "pineFile": "pine/TEMA.pine",
    "pineParity": "reference"
  },
  "SMMA": {
    "nameFa": "میانگین هموار (RMA)",
    "label": "SMMA 14",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>({s:rma(cl(k),14)})",
    "pineFile": "pine/SMMA.pine",
    "pineParity": "reference"
  },
  "VWMA": {
    "nameFa": "میانگین وزنی حجم",
    "label": "VWMA 20",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const pv=k.map(x=>x.c*(x.v||0)),v=vol(k),a=sum(pv,20),b=sum(v,20);return {w:a.map((x,i)=>x==null||!b[i]?null:x/b[i])};}",
    "pineFile": "pine/VWMA.pine",
    "pineParity": "reference"
  },
  "ALMA": {
    "nameFa": "میانگین آرنو لگو",
    "label": "ALMA 21",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),n=21,m=Math.floor(0.85*(n-1)),s=n/6;const w=[];let ws=0;for(let j=0;j<n;j++){const x=Math.exp(-((j-m)**2)/(2*s*s));w.push(x);ws+=x;}return {a:c.map((_,i)=>{if(i<n-1)return null;let o=0;for(let j=0;j<n;j++)o+=c[i-n+1+j]*w[j];return o/ws;})};}",
    "pineFile": "pine/ALMA.pine",
    "pineParity": "reference"
  },
  "LSMA": {
    "nameFa": "رگرسیون خطی (نقطه پایانی)",
    "label": "LSMA 25",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),n=25;const sx=n*(n-1)/2,sxx=(n-1)*n*(2*n-1)/6;return {l:c.map((_,i)=>{if(i<n-1)return null;let sy=0,sxy=0;for(let j=0;j<n;j++){const y=c[i-n+1+j];sy+=y;sxy+=j*y;}const b=(n*sxy-sx*sy)/(n*sxx-sx*sx),a=(sy-b*sx)/n;return a+b*(n-1);})};}",
    "pineFile": "pine/LSMA.pine",
    "pineParity": "reference"
  },
  "MAX": {
    "nameFa": "کراس میانگین با مارکر",
    "label": "MA Cross 10/30",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),f=smaA(c,10),s=smaA(c,30);const mk=[];for(let i=1;i<k.length;i++){if(f[i]==null||s[i-1]==null)continue;if(f[i]>s[i]&&f[i-1]<=s[i-1])mk.push({t:k[i].t,side:'up',text:'GC'});else if(f[i]<s[i]&&f[i-1]>=s[i-1])mk.push({t:k[i].t,side:'dn',text:'DC'});}return {f,s,_markers:last(mk,60)};}",
    "pineFile": "pine/MAX.pine",
    "pineParity": "approximation"
  },
  "RIB": {
    "nameFa": "ریبون EMA (۸/۱۳/۲۱/۳۴/۵۵)",
    "label": "EMA Ribbon 8-55",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);return {e8:emaA(c,8),e13:emaA(c,13),e21:emaA(c,21),e34:emaA(c,34),e55:emaA(c,55)};}",
    "pineFile": "pine/RIB.pine",
    "pineParity": "approximation"
  },
  "PIV": {
    "nameFa": "پیوت‌های کلاسیک روزانه",
    "label": "Pivot Points (daily)",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const days=[];let cur=null;k.forEach((b,i)=>{const d=Math.floor(b.t/864e5);if(!cur||cur.d!==d){cur={d,i0:i,h:b.h,l:b.l,c:b.c,t0:b.t};days.push(cur);}else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;}cur.t1=b.t;});const sh=[];const n=days.length;for(let j=Math.max(1,n-20);j<n;j++){const p=days[j-1],d=days[j];const P0=(p.h+p.l+p.c)/3,r1=2*P0-p.l,s1=2*P0-p.h,r2=P0+(p.h-p.l),s2=P0-(p.h-p.l);const t2=j===n-1?null:d.t1;[[P0,W,'P'],[r1,R,'R1'],[r2,R,'R2'],[s1,G,'S1'],[s2,G,'S2']].forEach(([pr,co,tx])=>sh.push({k:'hl',t1:d.t0,t2,p:pr,color:co,dash:tx!=='P',text:j===n-1?tx:'',left:true}));}return {_shapes:sh};}",
    "pineFile": "pine/PIV.pine",
    "pineParity": "approximation"
  },
  "ATRTS": {
    "nameFa": "استاپ دنباله‌دار ATR (رنگ کندل + پرشدگی)",
    "label": "ATR Trailing Stop 14/3 (coloured candles + fill)",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const r=base(k);const n=k.length;const bc=nul(n),stop=nul(n);for(let i=0;i<n;i++){if(r.up[i]!=null){bc[i]='#26a69a';stop[i]=r.up[i];}else if(r.dn[i]!=null){bc[i]='#ef5350';stop[i]=r.dn[i];}}\n return Object.assign(r,{_barColors:bc,_shapes:[{k:'fill',a:cl(k),b:stop,up:'rgba(38,166,154,.10)',dn:'rgba(239,83,80,.10)'}]});}",
    "pineFile": "pine/ATRTS.pine",
    "pineParity": "approximation"
  },
  "ADST": {
    "nameFa": "سوپرترند تطبیقی (ضریب × نسبت ATR)",
    "label": "Adaptive Supertrend",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const a=atrA(k,10),al=atrA(k,100),n=k.length,st=nul(n),dir=nul(n),mult=nul(n);let up=null,dn=null,d=1;const mk=[];for(let i=0;i<n;i++){if(a[i]==null)continue;const ratio=al[i]?Math.max(0.6,Math.min(2,a[i]/al[i])):1;const m=3*ratio;mult[i]=m;const hl2=(k[i].h+k[i].l)/2;let bu=hl2-m*a[i],bd=hl2+m*a[i];if(up!=null&&k[i-1].c>up)bu=Math.max(bu,up);if(dn!=null&&k[i-1].c<dn)bd=Math.min(bd,dn);if(up==null){up=bu;dn=bd;d=k[i].c>bd?1:-1;}else{if(d===1&&k[i].c<up)d=-1;else if(d===-1&&k[i].c>dn)d=1;up=bu;dn=bd;}st[i]=d===1?up:dn;if(dir[i-1]!=null&&dir[i-1]!==d)mk.push({t:k[i].t,side:d===1?'up':'dn',text:'×'+m.toFixed(1)});dir[i]=d;}return {up:st.map((v,i)=>dir[i]===1?v:null),dn:st.map((v,i)=>dir[i]===-1?v:null),_markers:last(mk,40)};}",
    "pineFile": "pine/ADST.pine",
    "pineParity": "approximation"
  },
  "DMI": {
    "nameFa": "شاخص حرکت جهت‌دار",
    "label": "DMI 14 (+DI/−DI/ADX)",
    "group": "trend",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,T=tr(k),pd=[0],md=[0];for(let i=1;i<n;i++){const u=k[i].h-k[i-1].h,d=k[i-1].l-k[i].l;pd.push(u>d&&u>0?u:0);md.push(d>u&&d>0?d:0);}const at=rma(T,14),p=rma(pd,14),m=rma(md,14);const pdi=p.map((v,i)=>v==null||!at[i]?null:100*v/at[i]),ndi=m.map((v,i)=>v==null||!at[i]?null:100*v/at[i]);const dx=pdi.map((v,i)=>v==null?null:100*Math.abs(v-ndi[i])/((v+ndi[i])||1));return {adx:rma(dx,14),pdi,ndi};}",
    "pineFile": "pine/DMI.pine",
    "pineParity": "reference"
  },
  "UO": {
    "nameFa": "نوسانگر نهایی",
    "label": "Ultimate Osc 7/14/28",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const bp=k.map((x,i)=>i?x.c-Math.min(x.l,k[i-1].c):x.c-x.l),T=tr(k);const r=p=>{const a=sum(bp,p),b=sum(T,p);return a.map((v,i)=>v==null||!b[i]?null:v/b[i]);};const a=r(7),b=r(14),c=r(28);return {u:a.map((v,i)=>v==null||c[i]==null?null:100*(4*v+2*b[i]+c[i])/7)};}",
    "pineFile": "pine/UO.pine",
    "pineParity": "reference"
  },
  "CMO": {
    "nameFa": "نوسانگر مومنتوم چنده",
    "label": "CMO 14",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);const up=c.map((v,i)=>i?Math.max(v-c[i-1],0):null),dn=c.map((v,i)=>i?Math.max(c[i-1]-v,0):null);const su=sum(up,14),sd=sum(dn,14);return {c:su.map((v,i)=>v==null||sd[i]==null?null:(v+sd[i]?100*(v-sd[i])/(v+sd[i]):0))};}",
    "pineFile": "pine/CMO.pine",
    "pineParity": "reference"
  },
  "FISH": {
    "nameFa": "تبدیل فیشر",
    "label": "Fisher 9",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,f=nul(n);const m2=k.map(b=>(b.h+b.l)/2);let v=0,fp=0;for(let i=8;i<n;i++){let H=-Infinity,Lo=Infinity;for(let j=i-8;j<=i;j++){H=Math.max(H,m2[j]);Lo=Math.min(Lo,m2[j]);}const mid=m2[i];let x=H===Lo?0:(mid-Lo)/(H-Lo)-0.5;v=0.66*x+0.67*v;/* TradingView / Ehlers form: hl2 extremes, no ×2 */v=Math.max(-0.999,Math.min(0.999,v));fp=0.5*Math.log((1+v)/(1-v))+0.5*fp;f[i]=fp;}return {f,s:f.map((x,i)=>i&&f[i-1]!=null?f[i-1]:null)};}",
    "pineFile": "pine/FISH.pine",
    "pineParity": "reference"
  },
  "TSI": {
    "nameFa": "شاخص قدرت واقعی",
    "label": "TSI 25/13/13",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);const m=c.map((v,i)=>i?v-c[i-1]:null),a=emaA(emaA(m,25),13),b=emaA(emaA(m.map(v=>v==null?null:Math.abs(v)),25),13);const t=a.map((v,i)=>v==null||!b[i]?null:100*v/b[i]);const s=emaA(t,13);return {t,s,h:t.map((v,i)=>v==null||s[i]==null?null:v-s[i])};}",
    "pineFile": "pine/TSI.pine",
    "pineParity": "reference"
  },
  "TRIX": {
    "nameFa": "نرخ تغییر EMA سه‌گانه",
    "label": "TRIX 15",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const e=emaA(emaA(emaA(cl(k),15),15),15);const t=e.map((v,i)=>i&&e[i-1]?10000*(v/e[i-1]-1):null);return {t,s:emaA(t,9)};}",
    "pineFile": "pine/TRIX.pine",
    "pineParity": "reference"
  },
  "DPO": {
    "nameFa": "نوسانگر قیمت بدون روند",
    "label": "DPO 20",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),m=smaA(c,20),sh=Math.floor(20/2)+1;return {d:c.map((_,i)=>i<sh||m[i]==null?null:c[i-sh]-m[i])};}",
    "pineFile": "pine/DPO.pine",
    "pineParity": "reference"
  },
  "COPP": {
    "nameFa": "منحنی کاپاک",
    "label": "Coppock 14/11/10",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);const roc=p=>c.map((v,i)=>i<p?null:100*(v/c[i-p]-1));const a=roc(14),b=roc(11);return {c:wma(a.map((v,i)=>v==null||b[i]==null?null:v+b[i]),10)};}",
    "pineFile": "pine/COPP.pine",
    "pineParity": "reference"
  },
  "PCTB": {
    "nameFa": "درصد B بولینگر",
    "label": "%B 20/2",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),m=smaA(c,20),s=std(c,20);return {b:c.map((v,i)=>m[i]==null||!s[i]?null:(v-(m[i]-2*s[i]))/(4*s[i]))};}",
    "pineFile": "pine/PCTB.pine",
    "pineParity": "reference"
  },
  "AO": {
    "nameFa": "نوسانگر شگفت‌انگیز",
    "label": "Awesome Osc 5/34",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const hl=k.map(x=>(x.h+x.l)/2);return {h:sub(smaA(hl,5),smaA(hl,34))};}",
    "pineFile": "pine/AO.pine",
    "pineParity": "reference"
  },
  "MOM": {
    "nameFa": "مومنتوم",
    "label": "Momentum 10",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);return {m:c.map((v,i)=>i<10?null:v-c[i-10])};}",
    "pineFile": "pine/MOM.pine",
    "pineParity": "reference"
  },
  "BOP": {
    "nameFa": "توازن قدرت",
    "label": "Balance of Power 14",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>({b:smaA(k.map(x=>x.h===x.l?0:(x.c-x.o)/(x.h-x.l)),14)})",
    "pineFile": "pine/BOP.pine",
    "pineParity": "reference"
  },
  "KER": {
    "nameFa": "نسبت کارایی کافمن",
    "label": "Kaufman ER 20",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);return {e:c.map((v,i)=>{if(i<20)return null;let p=0;for(let j=i-19;j<=i;j++)p+=Math.abs(c[j]-c[j-1]);return p?Math.abs(v-c[i-20])/p:0;})};}",
    "pineFile": "pine/KER.pine",
    "pineParity": "reference"
  },
  "RVI": {
    "nameFa": "شاخص نوسان نسبی",
    "label": "Relative Volatility Idx 10/14",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),s=std(c,10);const u=s.map((v,i)=>v==null||i===0?null:(c[i]>c[i-1]?v:0)),d=s.map((v,i)=>v==null||i===0?null:(c[i]<c[i-1]?v:0));const U=rma(u,14),D=rma(d,14);return {r:U.map((v,i)=>v==null||D[i]==null?null:(v+D[i]?100*v/(v+D[i]):50))};}",
    "pineFile": "pine/RVI.pine",
    "pineParity": "approximation"
  },
  "RVGI": {
    "nameFa": "شاخص توان نسبی (RVGI)",
    "label": "RVGI 10 (Relative Vigor)",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{/* v157 #348: Ehlers RVGI — symmetric 4-bar weighting of (C-O) and (H-L), SMA 10, signal = 4-bar weighted of RVGI itself */const n=k.length;const num=new Array(n).fill(null),den=new Array(n).fill(null);for(let i=3;i<n;i++){const a=j=>k[i-j].c-k[i-j].o,b=j=>k[i-j].h-k[i-j].l;num[i]=(a(0)+2*a(1)+2*a(2)+a(3))/6;den[i]=(b(0)+2*b(1)+2*b(2)+b(3))/6;}const P=10;const r=new Array(n).fill(null);for(let i=P+2;i<n;i++){let sn=0,sd=0,ok=true;for(let j=i-P+1;j<=i;j++){if(num[j]==null){ok=false;break;}sn+=num[j];sd+=den[j];}r[i]=ok&&sd?sn/sd:null;}const sg=r.map((v,i)=>i<3||[0,1,2,3].some(j=>r[i-j]==null)?null:(r[i]+2*r[i-1]+2*r[i-2]+r[i-3])/6);return {r,s:sg};}",
    "pineFile": "pine/RVGI.pine",
    "pineParity": "approximation"
  },
  "RSIB": {
    "nameFa": "RSI با میانگین، باند σ و شکست خط‌روند",
    "label": "RSI 14 + MA + σ bands + trendlines",
    "group": "mom",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const r=rsiA(cl(k),14),m=smaA(r.map(v=>v==null?null:v),14),s=std(r,14);const u=m.map((v,i)=>v==null||s[i]==null?null:v+s[i]),l=m.map((v,i)=>v==null||s[i]==null?null:v-s[i]);\n  /* auto trendlines on RSI pivots (len 5): descending highs → resistance; ascending lows → support; break → marker */\n  const mk=[];const rk=r.map((v,i)=>({h:v==null?-1:v,l:v==null?1e9:v,c:v}));const pv=piv(rk,5).filter(p=>r[p.i]!=null);const H=pv.filter(p=>p.t==='H'),Lo=pv.filter(p=>p.t==='L');\n  for(let a=1;a<H.length;a++){const p1=H[a-1],p2=H[a];if(!(p2.p<p1.p))continue;const sl=(p2.p-p1.p)/(p2.i-p1.i);for(let i=p2.i+5;i<k.length&&i<p2.i+120;i++){const lv=p2.p+sl*(i-p2.i);if(lv<5)break;if(r[i]!=null&&r[i]>lv&&r[i-1]<=p2.p+sl*(i-1-p2.i)){mk.push({t:k[i].t,side:'up',text:'Bull',color:G});break;}}}\n  for(let a=1;a<Lo.length;a++){const p1=Lo[a-1],p2=Lo[a];if(!(p2.p>p1.p))continue;const sl=(p2.p-p1.p)/(p2.i-p1.i);for(let i=p2.i+5;i<k.length&&i<p2.i+120;i++){const lv=p2.p+sl*(i-p2.i);if(lv>95)break;if(r[i]!=null&&r[i]<lv&&r[i-1]>=p2.p+sl*(i-1-p2.i)){mk.push({t:k[i].t,side:'dn',text:'Bear',color:R});break;}}}\n  return {r,m,u,l,_markers:last(mk,30)};}",
    "pineFile": "pine/RSIB.pine",
    "pineParity": "approximation"
  },
  "CONF": {
    "nameFa": "نوسانگر هم‌گرایی (دو خط ±۱۰۰)",
    "label": "Confluence Osc",
    "group": "sig",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k);const f=rsiA(c,7).map(v=>v==null?null:2*v-100),s=emaA(rsiA(c,14).map(v=>v==null?null:2*v-100),5);const mk=[];for(let i=2;i<k.length;i++){if(f[i-1]==null||s[i-1]==null)continue;const xu=f[i]>s[i]&&f[i-1]<=s[i-1],xd=f[i]<s[i]&&f[i-1]>=s[i-1];let was=0;for(let j=i-6;j<i;j++){if(j>0&&f[j]!=null){if(f[j]<-25)was=-1;if(f[j]>25)was=1;}}if(xu&&was===-1&&f[i]>-25)mk.push({t:k[i].t,side:'up',text:'▲',color:G});else if(xd&&was===1&&f[i]<25)mk.push({t:k[i].t,side:'dn',text:'▼',color:R});}return {f,s,_markers:last(mk,40)};}",
    "pineFile": "pine/CONF.pine",
    "pineParity": "approximation"
  },
  "TEC": {
    "nameFa": "ورود ترکیبی (هیستوگرام+کراس+خروج از باند)",
    "label": "Trend-Entry Composite",
    "group": "sig",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),f=emaA(c,12),s=emaA(c,26),m=sub(f,s),sg=emaA(m,9),h=sub(m,sg);const e9=emaA(c,9),e21=emaA(c,21);const bm=smaA(c,20),sd=std(c,20);const n=k.length;const mk=[],sh=[];let lastE=-99;for(let i=30;i<n;i++){if(h[i-1]==null||e21[i-1]==null||sd[i]==null)continue;const flipUp=h[i]>0&&h[i-1]<=0,flipDn=h[i]<0&&h[i-1]>=0;let xu=false,xd=false,exL=false,exU=false;for(let j=Math.max(1,i-4);j<=i;j++){if(e9[j]>e21[j]&&e9[j-1]<=e21[j-1])xu=true;if(e9[j]<e21[j]&&e9[j-1]>=e21[j-1])xd=true;if(c[j-1]<bm[j-1]-2*sd[j-1]&&c[j]>bm[j]-2*sd[j])exL=true;if(c[j-1]>bm[j-1]+2*sd[j-1]&&c[j]<bm[j]+2*sd[j])exU=true;}\n  let hu=false,hd=false;for(let j=Math.max(1,i-4);j<=i;j++){if(h[j]>0&&h[j-1]<=0)hu=true;if(h[j]<0&&h[j-1]>=0)hd=true;}\n  if(i-lastE>8&&((flipUp||xu||exL)&&hu&&xu&&(exL||c[i]>e21[i]))){mk.push({t:k[i].t,side:'up',text:'ENTRY',color:G});sh.push({k:'vband',t1:k[i].t,t2:k[i].t,fill:'rgba(38,166,154,.5)'});lastE=i;}\n  else if(i-lastE>8&&((flipDn||xd||exU)&&hd&&xd&&(exU||c[i]<e21[i]))){mk.push({t:k[i].t,side:'dn',text:'ENTRY',color:R});sh.push({k:'vband',t1:k[i].t,t2:k[i].t,fill:'rgba(239,83,80,.5)'});lastE=i;}}\n  return {h,_markers:last(mk,30)};}",
    "pineFile": "pine/TEC.pine",
    "pineParity": "approximation"
  },
  "CHO": {
    "nameFa": "نوسانگر چایکین",
    "label": "Chaikin Osc 3/10",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const a=IND.ADL.calc(k).a;return {c:sub(emaA(a,3),emaA(a,10))};}",
    "pineFile": "pine/CHO.pine",
    "pineParity": "reference"
  },
  "PVT": {
    "nameFa": "روند قیمت-حجم",
    "label": "Price Volume Trend",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{let p=0;return {p:k.map((b,i)=>{if(i)p+=(b.c/k[i-1].c-1)*(b.v||0);return p;})};}",
    "pineFile": "pine/PVT.pine",
    "pineParity": "reference"
  },
  "VOSC": {
    "nameFa": "نوسانگر حجم ٪",
    "label": "Volume Osc 5/10",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const v=vol(k),f=emaA(v,5),s=emaA(v,10);return {o:f.map((x,i)=>x==null||!s[i]?null:100*(x-s[i])/s[i])};}",
    "pineFile": "pine/VOSC.pine",
    "pineParity": "reference"
  },
  "EFI": {
    "nameFa": "شاخص نیروی الدر",
    "label": "Elder Force 13",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>({f:emaA(k.map((b,i)=>i?(b.c-k[i-1].c)*(b.v||0):null),13)})",
    "pineFile": "pine/EFI.pine",
    "pineParity": "reference"
  },
  "RVOL": {
    "nameFa": "حجم نسبی (÷ میانگین ۲۰)",
    "label": "Relative Volume 20",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const v=vol(k),m=smaA(v,20);return {r:v.map((x,i)=>m[i]?x/m[i]:null)};}",
    "pineFile": "pine/RVOL.pine",
    "pineParity": "reference"
  },
  "VEX": {
    "nameFa": "خستگی حجم (کلایمکس بعد از حرکت)",
    "label": "Volume Exhaustion",
    "group": "sig",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const v=vol(k),m=smaA(v,20),a=atrA(k,14),n=k.length;const r=v.map((x,i)=>m[i]?x/m[i]:null);const up=nul(n),dn=nul(n),mk=[];for(let i=6;i<n;i++){if(r[i]==null||a[i]==null)continue;const mv=k[i].c-k[i-5].c;if(r[i]>=2&&mv>=2*a[i]&&k[i].c<k[i].o+(k[i].h-k[i].l)*0.3){up[i]=r[i];mk.push({t:k[i].t,side:'dn',text:'EXH',color:O,shape:'circle'});}else if(r[i]>=2&&-mv>=2*a[i]&&k[i].c>k[i].l+(k[i].h-k[i].l)*0.7){dn[i]=r[i];mk.push({t:k[i].t,side:'up',text:'EXH',color:C,shape:'circle'});}}return {r,up,dn,_markers:last(mk,40)};}",
    "pineFile": "pine/VEX.pine",
    "pineParity": "approximation"
  },
  "HV": {
    "nameFa": "نوسان تاریخی سالانه ٪",
    "label": "Historical Vol 20",
    "group": "vola",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),lr=c.map((v,i)=>i?Math.log(v/c[i-1]):null),s=std(lr,20);const py=Math.sqrt(31557600000/tfms(k));return {h:s.map(v=>v==null?null:100*v*py)};}",
    "pineFile": "pine/HV.pine",
    "pineParity": "reference"
  },
  "BBW": {
    "nameFa": "پهنای بولینگر ٪",
    "label": "BB Width 20/2",
    "group": "vola",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),m=smaA(c,20),s=std(c,20);return {w:m.map((v,i)=>v==null||s[i]==null?null:400*s[i]/v)};}",
    "pineFile": "pine/BBW.pine",
    "pineParity": "reference"
  },
  "SD": {
    "nameFa": "انحراف معیار",
    "label": "StdDev 20",
    "group": "vola",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>({s:std(cl(k),20)})",
    "pineFile": "pine/SD.pine",
    "pineParity": "reference"
  },
  "CHOP": {
    "nameFa": "شاخص آشفتگی",
    "label": "Choppiness 14",
    "group": "vola",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const T=tr(k),s=sum(T,14),H=hh(k,14),Lo=ll(k,14);return {c:s.map((v,i)=>v==null||H[i]==null||H[i]===Lo[i]?null:100*Math.log10(v/(H[i]-Lo[i]))/Math.log10(14))};}",
    "pineFile": "pine/CHOP.pine",
    "pineParity": "reference"
  },
  "VTX": {
    "nameFa": "شاخص ورتکس",
    "label": "Vortex 14",
    "group": "trend",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const T=tr(k),vp=k.map((b,i)=>i?Math.abs(b.h-k[i-1].l):null),vm=k.map((b,i)=>i?Math.abs(b.l-k[i-1].h):null);const st=sum(T,14),sp=sum(vp,14),sm=sum(vm,14);return {p:sp.map((v,i)=>v==null||!st[i]?null:v/st[i]),m:sm.map((v,i)=>v==null||!st[i]?null:v/st[i])};}",
    "pineFile": "pine/VTX.pine",
    "pineParity": "reference"
  },
  "NR": {
    "nameFa": "کندل‌های کم‌دامنه NR7/NR4",
    "label": "NR7 / NR4 marker",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const mk=[];for(let i=7;i<k.length;i++){const rg=k[i].h-k[i].l;let n7=true,n4=true;for(let j=1;j<=6;j++){if(k[i-j].h-k[i-j].l<=rg){n7=false;if(j<=3)n4=false;}}if(n7)mk.push({t:k[i].t,side:'dn',text:'NR7',color:Y,shape:'circle',size:0.6});else if(n4)mk.push({t:k[i].t,side:'dn',text:'NR4',color:W,shape:'circle',size:0.5});}return {_markers:last(mk,80)};}",
    "pineFile": "pine/NR.pine",
    "pineParity": "reference"
  },
  "REG5": {
    "nameFa": "رژیم ۵حالته (روند/پولبک/رنج) + بازگشت تند",
    "label": "Regime 5-state + Sharp Reversal",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),e20=emaA(c,20),e50=emaA(c,50),a=atrA(k,14),r=rsiA(c,14),ad=adxA(k,14),n=k.length;const st=nul(n);const S={UP:nul(n),PB:nul(n),RG:nul(n),DN:nul(n),RT:nul(n)};\n  for(let i=0;i<n;i++){if(e50[i]==null||ad[i]==null||a[i]==null)continue;const slope=(e50[i]-e50[Math.max(0,i-10)])/a[i];let s;if(ad[i]<20&&Math.abs(slope)<0.6)s='RG';else if(slope>0&&c[i]>e50[i]*0.995)s=(c[i]<e20[i]||r[i]<45)?'PB':'UP';else if(slope<0&&c[i]<e50[i]*1.005)s=(c[i]>e20[i]||r[i]>55)?'RT':'DN';else s='RG';st[i]=s;S[s][i]=e20[i];if(i&&st[i-1]&&st[i-1]!==s)S[st[i-1]][i]=e20[i];}\n  const col={UP:'rgba(56,189,248,.06)',PB:'rgba(56,189,248,.16)',RG:'rgba(234,179,8,.08)',DN:'rgba(244,114,182,.06)',RT:'rgba(244,114,182,.16)'};const sh=[];let s0=null,t0=null;for(let i=0;i<n;i++){if(st[i]!==s0){if(s0)sh.push({k:'vband',t1:t0,t2:k[i].t,fill:col[s0]});s0=st[i];t0=k[i].t;}}if(s0)sh.push({k:'vband',t1:t0,t2:null,fill:col[s0]});\n  const mk=[];for(let i=5;i<n;i++){if(!st[i]||a[i]==null)continue;const drop=k[i-1].c-Math.max(...k.slice(i-4,i).map(x=>x.h)),pop=k[i-1].c-Math.min(...k.slice(i-4,i).map(x=>x.l));const bull=k[i].c>k[i].o&&k[i].c>k[i-1].h,bear=k[i].c<k[i].o&&k[i].c<k[i-1].l;if((st[i]==='PB'||st[i]==='RG')&&drop<=-2*a[i]&&bull&&r[i]<55)mk.push({t:k[i].t,side:'up',text:'Buy',color:B});if((st[i]==='RT'||st[i]==='RG')&&pop>=2*a[i]&&bear&&r[i]>45)mk.push({t:k[i].t,side:'dn',text:'Sell',color:PK});}\n  return {UP:S.UP,PB:S.PB,RG:S.RG,DN:S.DN,RT:S.RT,_shapes:last(sh,200),_markers:last(mk,40)};}",
    "pineFile": "pine/REG5.pine",
    "pineParity": "approximation"
  },
  "LVL": {
    "nameFa": "سطوح نقدینگی با امتیاز قدرت، سوییپ، شکست/ری‌تست",
    "label": "Liquidity Levels + Strength",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14),A=a[n-1]||a.find(x=>x)||1;const from=Math.max(0,n-500);const pv=piv(k,10,from);const sh=[],mk=[];const levels=[];\n  for(const p of pv){const isH=p.t==='H';let touches=0,broken=-1,sweeps=0,lastSweepI=-1;for(let i=p.i+11;i<n;i++){const b=k[i];const through=isH?b.h>p.p:b.l<p.p,closeBeyond=isH?b.c>p.p:b.c<p.p;if(closeBeyond){broken=i;break;}if(through){sweeps++;lastSweepI=i;mk.push({t:b.t,side:isH?'dn':'up',text:'sweep',color:Y,shape:'circle',size:0.6});}else if((isH?p.p-b.h:b.l-p.p)<=0.15*A)touches++;}\n   const age=(broken<0?n-1:broken)-p.i;const score=Math.min(5,1+Math.min(2,touches)+(age>60?1:0)+(sweeps?1:0));levels.push({...p,touches,sweeps,broken,age,score});}\n  const alive=levels.filter(l=>l.broken<0).slice(-14),dead=levels.filter(l=>l.broken>=0).slice(-6);\n  alive.forEach(l=>{const al=0.35+0.13*l.score;const co=l.t==='H'?'rgba(239,83,80,'+al+')':'rgba(38,166,154,'+al+')';sh.push({k:'hl',t1:k[l.i].t,t2:null,p:l.p,color:co,w:l.score>=4?2:1,text:(l.t==='H'?'R':'S')+' ×'+l.touches+(l.sweeps?' ⚡'+l.sweeps:'')+' '+'★'.repeat(l.score)+' '+l.age+'b'});});\n  dead.forEach(l=>{const co=l.t==='H'?'rgba(239,83,80,.35)':'rgba(38,166,154,.35)';sh.push({k:'hl',t1:k[l.i].t,t2:k[l.broken].t,p:l.p,color:co,dash:true});mk.push({t:k[l.broken].t,side:l.t==='H'?'up':'dn',text:'BRK',color:W,shape:'square',size:0.6});\n   for(let i=l.broken+1;i<Math.min(n,l.broken+40);i++){const b=k[i];const back=l.t==='H'?(b.l<=l.p+0.2*A&&b.c>l.p):(b.h>=l.p-0.2*A&&b.c<l.p);if(back){mk.push({t:b.t,side:l.t==='H'?'up':'dn',text:'PB',color:C,size:0.8});break;}}});\n  return {_shapes:sh,_markers:last(mk,60)};}",
    "pineFile": "pine/LVL.pine",
    "pineParity": "approximation"
  },
  "EQ": {
    "nameFa": "سقف/کف برابر (EQH/EQL)",
    "label": "Equal Highs / Lows",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14),A=a[n-1]||1;const pv=piv(k,5,Math.max(0,n-400));const sh=[];const H=pv.filter(p=>p.t==='H'),Lo=pv.filter(p=>p.t==='L');const scan=(arr,isH)=>{for(let i=1;i<arr.length;i++){const p1=arr[i-1],p2=arr[i];if(Math.abs(p1.p-p2.p)<=0.15*A){const lv=isH?Math.max(p1.p,p2.p):Math.min(p1.p,p2.p);let brk=null;for(let j=p2.i+6;j<n;j++){if(isH?k[j].c>lv:k[j].c<lv){brk=j;break;}}sh.push({k:'hl',t1:k[p1.i].t,t2:brk==null?null:k[brk].t,p:lv,color:isH?R:G,dash:true,text:(isH?'EQH':'EQL')+(brk==null?'':' ✗'),left:true});}}};scan(H,true);scan(Lo,false);return {_shapes:last(sh,16)};}",
    "pineFile": "pine/EQ.pine",
    "pineParity": "approximation"
  },
  "RNG": {
    "nameFa": "تشخیص رنج (باکس + EQ + پرمیوم/دیسکانت)",
    "label": "Range Detector",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14);const sh=[],mk=[];let i=20;const boxes=[];while(i<n){if(a[i]==null){i++;continue;}const hi=hlN(k,i-19,i,'h'),lo=hlN(k,i-19,i,'l');if(hi-lo<3.2*a[i]){let j=i,H=hi,Lo=lo;while(j+1<n){const b=k[j+1];if(b.h>Lo+3.6*a[i]&&b.h>H||b.l<H-3.6*a[i]&&b.l<Lo)break;H=Math.max(H,b.h);Lo=Math.min(Lo,b.l);j++;}const start=i-19;boxes.push({s:start,e:j,H,Lo,live:j===n-1});i=j+1;}else i++;}\n  last(boxes,6).forEach(bx=>{const t1=k[bx.s].t,t2=bx.live?null:k[bx.e].t,eq=(bx.H+bx.Lo)/2;sh.push({k:'box',t1,t2,p1:bx.H,p2:bx.H-(bx.H-bx.Lo)*0.25,fill:'rgba(239,83,80,.10)'});sh.push({k:'box',t1,t2,p1:bx.Lo,p2:bx.Lo+(bx.H-bx.Lo)*0.25,fill:'rgba(38,166,154,.10)'});sh.push({k:'box',t1,t2,p1:bx.H,p2:bx.Lo,fill:'rgba(0,0,0,0)',stroke:W,dash:!bx.live,text:'Range '+(bx.e-bx.s+1)+'b'});sh.push({k:'hl',t1,t2,p:eq,color:W,dash:true,text:'EQ',left:true});if(!bx.live&&bx.e+1<n){const b=k[bx.e+1];mk.push({t:b.t,side:b.c>bx.H?'up':'dn',text:'BO',color:b.c>bx.H?G:R});}});\n  return {_shapes:sh,_markers:mk};}",
    "pineFile": "pine/RNG.pine",
    "pineParity": "approximation"
  },
  "PDA": {
    "nameFa": "نواحی پرمیوم / تعادل / دیسکانت",
    "label": "Premium / Discount Arrays 50",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(n<52)return {_shapes:[]};const hi=hlN(k,n-50,n-1,'h'),lo=hlN(k,n-50,n-1,'l'),rg=hi-lo,t1=k[n-50].t;const sh=[{k:'box',t1,t2:null,p1:hi,p2:hi-rg*0.05,fill:'rgba(239,83,80,.22)',text:'Premium',tc:R},{k:'box',t1,t2:null,p1:hi-rg*0.05,p2:lo+rg*0.5+rg*0.025,fill:'rgba(239,83,80,.06)'},{k:'box',t1,t2:null,p1:lo+rg*0.525,p2:lo+rg*0.475,fill:'rgba(148,163,184,.25)',text:'Equilibrium',tc:W},{k:'box',t1,t2:null,p1:lo+rg*0.475,p2:lo+rg*0.05,fill:'rgba(38,166,154,.06)'},{k:'box',t1,t2:null,p1:lo+rg*0.05,p2:lo,fill:'rgba(38,166,154,.22)',text:'Discount',tc:G},{k:'hl',t1,t2:null,p:lo+rg*0.5,color:W,dash:true}];return {_shapes:sh};}",
    "pineFile": "pine/PDA.pine",
    "pineParity": "approximation"
  },
  "VOB": {
    "nameFa": "اردربلاک حجمی (سهم خرید/فروش)",
    "label": "Volumetric Order Blocks",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14);const from=Math.max(0,n-600);const pv=piv(k,5,from);const obs=[];let lastPH=null,lastPL=null;const pvAt={};pv.forEach(p=>{(pvAt[p.i+5]=pvAt[p.i+5]||[]).push(p);});\n  for(let i=from+6;i<n;i++){(pvAt[i]||[]).forEach(p=>{if(p.t==='H')lastPH=p;else lastPL=p;});const c=k[i].c;\n   if(lastPH&&c>lastPH.p){let ix=i,lo=Infinity;for(let j=lastPH.i;j<i;j++)if(k[j].l<lo){lo=k[j].l;ix=j;}let tv=0,bv=0;for(let j=ix;j<=i;j++){tv+=k[j].v||0;if(k[j].c>=k[j].o)bv+=k[j].v||0;}const A=a[ix]||a[i]||1;const top=Math.min(k[ix].h,k[ix].l+A),bot=k[ix].l;obs.push({side:'BULL',i:ix,top,bot,tv,share:tv?bv/tv:0.5,born:i,mit:null,dead:null});lastPH=null;}\n   if(lastPL&&c<lastPL.p){let ix=i,hi=-Infinity;for(let j=lastPL.i;j<i;j++)if(k[j].h>hi){hi=k[j].h;ix=j;}let tv=0,bv=0;for(let j=ix;j<=i;j++){tv+=k[j].v||0;if(k[j].c>=k[j].o)bv+=k[j].v||0;}const A=a[ix]||a[i]||1;const bot=Math.max(k[ix].l,k[ix].h-A),top=k[ix].h;obs.push({side:'BEAR',i:ix,top,bot,tv,share:tv?bv/tv:0.5,born:i,mit:null,dead:null});lastPL=null;}\n   obs.forEach(o=>{if(o.dead!=null||i<=o.born)return;const b=k[i];if(o.side==='BULL'){if(b.c<o.bot)o.dead=i;else if(b.l<=o.top&&o.mit==null)o.mit=i;}else{if(b.c>o.top)o.dead=i;else if(b.h>=o.bot&&o.mit==null)o.mit=i;}});}\n  const sh=[];const live=obs.filter(o=>o.dead==null);const bull=live.filter(o=>o.side==='BULL').slice(-4),bear=live.filter(o=>o.side==='BEAR').slice(-4);[...bull,...bear].forEach(o=>{const co=o.side==='BULL'?G:R;const buy=Math.round(100*o.share);sh.push({k:'box',t1:k[o.i].t,t2:null,p1:o.top,p2:o.bot,fill:o.side==='BULL'?'rgba(38,166,154,.14)':'rgba(239,83,80,.14)',stroke:o.mit!=null?co:undefined,dash:o.mit!=null,mid:true,text:(o.side==='BULL'?'OB▲ ':'OB▼ ')+fmt(o.tv)+' · buy '+buy+'% / sell '+(100-buy)+'%'+(o.mit!=null?' · touched':''),tc:co});\n   /* buy/sell activity bar inside the box (left edge) */\n   const hgt=o.top-o.bot;sh.push({k:'box',t1:k[o.i].t,t2:k[Math.min(n-1,o.i+2)].t,p1:o.bot+hgt*o.share,p2:o.bot,fill:'rgba(38,166,154,.55)'});sh.push({k:'box',t1:k[o.i].t,t2:k[Math.min(n-1,o.i+2)].t,p1:o.top,p2:o.bot+hgt*o.share,fill:'rgba(239,83,80,.55)'});});\n  return {_shapes:sh};}",
    "pineFile": "pine/VOB.pine",
    "pineParity": "approximation"
  },
  "VP": {
    "nameFa": "پروفایل حجم دوره‌ای (VAH/POC/VAL + POC دست‌نخورده)",
    "label": "Volume Profile per period (VAH/POC/VAL + virgin POCs)",
    "group": "smc",
    "pane": "main",
    "params": {
      "per": {
        "d": "D",
        "opts": [
          "D",
          "W",
          "M"
        ],
        "fa": "دوره",
        "en": "Period"
      },
      "bins": {
        "d": 24,
        "min": 8,
        "max": 64,
        "step": 1,
        "fa": "تعداد سطل",
        "en": "Bins"
      },
      "va": {
        "d": 70,
        "min": 50,
        "max": 95,
        "step": 5,
        "fa": "ناحیهٔ ارزش ٪",
        "en": "Value area %"
      },
      "hist": {
        "d": 8,
        "min": 1,
        "max": 20,
        "step": 1,
        "fa": "تعداد دورهٔ گذشته",
        "en": "Past periods"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{P=P||{};const n=k.length;if(n<20)return {_shapes:[]};const per=P.per||'D',bins=P.bins||24,vaF=(P.va||70)/100,hist=P.hist||8;\n  const pid=t=>{const d=new Date(t);if(per==='M')return d.getUTCFullYear()*12+d.getUTCMonth();if(per==='W'){const day=Math.floor(t/864e5);return Math.floor((day+3)/7);}return Math.floor(t/864e5);};\n  const periods=[];let cur=null;for(let i=0;i<n;i++){const id=pid(k[i].t);if(!cur||cur.id!==id){cur={id,a:i,b:i};periods.push(cur);}else cur.b=i;}\n  const prof=(a,b)=>{let hi=-Infinity,lo=Infinity,tot=0;for(let i=a;i<=b;i++){hi=Math.max(hi,k[i].h);lo=Math.min(lo,k[i].l);tot+=k[i].v||0;}if(!(hi>lo)||!tot)return null;const step=(hi-lo)/bins;const vol=new Array(bins).fill(0);\n    for(let i=a;i<=b;i++){const x=k[i];const v=x.v||0;const r=x.h-x.l;if(r<=0){const j=Math.min(bins-1,Math.floor((x.c-lo)/step));vol[j]+=v;continue;}const j0=Math.floor((x.l-lo)/step),j1=Math.min(bins-1,Math.floor((x.h-lo)/step));const per_=v/(j1-j0+1);for(let j=j0;j<=j1;j++)vol[j]+=per_;}\n    let poc=0;for(let j=1;j<bins;j++)if(vol[j]>vol[poc])poc=j;let acc=vol[poc],u=poc,d=poc;while(acc<tot*vaF&&(u<bins-1||d>0)){const up=u<bins-1?vol[u+1]:-1,dn=d>0?vol[d-1]:-1;if(up>=dn){u++;acc+=up;}else{d--;acc+=dn;}}\n    return {hi,lo,step,vol,tot,poc:lo+(poc+0.5)*step,vah:lo+(u+1)*step,val:lo+d*step,max:Math.max(...vol)};};\n  const sh=[];const last=periods[periods.length-1];const past=periods.slice(0,-1);const shown=past.slice(-hist);\n  const span=last.b>last.a?k[last.b].t-k[last.a].t:(k[1].t-k[0].t)*10;\n  shown.forEach(p=>{const pr=prof(p.a,p.b);if(!pr)return;const t1=k[p.a].t,t2=k[p.b].t;const w=t2-t1||span;\n    sh.push({k:'box',t1,t2,p1:pr.vah,p2:pr.val,fill:'rgba(96,165,250,.08)',stroke:'rgba(96,165,250,.35)'});\n    pr.vol.forEach((v,j)=>{if(!v)return;const f=v/pr.max;const y1=pr.lo+j*pr.step,y2=y1+pr.step;const inVA=y1>=pr.val-1e-9&&y2<=pr.vah+1e-9;sh.push({k:'box',t1,t2:t1+w*0.45*f,p1:y2,p2:y1,fill:inVA?'rgba(96,165,250,.28)':'rgba(148,163,184,.16)'});});\n    sh.push({k:'hl',t1,t2,p:pr.poc,color:'#f59e0b',w:1,dash:true});\n    /* virgin POC: untouched after the period ended */\n    let touched=false;for(let i=p.b+1;i<n;i++){if(k[i].l<=pr.poc&&k[i].h>=pr.poc){touched=true;break;}}\n    if(!touched)sh.push({k:'hl',t1:t2,t2:null,p:pr.poc,color:'#f59e0b',w:1,text:'VPOC',tc:'#f59e0b'});});\n  const dv=prof(last.a,last.b);if(dv){const t1=k[last.a].t;sh.push({k:'box',t1,t2:null,p1:dv.vah,p2:dv.val,fill:'rgba(167,139,250,.06)',stroke:'rgba(167,139,250,.5)',dash:true,text:'VA '+per,tc:P});dv.vol.forEach((v,j)=>{if(!v)return;const f=v/dv.max;const y1=dv.lo+j*dv.step;sh.push({k:'box',t1,t2:t1+span*0.45*f,p1:y1+dv.step,p2:y1,fill:'rgba(167,139,250,.22)'});});sh.push({k:'hl',t1,t2:null,p:dv.poc,color:'#a78bfa',w:1,dash:true,text:'POC',tc:'#a78bfa'});}\n  return {_shapes:sh};}",
    "pineFile": "pine/VP.pine",
    "pineParity": "approximation"
  },
  "VRVP": {
    "nameFa": "پروفایل حجم محدودهٔ قابل‌مشاهده (VRVP)",
    "label": "Visible Range Volume Profile (VRVP)",
    "group": "vol",
    "pane": "main",
    "params": {
      "bins": {
        "d": 32,
        "min": 8,
        "max": 120,
        "step": 1,
        "fa": "تعداد ردیف‌ها",
        "en": "Rows"
      },
      "va": {
        "d": 70,
        "min": 50,
        "max": 95,
        "step": 5,
        "fa": "ناحیهٔ ارزش ٪",
        "en": "Value area %"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "()=>({_visibleRangeProfile:true})",
    "pineFile": "pine/VRVP.pine",
    "pineParity": "approximation"
  },
  "FVG": {
    "nameFa": "شکاف ارزش منصفانه با ابطال ۵۰٪ + شکاف معکوس",
    "label": "Fair Value Gaps + Opening Gaps (CE mitigation) + iFVG",
    "group": "smc",
    "pane": "main",
    "params": {
      "inv": {
        "d": "on",
        "opts": [
          "on",
          "off"
        ],
        "fa": "شکاف معکوس (iFVG)",
        "en": "Inverted FVG (iFVG)"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,PP)=>{const n=k.length,a=atrA(k,14);const gaps=[];for(let i=Math.max(2,n-500);i<n;i++){const A=a[i];if(!A)continue;const p=k[i-2],b=k[i];if(p.h<b.l&&b.l-p.h>=0.15*A)gaps.push({side:'BULL',i,top:b.l,bot:p.h,mit:null,full:null});else if(p.l>b.h&&p.l-b.h>=0.15*A)gaps.push({side:'BEAR',i,top:p.l,bot:b.h,mit:null,full:null});/* v130: opening gaps (prev close ↔ this open, ≥0.3×ATR) */const q=k[i-1];if(b.o-q.c>=0.3*A&&b.l>q.c)gaps.push({side:'BULL',i,top:Math.min(b.o,b.l),bot:q.c,mit:null,full:null,og:true});else if(q.c-b.o>=0.3*A&&b.h<q.c)gaps.push({side:'BEAR',i,top:q.c,bot:Math.max(b.o,b.h),mit:null,full:null,og:true});}\n  gaps.forEach(g=>{const ce=(g.top+g.bot)/2;for(let j=g.i+1;j<n;j++){const b=k[j];if(g.side==='BULL'){if(g.mit==null&&b.l<=ce)g.mit=j;if(b.l<=g.bot){g.full=j;break;}}else{if(g.mit==null&&b.h>=ce)g.mit=j;if(b.h>=g.top){g.full=j;break;}}}});\n  /* v144 #287 iFVG: a gap that is fully traded through flips role (bull gap broken down → resistance, bear gap broken up → support) until price closes back through it */\n  const inv=[];if(!PP||PP.inv!=='off'){gaps.filter(g=>g.full!=null).slice(-12).forEach(g=>{let dead=null;for(let j=g.full+1;j<n;j++){const b=k[j];if(g.side==='BULL'?b.c>g.top:b.c<g.bot){dead=j;break;}}if(dead==null)inv.push(g);});}\n  const sh=[];const open=gaps.filter(g=>g.mit==null).slice(-8),mitd=gaps.filter(g=>g.mit!=null&&g.full==null).slice(-4);inv.slice(-5).forEach(g=>{sh.push({k:'box',t1:k[g.full].t,t2:null,p1:g.top,p2:g.bot,fill:g.side==='BULL'?'rgba(239,83,80,.10)':'rgba(38,166,154,.10)',stroke:g.side==='BULL'?'rgba(239,83,80,.6)':'rgba(38,166,154,.6)',dash:true,text:'iFVG'+(g.side==='BULL'?'▼':'▲'),tc:g.side==='BULL'?R:G});});open.forEach(g=>{sh.push({k:'box',t1:k[g.i].t,t2:null,p1:g.top,p2:g.bot,fill:g.side==='BULL'?'rgba(38,166,154,.18)':'rgba(239,83,80,.18)',mid:true,text:(g.og?'OG':'FVG')+(g.side==='BULL'?'▲':'▼'),tc:g.side==='BULL'?G:R});});mitd.forEach(g=>{sh.push({k:'box',t1:k[g.i].t,t2:k[g.mit].t,p1:g.top,p2:g.bot,fill:g.side==='BULL'?'rgba(38,166,154,.07)':'rgba(239,83,80,.07)',stroke:'rgba(148,163,184,.4)',dash:true,text:'FVG CE✓',tc:W});});return {_shapes:sh};}",
    "pineFile": "pine/FVG.pine",
    "pineParity": "approximation"
  },
  "MSB": {
    "nameFa": "شکست ساختار BOS/CHoCH با تأیید فیبو + اردربلاک",
    "label": "Market Structure (BOS/CHoCH) + OB",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,from=Math.max(0,n-600);const Z=zz(piv(k,9,from));const sh=[],mk=[];let trend=0;const obs=[];const confirmed=Z.map(p=>p.i+9);\n  let lastH=null,lastL=null,zi=0;for(let i=from+10;i<n;i++){while(zi<Z.length&&confirmed[zi]<=i){const p=Z[zi];if(p.t==='H')lastH={...p,brk:false};else lastL={...p,brk:false};zi++;}const c=k[i].c;\n   if(lastH&&!lastH.brk&&lastL){/* fib-factor confirmation (EmreKb style): close must exceed the level by 0.273 × ¼ of the last leg */const need=lastH.p+0.273*(lastH.p-lastL.p)*0.25;if(c>lastH.p&&c>=need){{lastH.brk=true;const typ=trend<=0?'CHoCH':'BOS';trend=1;sh.push({k:'seg',t1:k[lastH.i].t,p1:lastH.p,t2:k[i].t,p2:lastH.p,color:G,dash:typ==='BOS',text:typ+'▲'});\n     let ox=-1;for(let j=i-1;j>=lastL.i;j--){if(k[j].c<k[j].o){ox=j;break;}}if(ox>=0)obs.push({side:'BULL',i:ox,top:k[ox].h,bot:k[ox].l,dead:null});}}}\n   if(lastL&&!lastL.brk&&lastH){const need=lastL.p-0.273*(lastH.p-lastL.p)*0.25;if(c<=need&&c<lastL.p){lastL.brk=true;const typ=trend>=0?'CHoCH':'BOS';trend=-1;sh.push({k:'seg',t1:k[lastL.i].t,p1:lastL.p,t2:k[i].t,p2:lastL.p,color:R,dash:typ==='BOS',text:typ+'▼'});let ox=-1;for(let j=i-1;j>=lastH.i;j--){if(k[j].c>k[j].o){ox=j;break;}}if(ox>=0)obs.push({side:'BEAR',i:ox,top:k[ox].h,bot:k[ox].l,dead:null});}}\n   obs.forEach(o=>{if(o.dead!=null||i<=o.i+1)return;if(o.side==='BULL'?k[i].c<o.bot:k[i].c>o.top)o.dead=i;});}\n  obs.filter(o=>o.dead==null).slice(-6).forEach(o=>sh.push({k:'box',t1:k[o.i].t,t2:null,p1:o.top,p2:o.bot,fill:o.side==='BULL'?'rgba(38,166,154,.12)':'rgba(239,83,80,.12)',stroke:o.side==='BULL'?G:R,text:o.side==='BULL'?'BU-OB':'BE-OB'}));\n  return {_shapes:last(sh,40)};}",
    "pineFile": "pine/MSB.pine",
    "pineParity": "approximation"
  },
  "SQZB": {
    "nameFa": "باکس فشردگی با تفکیک حجم خرید/فروش و جهت شکست",
    "label": "Squeeze Breakout Box",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,c=cl(k),m=smaA(c,20),s=std(c,20);const bw=m.map((v,i)=>v==null||s[i]==null?null:4*s[i]/v);const rk=bw.map((v,i)=>{if(v==null||i<120)return null;let lo=0,cnt=0;for(let j=i-119;j<=i;j++){if(bw[j]!=null){cnt++;if(bw[j]<=v)lo++;}}return cnt?lo/cnt:null;});const sh=[],mk=[];const boxes=[];let i=0;while(i<n){if(rk[i]!=null&&rk[i]<0.2){let j=i;while(j+1<n&&rk[j+1]!=null&&rk[j+1]<0.3)j++;if(j-i+1>=5){let H=-Infinity,Lo=Infinity,bv=0,sv=0;for(let q=i;q<=j;q++){H=Math.max(H,k[q].h);Lo=Math.min(Lo,k[q].l);if(k[q].c>=k[q].o)bv+=k[q].v||0;else sv+=k[q].v||0;}let brk=null,dir=0;for(let q=j+1;q<n;q++){if(k[q].c>H){brk=q;dir=1;break;}if(k[q].c<Lo){brk=q;dir=-1;break;}}boxes.push({s:i,e:j,H,Lo,bv,sv,brk,dir});}i=j+1;}else i++;}\n  last(boxes,5).forEach(b=>{const t2=b.brk==null?null:k[b.brk].t;sh.push({k:'box',t1:k[b.s].t,t2,p1:b.H,p2:b.Lo,fill:'rgba(234,179,8,.10)',stroke:Y,dash:b.brk==null,mid:true,text:'Squeeze · buy '+fmt(b.bv)+' / sell '+fmt(b.sv),tc:Y});if(b.brk!=null)mk.push({t:k[b.brk].t,side:b.dir>0?'up':'dn',text:'Break',color:b.dir>0?G:R,size:1});});return {_shapes:sh,_markers:mk};}",
    "pineFile": "pine/SQZB.pine",
    "pineParity": "approximation"
  },
  "TL": {
    "nameFa": "خط‌روند خودکار v2 (امتیاز: تاچ ×۱۰ − عبور ×۱۵، الماس = اولین کندل قابل استفاده)",
    "label": "Auto Trendlines v2 (scored: touches×10 − crossings×15)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(n<80||!piv)return {_shapes:[]};const a=atrA(k,14);const pv=piv(k,8,Math.max(0,n-300));const H=pv.filter(p=>p.t==='H').slice(-8),Lo=pv.filter(p=>p.t==='L').slice(-8);const sh=[],mk=[];const An=a[n-1]||1;\n  const scoreLine=(p1,p2,isH)=>{const sl=(p2.p-p1.p)/(p2.i-p1.i);const A=a[p2.i]||An;const z=0.15*A;let touches=0,cross=0,brk=null,lastTouch=-9,accepted=p2.i+8;\n    for(let i=p1.i;i<n;i++){const lv=p1.p+sl*(i-p1.i);const b=k[i];const bodyHi=Math.max(b.o,b.c),bodyLo=Math.min(b.o,b.c);\n      if(isH){if(b.c>lv+z){if(i>p2.i){brk=i;break;}else{cross++;continue;}}const wick=b.h;const touch=wick>=lv-z&&wick<=lv+2*z&&bodyHi<=lv+z;const crossing=(bodyHi>lv+z)||(wick>lv+2*z);if(crossing)cross++;else if(touch){if(i-lastTouch>1)touches++;lastTouch=i;}}\n      else{if(b.c<lv-z){if(i>p2.i){brk=i;break;}else{cross++;continue;}}const wick=b.l;const touch=wick<=lv+z&&wick>=lv-2*z&&bodyLo>=lv-z;const crossing=(bodyLo<lv-z)||(wick<lv-2*z);if(crossing)cross++;else if(touch){if(i-lastTouch>1)touches++;lastTouch=i;}}}\n    const now=p1.p+sl*(n-1-p1.i);const dist=Math.abs(now-k[n-1].c)/An;return {p1,p2,sl,touches,cross,brk,score:touches*10-cross*15,dist,isH,accepted};};\n  const best=(arr,isH)=>{let out=[];for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){const r=scoreLine(arr[i],arr[j],isH);if(r.touches>=3&&r.cross<=2)out.push(r);}\n    const live=out.filter(r=>r.brk==null&&r.dist<=6).sort((x,y)=>y.score-x.score||y.p2.i-x.p2.i)[0];const broken=out.filter(r=>r.brk!=null).sort((x,y)=>y.brk-x.brk)[0];return {live,broken};};\n  [best(H,true),best(Lo,false)].forEach(({live,broken},q)=>{const isH=q===0;const co=isH?R:G;\n    if(live){const l=live;const accI=Math.min(n-1,l.accepted);const pa=l.p1.p+l.sl*(accI-l.p1.i),pe=l.p1.p+l.sl*(n-1-l.p1.i);\n      sh.push({k:'seg',t1:k[l.p1.i].t,p1:l.p1.p,t2:k[accI].t,p2:pa,color:'rgba(148,163,184,.5)',dash:true,w:1});\n      sh.push({k:'seg',t1:k[accI].t,p1:pa,t2:k[n-1].t,p2:pe,color:co,w:l.score>=40?2:1,ext:true,text:(isH?'R':'S')+' ×'+l.touches+(l.cross?' ⤫'+l.cross:'')+' · '+l.score});\n      mk.push({t:k[accI].t,side:isH?'up':'dn',text:'◆ usable',color:co,shape:'circle',size:0.5});}\n    if(broken){const l=broken;sh.push({k:'seg',t1:k[l.p1.i].t,p1:l.p1.p,t2:k[l.brk].t,p2:l.p1.p+l.sl*(l.brk-l.p1.i),color:'rgba(148,163,184,.6)',dash:true,w:1,text:(isH?'R':'S')+' ×'+l.touches+' broken'});}});\n  return {_shapes:sh,_markers:mk};}",
    "pineFile": "pine/TL.pine",
    "pineParity": "approximation"
  },
  "WOLFE": {
    "nameFa": "گوه / موج ولف با خط EPA و پلن (بتا)",
    "label": "Wedge / Wolfe Wave (beta)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14),A=a[n-1]||1;const Z=zz(piv(k,6,Math.max(0,n-400)));if(Z.length<5)return {_shapes:[]};const sh=[];const pts=Z.slice(-5);const [p1,p2,p3,p4,p5]=pts;const bear=p1.t==='H'&&p3.p>p1.p&&p5.p>p3.p&&p4.p>p2.p&&((p4.p-p2.p)/(p4.i-p2.i))>((p3.p-p1.p)/(p3.i-p1.i));const bull=p1.t==='L'&&p3.p<p1.p&&p5.p<p3.p&&p4.p<p2.p&&((p4.p-p2.p)/(p4.i-p2.i))<((p3.p-p1.p)/(p3.i-p1.i));if(!bear&&!bull)return {_shapes:[]};\n  const co=bear?R:G;sh.push({k:'seg',t1:k[p1.i].t,p1:p1.p,t2:k[p5.i].t,p2:p1.p+(p3.p-p1.p)/(p3.i-p1.i)*(p5.i-p1.i),color:co,w:2,ext:true});sh.push({k:'seg',t1:k[p2.i].t,p1:p2.p,t2:k[p4.i].t,p2:p4.p,color:co,w:2,ext:true});sh.push({k:'seg',t1:k[p1.i].t,p1:p1.p,t2:k[p4.i].t,p2:p4.p,color:C,dash:true,ext:true,text:'EPA'});pts.forEach((p,q)=>sh.push({k:'txt',t:k[p.i].t,p:p.p,text:String(q+1),color:co,above:p.t==='H'}));\n  const sl24=(p4.p-p2.p)/(p4.i-p2.i);const entry=p2.p+sl24*(n-1-p2.i);const stop=bear?p5.p+A:p5.p-A;const Rr=Math.abs(entry-stop);const epa=p1.p+(p4.p-p1.p)/(p4.i-p1.i)*(n-1-p1.i);const tp1=bear?entry-0.382*(p5.p-p2.p):entry+0.382*(p2.p-p5.p);const broken=bear?k[n-1].c<entry:k[n-1].c>entry;\n  const t0=k[n-1].t;sh.push({k:'hl',t1:t0,t2:null,p:stop,color:R,text:'STOP '+stop.toFixed(2)});sh.push({k:'hl',t1:t0,t2:null,p:entry,color:W,text:(broken?'✓ ':'')+'Entry (2-4 line) '+entry.toFixed(2)});sh.push({k:'hl',t1:t0,t2:null,p:tp1,color:G,dash:true,text:'TP1 38.2% · '+(Math.abs(entry-tp1)/Rr).toFixed(1)+'R'});sh.push({k:'hl',t1:t0,t2:null,p:epa,color:C,dash:true,text:'TP2 EPA · '+(Math.abs(entry-epa)/Rr).toFixed(1)+'R'});/* v130: TP3 = wedge apex (intersection of 1-3 and 2-4 lines) ; broadening (diverging lines) → measured-move targets W×0.618 / 1 / 1.618 ; weak-RR warning */\n  {const s13=(p3.p-p1.p)/(p3.i-p1.i);const den=s13-sl24;const apexI=den?(p2.p-p1.p+s13*p1.i-sl24*p2.i)/den:null;const apexP=apexI!=null?p1.p+s13*(apexI-p1.i):null;const converging=apexI!=null&&apexI>p5.i;if(converging&&apexP!=null)sh.push({k:'hl',t1:t0,t2:null,p:apexP,color:P,dash:true,text:'TP3 apex · '+(Math.abs(entry-apexP)/Rr).toFixed(1)+'R'});\n   if(!converging){const Wd=Math.abs(p4.p-p3.p);[0.618,1,1.618].forEach((m,q)=>{const tp=bear?entry-Wd*m:entry+Wd*m;sh.push({k:'hl',t1:t0,t2:null,p:tp,color:P,dash:true,text:'Broadening TP'+(q+1)+' W×'+m+' · '+(Math.abs(entry-tp)/Rr).toFixed(1)+'R'});});}\n   if(Math.abs(entry-tp1)/Rr<1)sh.push({k:'txt',t:t0,p:entry,text:'⚠ R:R ضعیف (TP1 < 1R)',color:Y,above:!bear,bg:'rgba(0,0,0,.55)'});}sh.push({k:'txt',t:k[p5.i].t,p:p5.p,text:(bear?'RISING WEDGE / BEARISH WOLFE':'FALLING WEDGE / BULLISH WOLFE')+(broken?' · broken':' · waiting'),color:co,above:bear,bg:'rgba(0,0,0,.55)'});\n  return {_shapes:sh};}",
    "pineFile": "pine/WOLFE.pine",
    "pineParity": "approximation"
  },
  "VCP": {
    "nameFa": "الگوی انقباض نوسان (VCP) و پایه",
    "label": "VCP / Base Finder",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,v=vol(k),v10=smaA(v,10),v50=smaA(v,50);const Z=zz(piv(k,5,Math.max(0,n-400)));const sh=[],mk=[];\n  /* contractions: successive H→L pullbacks with shrinking depth since the last major high */\n  const legs=[];for(let q=1;q<Z.length;q++){if(Z[q-1].t==='H'&&Z[q].t==='L')legs.push({h:Z[q-1],l:Z[q],d:(Z[q-1].p-Z[q].p)/Z[q-1].p});}\n  let run=[];for(let q=legs.length-1;q>=0;q--){const lg=legs[q];if(!run.length||lg.d>run[0].d*1.15)run.unshift(lg);else break;}\n  if(run.length>=2){const first=run[0],lastc=run[run.length-1];const pivot=lastc.h.p;const dry=v10[n-1]&&v50[n-1]?v10[n-1]/v50[n-1]:1;const t1=k[first.h.i].t;sh.push({k:'box',t1,t2:null,p1:Math.max(...run.map(x=>x.h.p)),p2:Math.min(...run.map(x=>x.l.p)),fill:'rgba(96,165,250,.08)',stroke:'rgba(96,165,250,.5)',dash:true,text:'VCP '+run.length+'T · '+run.map(x=>(100*x.d).toFixed(0)+'%').join('→')+' · vol '+dry.toFixed(2)+'×',tc:'#60a5fa'});sh.push({k:'hl',t1:k[lastc.h.i].t,t2:null,p:pivot,color:'#60a5fa',w:2,text:'pivot'});\n   for(let i=lastc.l.i+1;i<n;i++){if(k[i].c>pivot&&v[i]>1.5*(v50[i]||v[i])){mk.push({t:k[i].t,side:'up',text:'VCP BO',color:'#60a5fa',size:1.1});break;}}}\n  /* flat base: ≥25 bars with total range <15% and higher lows */\n  for(let e=n-1;e>=60;e-=1){const s=e-29;const H=hlN(k,s,e,'h'),Lo=hlN(k,s,e,'l');if((H-Lo)/H<0.15){let s2=s;while(s2>0&&(hlN(k,s2-1,e,'h')-hlN(k,s2-1,e,'l'))/H<0.15)s2--;sh.push({k:'box',t1:k[s2].t,t2:e===n-1?null:k[e].t,p1:hlN(k,s2,e,'h'),p2:hlN(k,s2,e,'l'),fill:'rgba(0,0,0,0)',stroke:'rgba(251,191,36,.6)',text:'Base '+(e-s2+1)+'b · '+pct(hlN(k,s2,e,'h'),hlN(k,s2,e,'l')),tc:'#fbbf24'});break;}if(e<n-1)break;}\n  return {_shapes:sh,_markers:mk};}",
    "pineFile": "pine/VCP.pine",
    "pineParity": "approximation"
  },
  "LIQ": {
    "nameFa": "رادار نقدینگی: سوییپ/انبساط با امتیاز ۰–۶",
    "label": "Liquidity Radar (sweep/expansion, score /6)",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const r=liqSignals(k,{minScore:3});const a=atrA(k,14);const mk=[],sh=[];for(let i=0;i<k.length;i++){if(!r.sig[i])continue;const LG=r.sig[i]==='LONG';mk.push({t:k[i].t,side:LG?'up':'dn',text:(LG?'B ':'S ')+r.score[i]+'/6',color:LG?G:R,size:1.1});if(a[i]&&i>k.length-120){const e=k[i].c,Rr=1.5*a[i];const t2=k[Math.min(k.length-1,i+15)].t;sh.push({k:'hl',t1:k[i].t,t2,p:LG?e-Rr:e+Rr,color:R,text:'SL'});sh.push({k:'hl',t1:k[i].t,t2,p:LG?e+Rr:e-Rr,color:G,dash:true,text:'1R'});sh.push({k:'hl',t1:k[i].t,t2,p:LG?e+2*Rr:e-2*Rr,color:G,dash:true,text:'2R'});}}return {_markers:last(mk,40),_shapes:last(sh,30)};}",
    "pineFile": "pine/LIQ.pine",
    "pineParity": "approximation"
  },
  "SDZ": {
    "nameFa": "باکس عرضه/تقاضا (۲ کندل آخر + کندل‌های ضربه‌ای)",
    "label": "Supply / Demand boxes (2-candle + impulse)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(n<30)return {};const a=atrA(k,14);const sh=[];const L0=n-1,L1=n-2;const A=a[L0]||a[L1]||1;\n  const top=Math.max(k[L0].h,k[L1].h),bot=Math.min(k[L0].l,k[L1].l);const bodyHi=Math.max(k[L0].o,k[L0].c,k[L1].o,k[L1].c),bodyLo=Math.min(k[L0].o,k[L0].c,k[L1].o,k[L1].c);\n  sh.push({k:'box',t1:k[L1].t,t2:null,p1:top,p2:bodyHi,fill:'rgba(239,83,80,.14)',stroke:R,text:'supply'});sh.push({k:'hl',t1:k[L1].t,t2:null,p:(top+bodyHi)/2,color:'rgba(239,83,80,.6)',dash:true});\n  sh.push({k:'box',t1:k[L1].t,t2:null,p1:bodyLo,p2:bot,fill:'rgba(41,98,255,.14)',stroke:B,text:'demand'});sh.push({k:'hl',t1:k[L1].t,t2:null,p:(bot+bodyLo)/2,color:'rgba(41,98,255,.6)',dash:true});\n  let cnt=0;for(let i=n-4;i>=Math.max(20,n-300)&&cnt<6;i--){const b=k[i],Ai=a[i]||A;const body=Math.abs(b.c-b.o);if(body<1.2*Ai)continue;const base=k[i-1];const up=b.c>b.o;const z1=up?Math.min(base.o,base.c):Math.max(base.o,base.c),z2=up?base.l:base.h;let dead=false;for(let j=i+1;j<n;j++){if(up?k[j].c<Math.min(z1,z2):k[j].c>Math.max(z1,z2)){dead=true;break;}}if(dead)continue;cnt++;\n    sh.push({k:'box',t1:base.t,t2:null,p1:Math.max(z1,z2),p2:Math.min(z1,z2),fill:up?'rgba(41,98,255,.08)':'rgba(239,83,80,.08)',stroke:up?'rgba(41,98,255,.5)':'rgba(239,83,80,.5)',dash:true,text:up?'D':'S'});}\n  return {_shapes:sh};}",
    "pineFile": "pine/SDZ.pine",
    "pineParity": "approximation"
  },
  "SCORE": {
    "nameFa": "کارت امتیاز ستاپ ۰–۶ + پلن + آمار درون‌چارتی",
    "label": "Setup Scorecard 0–6 + plan + stats",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(n<230)return {};const S=scoreSeries(k);const MIN=5;/* v132e: 5-y backtest (BTC/ETH/SOL 2021-26, costs 0.14%): score 4 ≈ break-even on 4H and negative on 1H/15m; 5–6 carry the edge → MIN 5, score-4 shown as dim marker only */const mk=[],sh=[];let busy=-1;const res=[];\n  for(let i=210;i<n;i++){const s=S[i];if(!s)continue;if(s.sc===4&&i>n-200){mk.push({t:k[i].t,side:s.side>0?'up':'dn',text:'4/6',color:'rgba(148,163,184,.55)',size:0.7});}if(s.sc<MIN||i<=busy)continue;const LG=s.side>0;const e=k[i].c,R=Math.max(1.5*s.A,LG?e-k[i].l+0.1*s.A:k[i].h-e+0.1*s.A);const sl=LG?e-R:e+R;const tps=[1,2,3].map(m=>LG?e+m*R:e-m*R);const prov=i===n-1;\n    mk.push({t:k[i].t,side:LG?'up':'dn',text:(prov?'~':'')+(LG?'B ':'S ')+s.sc+'/6',color:prov?W:(LG?G:R),size:1.1});\n    if(prov){res.push({i,prov:true});continue;}\n    let out='OPEN',hit=0,end=Math.min(n-1,i+40);for(let j=i+1;j<=end;j++){const b=k[j];const hs=LG?b.l<=sl:b.h>=sl;const h1=LG?b.h>=tps[0]:b.l<=tps[0],h2=LG?b.h>=tps[1]:b.l<=tps[1],h3=LG?b.h>=tps[2]:b.l<=tps[2];\n      if(hs){out='SL';end=j;break;} /* same-bar SL & TP → loss (conservative) */ if(h3){hit=3;out='TP3';end=j;break;}if(h2)hit=Math.max(hit,2);else if(h1)hit=Math.max(hit,1);\n      const o=S[j];if(o&&o.sc>=MIN&&o.side!==s.side){out='FLIP';end=j;break;}if(j===end)out='TO';}\n    busy=end;const exitPx=out==='SL'?sl:out==='TP3'?tps[2]:k[end].c;const rr=(LG?exitPx-e:e-exitPx)/R;res.push({i,end,out,hit,rr,direct:out==='SL'&&hit===0});\n    if(i>n-150){const t2=k[end].t;sh.push({k:'box',t1:k[i].t,t2,p1:e,p2:sl,fill:'rgba(239,83,80,.10)',stroke:'rgba(239,83,80,.5)'});sh.push({k:'box',t1:k[i].t,t2,p1:tps[1],p2:e,fill:'rgba(38,166,154,.10)',stroke:'rgba(38,166,154,.5)'});tps.forEach((p,m)=>sh.push({k:'hl',t1:k[i].t,t2,p,color:G,dash:true,text:(m+1)+'R'}));sh.push({k:'txt',t:k[end].t,p:exitPx,text:(rr>0?'✓ ':'✗ ')+(rr>0?'+':'')+rr.toFixed(1)+'R',color:rr>0?G:R,above:LG,bg:'rgba(15,20,32,.7)'});}}\n  const done=res.filter(r=>!r.prov&&r.out!=='OPEN');const N=done.length;const st=N?{n:N,wr:Math.round(100*done.filter(r=>r.rr>0).length/N),t1:Math.round(100*done.filter(r=>r.hit>=1||r.out==='TP3').length/N),t2:Math.round(100*done.filter(r=>r.hit>=2||r.out==='TP3').length/N),t3:Math.round(100*done.filter(r=>r.out==='TP3').length/N),dsl:Math.round(100*done.filter(r=>r.direct).length/N),net:done.reduce((s,r)=>s+r.rr,0)}:null;\n  if(st){const txt=`SCORE≥${MIN}: n=${st.n} WR=${st.wr}% TP1=${st.t1}% TP2=${st.t2}% TP3=${st.t3}% directSL=${st.dsl}% net=${st.net>0?'+':''}${st.net.toFixed(1)}R (no costs)`;sh.push({k:'txt',t:k[Math.max(0,n-60)].t,p:k[n-1].c,text:txt,color:'#e2e8f0',bg:'rgba(15,20,32,.75)',above:true});}\n  return {_markers:last(mk,90),_shapes:last(sh,80),_stats:st};}",
    "pineFile": "pine/SCORE.pine",
    "pineParity": "approximation"
  },
  "LVLT": {
    "nameFa": "جدول قدرت سطوح (نزدیک‌ترین حمایت/مقاومت)",
    "label": "Level Power table (nearest S/R)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,a=atrA(k,14),A=a[n-1]||1;const pv=piv(k,10,Math.max(0,n-600));const px=k[n-1].c;const lv=[];\n  for(const p of pv){const isH=p.t==='H';let holds=0,broken=false;for(let i=p.i+11;i<n;i++){const b=k[i];if(isH?b.c>p.p:b.c<p.p){broken=true;break;}if((isH?p.p-b.h:b.l-p.p)<=0.2*A&&(isH?b.h>=p.p-0.2*A:b.l<=p.p+0.2*A))holds++;}if(broken)continue;const age=n-1-p.i;const power=Math.min(5,1+Math.min(2,holds)+(age>80?1:0)+(age>250?1:0));lv.push({p:p.p,isH,holds,age,power,dist:100*(p.p-px)/px});}\n  const above=lv.filter(l=>l.p>px).sort((x,y)=>x.p-y.p).slice(0,4),below=lv.filter(l=>l.p<px).sort((x,y)=>y.p-x.p).slice(0,4);const sh=[];\n  [...above,...below].forEach(l=>{sh.push({k:'hl',t1:k[Math.max(0,n-200)].t,t2:null,p:l.p,color:l.p>px?'rgba(239,83,80,'+(0.3+0.14*l.power)+')':'rgba(38,166,154,'+(0.3+0.14*l.power)+')',w:l.power>=4?2:1,text:(l.p>px?'R ':'S ')+'■'.repeat(l.power)+'□'.repeat(5-l.power)+' '+l.dist.toFixed(2)+'% · hold '+l.holds+' · '+l.age+'b'});});\n  const strongest=[...above,...below].sort((x,y)=>y.power-x.power||Math.abs(x.dist)-Math.abs(y.dist))[0];const t0=k[Math.max(0,n-120)].t;const lines=[...above.slice().reverse().map(l=>'▲ '+l.p.toPrecision(6)+'  '+l.dist.toFixed(2)+'%  '+'■'.repeat(l.power)+'  h'+l.holds+'  '+l.age+'b'),'● '+px.toPrecision(6)+'  (price)',...below.map(l=>'▼ '+l.p.toPrecision(6)+'  '+l.dist.toFixed(2)+'%  '+'■'.repeat(l.power)+'  h'+l.holds+'  '+l.age+'b')];\n  lines.forEach((tx,i)=>sh.push({k:'txt',t:t0,p:px*(1+ (0.012*(lines.length/2-i))),text:tx,color:tx[0]==='▲'?'#fca5a5':tx[0]==='▼'?'#6ee7b7':'#fde68a',bg:'rgba(15,20,32,.7)'}));\n  if(strongest)sh.push({k:'txt',t:k[n-1].t,p:strongest.p,text:'★ strongest nearby',color:'#fde68a',bg:'rgba(15,20,32,.7)',above:strongest.p>px});\n  return {_shapes:sh,_levels:lv};}",
    "pineFile": "pine/LVLT.pine",
    "pineParity": "approximation"
  },
  "LSPRO": {
    "nameFa": "لانگ/شورت چندتایم‌فریمی · استوکاستیک",
    "label": "LongShort MTF Stoch",
    "group": "sig",
    "pane": "main",
    "params": {
      "tf1": {
        "d": "Chart",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۱",
        "en": "Timeframe 1"
      },
      "tf2": {
        "d": "1H",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۲",
        "en": "Timeframe 2"
      },
      "tf3": {
        "d": "4H",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۳",
        "en": "Timeframe 3"
      },
      "tf4": {
        "d": "off",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۴",
        "en": "Timeframe 4"
      },
      "tf5": {
        "d": "off",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۵",
        "en": "Timeframe 5"
      },
      "tf6": {
        "d": "off",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۶",
        "en": "Timeframe 6"
      },
      "tf7": {
        "d": "off",
        "opts": [
          "Chart",
          "1m",
          "5m",
          "15m",
          "30m",
          "1H",
          "2H",
          "4H",
          "1D",
          "1W",
          "off"
        ],
        "fa": "تایم‌فریم ۷",
        "en": "Timeframe 7"
      },
      "kLen": {
        "d": 14,
        "min": 2,
        "max": 100,
        "step": 1,
        "fa": "طول %K خام",
        "en": "Raw %K length"
      },
      "smoothK": {
        "d": 3,
        "min": 1,
        "max": 20,
        "step": 1,
        "fa": "هموارسازی %K",
        "en": "%K smoothing"
      },
      "smoothD": {
        "d": 3,
        "min": 1,
        "max": 20,
        "step": 1,
        "fa": "هموارسازی %D",
        "en": "%D smoothing"
      },
      "os": {
        "d": 20,
        "min": 1,
        "max": 49,
        "step": 1,
        "fa": "آستانهٔ اشباع فروش",
        "en": "Oversold threshold"
      },
      "ob": {
        "d": 80,
        "min": 51,
        "max": 99,
        "step": 1,
        "fa": "آستانهٔ اشباع خرید",
        "en": "Overbought threshold"
      },
      "direction": {
        "d": "Both",
        "opts": [
          "Both",
          "Long only",
          "Short only"
        ],
        "fa": "جهت مجاز",
        "en": "Allowed direction"
      },
      "track": {
        "d": "on",
        "opts": [
          "on",
          "off"
        ],
        "fa": "ردگیری معاملاتی SL/TP",
        "en": "Track modeled SL/TP"
      },
      "slPct": {
        "d": 1,
        "min": 0.1,
        "max": 20,
        "step": 0.1,
        "fa": "فاصلهٔ استاپ ٪",
        "en": "Stop distance %"
      },
      "tpPct": {
        "d": 2,
        "min": 0.1,
        "max": 50,
        "step": 0.1,
        "fa": "فاصلهٔ هدف ٪",
        "en": "Target distance %"
      },
      "signals": {
        "d": "on",
        "opts": [
          "on",
          "off"
        ],
        "fa": "نشانگر سیگنال",
        "en": "Signal markers"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(bars,P)=>{P=P||{};const k=Array.isArray(bars)?bars:[],n=k.length;if(!n)return {_shapes:[],_markers:[],_stats:{closed:0,wins:0,winRate:0,profitFactor:0,netPct:0,openPct:0}};\n  const chartTf=P._chartTf||'Chart',chartMs=+P._chartMs||tfms(chartTf)||inferMs(k),now=Number.isFinite(+P._now)?+P._now:Date.now(),frames=selectedFrames(P),len=Math.max(2,Math.min(100,+P.kLen||14)),sk=Math.max(1,Math.min(20,+P.smoothK||3)),sd=Math.max(1,Math.min(20,+P.smoothD||3)),os=Math.max(1,Math.min(49,+P.os||20)),ob=Math.max(51,Math.min(99,+P.ob||80)),direction=P.direction||'Both';\n  const series=frames.map(tf=>{const fb=frameBars(tf,k,P,chartTf,chartMs),osc=stochastic(fb,len,sk,sd),aligned=alignClosed(osc,fb,tf,chartTf,chartMs,k,now);return {tf,bars:fb,osc,values:aligned};});\n  const consensus=new Array(n).fill('WAIT');for(let i=0;i<n;i++){const vals=series.map(f=>f.values[i]),long=vals.length&&vals.every(v=>v!=null&&v<os),short=vals.length&&vals.every(v=>v!=null&&v>ob);if(long&&direction!=='Short only')consensus[i]='LONG';else if(short&&direction!=='Long only')consensus[i]='SHORT';}\n  const markers=[],events=[];let prev='WAIT';for(let i=0;i<n;i++){const s=consensus[i];if((s==='LONG'||s==='SHORT')&&s!==prev){events.push({i,side:s});markers.push({t:k[i].t,side:s==='LONG'?'up':'dn',text:s,color:s==='LONG'?(P._styleColors&&P._styleColors.long)||GREEN:(P._styleColors&&P._styleColors.short)||RED,size:1.15});}prev=s;}\n  const tracking=P.track!=='off',slPct=Math.max(0.1,+P.slPct||1),tpPct=Math.max(0.1,+P.tpPct||2),trades=[];let open=null,eventAt=new Map(events.map(e=>[e.i,e.side]));\n  const closeTrade=(tr,i,px,why)=>{tr.exitI=i;tr.exit=px;tr.why=why;tr.retPct=(tr.side==='LONG'?1:-1)*(px-tr.entry)/tr.entry*100;trades.push(tr);open=null;};\n  if(tracking){for(let i=0;i<n;i++){const b=k[i];if(open&&i>open.entryI){const slHit=open.side==='LONG'?+b.l<=open.sl:+b.h>=open.sl,tpHit=open.side==='LONG'?+b.h>=open.tp:+b.l<=open.tp;let exit=null,why='';if(open.side==='LONG'?+b.o<=open.sl:+b.o>=open.sl){exit=+b.o;why='SL';}else if(open.side==='LONG'?+b.o>=open.tp:+b.o<=open.tp){exit=open.tp;why='TP';}else if(slHit){exit=open.sl;why='SL';}else if(tpHit){exit=open.tp;why='TP';}if(exit!=null)closeTrade(open,i,exit,why);}\n    const sig=eventAt.get(i);if(!open&&sig&&finite(b.c)&&+b.c>0){const entry=+b.c,side=sig,sgn=side==='LONG'?1:-1;open={side,entry,entryI:i,t:k[i].t,sl:entry*(1-sgn*slPct/100),tp:entry*(1+sgn*tpPct/100)};}}\n   if(open){open.openPct=(open.side==='LONG'?1:-1)*(+k[n-1].c-open.entry)/open.entry*100;trades.push(open);}}\n  const closed=trades.filter(t=>t.exitI!=null),wins=closed.filter(t=>t.retPct>0).length,losses=closed.filter(t=>t.retPct<0).length,gp=closed.reduce((s,t)=>s+Math.max(0,t.retPct),0),gl=closed.reduce((s,t)=>s+Math.max(0,-t.retPct),0),netPct=closed.reduce((s,t)=>s+t.retPct,0),openTrade=trades.find(t=>t.exitI==null)||null,openPct=openTrade?openTrade.openPct||0:0,stats={closed:closed.length,wins,losses,winRate:closed.length?100*wins/closed.length:0,profitFactor:gl?gp/gl:(gp?Infinity:0),netPct,openPct,openSide:openTrade&&openTrade.side||null,slPct,tpPct};\n  const display=Object.assign({},L.IND.LSPRO.styleUI.defaults,P._display||{}),colors=P._styleColors||{};const cc=(name,fallback)=>colors[name]||L.IND.LSPRO.colors[name]||fallback;const shapes=[];\n  if(display.table!==false){const rows=series.map(f=>{const v=f.values[n-1],st=state(v,os,ob);return {tf:f.tf==='Chart'?'Chart '+chartTf:f.tf,value:v,status:st};});shapes.push({k:'table',title:'LongShort MTF',subtitle:`Stochastic ${len}/${sk}/${sd} · ${frames.length} TF`,rows,signal:consensus[n-1],stats,track:tracking,position:display.position||'Top-left',light:!!P._light,colors:{long:cc('long',GREEN),short:cc('short',RED),wait:cc('wait',GRAY)}});}\n  if(tracking&&display.zones!==false){trades.slice(-6).forEach(tr=>{const t1=k[tr.entryI].t,t2=tr.exitI==null?null:k[tr.exitI].t,isLong=tr.side==='LONG',risk=cc('risk','#ef5350'),reward=cc('reward','#26a69a');shapes.push({k:'box',t1,t2,p1:tr.entry,p2:tr.sl,fill:isLong?'rgba(239,83,80,.13)':'rgba(239,83,80,.13)',stroke:tr.exitI==null?undefined:'rgba(239,83,80,.32)',text:tr.exitI==null?'SL '+slPct.toFixed(1)+'%':tr.why==='SL'?'SL hit':'SL',tc:risk});shapes.push({k:'box',t1,t2,p1:tr.tp,p2:tr.entry,fill:'rgba(38,166,154,.12)',stroke:tr.exitI==null?undefined:'rgba(38,166,154,.28)',text:tr.exitI==null?'TP '+tpPct.toFixed(1)+'%':tr.why==='TP'?'TP hit':'TP',tc:reward});shapes.push({k:'hl',t1,t2,p:tr.entry,color:'#94a3b8',w:1,dash:true,text:tr.side+' entry'});});}\n  return {_shapes:shapes,_markers:P.signals==='off'?[]:markers,_stats:stats,_consensus:consensus,_selectedFrames:frames};\n }",
    "pineFile": "pine/LSPRO.pine",
    "pineParity": "approximation"
  },
  "OBRE": {
    "nameFa": "موتور ورود با ری‌تست اردربلاک",
    "label": "Order Block Retest Engine",
    "group": "smc",
    "pane": "main",
    "params": {
      "pivot": {
        "d": 5,
        "min": 2,
        "max": 15,
        "step": 1,
        "fa": "پیوت تأییدشده (هر سمت)",
        "en": "Confirmed pivot (each side)"
      },
      "displaceAtr": {
        "d": 1,
        "min": 0.3,
        "max": 4,
        "step": 0.1,
        "fa": "حداقل بدنهٔ جابه‌جایی، ATR",
        "en": "Minimum displacement body, ATR"
      },
      "obLookback": {
        "d": 5,
        "min": 2,
        "max": 15,
        "step": 1,
        "fa": "پنجرهٔ جست‌وجوی OB (کندل)",
        "en": "OB search window (bars)"
      },
      "maxBase": {
        "d": 3,
        "min": 1,
        "max": 5,
        "step": 1,
        "fa": "حداکثر کندل پایهٔ OB",
        "en": "Maximum OB base candles"
      },
      "minObAtr": {
        "d": 1,
        "min": 0.3,
        "max": 3,
        "step": 0.1,
        "fa": "حداقل ارتفاع OB، ATR",
        "en": "Minimum OB height, ATR"
      },
      "retestBars": {
        "d": 48,
        "min": 1,
        "max": 200,
        "step": 1,
        "fa": "مهلت اولین ری‌تست (کندل)",
        "en": "First-retest window (bars)"
      },
      "rejectionBars": {
        "d": 12,
        "min": 1,
        "max": 100,
        "step": 1,
        "fa": "مهلت تأیید rejection (کندل)",
        "en": "Rejection confirmation window (bars)"
      },
      "bufferAtr": {
        "d": 0.5,
        "min": 0,
        "max": 2,
        "step": 0.1,
        "fa": "بافر ابطال، ATR",
        "en": "Invalidation buffer, ATR"
      },
      "riskMinAtr": {
        "d": 0.3,
        "min": 0.1,
        "max": 2,
        "step": 0.1,
        "fa": "حداقل ریسک ورود، ATR",
        "en": "Minimum entry risk, ATR"
      },
      "riskMaxAtr": {
        "d": 4,
        "min": 0.5,
        "max": 20,
        "step": 0.1,
        "fa": "حداکثر ریسک ورود، ATR",
        "en": "Maximum entry risk, ATR"
      },
      "emaFilter": {
        "d": "Off",
        "opts": [
          "Off",
          "Chart EMA 200",
          "4H EMA 200"
        ],
        "fa": "فیلتر روند EMA",
        "en": "EMA trend filter"
      },
      "exitMode": {
        "d": "Runner",
        "opts": [
          "Runner",
          "Fixed R",
          "Leg Target",
          "Time Exit"
        ],
        "fa": "مدل خروج",
        "en": "Exit model"
      },
      "fixedR": {
        "d": 2,
        "min": 0.5,
        "max": 10,
        "step": 0.1,
        "fa": "هدف Fixed R",
        "en": "Fixed-R target"
      },
      "legR": {
        "d": 2,
        "min": 1,
        "max": 3,
        "step": 1,
        "fa": "هدف Leg (۱ تا ۳R)",
        "en": "Leg target (1–3R)"
      },
      "timeExit": {
        "d": 96,
        "min": 1,
        "max": 1000,
        "step": 1,
        "fa": "خروج زمانی (کندل)",
        "en": "Time exit (bars)"
      },
      "trailStartR": {
        "d": 3,
        "min": 0.5,
        "max": 10,
        "step": 0.1,
        "fa": "شروع تریل Runner، R",
        "en": "Runner trail start, R"
      },
      "trailGapR": {
        "d": 4,
        "min": 1,
        "max": 20,
        "step": 0.1,
        "fa": "فاصلهٔ تریل Runner، R",
        "en": "Runner trail distance, R"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "function calc(bars,P){\n P=P||{};const raw=Array.isArray(bars)?bars:[];\n const k=raw.filter(b=>b&&finite(b.t)&&[b.o,b.h,b.l,b.c].every(finite));\n const n=k.length;if(!n)return {_shapes:[],_markers:[],_stats:{setups:0,entered:0,closed:0,wins:0,losses:0,winRate:0,profitFactor:0,netR:0,openR:0},_setups:[],_trades:[],_events:[]};\n const pivotLen=getNumber(P,'pivot',5,2,15,true),displaceAtr=getNumber(P,'displaceAtr',1,0.3,4,false),obLookback=getNumber(P,'obLookback',5,2,15,true),maxBase=getNumber(P,'maxBase',3,1,5,true),minObAtr=getNumber(P,'minObAtr',1,0.3,3,false),retestBars=getNumber(P,'retestBars',48,1,200,true),rejectionBars=getNumber(P,'rejectionBars',12,1,100,true),bufferAtr=getNumber(P,'bufferAtr',0.5,0,2,false),riskMinAtr=getNumber(P,'riskMinAtr',0.3,0.1,2,false),riskMaxAtr=getNumber(P,'riskMaxAtr',4,0.5,20,false);\n const filter=['Off','Chart EMA 200','4H EMA 200'].includes(P.emaFilter)?P.emaFilter:'Off';\n const exitMode=['Runner','Fixed R','Leg Target','Time Exit'].includes(P.exitMode)?P.exitMode:'Runner';\n const fixedR=getNumber(P,'fixedR',2,0.5,10,false),legR=getNumber(P,'legR',2,1,3,false),timeExit=getNumber(P,'timeExit',96,1,1000,true),trailStartR=getNumber(P,'trailStartR',3,0.5,10,false),trailGapR=getNumber(P,'trailGapR',4,1,20,false);\n const atr=M.atrA(k,14),emaChart=M.emaA(k.map(b=>+b.c),200),chartMs=+P._chartMs||tfMs(P._chartTf,k),now=finite(P._now)?+P._now:Date.now();\n const ema4h=filter==='4H EMA 200'?get4hEma(P,k,chartMs,now):null,pvAt=confirmedPivots(k,pivotLen);\n const highs=[],lows=[],setups=[],trades=[],events=[],markers=[];let pending=null,active=null;\n const sigColor=side=>side==='LONG'?((P._styleColors&&P._styleColors.long)||GREEN):((P._styleColors&&P._styleColors.short)||RED);\n const mark=(i,side,text,color,shape,size)=>{if(i<0||i>=n)return;markers.push({t:k[i].t,side:side==='LONG'?'up':'dn',text,color:color||sigColor(side),shape:shape||(side==='LONG'?'arrowUp':'arrowDown'),size:size||1});};\n const closeTrade=(s,tr,i,price,reason)=>{\n  const sign=tr.side==='LONG'?1:-1;tr.exitI=i;tr.exitT=k[i].t;tr.exit=+price;tr.exitReason=reason;tr.realizedR=sign*(tr.exit-tr.entry)/tr.risk;tr.status='CLOSED';tr.endI=i;s.status='CLOSED';s.endI=i;s.exitReason=reason;s.realizedR=tr.realizedR;\n  const win=tr.realizedR>0;mark(i,win?'LONG':'SHORT',(win?'+':'')+tr.realizedR.toFixed(1)+'R',win?((P._styleColors&&P._styleColors.reward)||GREEN):((P._styleColors&&P._styleColors.risk)||RED),'circle',0.9);\n };\n const rejectSetup=(s,i,state,reason)=>{s.status=state;s.endI=i;s.reason=reason||state;mark(i,s.side,'OB '+(state==='EXPIRED'?'EXP':'X'),state==='EXPIRED'?AMBER:GRAY,'circle',0.75);};\n const invalidated=(s,b)=>s.side==='LONG'?+b.l<=s.invalidation:+b.h>=s.invalidation;\n const overlaps=(s,b)=>+b.h>=s.obLow&&+b.l<=s.obHigh;\n function acceptEntry(s,i,b){\n  const sign=s.side==='LONG'?1:-1,A=atr[i];\n  if(!finite(A)||A<=0){rejectSetup(s,i,'RISK_REJECTED','ATR unavailable');return false;}\n  if(filter!=='Off'){\n   const ref=filter==='Chart EMA 200'?emaChart[i]:ema4h&&ema4h[i];\n   if(!finite(ref)){rejectSetup(s,i,'FILTERED','EMA data unavailable');return false;}\n   const ok=s.side==='LONG'?+b.c>ref:+b.c<ref;\n   if(!ok){rejectSetup(s,i,'FILTERED','EMA filter');return false;}\n  }\n  const entry=+b.c,stop=s.invalidation,risk=sign*(entry-stop),riskAtr=risk/A;\n  if(!(risk>0)||riskAtr<riskMinAtr||riskAtr>riskMaxAtr){s.risk=risk;s.riskAtr=riskAtr;rejectSetup(s,i,'RISK_REJECTED','risk outside ATR limits');return false;}\n  const targetR=exitMode==='Fixed R'?fixedR:exitMode==='Leg Target'?legR:null;\n  const tr={side:s.side,entry,entryI:i,entryT:b.t,initialStop:stop,stop,risk,riskAtr,exitMode,targetR,target:targetR==null?null:entry+sign*risk*targetR,best:entry,mfeR:0,maeR:0,stopSteps:[{t:b.t,price:stop,kind:'SL'}],status:'OPEN',setupId:s.id};\n  s.entryI=i;s.entry=entry;s.stop=stop;s.risk=risk;s.riskAtr=riskAtr;s.target=tr.target;s.trade=tr;s.status='ACTIVE';trades.push(tr);mark(i,s.side,'OBR',sigColor(s.side),null,1.2);return true;\n }\n function processSetup(s,i,b){\n  if(i<=s.createdI)return;\n  if(s.status==='WAIT_RETEST'){\n   if(i-s.createdI>retestBars){rejectSetup(s,i,'EXPIRED','retest timeout');return;}\n   if(invalidated(s,b)){rejectSetup(s,i,'INVALIDATED','invalidation before retest');return;}\n   if(overlaps(s,b)){s.status='WAIT_REJECTION';s.touchI=i;s.touchT=b.t;}\n  }\n  if(s.status==='WAIT_REJECTION'){\n   if(i-s.touchI>rejectionBars){rejectSetup(s,i,'EXPIRED','rejection timeout');return;}\n   if(invalidated(s,b)){rejectSetup(s,i,'INVALIDATED','invalidation before rejection');return;}\n   const rejected=s.side==='LONG'?(+b.c>+b.o&&+b.c>s.obHigh):(+b.c<+b.o&&+b.c<s.obLow);\n   if(rejected)acceptEntry(s,i,b);\n  }\n }\n function advanceTrade(s,i,b){\n  const tr=s.trade,sign=tr.side==='LONG'?1:-1,oldStop=tr.stop;\n  const gapStop=tr.side==='LONG'?+b.o<=oldStop:+b.o>=oldStop;\n  if(gapStop){closeTrade(s,tr,i,+b.o,oldStop!==tr.initialStop?'TRAIL':'SL');return true;}\n  const target=tr.target;\n  const gapTarget=target!=null&&(tr.side==='LONG'?+b.o>=target:+b.o<=target);\n  if(gapTarget){closeTrade(s,tr,i,+b.o,tr.exitMode==='Leg Target'?'LEG':'TP');return true;}\n  const stopHit=tr.side==='LONG'?+b.l<=oldStop:+b.h>=oldStop;\n  const targetHit=target!=null&&(tr.side==='LONG'?+b.h>=target:+b.l<=target);\n  if(stopHit){closeTrade(s,tr,i,oldStop,oldStop!==tr.initialStop?'TRAIL':'SL');return true;}\n  if(targetHit){closeTrade(s,tr,i,target,tr.exitMode==='Leg Target'?'LEG':'TP');return true;}\n  if(tr.exitMode==='Time Exit'&&i-tr.entryI>=timeExit){closeTrade(s,tr,i,+b.c,'TIME');return true;}\n  const favorable=tr.side==='LONG'?Math.max(tr.best,+b.h):Math.min(tr.best,+b.l);\n  tr.best=favorable;tr.mfeR=Math.max(0,sign*(favorable-tr.entry)/tr.risk);\n  const adverse=tr.side==='LONG'?Math.min(tr.entry,+b.l):Math.max(tr.entry,+b.h);\n  tr.maeR=Math.min(tr.maeR,sign*(adverse-tr.entry)/tr.risk);\n  if(tr.exitMode==='Runner'&&tr.mfeR>=trailStartR){\n   const candidate=tr.side==='LONG'?tr.best-trailGapR*tr.risk:tr.best+trailGapR*tr.risk;\n   const tighter=tr.side==='LONG'?candidate>tr.stop:candidate<tr.stop;\n   if(tighter){tr.stop=candidate;const nextT=i+1<n?k[i+1].t:k[i].t+chartMs;tr.stopSteps.push({t:nextT,price:candidate,kind:'TRAIL'});}\n  }\n  return false;\n }\n for(let i=0;i<n;i++){\n  const b=k[i],prev=k[i-1];\n  (pvAt[i]||[]).forEach(p=>(p.t==='H'?highs:lows).push(p));\n  const wasBusy=!!active;let bos=null;\n  if(prev){\n   const sh=latestOpen(highs),sl=latestOpen(lows);\n   const bull=!!sh&&+prev.c<=sh.p&&+b.c>sh.p,bear=!!sl&&+prev.c>=sl.p&&+b.c<sl.p;\n   if(bull){bos={side:'LONG',level:sh.p,pivotI:sh.i};}\n   else if(bear){bos={side:'SHORT',level:sl.p,pivotI:sl.i};}\n   if(bull)highs.forEach(x=>{if(!x.broken&&+b.c>x.p)x.broken=true;});\n   if(bear)lows.forEach(x=>{if(!x.broken&&+b.c<x.p)x.broken=true;});\n  }\n  if(bos){events.push({type:'BOS',i,t:b.t,side:bos.side,level:bos.level,pivotI:bos.pivotI,accepted:!wasBusy});mark(i,bos.side,'BOS',sigColor(bos.side),'circle',0.85);if(!wasBusy)pending={side:bos.side,bosI:i,level:bos.level};}\n  if(wasBusy&&active){\n   if(active.status==='ACTIVE'){\n    if(i>active.entryI&&advanceTrade(active,i,b)){active=null;}\n   }else{\n    processSetup(active,i,b);\n    if(['CLOSED','INVALIDATED','EXPIRED','RISK_REJECTED','FILTERED'].includes(active.status))active=null;\n   }\n   continue;\n  }\n  if(active)continue;\n  if(pending&&i-pending.bosI>obLookback)pending=null;\n  if(pending){\n   const side=pending.side,A=atr[i],direction=side==='LONG'?+b.c>+b.o:+b.c<+b.o,body=Math.abs(+b.c-+b.o);\n   if(finite(A)&&A>0&&direction&&body>=displaceAtr*A){\n    const ob=makeOrderBlock(k,i,side,A,obLookback,maxBase,minObAtr);\n    if(ob){\n     const setup={id:'OBRE-'+i,side,status:'WAIT_RETEST',bosI:pending.bosI,bosLevel:pending.level,displacementI:i,createdI:i,createdT:b.t,obStartI:ob.obStartI,opposingI:ob.opposingI,obHigh:ob.obHigh,obLow:ob.obLow,baseCount:ob.baseCount,atrAtCreate:A,invalidation:side==='LONG'?ob.obLow-bufferAtr*A:ob.obHigh+bufferAtr*A,trade:null};\n     setups.push(setup);active=setup;pending=null;\n    }\n   }\n  }\n }\n const closed=trades.filter(t=>t.status==='CLOSED'),wins=closed.filter(t=>t.realizedR>0).length,losses=closed.filter(t=>t.realizedR<0).length,gp=closed.reduce((s,t)=>s+Math.max(0,t.realizedR),0),gl=closed.reduce((s,t)=>s+Math.max(0,-t.realizedR),0),netR=closed.reduce((s,t)=>s+t.realizedR,0),openTrade=trades.find(t=>t.status==='OPEN')||null;\n let eq=0,peak=0,maxDrawdownR=0;closed.forEach(t=>{eq+=t.realizedR;peak=Math.max(peak,eq);maxDrawdownR=Math.max(maxDrawdownR,peak-eq);});\n const stats={setups:setups.length,entered:trades.length,closed:closed.length,wins,losses,winRate:closed.length?100*wins/closed.length:0,profitFactor:gl?gp/gl:(gp?Infinity:0),grossWinR:gp,grossLossR:gl,netR,avgR:closed.length?netR/closed.length:0,maxDrawdownR,openSide:openTrade&&openTrade.side||null,openR:openTrade?(openTrade.side==='LONG'?1:-1)*(+k[n-1].c-openTrade.entry)/openTrade.risk:0,openMfeR:openTrade?openTrade.mfeR:0,exitMode,filter,counts:{expired:setups.filter(s=>s.status==='EXPIRED').length,invalidated:setups.filter(s=>s.status==='INVALIDATED').length,filtered:setups.filter(s=>s.status==='FILTERED').length,riskRejected:setups.filter(s=>s.status==='RISK_REJECTED').length}};\n const d=L.IND.OBRE,cfg=P._display||{},colors=P._styleColors||{};\n const color=(key,fallback)=>colors[key]||d.colors[key]||fallback;\n const display=Object.assign({},d.styleUI.defaults,cfg);\n let drawn=setups;\n if(!display.history)drawn=active?[active]:[];\n else drawn=setups.slice(-8);\n const shapes=[];\n if(display.zones!==false){\n  drawn.forEach(s=>{\n   const endT=s.endI!=null&&k[s.endI]?k[s.endI].t:null,sideColor=color(s.side==='LONG'?'obLong':'obShort',s.side==='LONG'?GREEN:RED),openNow=s.status==='WAIT_RETEST'||s.status==='WAIT_REJECTION'||s.status==='ACTIVE';\n   shapes.push({k:'box',t1:k[s.obStartI].t,t2:endT,p1:s.obHigh,p2:s.obLow,fill:alphaColor(sideColor,openNow?0.14:0.07),stroke:openNow?sideColor:alphaColor(sideColor,0.52),dash:!openNow,text:'OB '+(s.side==='LONG'?'LONG':'SHORT')+(s.status==='WAIT_RETEST'?' · RETEST':s.status==='WAIT_REJECTION'?' · REJECT':s.status==='ACTIVE'?' · ACTIVE':''),tc:sideColor});\n   if(s.trade){\n    const tr=s.trade,t1=tr.entryT,t2=tr.exitT==null?null:tr.exitT,riskColor=color('risk',RED),rewardColor=color('reward',GREEN);\n    shapes.push({k:'box',t1,t2,p1:tr.entry,p2:tr.initialStop,fill:alphaColor(riskColor,0.12),stroke:tr.status==='CLOSED'?alphaColor(riskColor,0.45):undefined,text:'SL',tc:riskColor});\n    if(tr.target!=null)shapes.push({k:'box',t1,t2,p1:tr.target,p2:tr.entry,fill:alphaColor(rewardColor,0.11),stroke:tr.status==='CLOSED'?alphaColor(rewardColor,0.45):undefined,text:(tr.exitMode==='Leg Target'?'LEG ':'TP ')+tr.targetR+'R',tc:rewardColor});\n    if(tr.exitMode==='Runner'){\n     const steps=tr.stopSteps||[{t:t1,price:tr.initialStop,kind:'SL'}];\n     steps.slice(-24).forEach((st,j,arr)=>{const actualIndex=Math.max(0,steps.length-arr.length+j),next=steps[actualIndex+1];const end=next?next.t:t2;shapes.push({k:'hl',t1:st.t,t2:end,p:st.price,color:st.kind==='TRAIL'?riskColor:alphaColor(riskColor,0.75),dash:st.kind==='TRAIL',text:actualIndex===0?'SL':(j===0?'TRAIL':''),w:st.kind==='TRAIL'?1.4:1});});\n     if(tr.best!==tr.entry){const top=Math.max(tr.entry,tr.best),bot=Math.min(tr.entry,tr.best);shapes.push({k:'box',t1,t2,p1:top,p2:bot,fill:alphaColor(rewardColor,0.055),text:'MFE '+tr.mfeR.toFixed(1)+'R',tc:rewardColor});}\n    }else{\n     shapes.push({k:'hl',t1,t2,p:tr.initialStop,color:riskColor,text:'SL'});\n     if(tr.target!=null)shapes.push({k:'hl',t1,t2,p:tr.target,color:rewardColor,dash:true,text:(tr.exitMode==='Leg Target'?'LEG ':'TP ')+tr.targetR+'R'});\n    }\n    if(tr.status==='CLOSED'&&tr.exitT!=null)shapes.push({k:'txt',t:tr.exitT,p:tr.exit,text:(tr.realizedR>0?'✓ +':'✗ ')+tr.realizedR.toFixed(1)+'R',color:tr.realizedR>0?rewardColor:riskColor,above:tr.side==='LONG',bg:'rgba(15,20,32,.72)'});\n   }\n  });\n }\n const markerCut=active&&active.bosI!=null&&k[active.bosI]?k[active.bosI].t:null;\n const eligibleMarkers=display.markers===false?[]:!display.history?(markerCut==null?[]:markers.filter(m=>m.t>=markerCut)):markers;\n const visibleMarkers=eligibleMarkers.slice(-120);\n let focus=active||setups[setups.length-1]||null,side=(pending&&pending.side)||(focus&&focus.side)||'WAIT';\n let stage=pending?'WAIT DISP':focus?focus.status.replace(/_/g,' '):'NO SETUP';\n const shown=pending?null:focus,zoneText=shown?fmtPrice(shown.obLow)+'–'+fmtPrice(shown.obHigh):'—';\n const trade=shown&&shown.trade,entryText=trade?fmtPrice(trade.entry)+' / '+fmtPrice(trade.stop):'—';\n let exitText=exitMode==='Runner'?`Runner ${trailStartR}→${trailGapR}R`:exitMode==='Fixed R'?`Fixed ${fixedR}R`:exitMode==='Leg Target'?`Leg ${legR}R`:`Time ${timeExit} bars`;\n if(trade&&trade.target!=null)exitText+=' · '+fmtPrice(trade.target);\n const panelRows=[\n  {tf:'Stage',valueText:stage,status:side},\n  {tf:'OB zone',valueText:zoneText,status:shown?shown.side:'WAIT'},\n  {tf:'Entry / SL',valueText:entryText,status:trade?'OPEN':'WAIT'},\n  {tf:'Exit',valueText:exitText,status:trade?'ACTIVE':'WAIT'}\n ];\n if(display.table!==false){\n  const tableStats={closed:stats.closed,wins:stats.wins,winRate:stats.winRate,profitFactor:stats.profitFactor,netPct:stats.netR,openSide:stats.openSide,openPct:stats.openR};\n  shapes.push({k:'table',title:'Order Block Retest Engine',titleFa:'موتور ری‌تست اردربلاک',subtitle:`BOS → displacement → OB · ${pivotLen}/${displaceAtr} ATR · ${exitMode}`,subtitleFa:`BOS ← جابه‌جایی ← اردربلاک · پیوت ${pivotLen} · ${exitMode}`,columns:{left:'STEP',middle:'DETAIL',right:'STATE',leftFa:'مرحله',middleFa:'جزئیات',rightFa:'وضعیت'},rows:panelRows,signal:side,signalLabel:`SETUP: ${side}`,signalLabelFa:`ستاپ: ${side}`,stats:tableStats,track:true,footerUnit:'R',footerNote:'Independent OHLC model · no fees/slippage',footerNoteFa:'مدل OHLC مستقل · بدون کارمزد/لغزش',position:display.position||'Top-left',light:!!P._light,colors:{long:color('long',GREEN),short:color('short',RED),wait:color('wait',AMBER)}});\n }\n return {_shapes:shapes,_markers:visibleMarkers,_stats:stats,_setups:setups,_trades:trades,_events:events,_active:active,_pending:pending,_ema200:filter==='Chart EMA 200'?emaChart:ema4h};\n}",
    "pineFile": "pine/OBRE.pine",
    "pineParity": "approximation"
  },
  "STPSR": {
    "nameFa": "حمایت/مقاومت سوئینگی ۱۰۰ + برچسب STP (شکست) و STP PB (پولبک)",
    "label": "Swing S/R 100 + STP / STP PB (break & pullback)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(n<60||!piv)return {_shapes:[]};const a=atrA(k,14);const A=a[n-1]||1;const from=Math.max(0,n-100-10);const pv=piv(k,5,from);const lv=[];pv.forEach(p=>{if(lv.some(q=>q.t===p.t&&Math.abs(q.p-p.p)<=0.3*A))return;lv.push({t:p.t,p:p.p,i:p.i+5,brk:null,pb:null,side:0});});\n const sh=[],mk=[];lv.forEach(L0=>{for(let i=L0.i+1;i<n;i++){const b=k[i];if(L0.brk==null){if(L0.t==='H'&&b.c>L0.p+0.1*A){L0.brk=i;L0.side=1;}else if(L0.t==='L'&&b.c<L0.p-0.1*A){L0.brk=i;L0.side=-1;}}else if(L0.pb==null){if(L0.side>0&&b.l<=L0.p+0.2*A&&b.c>L0.p-0.2*A)L0.pb=i;else if(L0.side<0&&b.h>=L0.p-0.2*A&&b.c<L0.p+0.2*A)L0.pb=i;else if((L0.side>0&&b.c<L0.p-0.5*A)||(L0.side<0&&b.c>L0.p+0.5*A)){L0.fail=i;break;}}}\n  const col=L0.brk==null?G:(L0.fail?'rgba(148,163,184,.5)':Y);sh.push({k:'hl',t1:k[L0.i].t,t2:L0.fail?k[L0.fail].t:null,p:L0.p,color:col,dash:L0.brk!=null,w:L0.brk==null?1:1.5,text:(L0.t==='H'?'R ':'S ')+fx(L0.p)+(L0.brk!=null?(L0.fail?' ✗':' STP'):''),tc:col});\n  if(L0.brk!=null)mk.push({t:k[L0.brk].t,side:L0.side>0?'up':'dn',text:'STP',color:Y,shape:'square'});if(L0.pb!=null&&!L0.fail)mk.push({t:k[L0.pb].t,side:L0.side>0?'up':'dn',text:'STP PB',color:L0.side>0?G:R,shape:L0.side>0?'arrowUp':'arrowDown'});});\n return {_shapes:sh,_markers:mk.slice(-30)};}",
    "pineFile": "pine/STPSR.pine",
    "pineParity": "approximation"
  },
  "MAFILL": {
    "nameFa": "میانگین مرکزی رنگ‌شونده + پرشدگی قیمت/MA + ریبون دوبل",
    "label": "State-coloured MA 21 + price fill + double ribbon fill",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const c=cl(k),n=k.length,e8=emaA(c,8),e21=emaA(c,21),e34=emaA(c,34),e55=emaA(c,55);const ad=adxA(k,14);const cols=nul(n),bc=nul(n);\n for(let i=0;i<n;i++){if(e55[i]==null)continue;const up=e21[i]>e55[i]&&c[i]>e21[i],dn=e21[i]<e55[i]&&c[i]<e21[i];const strong=ad&&ad[i]!=null&&ad[i]>25;cols[i]=up?(strong?'rgba(38,166,154,.22)':'rgba(38,166,154,.10)'):dn?(strong?'rgba(239,83,80,.22)':'rgba(239,83,80,.10)'):'rgba(245,158,11,.10)';bc[i]=up?G:dn?R:Y;}\n const rib=e8.map((v,i)=>v==null||e55[i]==null?null:(e8[i]+e21[i])/2),rib2=e34.map((v,i)=>v==null||e55[i]==null?null:(e34[i]+e55[i])/2);\n return {e8,e21,e34,e55,_barColors:bc,_shapes:[{k:'fill',a:c,b:e21,cols},{k:'fill',a:rib,b:rib2,up:'rgba(38,166,154,.18)',dn:'rgba(239,83,80,.18)'}]};}",
    "pineFile": "pine/MAFILL.pine",
    "pineParity": "approximation"
  },
  "DIP": {
    "nameFa": "پریست Dip Setup (ایچیموکو + دو سوپرترند + پیوت‌های پله‌ای + EMA ۵۰/۲۰۰)",
    "label": "Dip Setup preset (Ichimoku + 2× Supertrend + pivots + EMA 50/200)",
    "group": "trend",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,c=cl(k);const hl=(p,i)=>{let H=-Infinity,Lo=Infinity;for(let j=Math.max(0,i-p+1);j<=i;j++){H=Math.max(H,k[j].h);Lo=Math.min(Lo,k[j].l);}return (H+Lo)/2;};\n const ten=c.map((_,i)=>i<8?null:hl(9,i)),kij=c.map((_,i)=>i<25?null:hl(26,i));const spA=nul(n),spB=nul(n);for(let i=0;i<n;i++){const j=i-26;if(j>=25&&ten[j]!=null&&kij[j]!=null)spA[i]=(ten[j]+kij[j])/2;if(j>=51)spB[i]=hl(52,j);}\n const s1=superA(k,10,2),s2=superA(k,20,4);const st1=s1.st||s1.line||s1,st2=s2.st||s2.line||s2;\n const e50=emaA(c,50),e200=emaA(c,200);const sh=[{k:'fill',a:spA,b:spB,up:'rgba(38,166,154,.12)',dn:'rgba(239,83,80,.12)'}];\n /* stepped pivots: last 6 confirmed swing levels drawn as steps from their bar to now */\n if(piv){const pv=piv(k,10,Math.max(0,n-300)).slice(-6);pv.forEach(p=>sh.push({k:'hl',t1:k[p.i].t,t2:null,p:p.p,color:p.t==='H'?'rgba(239,83,80,.6)':'rgba(38,166,154,.6)',dash:true,text:(p.t==='H'?'PH ':'PL ')+fx(p.p)}));}\n const mk=[];for(let i=60;i<n;i++){const dipUp=st2[i]!=null&&c[i]>st2[i]&&k[i].l<=(ten[i]||Infinity)&&c[i]>(kij[i]||-Infinity)&&st1[i]!=null&&c[i-1]<st1[i-1]&&c[i]>st1[i];if(dipUp)mk.push({t:k[i].t,side:'up',text:'DIP',color:G,shape:'arrowUp'});}\n return {ten,kij,st1,st2,e50,e200,_shapes:sh,_markers:mk.slice(-20)};}",
    "pineFile": "pine/DIP.pine",
    "pineParity": "approximation"
  },
  "STRONG": {
    "nameFa": "برچسب خرید/فروش قوی + مارکر ⚡ مومنتوم",
    "label": "Strong Buy / Sell labels + ⚡ momentum",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length,c=cl(k),e20=emaA(c,20),e50=emaA(c,50),r=rsiA(c,14),a=atrA(k,14),vs=smaA(k.map(x=>x.v||0),20);const mk=[];\n for(let i=55;i<n;i++){const b=k[i],A=a[i];if(!A)continue;const body=b.c-b.o;const sc=(s)=>{let q=0;if(s>0?e20[i]>e50[i]:e20[i]<e50[i])q++;if(s>0?r[i]>55&&r[i-1]<=55:r[i]<45&&r[i-1]>=45)q++;if(s>0?b.c>e20[i]&&b.l<=e20[i]:b.c<e20[i]&&b.h>=e20[i])q++;if(vs[i]&&b.v>1.3*vs[i])q++;return q;};\n  const up=sc(1),dn=sc(-1);const mom=Math.abs(body)>=1.5*A&&vs[i]&&b.v>1.5*vs[i];\n  if(up>=3&&body>0)mk.push({t:b.t,side:'up',text:fa()?'خرید قوی':'STRONG BUY',color:G,shape:'arrowUp'});else if(dn>=3&&body<0)mk.push({t:b.t,side:'dn',text:fa()?'فروش قوی':'STRONG SELL',color:R,shape:'arrowDown'});\n  if(mom)mk.push({t:b.t,side:body>0?'up':'dn',text:'⚡',color:body>0?B:O,shape:'circle'});}\n return {_markers:mk.slice(-40)};}",
    "pineFile": "pine/STRONG.pine",
    "pineParity": "approximation"
  },
  "PLAN": {
    "nameFa": "برچسب خودکار ورود/استاپ/هدف ۱-۳ + باکس ریسک (قرمز) و ریوارد (سبز)",
    "label": "Auto plan labels: ENTRY / STOP / TARGET 1-3 + risk/reward boxes",
    "group": "sig",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;if(!scoreSeries||!piv||n<230)return {_shapes:[]};const S=scoreSeries(k);let i=n-2;while(i>210&&!(S[i]&&S[i].sc>=5))i--;if(!(S[i]&&S[i].sc>=5))return {_shapes:[]};\n const s=S[i],b=k[i],A=s.A;const side=s.side;const pv=piv(k,5,Math.max(0,i-120)).filter(p=>p.i+5<=i);const sw=side>0?pv.filter(p=>p.t==='L').slice(-1)[0]:pv.filter(p=>p.t==='H').slice(-1)[0];\n const entry=b.c;let stop=sw?(side>0?sw.p-0.2*A:sw.p+0.2*A):(side>0?b.l-0.5*A:b.h+0.5*A);if(Math.abs(entry-stop)>3*A)stop=side>0?entry-1.5*A:entry+1.5*A;const Rr=Math.abs(entry-stop);const tp=[1.1,2,3].map(m=>entry+side*m*Rr);\n /* active window: from the signal bar until stop or TP3 is hit */let end=null,out=null;for(let j=i+1;j<n;j++){const x=k[j];if(side>0?x.l<=stop:x.h>=stop){end=j;out='STOP';break;}if(side>0?x.h>=tp[2]:x.l<=tp[2]){end=j;out='T3';break;}}\n const t1=b.t,t2=end==null?null:k[end].t;const sh=[];const lab=fa()?{e:'ورود',s:'استاپ',t:'هدف'}:{e:'ENTRY',s:'STOP',t:'TARGET'};\n sh.push({k:'vband',t1,t2,fill:side>0?'rgba(38,166,154,.05)':'rgba(239,83,80,.05)'});\n sh.push({k:'box',t1,t2,p1:entry,p2:stop,fill:'rgba(239,83,80,.16)',stroke:R});sh.push({k:'box',t1,t2,p1:entry,p2:tp[1],fill:'rgba(38,166,154,.14)',stroke:G});\n sh.push({k:'hl',t1,t2,p:entry,color:W,text:lab.e+' '+fx(entry),left:true});sh.push({k:'hl',t1,t2,p:stop,color:R,text:lab.s+' '+fx(stop)+' (−1R)',left:true});tp.forEach((p,q)=>sh.push({k:'hl',t1,t2,p,color:G,dash:q>0,text:lab.t+(q+1)+' '+fx(p)+' ('+[1.1,2,3][q]+'R)',left:true}));\n sh.push({k:'txt',t:b.t,p:side>0?b.l:b.h,text:(side>0?'AL ▲ ':'SAT ▼ ')+s.sc+'/6 '+s.why.join('+')+(out?' · '+out:(i===n-2?'':' · open')),color:side>0?G:R,above:side<0,bg:'rgba(0,0,0,.55)'});\n return {_shapes:sh};}",
    "pineFile": "pine/PLAN.pine",
    "pineParity": "approximation"
  },
  "PAT": {
    "nameFa": "الگوهای پرایس‌اکشن روی چارت: ورود / حد ضرر / هدف + قدرت شکست (موتور لنز)",
    "label": "Price-action patterns: Entry / SL / TP + strength (Lens engine)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;const sh=[],mk=[];lastDrawn=[];if(!lensOK())return {_shapes:sh};\n  const {list,forming}=patCompute(k);const stats=(()=>{try{return window.patternStats?patternStats.current():null;}catch(e){return null;}})();\n  const statTxt=nm=>{const b=stats&&stats.by&&stats.by[nm];return b?` · n${b.n} ${b.avgR>0?'+':''}${b.avgR}R`:'';};\n  const geoLines=(x,col,dash,endI)=>{const p=x.p,g=x.geo||{};const tE=k[Math.min(n-1,endI)].t;\n    if(g.pts){for(let q=1;q<g.pts.length;q++)sh.push({k:'seg',t1:k[g.pts[q-1].i].t,p1:g.pts[q-1].p,t2:k[g.pts[q].i].t,p2:g.pts[q].p,color:col,dash,w:1});\n      const t1=k[g.pts[0].i].t;if(g.neckSlope!=null){const p1=g.pts[1].p,i1=g.pts[1].i;sh.push({k:'seg',t1:k[i1].t,p1,t2:tE,p2:p1+g.neckSlope*(Math.min(n-1,endI)-i1),color:col,dash:true,w:1,text:'neck'});}\n      else sh.push({k:'hl',t1,t2:tE,p:p.neckline,color:col,dash:true,w:1,text:'neck',left:true});}\n    else if(g.start!=null){const t1=k[g.start].t;sh.push({k:'seg',t1,p1:g.uStart,t2:tE,p2:g.uEnd,color:col,dash,w:1});sh.push({k:'seg',t1,p1:g.dStart,t2:tE,p2:g.dEnd,color:col,dash,w:1});}};\n  forming.forEach(x=>{geoLines(x,'rgba(148,163,184,.75)',true,n-1);const g=x.geo||{};const ti=g.pts?g.pts[g.pts.length-1].i:(g.start!=null?g.start:x.firstI);const pr=g.pts?g.pts[g.pts.length-1].p:(x.p.upper||x.p.neckline);\n    sh.push({k:'txt',t:k[Math.min(n-1,ti)].t,p:pr,text:nice(x.name)+' '+(fa()?'در حال شکل‌گیری':'forming'),color:W,above:x.bias!=='BULLISH'});lastDrawn.push({name:x.name,status:'FORMING',bias:x.bias,upper:x.p.upper||null,lower:x.p.lower||null,neckline:x.p.neckline||null,target_if_break:x.p.target||null});});\n  list.forEach(x=>{const up=x.side==='LONG';const col=up?G:R;const endI=x.endI!=null?x.endI:n-1;const ok=x.status==='TARGET',bad=x.status==='STOPPED';geoLines(x,col,false,x.brkI);\n    const t1=k[x.brkI].t,t2=k[endI].t;const pl=x.plan;\n    sh.push({k:'hl',t1,t2,p:pl.entry,color:col,w:2,text:'Entry '+fx(pl.entry),left:true});sh.push({k:'hl',t1,t2,p:pl.sl,color:R,dash:true,w:1,text:'SL '+fx(pl.sl),left:true});sh.push({k:'hl',t1,t2,p:pl.tp,color:G,dash:true,w:1,text:'TP '+fx(pl.tp)+' (1:'+pl.rr+')',left:true});\n    sh.push({k:'box',t1,t2,p1:pl.entry,p2:pl.sl,fill:'rgba(239,83,80,.08)'});sh.push({k:'box',t1,t2,p1:pl.entry,p2:pl.tp,fill:'rgba(38,166,154,.08)'});\n    const tag=(ok?'✓ TP':bad?'✗ SL':x.status==='EXPIRED'?'⌛':'●')+' '+nice(x.name)+' · '+(fa()?'قدرت':'str')+' '+x.strength.score+' '+x.strength.grade+statTxt(x.name);\n    mk.push({t:t1,side:up?'up':'dn',text:tag,color:col});\n    lastDrawn.push({name:x.name,status:x.status,side:x.side,breakout_time:new Date(t1).toISOString().slice(0,16),bars_since_breakout:n-1-x.brkI,entry:+pl.entry.toPrecision(7),sl:+pl.sl.toPrecision(7),tp:+pl.tp.toPrecision(7),rr:pl.rr,strength:x.strength.score,strength_grade:x.strength.grade,symbol_stats:stats&&stats.by&&stats.by[x.name]||null});});\n  return {_shapes:sh,_markers:mk};}",
    "pineFile": "pine/PAT.pine",
    "pineParity": "approximation"
  },
  "SESSIONS": {
    "nameFa": "مجموعهٔ سشن · Asia / London / NY + TDO / PDO",
    "label": "Session Suite · Asia / London / New York + TDO / PDO",
    "group": "smc",
    "pane": "main",
    "params": {
      "asiaStart": {
        "d": "20:00",
        "type": "time",
        "fa": "شروع Asia (به‌وقت نیویورک)",
        "en": "Asia start (New York)"
      },
      "asiaEnd": {
        "d": "00:00",
        "type": "time",
        "fa": "پایان Asia (به‌وقت نیویورک)",
        "en": "Asia end (New York)"
      },
      "londonStart": {
        "d": "02:00",
        "type": "time",
        "fa": "شروع London (به‌وقت نیویورک)",
        "en": "London start (New York)"
      },
      "londonEnd": {
        "d": "05:00",
        "type": "time",
        "fa": "پایان London (به‌وقت نیویورک)",
        "en": "London end (New York)"
      },
      "nyStart": {
        "d": "07:00",
        "type": "time",
        "fa": "شروع NY (به‌وقت نیویورک)",
        "en": "New York start"
      },
      "nyEnd": {
        "d": "10:00",
        "type": "time",
        "fa": "پایان NY (به‌وقت نیویورک)",
        "en": "New York end"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=k&&k.length||0,SS=window.SessionSuite,sh=[];if(!n||!SS)return {_shapes:sh};const tf=tfOf(k),cfg=P&&P._sessionConfig||SS.config();if(tf>36e5){sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:fa()?'برای دقت سشن از تایم‌فریم ۱H یا پایین‌تر استفاده کنید':'Use 1h or lower bars for session-range accuracy',color:W,above:true});return {_shapes:sh};}\n  const a=SS.analyze(k,{config:cfg,tfMs:tf});if(!a)return {_shapes:sh};const d=cfg.display||{},all=Object.values(a.session_history||{}).flat(),dayKeys=[...new Set(all.map(x=>x.date))].sort(),visibleDays=new Set(d.mode==='today'?[a.current.date]:dayKeys.slice(-Math.max(1,+d.historyDays||20)));\n  const title=(s)=>fa()?(s.labelFa||s.name):s.name;\n  (cfg.sessions||[]).forEach(s=>{const show=s.id==='asia'?d.showAsia:s.id==='london'?d.showLondon:d.showNY;if(!show)return;const col=(cfg.colors&&cfg.colors[s.id])||s.color;const hist=(a.session_history&&a.session_history[s.id]||[]).filter(g=>visibleDays.has(g.date));hist.forEach(g=>{const b=SS.sessionBounds(s,g.date),live=g.date===a.current.date&&k[n-1].t<b.end;const xEnd=live?Math.max(b.start+1,Math.min(b.end,g.lastT+tf)):b.end;if(d.showBoxes&&xEnd>b.start)sh.push({k:'box',t1:b.start,t2:xEnd,p1:g.high,p2:g.low,fill:SS.rgba(col,.09),stroke:col,w:1,text:d.showLabels?`${title(s)} ${s.start}–${s.end}`:'',tc:col});if(d.showRanges){let t1,t2;if(d.extendLevels){t1=b.start;t2=live?Math.min(b.end,k[n-1].t+tf):b.dayEnd;}else{t1=b.start;t2=xEnd;}if(t2>t1){const short=title(s);sh.push({k:'hl',t1,t2,p:g.high,color:col,w:1,text:d.showLabels?short+' H':'',left:true});sh.push({k:'hl',t1,t2,p:g.low,color:col,w:1,text:d.showLabels?short+' L':'',left:true});}}});});\n  const tdo=a.true_day_open,pdo=a.previous_day_open,right=k[n-1].t+tf;if(d.showTDO&&tdo)sh.push({k:'hl',t1:tdo.timestamp,t2:right,p:tdo.price,color:(cfg.colors&&cfg.colors.tdo)||'#22c55e',w:2,text:'TDO',left:true});if(d.showPDO&&pdo&&tdo)sh.push({k:'hl',t1:tdo.timestamp,t2:right,p:pdo.price,color:(cfg.colors&&cfg.colors.pdo)||'#fb7185',w:1,dash:true,text:'PDO',left:true});return {_shapes:sh};}",
    "pineFile": "pine/SESSIONS.pine",
    "pineParity": "approximation"
  },
  "MACRO": {
    "nameFa": "پنجره‌های ماکرو ICT (به وقت نیویورک، با DST)",
    "label": "ICT macro windows (NY 7:50–16:10, DST-aware)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=k&&k.length||0;const sh=[];if(!n||!window.lens||!lens.macroAt)return {_shapes:sh};const tf=tfOf(k,P);if(tf>9e5)return {_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].c,text:fa()?'MACRO فقط روی ۱۵m و پایین‌تر':'MACRO: 15m and lower only',color:W,above:true}]};\n  let run=null;const from=Math.max(0,n-600);for(let i=from;i<n;i++){const m=lens.macroAt(k[i].t,tf);if(m.in_macro){if(!run||run.w!==m.window){if(run)sh.push(run.sh);run={w:m.window,sh:{k:'vband',t1:k[i].t,t2:k[i].t+tf,fill:'rgba(245,158,11,.10)'}};}else run.sh.t2=k[i].t+tf;}else if(run){sh.push(run.sh);run=null;}}if(run)sh.push(run.sh);\n  const last=lens.macroAt(k[n-1].t,tf);const nx=lens.nextMacro?lens.nextMacro(k[n-1].t):null;sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:last.in_macro?'MACRO '+last.window:(nx?(fa()?'ماکرو بعدی ':'next macro ')+nx.window+' ('+nx.in_minutes+'m)':''),color:Y,above:true});return {_shapes:sh};}",
    "pineFile": "pine/MACRO.pine",
    "pineParity": "approximation"
  },
  "MONDAY": {
    "nameFa": "رنج دوشنبه + سقف/کف هفتهٔ قبل (AMD هفتگی)",
    "label": "Monday range + previous-week H/L (weekly AMD)",
    "group": "smc",
    "pane": "main",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{const n=k.length;const sh=[];const tf=tfOf(k);if(tf>144e5)return {_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].c,text:fa()?'MONDAY فقط روی ۴H و پایین‌تر':'MONDAY: 4H and lower only',color:W,above:true}]};\n  const weeks={};k.forEach((b,i)=>{const d=new Date(b.t);const dow=(d.getUTCDay()+6)%7;const dayStart=Math.floor(b.t/864e5)*864e5;const mon=dayStart-dow*864e5;const w=weeks[mon]=weeks[mon]||{mon,mh:null,ml:null,wh:null,wl:null,i0:i,i1:i};w.i1=i;w.wh=w.wh==null?b.h:Math.max(w.wh,b.h);w.wl=w.wl==null?b.l:Math.min(w.wl,b.l);if(dow===0){w.mh=w.mh==null?b.h:Math.max(w.mh,b.h);w.ml=w.ml==null?b.l:Math.min(w.ml,b.l);}});\n  const ks=Object.keys(weeks).map(Number).sort((a,b)=>a-b).slice(-8);ks.forEach((m,q)=>{const w=weeks[m];const prev=weeks[ks[q-1]];const t1=k[w.i0].t,t2=k[Math.min(n-1,w.i1)].t;\n    if(w.mh!=null){sh.push({k:'hl',t1,t2,p:w.mh,color:C,w:1,text:'Mon H '+fx(w.mh),left:true});sh.push({k:'hl',t1,t2,p:w.ml,color:C,w:1,text:'Mon L '+fx(w.ml),left:true});sh.push({k:'box',t1,t2,p1:w.mh,p2:w.ml,fill:'rgba(34,211,238,.05)'});}\n    if(prev){sh.push({k:'hl',t1,t2,p:prev.wh,color:P,dash:true,w:1,text:'PWH',left:true});sh.push({k:'hl',t1,t2,p:prev.wl,color:P,dash:true,w:1,text:'PWL',left:true});}});\n  try{const a=window.lens&&lens.weeklyAMD?lens.weeklyAMD(k,n-1):null;if(a)sh.push({k:'txt',t:k[n-1].t,p:k[n-1].h,text:a.phase.replace(/_/g,' ')+(a.swept_side?' · swept '+a.swept_side:''),color:C,above:true});}catch(e){}\n  return {_shapes:sh};}",
    "pineFile": "pine/MONDAY.pine",
    "pineParity": "approximation"
  },
  "CVD": {
    "nameFa": "دلتای تجمعی حجم (حجم تیکر بایننس / تقریب) + EMA 20",
    "label": "Cumulative Volume Delta (taker volume / proxy) + EMA 20",
    "group": "vol",
    "pane": "sub",
    "params": {},
    "calcKind": "registered-function",
    "formulaJS": "k=>{if(!window.lens||!lens.cvdSeries)return {d:nul(k.length)};const {cvd,source}=lens.cvdSeries(k);const m=emaA(cvd,20);const n=k.length;const sh=[{k:'txt',t:k[n-1].t,p:cvd[n-1],text:source==='taker_volume'?'CVD (taker)':'CVD (proxy)',color:W,above:true}];return {d:cvd,m,_shapes:sh};}",
    "pineFile": "pine/CVD.pine",
    "pineParity": "approximation"
  },
  "PACF": {
    "nameFa": "پیش‌بینی رنگ پرایس‌اکشن (نسخهٔ بومی)",
    "label": "Price Action Color Forecast (Expo)",
    "group": "sig",
    "pane": "main",
    "params": {
      "series": {
        "d": 7,
        "min": 3,
        "max": 30,
        "step": 1,
        "fa": "Candle Series · طول الگوی رنگ",
        "en": "Candle Series · colour-pattern length"
      },
      "forecast": {
        "d": 10,
        "min": 1,
        "max": 30,
        "step": 1,
        "fa": "Forecast Candles · افق پیش‌بینی",
        "en": "Forecast Candles · projection horizon"
      }
    },
    "calcKind": "registered-function",
    "formulaJS": "(k,P)=>{const n=k&&k.length||0;P=P||{};const Lb=Math.max(3,Math.min(30,Math.round(+P.series||7))),h=Math.max(1,Math.min(30,Math.round(+P.forecast||10)));const scale={hi:new Array(n+h).fill(null),lo:new Array(n+h).fill(null)};if(!n)return {_shapes:[],_scale:scale};\n  const note=txt=>({_shapes:[{k:'txt',t:k[n-1].t,p:k[n-1].h,text:txt,color:W,above:true}],_scale:scale});if(n<Lb)return note(fa()?'کندل کافی برای الگو نیست':'Not enough bars for the pattern');\n  const patternStart=n-Lb,lastStart=patternStart-Lb-h;if(lastStart<0)return note(fa()?'برای پیش‌بینی، تاریخچهٔ بیشتری لازم است':'More history is needed for a forecast');\n  const color=i=>k[i].c>k[i].o?1:k[i].c<k[i].o?-1:0;const target=[];for(let i=patternStart;i<n;i++)target.push(color(i));\n  const firstStart=Math.max(0,lastStart-PACF_LOOKBACK+1),found=[];for(let st=firstStart;st<=lastStart;st++){let miss=0;for(let j=0;j<Lb;j++){if(color(st+j)!==target[j]&&++miss>1)break;}if(miss<=1)found.push({start:st,end:st+Lb-1,miss});}\n  found.sort((a,b)=>a.miss-b.miss||b.end-a.end);const exact=found.filter(x=>x.miss===0),near=found.filter(x=>x.miss===1),chosen=[];const addSpaced=x=>{if(chosen.length<PACF_MAX_MATCHES&&chosen.every(y=>Math.abs(y.start-x.start)>=Lb+h))chosen.push(x);};exact.forEach(addSpaced);if(chosen.length<3)near.forEach(addSpaced);\n  if(!chosen.length)return note(fa()?'نمونهٔ تاریخی مشابه پیدا نشد':'No similar historical sample found');\n  const atr=atrA(k,14),avgRange=(a,b)=>{let z=0,q=0;for(let i=a;i<=b;i++){const v=k[i].h-k[i].l;if(isFinite(v)&&v>0){z+=v;q++;}}return q?z/q:1;};\n  const currentVol=atr[n-1]||avgRange(patternStart,n-1),step=tfOf(k),baseNow=k[n-1].c,paths=chosen.map(m=>{const sampleVol=atr[m.end]||avgRange(m.start,m.end);const factor=Math.max(0.25,Math.min(4,currentVol/(sampleVol||currentVol||1)));let histPrev=k[m.end].c,predPrev=baseNow;const path=[];\n   for(let q=1;q<=h;q++){const b=k[m.end+q],o=predPrev+(b.o-histPrev)*factor,c=predPrev+(b.c-histPrev)*factor,hh=predPrev+(b.h-histPrev)*factor,ll=predPrev+(b.l-histPrev)*factor;path.push({o,h:Math.max(o,c,hh,ll),l:Math.min(o,c,hh,ll),c});histPrev=b.c;predPrev=c;}\n   const age=Math.max(0,patternStart-m.end);return {m,path,w:(m.miss===0?1:0.55)*Math.exp(-age/(PACF_LOOKBACK*0.85))};});\n  const weight=paths.reduce((a,x)=>a+x.w,0)||1,bars=[];for(let q=0;q<h;q++){let o=0,hh=0,ll=0,c=0;paths.forEach(x=>{o+=x.path[q].o*x.w;hh+=x.path[q].h*x.w;ll+=x.path[q].l*x.w;c+=x.path[q].c*x.w;});o/=weight;hh/=weight;ll/=weight;c/=weight;const b={t:k[n-1].t+(q+1)*step,o,h:Math.max(o,c,hh,ll),l:Math.min(o,c,hh,ll),c};bars.push(b);scale.hi[n+q]=b.h;scale.lo[n+q]=b.l;}\n  const exactCount=chosen.filter(x=>x.miss===0).length,nearCount=chosen.filter(x=>x.miss===1).length,label=fa()?`برآورد آماری · ${chosen.length} نمونه (${exactCount} دقیق)`:`PA forecast · ${chosen.length} samples (${exactCount} exact)`;\n  return {_shapes:[{k:'forecast',bars,label,samples:chosen.length,exact:exactCount,nearMatches:nearCount,matchedEnds:chosen.map(x=>x.end),origin:k[n-1].t,base:baseNow}],_scale:scale};}",
    "pineFile": "pine/PACF.pine",
    "pineParity": "approximation"
  }
};

export function calculate(id, bars, params = {}) {
  const root = typeof window !== "undefined" ? window : globalThis;
  const chart = root.LWChart;
  if (!chart || !chart.IND || !chart.IND[id]) throw new Error(`Unknown or unloaded indicator: ${id}`);
  const indicator = chart.IND[id];
  if (typeof indicator.calc !== "function" && id === "VOL") {
    return { v: bars.map(bar => Number(bar.v) || 0) };
  }
  if (typeof indicator.calc !== "function") throw new Error(`No runnable calculator is registered for ${id}`);
  const merged = chart.paramsOf ? chart.paramsOf(id, { [id]: { params } }) : params;
  return indicator.calc(bars, merged);
}
