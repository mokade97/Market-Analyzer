#!/usr/bin/env python3
"""Export exact registered JavaScript calculation sources and independent Pine v6 ports."""
from __future__ import annotations
import csv
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'indicator-formulas'

# Pine ports intentionally favor explicit, inspectable formulas. Complex app-specific chart
# tools are labelled as approximations in each script and in the generated index.
PINE = {
'EMA': (True, 'reference', '''fastLen=input.int(20,"Fast EMA",minval=1)
midLen=input.int(50,"Mid EMA",minval=1)
slowLen=input.int(200,"Slow EMA",minval=1)
plot(ta.ema(close,fastLen),"EMA fast",color=color.orange,linewidth=2)
plot(ta.ema(close,midLen),"EMA mid",color=color.aqua,linewidth=2)
plot(ta.ema(close,slowLen),"EMA slow",color=color.purple,linewidth=2)'''),
'EMA9': (True, 'reference', '''fastLen=input.int(9,"Fast EMA",minval=1)
slowLen=input.int(21,"Slow EMA",minval=1)
fast=ta.ema(close,fastLen)
slow=ta.ema(close,slowLen)
plot(fast,"Fast EMA",color=color.orange)
plot(slow,"Slow EMA",color=color.fuchsia)
plotshape(ta.crossover(fast,slow),"Bull cross",shape.triangleup,location.belowbar,color=color.lime,size=size.tiny)
plotshape(ta.crossunder(fast,slow),"Bear cross",shape.triangledown,location.abovebar,color=color.red,size=size.tiny)'''),
'KAMA': (True, 'reference', '''len=input.int(10,"ER length",minval=2)
fastLen=input.int(2,"Fast period",minval=1)
slowLen=input.int(30,"Slow period",minval=2)
direction=math.abs(close-close[len])
volatility=ta.sma(math.abs(ta.change(close)),len)*len
er=volatility>0?math.min(1.0,direction/volatility):0.0
fastSC=2.0/(fastLen+1)
slowSC=2.0/(slowLen+1)
sc=math.pow(er*(fastSC-slowSC)+slowSC,2)
var float kama=na
kama:=bar_index<len?close:(na(kama[1])?close:kama[1]+sc*(close-kama[1]))
plot(kama,"KAMA",color=color.purple,linewidth=2)'''),
'SMA': (True, 'reference', '''shortLen=input.int(50,"Short SMA",minval=1)
midLen=input.int(150,"Middle SMA",minval=1)
longLen=input.int(200,"Long SMA",minval=1)
plot(ta.sma(close,shortLen),"SMA short",color=color.teal)
plot(ta.sma(close,midLen),"SMA mid",color=color.orange)
plot(ta.sma(close,longLen),"SMA long",color=color.red,linewidth=2)'''),
'BOLL': (True, 'reference', '''len=input.int(20,"Length",minval=1)
mult=input.float(2.0,"StDev multiplier",minval=0.1,step=0.1)
basis=ta.sma(close,len)
dev=ta.stdev(close,len)*mult
upper=basis+dev
lower=basis-dev
plot(basis,"Basis",color=color.gray)
u=plot(upper,"Upper",color=color.blue)
l=plot(lower,"Lower",color=color.blue)
fill(u,l,color=color.new(color.blue,92))'''),
'VWAP': (True, 'reference', '''src=input.source(hlc3,"Source")
// Reset cumulative price-volume at each UTC calendar day, matching the app's daily VWAP convention.
utcDay=dayofmonth(time,"Etc/UTC")
newDay=ta.change(utcDay)!=0
var float sumPV=na
var float sumV=na
if barstate.isfirst or newDay
    sumPV:=src*volume
    sumV:=volume
else
    sumPV:=sumPV+src*volume
    sumV:=sumV+volume
vwap=sumV>0?sumPV/sumV:na
plot(vwap,"UTC daily VWAP",color=color.orange,linewidth=2)'''),
'ST': (True, 'reference', '''atrLen=input.int(10,"ATR length",minval=1)
factor=input.float(3.0,"Factor",minval=0.1,step=0.1)
[st,direction]=ta.supertrend(factor,atrLen)
plot(st,"Supertrend",color=direction<0?color.lime:color.red,linewidth=2)'''),
'DON': (True, 'reference', '''len=input.int(20,"Lookback",minval=1)
upper=ta.highest(high[1],len)
lower=ta.lowest(low[1],len)
mid=(upper+lower)/2
u=plot(upper,"Prior high",color=color.purple)
l=plot(lower,"Prior low",color=color.purple)
plot(mid,"Mid",color=color.new(color.purple,45))
fill(u,l,color=color.new(color.purple,92))'''),
'ICHI': (True, 'reference', '''tenkanLen=input.int(9,"Tenkan",minval=1)
kijunLen=input.int(26,"Kijun",minval=1)
senkouLen=input.int(52,"Senkou B",minval=1)
displacement=input.int(26,"Displacement",minval=1)
midpoint(n)=>(ta.highest(high,n)+ta.lowest(low,n))/2
tenkan=midpoint(tenkanLen)
kijun=midpoint(kijunLen)
spanA=(tenkan+kijun)/2
spanB=midpoint(senkouLen)
plot(tenkan,"Tenkan",color=color.blue)
plot(kijun,"Kijun",color=color.red)
a=plot(spanA,"Senkou A",color=color.green,offset=displacement)
b=plot(spanB,"Senkou B",color=color.maroon,offset=displacement)
fill(a,b,color=spanA>=spanB?color.new(color.green,88):color.new(color.red,88))
plot(close,"Chikou",color=color.purple,offset=-displacement)'''),
'VOL': (False, 'reference', '''plot(volume,"Volume",style=plot.style_columns,color=close>=open?color.teal:color.red)
plot(ta.sma(volume,20),"Volume SMA 20",color=color.orange)'''),
'ADL': (False, 'reference', '''mfMult=high==low?0.0:((close-low)-(high-close))/(high-low)
adl=ta.cum(mfMult*volume)
plot(adl,"Accumulation / Distribution",color=color.teal,linewidth=2)'''),
'RSI': (False, 'reference', '''len=input.int(14,"Length",minval=1)
r=ta.rsi(close,len)
plot(r,"RSI",color=color.purple,linewidth=2)
hline(70,"Overbought",color=color.red)
hline(50,"Midline",color=color.gray)
hline(30,"Oversold",color=color.teal)'''),
'CRSI': (False, 'reference', '''rsiLen=input.int(3,"Price RSI",minval=1)
streakLen=input.int(2,"Streak RSI",minval=1)
rankLen=input.int(100,"Percent-rank length",minval=2)
var float streak=0.0
streak:=close>close[1]?(streak[1]>0?streak[1]+1:1):close<close[1]?(streak[1]<0?streak[1]-1:-1):0
crsi=(ta.rsi(close,rsiLen)+ta.rsi(streak,streakLen)+ta.percentrank(ta.roc(close,1),rankLen))/3
plot(crsi,"Connors RSI",color=color.purple,linewidth=2)
hline(80,"Upper",color=color.red)
hline(20,"Lower",color=color.teal)'''),
'MACD': (False, 'reference', '''fast=input.int(12,"Fast",minval=1)
slow=input.int(26,"Slow",minval=2)
sig=input.int(9,"Signal",minval=1)
[m,s,h]=ta.macd(close,fast,slow,sig)
plot(m,"MACD",color=color.blue)
plot(s,"Signal",color=color.orange)
plot(h,"Histogram",style=plot.style_columns,color=h>=0?color.teal:color.red)
hline(0,"Zero",color=color.gray)'''),
'PPO': (False, 'reference', '''fast=input.int(12,"Fast EMA",minval=1)
slow=input.int(26,"Slow EMA",minval=2)
sig=input.int(9,"Signal",minval=1)
e1=ta.ema(close,fast)
e2=ta.ema(close,slow)
p=100*(e1-e2)/e2
s=ta.ema(p,sig)
plot(p,"PPO",color=color.blue)
plot(s,"Signal",color=color.orange)
plot(p-s,"Histogram",style=plot.style_columns,color=p>=s?color.teal:color.red)
hline(0,"Zero",color=color.gray)'''),
'ATR': (False, 'reference', '''len=input.int(14,"Length",minval=1)
plot(ta.atr(len),"ATR",color=color.orange,linewidth=2)'''),
'ULCER': (False, 'reference', '''len=input.int(14,"Length",minval=2)
peak=ta.highest(close,len)
dd=peak!=0?100*(close-peak)/peak:0
ulcer=math.sqrt(ta.sma(dd*dd,len))
plot(ulcer,"Ulcer Index",color=color.orange,linewidth=2)'''),
'ADX': (False, 'reference', '''len=input.int(14,"DI length",minval=1)
smooth=input.int(14,"ADX smoothing",minval=1)
[plus,minus,adx]=ta.dmi(len,smooth)
plot(adx,"ADX",color=color.blue,linewidth=2)
hline(25,"Trend threshold",color=color.gray)'''),
'KC': (True, 'reference', '''len=input.int(20,"EMA length",minval=1)
atrLen=input.int(10,"ATR length",minval=1)
mult=input.float(2.0,"ATR multiplier",minval=0.1,step=0.1)
basis=ta.ema(close,len)
atr=ta.atr(atrLen)
u=plot(basis+mult*atr,"Upper",color=color.teal)
l=plot(basis-mult*atr,"Lower",color=color.teal)
plot(basis,"Basis",color=color.gray)
fill(u,l,color=color.new(color.teal,92))'''),
'ENV': (True, 'reference', '''len=input.int(20,"Length",minval=1)
pct=input.float(2.5,"Envelope %",minval=0.1,step=0.1)/100
basis=ta.sma(close,len)
u=plot(basis*(1+pct),"Upper",color=color.purple)
l=plot(basis*(1-pct),"Lower",color=color.purple)
plot(basis,"Basis",color=color.gray)
fill(u,l,color=color.new(color.purple,92))'''),
'HMA': (True, 'reference', '''len=input.int(55,"Length",minval=1)
plot(ta.hma(close,len),"HMA",color=color.aqua,linewidth=2)'''),
'WMA': (True, 'reference', '''len=input.int(20,"Length",minval=1)
plot(ta.wma(close,len),"WMA",color=color.orange,linewidth=2)'''),
'SAR': (True, 'reference', '''start=input.float(0.02,"AF start",minval=0.001,step=0.001)
step=input.float(0.02,"AF step",minval=0.001,step=0.001)
maxAf=input.float(0.2,"AF maximum",minval=0.01,step=0.01)
plot(ta.sar(start,step,maxAf),"Parabolic SAR",style=plot.style_circles,color=color.blue)'''),
'OBV': (False, 'reference', '''obv=ta.cum(math.sign(ta.change(close))*volume)
plot(obv,"OBV",color=color.teal,linewidth=2)'''),
'STOCH': (False, 'reference', '''len=input.int(14,"%K length",minval=1)
smoothK=input.int(3,"%K smoothing",minval=1)
smoothD=input.int(3,"%D smoothing",minval=1)
k=ta.sma(ta.stoch(close,high,low,len),smoothK)
d=ta.sma(k,smoothD)
plot(k,"%K",color=color.blue)
plot(d,"%D",color=color.orange)
hline(80,"Upper",color=color.gray)
hline(20,"Lower",color=color.gray)'''),
'STOCHRSI': (False, 'reference', '''rsiLen=input.int(14,"RSI length",minval=1)
stochLen=input.int(14,"Stochastic length",minval=1)
smoothK=input.int(3,"%K smoothing",minval=1)
smoothD=input.int(3,"%D smoothing",minval=1)
r=ta.rsi(close,rsiLen)
rHigh=ta.highest(r,stochLen)
rLow=ta.lowest(r,stochLen)
rawK=bar_index<rsiLen+stochLen-1 or na(rHigh) or na(rLow)?na:rHigh==rLow?50.0:100*(r-rLow)/(rHigh-rLow)
k=ta.sma(rawK,smoothK)
d=ta.sma(k,smoothD)
plot(k,"Stoch RSI %K",color=color.blue)
plot(d,"Signal",color=color.orange)
hline(80,"Upper",color=color.gray)
hline(20,"Lower",color=color.gray)'''),
'CCI': (False, 'reference', '''len=input.int(20,"Length",minval=1)
plot(ta.cci(hlc3,len),"CCI",color=color.blue)
hline(100,"+100",color=color.gray)
hline(-100,"-100",color=color.gray)'''),
'WPR': (False, 'reference', '''len=input.int(14,"Length",minval=1)
plot(ta.wpr(len),"Williams %R",color=color.purple)
hline(-20,"Overbought",color=color.gray)
hline(-80,"Oversold",color=color.gray)'''),
'MFI': (False, 'reference', '''len=input.int(14,"Length",minval=1)
plot(ta.mfi(hlc3,len),"MFI",color=color.teal)
hline(80,"Overbought",color=color.gray)
hline(20,"Oversold",color=color.gray)'''),
'CMF': (False, 'reference', '''len=input.int(20,"Length",minval=1)
mult=high==low?0.0:((close-low)-(high-close))/(high-low)
mfv=mult*volume
cmf=(ta.sma(mfv,len)*len)/math.max(ta.sma(volume,len)*len,1)
plot(cmf,"Chaikin Money Flow",color=color.teal,linewidth=2)
hline(0,"Zero",color=color.gray)'''),
'AROON': (False, 'reference', '''len=input.int(25,"Length",minval=2)
// TradingView's built-in Aroon counts `len` intervals, i.e., len+1 bars.
up=100*(len+ta.highestbars(high,len+1))/len
down=100*(len+ta.lowestbars(low,len+1))/len
plot(up,"Aroon Up",color=color.teal)
plot(down,"Aroon Down",color=color.red)
hline(50,"Midline",color=color.gray)'''),
'ROC': (False, 'reference', '''len=input.int(12,"Length",minval=1)
plot(ta.roc(close,len),"Rate of Change %",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'SQZ': (False, 'reference', '''len=input.int(20,"Length",minval=2)
bbMult=input.float(2.0,"BB multiplier",minval=0.1)
kcMult=input.float(1.5,"KC multiplier",minval=0.1)
basis=ta.sma(close,len)
sd=ta.stdev(close,len)
atr=ta.atr(len)
sqzOn=basis!=0 and bbMult*sd<kcMult*atr
rangeMid=math.avg(ta.highest(high,len),ta.lowest(low,len))
mid=math.avg(rangeMid,basis)
mom=ta.linreg(close-mid,len,0)
plot(mom,"Squeeze momentum",style=plot.style_columns,color=mom>=0?color.teal:color.red)
hline(0,"Zero",color=color.gray)
bgcolor(sqzOn?color.new(color.orange,88):na)'''),
'DEMA': (True, 'reference', '''len=input.int(20,"Length",minval=1)
e1=ta.ema(close,len)
plot(2*e1-ta.ema(e1,len),"DEMA",color=color.orange,linewidth=2)'''),
'TEMA': (True, 'reference', '''len=input.int(20,"Length",minval=1)
e1=ta.ema(close,len)
e2=ta.ema(e1,len)
e3=ta.ema(e2,len)
plot(3*(e1-e2)+e3,"TEMA",color=color.purple,linewidth=2)'''),
'SMMA': (True, 'reference', '''len=input.int(14,"Length",minval=1)
plot(ta.rma(close,len),"SMMA / RMA",color=color.blue,linewidth=2)'''),
'VWMA': (True, 'reference', '''len=input.int(20,"Length",minval=1)
plot(ta.vwma(close,len),"VWMA",color=color.teal,linewidth=2)'''),
'ALMA': (True, 'reference', '''len=input.int(21,"Length",minval=1)
offset=input.float(0.85,"Offset",minval=0,maxval=1,step=0.01)
sigma=input.float(6.0,"Sigma",minval=0.1,step=0.1)
plot(ta.alma(close,len,offset,sigma),"ALMA",color=color.purple,linewidth=2)'''),
'LSMA': (True, 'reference', '''len=input.int(25,"Length",minval=1)
plot(ta.linreg(close,len,0),"Least-squares MA",color=color.blue,linewidth=2)'''),
'MAX': (True, 'approximation', '''fastLen=input.int(10,"Fast MA",minval=1)
slowLen=input.int(30,"Slow MA",minval=2)
fast=ta.ema(close,fastLen)
slow=ta.ema(close,slowLen)
plot(fast,"Fast",color=color.orange)
plot(slow,"Slow",color=color.blue)
plotshape(ta.crossover(fast,slow),"Cross up",shape.triangleup,location.belowbar,color=color.lime,size=size.tiny)
plotshape(ta.crossunder(fast,slow),"Cross down",shape.triangledown,location.abovebar,color=color.red,size=size.tiny)'''),
'RIB': (True, 'approximation', '''lens=input.int(8,"Fast length",minval=2)
plot(ta.ema(close,lens),"EMA 8",color=color.teal)
plot(ta.ema(close,13),"EMA 13",color=color.aqua)
plot(ta.ema(close,21),"EMA 21",color=color.blue)
plot(ta.ema(close,34),"EMA 34",color=color.orange)
plot(ta.ema(close,55),"EMA 55",color=color.purple)'''),
'PIV': (True, 'approximation', '''// Builds prior-day levels from chart bars; chart sessions/timezone may differ from exchange daily bars.
newDay=ta.change(time("D"))!=0
var float dayHi=na
var float dayLo=na
var float prevHi=na
var float prevLo=na
var float prevClose=na
if na(dayHi)
    dayHi:=high
    dayLo:=low
else if newDay
    prevHi:=dayHi
    prevLo:=dayLo
    prevClose:=close[1]
    dayHi:=high
    dayLo:=low
else
    dayHi:=math.max(dayHi,high)
    dayLo:=math.min(dayLo,low)
p=(prevHi+prevLo+prevClose)/3
r1=2*p-prevLo
s1=2*p-prevHi
r2=p+(prevHi-prevLo)
s2=p-(prevHi-prevLo)
plot(p,"Prior-day Pivot",color=color.orange,linewidth=2)
plot(r1,"R1",color=color.red)
plot(s1,"S1",color=color.teal)
plot(r2,"R2",color=color.new(color.red,35))
plot(s2,"S2",color=color.new(color.teal,35))'''),
'ATRTS': (True, 'approximation', '''len=input.int(14,"ATR length",minval=1)
mult=input.float(3.0,"ATR factor",minval=0.1)
[trail,dir]=ta.supertrend(mult,len)
plot(trail,"ATR trailing stop",color=dir<0?color.lime:color.red,linewidth=2)
barcolor(dir<0?color.new(color.teal,75):color.new(color.red,75))'''),
'ADST': (True, 'approximation', '''len=input.int(10,"ATR / ER length",minval=2)
base=input.float(3.0,"Base factor",minval=0.1)
change=math.abs(close-close[len])
noise=ta.sma(math.abs(ta.change(close)),len)*len
er=noise>0?change/noise:0.0
factor=base*(1.5-er*0.5)
[st,dir]=ta.supertrend(factor,len)
plot(st,"Adaptive Supertrend",color=dir<0?color.lime:color.red,linewidth=2)'''),
'DMI': (False, 'reference', '''len=input.int(14,"Length",minval=1)
[plus,minus,adx]=ta.dmi(len,len)
plot(plus,"+DI",color=color.teal)
plot(minus,"-DI",color=color.red)
plot(adx,"ADX",color=color.blue,linewidth=2)
hline(25,"Trend",color=color.gray)'''),
'UO': (False, 'reference', '''len1=input.int(7,"Short",minval=1)
len2=input.int(14,"Medium",minval=1)
len3=input.int(28,"Long",minval=1)
prev= nz(close[1],close)
bp=close-math.min(low,prev)
tr=math.max(high,prev)-math.min(low,prev)
avg(n)=>(ta.sma(bp,n)*n)/math.max(ta.sma(tr,n)*n,1e-10)
uo=100*(4*avg(len1)+2*avg(len2)+avg(len3))/7
plot(uo,"Ultimate Oscillator",color=color.blue,linewidth=2)
hline(70,"Upper",color=color.gray)
hline(30,"Lower",color=color.gray)'''),
'CMO': (False, 'reference', '''len=input.int(14,"Length",minval=1)
plot(ta.cmo(close,len),"CMO",color=color.purple)
hline(50,"Upper",color=color.gray)
hline(0,"Zero",color=color.gray)
hline(-50,"Lower",color=color.gray)'''),
'FISH': (False, 'reference', '''len=input.int(9,"Length",minval=2)
hi=ta.highest(hl2,len)
lo=ta.lowest(hl2,len)
var float x=0.0
x:=0.33*2*((hi!=lo?(hl2-lo)/(hi-lo):0.5)-0.5)+0.67*nz(x[1])
x:=math.max(-0.999,math.min(0.999,x))
var float fish=0.0
fish:=0.5*math.log((1+x)/(1-x))+0.5*nz(fish[1])
plot(fish,"Fisher",color=color.blue)
plot(fish[1],"Trigger",color=color.orange)
hline(0,"Zero",color=color.gray)'''),
'TSI': (False, 'reference', '''longLen=input.int(25,"Long",minval=1)
shortLen=input.int(13,"Short",minval=1)
sigLen=input.int(13,"Signal",minval=1)
mom=ta.change(close)
smMom=ta.ema(ta.ema(mom,longLen),shortLen)
smAbs=ta.ema(ta.ema(math.abs(mom),longLen),shortLen)
tsi=100*smMom/math.max(smAbs,1e-10)
sig=ta.ema(tsi,sigLen)
plot(tsi,"TSI",color=color.blue)
plot(sig,"Signal",color=color.orange)
hline(0,"Zero",color=color.gray)'''),
'TRIX': (False, 'reference', '''len=input.int(15,"Length",minval=1)
e1=ta.ema(close,len)
e2=ta.ema(e1,len)
e3=ta.ema(e2,len)
plot(ta.roc(e3,1),"TRIX",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'DPO': (False, 'reference', '''len=input.int(20,"Length",minval=2)
shift=int(math.floor(len/2))+1
dpo=close[shift]-ta.sma(close,len)
plot(dpo,"DPO",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'COPP': (False, 'reference', '''roc1=input.int(14,"Long ROC",minval=1)
roc2=input.int(11,"Short ROC",minval=1)
smooth=input.int(10,"WMA length",minval=1)
copp=ta.wma(ta.roc(close,roc1)+ta.roc(close,roc2),smooth)
plot(copp,"Coppock Curve",color=color.blue,linewidth=2)
hline(0,"Zero",color=color.gray)'''),
'PCTB': (False, 'reference', '''len=input.int(20,"Length",minval=1)
mult=input.float(2.0,"Deviation",minval=0.1)
b=ta.sma(close,len)
d=ta.stdev(close,len)*mult
pctb=(close-(b-d))/math.max(2*d,1e-10)
plot(pctb,"%B",color=color.blue)
hline(1,"Upper band",color=color.gray)
hline(0.5,"Middle",color=color.gray)
hline(0,"Lower band",color=color.gray)'''),
'AO': (False, 'reference', '''shortLen=input.int(5,"Short SMA",minval=1)
longLen=input.int(34,"Long SMA",minval=2)
ao=ta.sma(hl2,shortLen)-ta.sma(hl2,longLen)
plot(ao,"Awesome Oscillator",style=plot.style_columns,color=ao>=ao[1]?color.teal:color.red)
hline(0,"Zero",color=color.gray)'''),
'MOM': (False, 'reference', '''len=input.int(10,"Length",minval=1)
plot(close-close[len],"Momentum",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'BOP': (False, 'reference', '''smooth=input.int(14,"Smoothing",minval=1)
bop=high==low?0.0:(close-open)/(high-low)
plot(ta.sma(bop,smooth),"Balance of Power",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'KER': (False, 'reference', '''len=input.int(20,"Length",minval=2)
noise=ta.sma(math.abs(ta.change(close)),len)*len
ker=noise>0?math.abs(close-close[len])/noise:0
plot(ker,"Kaufman Efficiency Ratio",color=color.teal)
hline(0.5,"Efficiency reference",color=color.gray)'''),
'RVI': (False, 'approximation', '''len=input.int(14,"Volatility length",minval=2)
d=ta.change(close)
sd=ta.stdev(d,len)
pos=ta.rma(d>0?sd:0,len)
neg=ta.rma(d<0?sd:0,len)
rvi=100*pos/math.max(pos+neg,1e-10)
plot(rvi,"Relative Volatility Index",color=color.blue)
hline(50,"Midline",color=color.gray)'''),
'RVGI': (False, 'approximation', '''len=input.int(10,"Length",minval=1)
num=ta.sma(close-open,len)
den=ta.sma(high-low,len)
rvgi=ta.sma(den!=0?num/den:0,4)
sig=ta.sma(rvgi,4)
plot(rvgi,"RVGI",color=color.blue)
plot(sig,"Signal",color=color.orange)
hline(0,"Zero",color=color.gray)'''),
'RSIB': (False, 'approximation', '''len=input.int(14,"RSI length",minval=1)
maLen=input.int(20,"MA length",minval=1)
band=input.float(2.0,"Band stdev",minval=0.1)
r=ta.rsi(close,len)
b=ta.sma(r,maLen)
s=ta.stdev(r,maLen)*band
plot(r,"RSI",color=color.blue)
plot(b,"RSI MA",color=color.orange)
plot(b+s,"Upper band",color=color.new(color.red,20))
plot(b-s,"Lower band",color=color.new(color.teal,20))
hline(50,"Midline",color=color.gray)'''),
'CONF': (False, 'approximation', '''emaFast=ta.ema(close,20)
emaSlow=ta.ema(close,50)
r=ta.rsi(close,14)
[mac,signal,hist]=ta.macd(close,12,26,9)
score=(emaFast>emaSlow?1:-1)+(r>50?1:-1)+(mac>signal?1:-1)
plot(score,"Confluence score (-3..3)",style=plot.style_columns,color=score>=0?color.teal:color.red)
hline(0,"Neutral",color=color.gray)'''),
'TEC': (False, 'approximation', '''fast=ta.ema(close,9)
slow=ta.ema(close,21)
r=ta.rsi(close,14)
volRatio=volume/math.max(ta.sma(volume,20),1)
score=(fast>slow?1:-1)+(r>50?1:-1)+(volRatio>1.2?1:0)
plot(score,"Trend-entry composite",style=plot.style_columns,color=score>=2?color.teal:score<=-2?color.red:color.gray)
hline(0,"Neutral",color=color.gray)'''),
'CHO': (False, 'reference', '''lenFast=input.int(3,"Fast EMA",minval=1)
lenSlow=input.int(10,"Slow EMA",minval=2)
mult=high==low?0.0:((close-low)-(high-close))/(high-low)
adl=ta.cum(mult*volume)
plot(ta.ema(adl,lenFast)-ta.ema(adl,lenSlow),"Chaikin Oscillator",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'PVT': (False, 'reference', '''pvt=ta.cum(nz(ta.change(close)/close[1])*volume)
plot(pvt,"Price Volume Trend",color=color.teal,linewidth=2)'''),
'VOSC': (False, 'reference', '''fast=input.int(5,"Fast",minval=1)
slow=input.int(10,"Slow",minval=2)
f=ta.sma(volume,fast)
s=ta.sma(volume,slow)
vosc=100*(f-s)/math.max(s,1)
plot(vosc,"Volume Oscillator %",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'EFI': (False, 'reference', '''len=input.int(13,"Length",minval=1)
force=ta.ema(ta.change(close)*volume,len)
plot(force,"Elder Force Index",color=force>=0?color.teal:color.red)
hline(0,"Zero",color=color.gray)'''),
'RVOL': (False, 'reference', '''len=input.int(20,"Average length",minval=1)
rvol=volume/math.max(ta.sma(volume,len),1)
plot(rvol,"Relative Volume",color=color.blue)
hline(1,"Average",color=color.gray)
hline(2,"High participation",color=color.orange)'''),
'VEX': (False, 'approximation', '''len=input.int(20,"Volume average",minval=1)
volRatio=volume/math.max(ta.sma(volume,len),1)
body=math.abs(close-open)
rng=math.max(high-low,syminfo.mintick)
upperWick=high-math.max(open,close)
lowerWick=math.min(open,close)-low
exhaustion=volRatio>2 and body/rng<0.35
plot(volRatio,"Relative volume",color=color.blue)
plotshape(exhaustion and upperWick>lowerWick,"Upper-wick exhaustion",shape.triangledown,location.top,color=color.red,size=size.tiny)
plotshape(exhaustion and lowerWick>upperWick,"Lower-wick exhaustion",shape.triangleup,location.bottom,color=color.teal,size=size.tiny)
hline(1,"Average",color=color.gray)'''),
'HV': (False, 'reference', '''len=input.int(20,"Return length",minval=2)
annualize=input.float(365.0,"Annualization bars",minval=1)
ret=math.log(close/close[1])
hv=ta.stdev(ret,len)*math.sqrt(annualize)*100
plot(hv,"Historical volatility %",color=color.orange,linewidth=2)'''),
'BBW': (False, 'reference', '''len=input.int(20,"Length",minval=1)
mult=input.float(2.0,"Deviation",minval=0.1)
b=ta.sma(close,len)
w=2*mult*ta.stdev(close,len)
bbw=100*w/math.max(b,1e-10)
plot(bbw,"Bollinger Band Width %",color=color.blue)
hline(0,"Zero",color=color.gray)'''),
'SD': (False, 'reference', '''len=input.int(20,"Length",minval=2)
plot(ta.stdev(close,len),"Standard deviation",color=color.blue)'''),
'CHOP': (False, 'reference', '''len=input.int(14,"Length",minval=2)
trSum=ta.sma(ta.tr(true),len)*len
span=ta.highest(high,len)-ta.lowest(low,len)
chop=100*math.log10(trSum/math.max(span,1e-10))/math.log10(len)
plot(chop,"Choppiness Index",color=color.purple)
hline(61.8,"Choppy",color=color.gray)
hline(38.2,"Trending",color=color.gray)'''),
'VTX': (False, 'reference', '''len=input.int(14,"Length",minval=1)
vmPlus=math.abs(high-low[1])
vmMinus=math.abs(low-high[1])
tr=ta.tr(true)
trSum=ta.sma(tr,len)*len
viPlus=(ta.sma(vmPlus,len)*len)/math.max(trSum,1e-10)
viMinus=(ta.sma(vmMinus,len)*len)/math.max(trSum,1e-10)
plot(viPlus,"VI+",color=color.teal)
plot(viMinus,"VI-",color=color.red)
hline(1,"Cross level",color=color.gray)'''),
'NR': (True, 'reference', '''len=input.int(7,"Range contraction bars",minval=4,maxval=20)
rng=high-low
nr=rng<=ta.lowest(rng,len)
plotshape(nr,"Narrow range",shape.square,location.abovebar,color=color.orange,size=size.tiny,text="NR")'''),
'REG5': (True, 'approximation', '''emaFast=ta.ema(close,20)
emaSlow=ta.ema(close,50)
emaLong=ta.ema(close,200)
adxLen=input.int(14,"ADX length",minval=2)
[plus,minus,adx]=ta.dmi(adxLen,adxLen)
trendUp=emaFast>emaSlow and close>emaLong
trendDown=emaFast<emaSlow and close<emaLong
state=trendUp?(adx>25?2:1):trendDown?(adx>25?-2:-1):0
bgcolor(state==2?color.new(color.teal,88):state==1?color.new(color.green,92):state==-2?color.new(color.red,88):state==-1?color.new(color.orange,92):color.new(color.gray,94))
plot(state,"Regime: -2..2",color=color.blue,style=plot.style_columns)
plotshape(ta.change(state)!=0,"Regime change",shape.diamond,location=location.bottom,color=color.yellow,size=size.tiny)'''),
'LVL': (True, 'approximation', '''left=input.int(5,"Pivot bars",minval=1)
right=input.int(5,"Confirm bars",minval=1)
ph=ta.pivothigh(high,left,right)
pl=ta.pivotlow(low,left,right)
var float lastHigh=na
var float lastLow=na
if not na(ph)
    lastHigh:=ph
if not na(pl)
    lastLow:=pl
plot(lastHigh,"Last swing resistance",color=color.red,style=plot.style_stepline)
plot(lastLow,"Last swing support",color=color.teal,style=plot.style_stepline)
plotshape(not na(ph),"Confirmed swing high",shape.circle,location=location.abovebar,color=color.red,size=size.tiny,offset=-right)
plotshape(not na(pl),"Confirmed swing low",shape.circle,location=location.belowbar,color=color.teal,size=size.tiny,offset=-right)'''),
'EQ': (True, 'approximation', '''len=input.int(5,"Pivot confirmation",minval=1)
tolAtr=input.float(0.15,"Equal-level tolerance ATR",minval=0.01)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float lastH=na
var float lastL=na
eqh=not na(ph) and not na(lastH) and math.abs(ph-lastH)<=ta.atr(14)*tolAtr
eql=not na(pl) and not na(lastL) and math.abs(pl-lastL)<=ta.atr(14)*tolAtr
if not na(ph)
    lastH:=ph
if not na(pl)
    lastL:=pl
plotshape(eqh,"Equal highs",shape.labeldown,location.abovebar,color=color.red,text="EQH",size=size.tiny,offset=-len)
plotshape(eql,"Equal lows",shape.labelup,location.belowbar,color=color.teal,text="EQL",size=size.tiny,offset=-len)'''),
'RNG': (True, 'approximation', '''len=input.int(20,"Range lookback",minval=5)
maxAtr=input.float(3.0,"Maximum width in ATR",minval=0.5)
hi=ta.highest(high,len)
lo=ta.lowest(low,len)
inside=(hi-lo)<=ta.atr(14)*maxAtr
plot(inside?hi:na,"Range high",color=color.red,style=plot.style_linebr)
plot(inside?lo:na,"Range low",color=color.teal,style=plot.style_linebr)
bgcolor(inside?color.new(color.blue,92):na)'''),
'PDA': (True, 'approximation', '''len=input.int(50,"Range lookback",minval=5)
hi=ta.highest(high,len)
lo=ta.lowest(low,len)
mid=(hi+lo)/2
plot(hi,"Range high",color=color.red)
plot(mid,"Equilibrium",color=color.gray)
plot(lo,"Range low",color=color.teal)
bgcolor(close>mid?color.new(color.red,94):color.new(color.teal,94))'''),
'VOB': (True, 'approximation', '''atrLen=input.int(14,"ATR length",minval=1)
impulse=input.float(1.2,"Impulse body × ATR",minval=0.2)
atr=ta.atr(atrLen)
upImpulse=close>open and close-open>atr*impulse and close>high[1]
dnImpulse=close<open and open-close>atr*impulse and close<low[1]
var float demand=na
var float supply=na
if upImpulse and close[1]<open[1]
    demand:=low[1]
if dnImpulse and close[1]>open[1]
    supply:=high[1]
plot(demand,"Approx. demand OB edge",color=color.teal,style=plot.style_stepline)
plot(supply,"Approx. supply OB edge",color=color.red,style=plot.style_stepline)'''),
'VP': (True, 'approximation', '''// OHLCV fixed-window volume-at-price estimate; not an exchange tick profile.
profileCalc(int barsBack,int rowCount,float vaPct) =>
    float top=ta.highest(high,barsBack)
    float bottom=ta.lowest(low,barsBack)
    float step=math.max((top-bottom)/rowCount,1e-10)
    array<float> hist=array.new<float>(rowCount,0.0)
    float total=0.0
    for i=0 to barsBack-1
        float bh=high[i]
        float bl=low[i]
        float vol=nz(volume[i],0.0)
        if not na(bh) and not na(bl)
            int a=int(math.floor((bl-bottom)/step))
            int z=int(math.floor((bh-bottom)/step))
            a:=math.max(0,math.min(rowCount-1,a))
            z:=math.max(a,math.min(rowCount-1,z))
            float share=vol/(z-a+1)
            for r=a to z
                array.set(hist,r,array.get(hist,r)+share)
            total+=vol
    int pocIdx=0
    for r=1 to rowCount-1
        if array.get(hist,r)>array.get(hist,pocIdx)
            pocIdx:=r
    int lowIdx=pocIdx
    int highIdx=pocIdx
    float acc=array.get(hist,pocIdx)
    float target=total*vaPct/100.0
    for stepNo=0 to rowCount-1
        if acc<target
            float up=highIdx<rowCount-1?array.get(hist,highIdx+1):-1.0
            float dn=lowIdx>0?array.get(hist,lowIdx-1):-1.0
            if up>=dn
                highIdx:=math.min(rowCount-1,highIdx+1)
                acc+=math.max(0.0,up)
            else
                lowIdx:=math.max(0,lowIdx-1)
                acc+=math.max(0.0,dn)
    [bottom+(pocIdx+0.5)*step,bottom+(highIdx+1)*step,bottom+lowIdx*step]
lookback=input.int(120,"Profile window (bars)",minval=10,maxval=500)
rows=input.int(24,"Rows",minval=5,maxval=100)
va=input.float(70,"Value area %",minval=50,maxval=99)
nBars=math.min(lookback,bar_index+1)
var float poc=na
var float vah=na
var float val=na
if barstate.islast and nBars>=2
    [pocNow,vahNow,valNow]=profileCalc(nBars,rows,va)
    poc:=pocNow
    vah:=vahNow
    val:=valNow
plot(poc,"Approx. POC",color=color.yellow,linewidth=2)
plot(vah,"Approx. VAH",color=color.teal)
plot(val,"Approx. VAL",color=color.teal)'''),
'VRVP': (True, 'approximation', '''// The last N bars approximate a visible-range profile; Pine cannot read chart zoom in this port.
profileCalc(int barsBack,int rowCount,float vaPct) =>
    float top=ta.highest(high,barsBack)
    float bottom=ta.lowest(low,barsBack)
    float step=math.max((top-bottom)/rowCount,1e-10)
    array<float> hist=array.new<float>(rowCount,0.0)
    float total=0.0
    for i=0 to barsBack-1
        float bh=high[i]
        float bl=low[i]
        float vol=nz(volume[i],0.0)
        if not na(bh) and not na(bl)
            int a=int(math.floor((bl-bottom)/step))
            int z=int(math.floor((bh-bottom)/step))
            a:=math.max(0,math.min(rowCount-1,a))
            z:=math.max(a,math.min(rowCount-1,z))
            float share=vol/(z-a+1)
            for r=a to z
                array.set(hist,r,array.get(hist,r)+share)
            total+=vol
    int pocIdx=0
    for r=1 to rowCount-1
        if array.get(hist,r)>array.get(hist,pocIdx)
            pocIdx:=r
    int lowIdx=pocIdx
    int highIdx=pocIdx
    float acc=array.get(hist,pocIdx)
    float target=total*vaPct/100.0
    for stepNo=0 to rowCount-1
        if acc<target
            float up=highIdx<rowCount-1?array.get(hist,highIdx+1):-1.0
            float dn=lowIdx>0?array.get(hist,lowIdx-1):-1.0
            if up>=dn
                highIdx:=math.min(rowCount-1,highIdx+1)
                acc+=math.max(0.0,up)
            else
                lowIdx:=math.max(0,lowIdx-1)
                acc+=math.max(0.0,dn)
    [bottom+(pocIdx+0.5)*step,bottom+(highIdx+1)*step,bottom+lowIdx*step]
lookback=input.int(100,"Visible-window proxy bars",minval=10,maxval=500)
rows=input.int(32,"Rows",minval=5,maxval=100)
va=input.float(70,"Value area %",minval=50,maxval=99)
nBars=math.min(lookback,bar_index+1)
var float poc=na
var float vah=na
var float val=na
if barstate.islast and nBars>=2
    [pocNow,vahNow,valNow]=profileCalc(nBars,rows,va)
    poc:=pocNow
    vah:=vahNow
    val:=valNow
plot(poc,"Approx. visible POC",color=color.yellow,linewidth=2)
plot(vah,"Approx. VAH",color=color.teal)
plot(val,"Approx. VAL",color=color.teal)'''),
'FVG': (True, 'approximation', '''bull=low>high[2]
bear=high<low[2]
bullTop=low
bullBot=high[2]
bearTop=low[2]
bearBot=high
plot(bull?bullTop:na,"Bull FVG top",color=color.teal,style=plot.style_linebr)
plot(bull?bullBot:na,"Bull FVG bottom",color=color.teal,style=plot.style_linebr)
plot(bear?bearTop:na,"Bear FVG top",color=color.red,style=plot.style_linebr)
plot(bear?bearBot:na,"Bear FVG bottom",color=color.red,style=plot.style_linebr)
plotshape(bull,"Bullish FVG",shape.square,location=location.belowbar,color=color.teal,size=size.tiny)
plotshape(bear,"Bearish FVG",shape.square,location=location.abovebar,color=color.red,size=size.tiny)'''),
'MSB': (True, 'approximation', '''len=input.int(5,"Pivot bars",minval=1)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float lastHigh=na
var float lastLow=na
if not na(ph)
    lastHigh:=ph
if not na(pl)
    lastLow:=pl
bullBreak=not na(lastHigh) and ta.crossover(close,lastHigh)
bearBreak=not na(lastLow) and ta.crossunder(close,lastLow)
plot(lastHigh,"Last swing high",color=color.new(color.red,45),style=plot.style_stepline)
plot(lastLow,"Last swing low",color=color.new(color.teal,45),style=plot.style_stepline)
plotshape(bullBreak,"Structure break up",shape.labelup,location.belowbar,color=color.teal,text="BOS/CHoCH")
plotshape(bearBreak,"Structure break down",shape.labeldown,location.abovebar,color=color.red,text="BOS/CHoCH")'''),
'SQZB': (True, 'approximation', '''len=input.int(20,"Compression lookback",minval=5)
width=ta.highest(high,len)-ta.lowest(low,len)
compressed=width<ta.atr(14)*3
hi=ta.highest(high,len)
lo=ta.lowest(low,len)
plot(compressed?hi:na,"Compression high",color=color.orange,style=plot.style_linebr)
plot(compressed?lo:na,"Compression low",color=color.orange,style=plot.style_linebr)
plotshape(compressed and close>hi[1],"Break up",shape.triangleup,location.belowbar,color=color.teal,size=size.tiny)
plotshape(compressed and close<lo[1],"Break down",shape.triangledown,location.abovebar,color=color.red,size=size.tiny)'''),
'TL': (True, 'approximation', '''len=input.int(5,"Pivot bars",minval=1)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float resistance=na
var float support=na
if not na(ph)
    resistance:=ph
if not na(pl)
    support:=pl
plot(resistance,"Last confirmed pivot high",color=color.red,style=plot.style_linebr)
plot(support,"Last confirmed pivot low",color=color.teal,style=plot.style_linebr)
plotshape(ta.crossover(close,resistance),"Break resistance",shape.triangleup,location.belowbar,color=color.teal,size=size.tiny)
plotshape(ta.crossunder(close,support),"Break support",shape.triangledown,location.abovebar,color=color.red,size=size.tiny)'''),
'WOLFE': (True, 'approximation', '''len=input.int(5,"Pivot bars",minval=2)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
hi=ta.highest(high,20)
lo=ta.lowest(low,20)
contract=(hi-lo)<ta.atr(14)*6
plot(contract?hi:na,"Upper converging boundary",color=color.purple,style=plot.style_linebr)
plot(contract?lo:na,"Lower converging boundary",color=color.purple,style=plot.style_linebr)
plotshape(contract and close>hi[1],"Upside break",shape.triangleup,location.belowbar,color=color.teal,size=size.tiny)
plotshape(contract and close<lo[1],"Downside break",shape.triangledown,location.abovebar,color=color.red,size=size.tiny)
plotshape(not na(ph) or not na(pl),"Pivot",shape.circle,location=location.absolute,color=color.gray,size=size.tiny,offset=-len)'''),
'VCP': (True, 'approximation', '''len=input.int(20,"Base length",minval=5)
atr=ta.atr(14)
range1=ta.highest(high,len)-ta.lowest(low,len)
range2=ta.highest(high,len*2)-ta.lowest(low,len*2)
contract=range1<range2*0.7 and ta.sma(volume,5)<ta.sma(volume,20)
pivot=ta.highest(high,len)[1]
plot(contract?pivot:na,"Approx. pivot",color=color.orange,linewidth=2,style=plot.style_linebr)
plotshape(contract and close>pivot and volume>ta.sma(volume,20),"VCP breakout",shape.triangleup,location.belowbar,color=color.teal,size=size.tiny)'''),
'LIQ': (True, 'approximation', '''len=input.int(10,"Liquidity swing lookback",minval=2)
atr=ta.atr(14)
lowSweep=low<ta.lowest(low[1],len) and close>ta.lowest(low[1],len)
highSweep=high>ta.highest(high[1],len) and close<ta.highest(high[1],len)
score= (volume>1.5*ta.sma(volume,20)?1:0)+(math.abs(close-open)>0.5*atr?1:0)+(lowSweep or highSweep?1:0)+(close>ta.ema(close,20)?1:0)+(ta.change(close)>0?1:0)+(atr>ta.sma(atr,20)?1:0)
plot(score,"Liquidity context score (0–6)",color=color.blue,style=plot.style_columns)
plotshape(lowSweep,"Low sweep",shape.triangleup,location.belowbar,color=color.teal,text="Sweep")
plotshape(highSweep,"High sweep",shape.triangledown,location.abovebar,color=color.red,text="Sweep")'''),
'SDZ': (True, 'approximation', '''atr=ta.atr(14)
up=close>open and close-open>1.2*atr and close>high[1]
down=close<open and open-close>1.2*atr and close<low[1]
var float demandTop=na
var float demandBot=na
var float supplyTop=na
var float supplyBot=na
if up and close[1]<open[1]
    demandTop:=open[1]
    demandBot:=low[1]
if down and close[1]>open[1]
    supplyTop:=high[1]
    supplyBot:=open[1]
plot(demandTop,"Demand top",color=color.teal,style=plot.style_linebr)
plot(demandBot,"Demand bottom",color=color.teal,style=plot.style_linebr)
plot(supplyTop,"Supply top",color=color.red,style=plot.style_linebr)
plot(supplyBot,"Supply bottom",color=color.red,style=plot.style_linebr)'''),
'SCORE': (False, 'approximation', '''ema20=ta.ema(close,20)
ema50=ta.ema(close,50)
ema200=ta.ema(close,200)
atr=ta.atr(14)
body=math.abs(close-open)
volOk=volume>1.5*ta.sma(volume,20)
structureUp=close>ta.highest(high[1],10)
structureDn=close<ta.lowest(low[1],10)
longScore=(ema20>ema50?1:0)+(ema200>ema200[5]?1:0)+(volOk?1:0)+(close>ema20?1:0)+(body>0.5*atr?1:0)+(structureUp?1:0)
shortScore=(ema20<ema50?1:0)+(ema200<ema200[5]?1:0)+(volOk?1:0)+(close<ema20?1:0)+(body>0.5*atr?1:0)+(structureDn?1:0)
plot(longScore,"Long conditions (0–6)",color=color.teal,style=plot.style_columns)
plot(-shortScore,"Short conditions (0–6)",color=color.red,style=plot.style_columns)
hline(0,"Neutral",color=color.gray)'''),
'LVLT': (True, 'approximation', '''len=input.int(10,"Pivot lookback",minval=1)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float res=na
var float sup=na
if not na(ph)
    res:=ph
if not na(pl)
    sup:=pl
plot(res,"Nearest confirmed resistance",color=color.red,style=plot.style_stepline)
plot(sup,"Nearest confirmed support",color=color.teal,style=plot.style_stepline)
plotchar(res>close,"Resistance above",char="R",location=location.top,color=color.red)
plotchar(sup<close,"Support below",char="S",location=location.bottom,color=color.teal)'''),
'LSPRO': (False, 'approximation', '''// Chart-bar lookback proxies for 1H/4H stochastics; not true request.security() aggregation.
kLen=input.int(14,"Raw %K",minval=2)
smoothK=input.int(3,"Smooth %K",minval=1)
smoothD=input.int(3,"Smooth %D",minval=1)
barsPerHour=input.int(12,"Chart bars per hour proxy (5m chart = 12)",minval=1,maxval=60)
os=input.float(20,"Oversold",minval=1,maxval=49)
ob=input.float(80,"Overbought",minval=51,maxval=99)
stochRaw(n) =>
    float hi=ta.highest(high,n)
    float lo=ta.lowest(low,n)
    hi==lo?50.0:100.0*(close-lo)/(hi-lo)
kChart=ta.sma(stochRaw(kLen),smoothK)
k1h=ta.sma(stochRaw(kLen*barsPerHour),smoothK)
k4h=ta.sma(stochRaw(kLen*barsPerHour*4),smoothK)
dChart=ta.sma(kChart,smoothD)
long=kChart<os and k1h<os and k4h<os
short=kChart>ob and k1h>ob and k4h>ob
plot(kChart,"Chart %K",color=color.blue)
plot(dChart,"Chart %D",color=color.new(color.blue,45))
plot(k1h,"1H proxy %K",color=color.orange)
plot(k4h,"4H proxy %K",color=color.purple)
hline(os,"OS",color=color.teal)
hline(ob,"OB",color=color.red)
plotshape(long,"Aligned oversold proxy",shape.triangleup,location=location.bottom,color=color.teal,text="LONG")
plotshape(short,"Aligned overbought proxy",shape.triangledown,location=location.top,color=color.red,text="SHORT")'''),
'OBRE': (True, 'approximation', '''pivotLen=input.int(5,"Pivot length",minval=2)
atrLen=input.int(14,"ATR length",minval=1)
atr=ta.atr(atrLen)
ph=ta.pivothigh(high,pivotLen,pivotLen)
pl=ta.pivotlow(low,pivotLen,pivotLen)
var float lastHigh=na
var float lastLow=na
var float demand=na
var float supply=na
if not na(ph)
    lastHigh:=ph
if not na(pl)
    lastLow:=pl
bosUp=not na(lastHigh) and close>lastHigh and close-open>atr
bosDn=not na(lastLow) and close<lastLow and open-close>atr
if bosUp and close[1]<open[1]
    demand:=low[1]
if bosDn and close[1]>open[1]
    supply:=high[1]
longRetest=not na(demand) and low<=demand and close>demand and close>open
shortRetest=not na(supply) and high>=supply and close<supply and close<open
plot(demand,"Bull OB edge",color=color.teal,style=plot.style_linebr)
plot(supply,"Bear OB edge",color=color.red,style=plot.style_linebr)
plotshape(longRetest,"Bull OB retest",shape.triangleup,location.belowbar,color=color.teal,text="OB")
plotshape(shortRetest,"Bear OB retest",shape.triangledown,location.abovebar,color=color.red,text="OB")'''),
'STPSR': (True, 'approximation', '''len=input.int(5,"Pivot length",minval=1)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float res=na
var float sup=na
if not na(ph)
    res:=ph
if not na(pl)
    sup:=pl
breakUp=not na(res) and ta.crossover(close,res)
breakDn=not na(sup) and ta.crossunder(close,sup)
pbUp=not na(res) and low<=res and close>res
pbDn=not na(sup) and high>=sup and close<sup
plot(res,"Swing resistance",color=color.red,style=plot.style_stepline)
plot(sup,"Swing support",color=color.teal,style=plot.style_stepline)
plotshape(breakUp,"STP up",shape.triangleup,location.belowbar,color=color.teal,text="STP")
plotshape(breakDn,"STP down",shape.triangledown,location.abovebar,color=color.red,text="STP")
plotshape(pbUp,"Retest up",shape.circle,location=location.belowbar,color=color.lime,text="PB")
plotshape(pbDn,"Retest down",shape.circle,location=location.abovebar,color=color.orange,text="PB")'''),
'MAFILL': (True, 'approximation', '''len=input.int(21,"MA length",minval=1)
ma=ta.ema(close,len)
col=close>=ma?color.teal:color.red
p1=plot(ma,"State MA",color=col,linewidth=2)
p2=plot(close,"Close",color=color.new(col,100))
fill(p1,p2,color=color.new(col,88))'''),
'DIP': (True, 'approximation', '''ema50=ta.ema(close,50)
ema200=ta.ema(close,200)
[fastST,fastDir]=ta.supertrend(2.0,10)
[slowST,slowDir]=ta.supertrend(3.0,20)
upTrend=close>ema200 and ema50>ema200 and slowDir<0
pullback=upTrend and low<=ema50 and close>ema50 and fastDir<0 and fastDir[1]>0
plot(ema50,"EMA50",color=color.orange)
plot(ema200,"EMA200",color=color.blue)
plot(fastST,"Fast Supertrend",color=fastDir<0?color.teal:color.red)
plot(slowST,"Slow Supertrend",color=slowDir<0?color.lime:color.maroon)
plotshape(pullback,"Dip setup (approx)",shape.triangleup,location.belowbar,color=color.teal,text="DIP")'''),
'STRONG': (True, 'approximation', '''ema20=ta.ema(close,20)
ema50=ta.ema(close,50)
r=ta.rsi(close,14)
volOk=volume>ta.sma(volume,20)
longScore=(close>ema20?1:0)+(ema20>ema50?1:0)+(r>55?1:0)+(volOk?1:0)
shortScore=(close<ema20?1:0)+(ema20<ema50?1:0)+(r<45?1:0)+(volOk?1:0)
plotshape(longScore>=3,"Strong buy conditions",shape.labelup,location.belowbar,color=color.teal,text="STRONG+")
plotshape(shortScore>=3,"Strong sell conditions",shape.labeldown,location.abovebar,color=color.red,text="STRONG-")'''),
'PLAN': (True, 'approximation', '''atrLen=input.int(14,"ATR length",minval=1)
mult=input.float(1.5,"Stop ATR",minval=0.1)
rr=input.float(2.0,"Target R",minval=0.1)
ema=ta.ema(close,20)
longSignal=ta.crossover(close,ema)
shortSignal=ta.crossunder(close,ema)
atr=ta.atr(atrLen)
entry=longSignal or shortSignal?close:na
sl=longSignal?close-mult*atr:shortSignal?close+mult*atr:na
tp=longSignal?close+mult*atr*rr:shortSignal?close-mult*atr*rr:na
plot(entry,"Entry (approx)",color=color.blue,style=plot.style_circles,linewidth=3)
plot(sl,"Stop",color=color.red,style=plot.style_circles,linewidth=2)
plot(tp,"Target",color=color.teal,style=plot.style_circles,linewidth=2)'''),
'PAT': (True, 'approximation', '''len=input.int(5,"Pivot confirmation",minval=2)
ph=ta.pivothigh(high,len,len)
pl=ta.pivotlow(low,len,len)
var float lastH=na
var float prevH=na
var float lastL=na
var float prevL=na
if not na(ph)
    prevH:=lastH
    lastH:=ph
if not na(pl)
    prevL:=lastL
    lastL:=pl
doubleTop=not na(lastH) and not na(prevH) and math.abs(lastH-prevH)<ta.atr(14)*0.25 and close<lastH
doubleBottom=not na(lastL) and not na(prevL) and math.abs(lastL-prevL)<ta.atr(14)*0.25 and close>lastL
plotshape(doubleTop,"Possible double top",shape.labeldown,location.abovebar,color=color.red,text="DT")
plotshape(doubleBottom,"Possible double bottom",shape.labelup,location.belowbar,color=color.teal,text="DB")'''),
'SESSIONS': (True, 'approximation', '''asia=time(timeframe.period,"2000-0000:1234567","America/New_York")
london=time(timeframe.period,"0200-0500:1234567","America/New_York")
ny=time(timeframe.period,"0700-1000:1234567","America/New_York")
bgcolor(not na(asia)?color.new(color.blue,90):not na(london)?color.new(color.purple,90):not na(ny)?color.new(color.orange,90):na)
plotshape(not na(asia),"Asia window",shape.circle,location=location.bottom,color=color.blue,size=size.tiny)
plotshape(not na(london),"London window",shape.circle,location=location.bottom,color=color.purple,size=size.tiny)
plotshape(not na(ny),"New York window",shape.circle,location=location.bottom,color=color.orange,size=size.tiny)'''),
'MACRO': (True, 'approximation', '''macroSession="0750-0810,0850-0910,0950-1010,1050-1110,1150-1210,1320-1340,1450-1510,1515-1545,1550-1610:1234567"
inMacro=not na(time(timeframe.period,macroSession,"America/New_York"))
plotshape(inMacro,"ICT macro time window",shape.square,location=location.bottom,color=color.new(color.orange,20),text="M",size=size.tiny)
bgcolor(inMacro?color.new(color.orange,92):na)'''),
'MONDAY': (True, 'approximation', '''// Weekly levels are accumulated from chart bars; week boundary follows the chart/exchange calendar.
var float monHigh=na
var float monLow=na
newDay=ta.change(time("D"))!=0
newWeek=ta.change(time("W"))!=0
var float weekHigh=na
var float weekLow=na
var float prevWeekHigh=na
var float prevWeekLow=na
if na(weekHigh)
    weekHigh:=high
    weekLow:=low
else if newWeek
    prevWeekHigh:=weekHigh
    prevWeekLow:=weekLow
    weekHigh:=high
    weekLow:=low
else
    weekHigh:=math.max(weekHigh,high)
    weekLow:=math.min(weekLow,low)
if newDay and dayofweek==dayofweek.monday
    monHigh:=high
    monLow:=low
else if dayofweek==dayofweek.monday
    monHigh:=na(monHigh)?high:math.max(monHigh,high)
    monLow:=na(monLow)?low:math.min(monLow,low)
plot(monHigh,"Monday high",color=color.teal,style=plot.style_stepline)
plot(monLow,"Monday low",color=color.teal,style=plot.style_stepline)
plot(prevWeekHigh,"Approx. previous week high",color=color.red,style=plot.style_stepline)
plot(prevWeekLow,"Approx. previous week low",color=color.red,style=plot.style_stepline)'''),
'CVD': (False, 'approximation', '''// OHLCV close-location proxy; not exchange taker delta.
barRange=math.max(high-low,syminfo.mintick)
delta=volume*(2*close-high-low)/barRange
cvd=ta.cum(delta)
plot(cvd,"CVD proxy",color=color.blue,linewidth=2)
plot(ta.ema(cvd,20),"EMA 20",color=color.orange)
hline(0,"Zero",color=color.gray)'''),
'PACF': (False, 'approximation', '''len=input.int(7,"Pattern length",minval=3,maxval=30)
forecast=input.int(10,"Projection horizon",minval=1,maxval=30)
// Simple directional-memory proxy; this is not a predictive guarantee.
ret=close-close[len]
score=ta.ema(ret,forecast)
plot(score,"Recent directional-memory proxy",color=score>=0?color.teal:color.red,style=plot.style_columns)
hline(0,"Neutral",color=color.gray)'''),
}

APPROX = {k for k, (overlay, status, body) in PINE.items() if status == 'approximation'}


def run_export():
    proc = subprocess.run(['node', str(ROOT / 'tools' / 'export_indicator_formulas.js')], cwd=ROOT, check=True, capture_output=True, text=True)
    data = json.loads(proc.stdout)
    if data.get('count') != 105 or len(data.get('indicators', [])) != 105:
        raise RuntimeError('The internal indicator count is not 105.')
    ids = [x['id'] for x in data['indicators']]
    missing = [x for x in ids if x not in PINE]
    extra = [x for x in PINE if x not in ids]
    if missing or extra:
        raise RuntimeError(f'Pine map mismatch. Missing={missing}; extra={extra}')
    return data


def main():
    data = run_export()
    js_dir = OUT / 'javascript'
    pine_dir = OUT / 'pine'
    js_dir.mkdir(parents=True, exist_ok=True)
    pine_dir.mkdir(parents=True, exist_ok=True)
    meta = []
    js_records = []
    for item in data['indicators']:
        overlay, status, body = PINE[item['id']]
        item = dict(item)
        item['pineParity'] = status
        item['pineFile'] = f"pine/{item['id']}.pine"
        js_records.append(item)
        meta.append((item['id'], item['label'], item['group'], 'Overlay' if overlay else 'Pane', status))
        title = f"Market Analyzer {item['id']} — {item['label']}"
        short = f"MA {item['id']}"
        safe_title = title.replace('"', "'")
        parity_note = 'Direct standard-formula port; defaults are adjustable.' if status == 'reference' else 'Independent Pine approximation; not bit-for-bit parity with the app implementation.'
        pine = f'''//@version=6
indicator("{safe_title}", shorttitle="{short}", overlay={str(overlay).lower()}, max_labels_count=200, max_lines_count=200, max_boxes_count=100)
// Generated from the Market Analyzer built-in registry (105 indicators).
// Parity: {status}. {parity_note}
// Volume/range-based formulas use the active chart feed; check venue, timeframe and closed bars.
{body.strip()}
'''
        (pine_dir / f"{item['id']}.pine").write_text(pine, encoding='utf-8')
    # The exact JavaScript calculation body is preserved as source text; the adapter below
    # runs it through the app's loaded registry so shared helper dependencies remain exact.
    js = '''/* Auto-generated formula source pack for the 105 built-in chart indicators.\n   Load after the Market Analyzer chart engine and indicator modules. FORMULAS contains each\n   exact registered calc function as readable JavaScript source. calculate() runs the live\n   registry implementation with the supplied input overrides. */\n'''
    js += 'export const FORMULAS = ' + json.dumps({
        x['id']: {
            'nameFa': x['nameFa'], 'label': x['label'], 'group': x['group'], 'pane': x['pane'],
            'params': x['params'], 'calcKind': x['calcKind'], 'formulaJS': x['formulaJS'],
            'pineFile': x['pineFile'], 'pineParity': x['pineParity'],
        } for x in js_records
    }, ensure_ascii=False, indent=2) + ';\n\n'
    js += '''export function calculate(id, bars, params = {}) {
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
'''
    (js_dir / 'market_analyzer_105.js').write_text(js, encoding='utf-8')
    js_readme = '''# جاوااسکریپت — فرمول‌های ۱۰۵ اندیکاتور\n\n`market_analyzer_105.js` شامل متن دقیق تابع `calc` هر اندیکاتور از رجیستری فعلی اپ و یک wrapper قابل‌استفاده به نام `calculate(id, bars, params)` است. ابتدا bundle اپ (یا فایل‌های اصلی `src/` به ترتیب `build.py`) را بارگذاری کنید تا `LWChart.IND` و helperهای مشترک آماده باشند؛ این فایل به‌تنهایی موتور نمودار را جایگزین نمی‌کند.\n\nورودی کندل‌ها آرایهٔ `{t,o,h,l,c,v}` است. خروجی مطابق رجیستری همان اندیکاتور است: سری‌ها ممکن است در آرایه‌هایی مثل `e20`, `r` یا `_shapes`/`_markers` باشند. پارامترهای اختیاری در `params` با پیش‌فرض‌های کاتالوگ ادغام می‌شوند. سورس تابع اصلی هر مورد در `FORMULAS[id].formulaJS` قرار دارد؛ calculator برای خروجی دقیق اپ از خود رجیستری استفاده می‌کند، بنابراین وابستگی‌های داخلی (Lens، MTF، Session Suite و helperها) حفظ می‌شوند.\n\nدر این ۱۰۵ مورد، `VOL` سری حجمِ native است و در رجیستری تابع `calc` جداگانه ندارد؛ فرمول مستقیم آن به‌صورت `bars.map(bar => Number(bar.v) || 0)` ثبت و در wrapper ویژه مدیریت شده است.\n\nاین pack فقط اندیکاتورهای داخلی ۱۰۵تایی را پوشش می‌دهد؛ اسکریپت JS سفارشی کاربر، به‌دلیل دلخواه‌بودن کدش، مدخل ثابت ندارد.\n'''
    (js_dir / 'README_FA.md').write_text(js_readme, encoding='utf-8')
    pine_readme = f'''# راهنمای Pine Script v6\n\nدر این پوشه ۱۰۵ فایل مستقل `.pine` قرار دارد؛ هر فایل را جداگانه در Pine Editor باز کنید و Add to chart بزنید. موردهایی که در رجیستری اپ به موتورهای اختصاصی، چندتایم‌فریمی، state، رسم باکس/جدول، آمار یا دادهٔ سفارشی وابسته‌اند، با برچسب `approximation` مشخص شده‌اند ({len(APPROX)} مورد) و **هم‌ارز خط‌به‌خط یا تضمین‌شدهٔ خروجی اپ نیستند**. برای بقیه، اسکریپت از فرمول متعارف همان خانواده استفاده می‌کند، نه کد خصوصی TradingView. مقدارها ممکن است بین feedها، تایم‌زون‌ها و بازارها فرق کنند؛ پیش از استفاده، در Pine Editor کامپایل و روی نماد/تایم‌فریم هدف بازبینی کنید.\n\n`VP.pine` و `VRVP.pine` یک پروفایل سطحیِ OHLCV با lookback قابل‌تغییر ترسیم می‌کنند؛ اولی و دومی به‌ترتیب نمایندهٔ دوره/محدودهٔ قابل‌مشاهدهٔ اپ نیستند و زوم چارت را در Pine تشخیص نمی‌دهند. در TradingView برای پروفایل حجمیِ داخلی و واقعی از ابزار native همان پلتفرم استفاده کنید. Fixed Range Volume Profile اپ هم ابزار ترسیم دو‌نقطه‌ای است، نه عضو ۱۰۵ اندیکاتور؛ محاسبهٔ اپ از OHLCV تخمین می‌زند و دادهٔ tick/footprint نیست.\n\nاین فایل‌ها **بازنویسی مستقل** هستند و کد خصوصی Pine اشخاص ثالث کپی نشده است. بسته در PineTS 0.13.1 با کندل‌های مصنوعی smoke-tested شده؛ این آزمون جای کامپایل رسمی در TradingView را نمی‌گیرد، به‌خصوص برای تفاوت‌های Pine v6 و feed.\n'''
    (pine_dir / 'README_FA.md').write_text(pine_readme, encoding='utf-8')
    (OUT / 'FORMULAS.json').write_text(json.dumps({
        'version': data.get('version'), 'generatedFrom': data.get('generatedFrom'),
        'count': len(js_records), 'indicators': js_records,
    }, ensure_ascii=False, indent=2), encoding='utf-8')
    (OUT / 'README_FA.md').write_text('''# بستهٔ فرمول اندیکاتورها\n\nاین بسته برای **۱۰۵ اندیکاتور داخلی رجیستری LWChart** ساخته شده است.\n\n- `javascript/market_analyzer_105.js`: منبع دقیق توابع محاسبهٔ جاوااسکریپت و wrapper اجرای رجیستری اپ. فایل ESM است؛ آن را بعد از بارگذاری موتور اپ import کنید.\n- `FORMULAS.json`: کپی خوانا و قابل‌جست‌وجوی منبع هر فرمول و metadata کاتالوگ.\n- `pine/`: ۱۰۵ اسکریپت مستقل Pine Script v6؛ موارد تقریبی در خود فایل و شاخص مشخص‌اند.\n- `FORMULA_INDEX.csv`: نام، گروه، محل رسم و وضعیت هم‌ارزی Pine برای هر شناسه.\n- `FORMULA_AUDIT_FA.md`: نتیجهٔ بازبینی انتقادی فرمول‌ها، اصلاح‌های تأییدشده و مواردی که عمداً تغییر نکرده‌اند.\n\nاسکریپت‌های دلخواهی که کاربر در ادیتور JS/Pine می‌نویسد از پیش قابل استخراج نیستند. Session Volume Profile و Fixed Range Volume Profile ابزار/نوع چارت‌اند، نه عضو کاتالوگ ثابت ۱۰۵تایی؛ توضیح آن‌ها در README مربوط آمده است.\n''', encoding='utf-8')
    with (OUT / 'FORMULA_INDEX.csv').open('w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(['ID', 'Indicator', 'Group', 'Pine placement', 'Pine parity', 'Pine file'])
        for ident, label, group, placement, status in meta:
            w.writerow([ident, label, group, placement, status, f'pine/{ident}.pine'])
    print(f"Generated {len(js_records)} JavaScript formula records and {len(meta)} Pine scripts in {OUT}")

if __name__ == '__main__':
    main()
