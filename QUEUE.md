# صف نهایی لینک‌های X (جمع‌بندی ۲۰۲۶-۱۱-۲۳)

## لیست ۱ — برای پیاده‌سازی (ادغام‌شده و بدون تکرار)

> ✅ **وضعیت v125:** ردیف‌های ۱–۳۴ پیاده‌سازی شدند (جزئیات در TODO.md › v125). استثناها/جزئی: ۲۱ نسخهٔ Broadening ولف، ۱۸ حالت MTF، ۳۰ گرید چندچارتی فقط به‌صورت کارت‌های مینی‌چارت در اسکنر، ۳۲ فقط ویرایشگر JS (ترنسپایلر Pine بعداً).

### A. اندیکاتورهای جدید (پنل / اورلی)
1. Adaptive Supertrend (ضریب = پایه × نسبت ATR) + پنل Kaufman ER
2. TSI (25/13/13 + هیستوگرام)
3. RSI + MA + باند ±σ پویا + **خط روند خودکار روی RSI با برچسب Bull/Bear هنگام شکست** (leventn68 + Emrahgulez)
4. Trend-Entry Composite (هیستوگرام مومنتوم + کراس + خروج از باند → خط عمودی رویداد)
5. Volume Exhaustion candles
6. Confluence Oscillator (دو خط −100..+100، باند ±25، ▲▼، واگرایی)
7. Regime 5-state (روند↑ / پولبک↑ / رنج / روند↓ / ریتریس↓) با رنگ پس‌زمینه + MA رنگ‌شونده + سیگنال Sharp-Reversal (fuumin)
8. ATR Trailing Stop با رنگ کندل و fill
9. ریبون MA دوتایی رنگ‌شونده با fill (fuumin/samichart/Bullflow)
10. DMI (+DI/−DI) در پنل ADX؛ RVI
11. پایهٔ استاندارد (۲۹ مورد Wickline): DEMA, TEMA, SMMA, VWMA, ALMA, LSMA, MA-Cross, Pivot Points, UO, CMO, Fisher, TRIX, DPO, Coppock, %B, AO, Momentum, BoP, Elder Force, Vortex, Choppiness, A/D, Chaikin Osc, PVT, Volume Osc, HV, BBW, StdDev

### B. ساختار / SMC / نقدینگی
12. Liquidity Levels + Sweeps (ZigZag H/L، باکس sweep، «سطح شکارشده»، سطوح بعدی خط‌چین)
13. **قدرت سطح**: شمارش تاچ + سن + hold → امتیاز 1–5، خط پررنگ/کم‌رنگ، برچسب «مقاومت ×2 ★»، وضعیت «شکسته/مرجع» + جدول کنار چارت (samichart + ZTAN)
14. خطوط روند خودکار با شمارش تاچ و وضعیت شکسته/مرجع
15. STP / STP PB: شکست سطح + برچسب ری‌تست (Emrahgulez)
16. EQH/EQL؛ Range Detector (باکس تثبیت + EQ 50٪)
17. Squeeze Breakout box با تفکیک حجم خرید/فروش داخل باکس + «Break» و جهت (ZTAN)
18. MSB-OB overlay (EmreKb): ZigZag، BOS/CHoCH با تأیید fib 0.273، باکس OB تا mitigation، MTF
19. AlphaCore: **Volumetric OB** (OB = کمترین Low بین پیوت و شکست؛ نوار Buy/Sell و درصد)، ۴ حالت اندازهٔ OB، FVG با mitigation Touch/50٪/Full + OG + MTF + min×ATR، **نوارهای Premium/Equilibrium/Discount** (رنج ۵۰ کندل)، باکس‌های عرضه/تقاضای اخیر
20. VCP detector؛ Base Finder؛ امتیاز 5-star (Minervini)
21. Wolfe Wave / Wedge: نقاط a-e، خط EPA، چک‌لیست وضعیت، پلن (استاپ e±ATR، TP 38.2٪ / EPA / رأس)، نسخهٔ Broadening با W×0.618/1/1.618 و هشدار R:R ضعیف (metadoloji)

### C. استراتژی‌ها (Backtest + Replay + مارکر چارت)
22. Ma Deuce (ICT): رنج + sweep EQH/EQL + MSS + FVG
23. Time-Window Range Breakout (algojan/Roboquant): پنجرهٔ ۱۵m روزانه، close خارج رنج، SL سمت مقابل، TP = RR×رنج، فیلتر رنج>X٪، Reverse mode؛ پریست‌های 00:00 و 13:30 UTC
24. sami_algo Liquidity: Sweep + Expansion Break، فیلتر EMA200/HTF/سشن/cooldown، **امتیاز 0–6**، پلن 1R/2R/3R، ✓/✗ روی چارت، پنل آمار درون‌چارتی
25. Setup Scorecard عمومی «N/16 شرط | امتیاز | مناسب/نامناسب» + برچسب خودکار GİRİŞ/STOP/HEDEF1-3 (LEVENT)؛ همان «signal grade» را پوشش می‌دهد
26. ضد-repaint: سیگنال فقط روی کندل بسته + برچسب «موقت» برای داخل‌کندلی

### D. اسکرینر
27. پریست‌ها: NR7/NR4، Range-Expansion Breakout، N-day Fall + Reversal، Qullamaggie Breakout، Stockbee 4٪ روزانه / 20٪ هفتگی / $vol Movers، TML (حجم‌دلاری ≥ X و ATR٪ ≥ Y)، 97 Club (RS ≥ صدک ۹۷)
28. نشان‌ها روی نماد: کشیدگی از SMA50 بر حسب ATR، Stage (1/2A/2B/3/4)، RS، Strike Zone، Relative Volume
29. UI: نمای کارت‌به‌ازای‌اسکن (Guru)، Snapshot card (Finviz)، آلرت ورود نماد به اسکن، نمایش میانگین ATR٪ یونیورس
30. Multi-chart موبایل: چارت بزرگ + گرید مینی‌چارت واچ‌لیست با سطوح lens (Bullflow)

### E. ژورنال / بات
31. Trade Grader شخصی (آمار ژورنال بر حسب side×regime×TF×ساعت×وضعیت روز)، تگ‌های Day Conditions، کارت Morning plan / Session recap

### F. قابلیت‌های چارت
32. ویرایشگر اندیکاتور/استراتژی JS (sandbox) — بعداً شاید ترنسپایلر زیرمجموعهٔ Pine
33. Heikin Ashi / line / area / hollow؛ مقیاس log/percent؛ compare symbol؛ شمارش‌معکوس بسته‌شدن کندل؛ شروع replay از تاریخ/تصادفی؛ سفارش limit/stop در paper/replay؛ لینک اشتراک

### G. ابزار توسعه
34. pandas-ta به‌عنوان oracle تست اندیکاتورها

---

## لیست ۲ — ثبت‌شده ولی بدون اقدام (خارج از دامنه / فقط مرجع / رد)
1. 0xlaureno — ریپوی جعلی TradingView → اسکم
2. 54hz_whale — ccxt اجرای سفارش → «فعلاً نه» (Backlog)
3. pyquantnews — pandas-ta → فقط ابزار تست (ردیف ۳۴)
4. linda6248130564 — ربات آربیتراژ تأخیری Polymarket → خارج از دامنه
5. OkalaNQT — فلکس PnL در Vest Markets → هیچ ستاپی؛ فقط ایدهٔ منبع قیمت NQ perp
6. TradeUnivHQ — پلتفرم اجرای Pine/MQL5/thinkScript در مرورگر → فقط مرجع ردیف ۳۲
7. walidkssa/pine-script-v6-examples — ۲۲ اسکریپت آموزشی → فقط نکتهٔ ضد-repaint (ردیف ۲۶) و مرجع تست
8. marketintelOG — جدول «۲۵ اندیکاتور» → ۲۲/۲۵ داریم؛ فقط DMI و RVI (ردیف ۱۰)
9. fuumin_trader — ابزار پولی invite-only؛ کد بسته → فقط ایده (ردیف ۷)
10. Emrahgulez / sami_algo / ZTAN / Diagonaller / F_wizard — همگی Protected؛ کدی برای کپی وجود ندارد، همه از توضیح/تصویر بازسازی می‌شوند
11. Bullflow — GEX / آپشن‌فلو سهام → خارج از دامنه (فقط UI ردیف ۳۰)
12. SteveDJacobs — Earnings countdown / CANSLIM بنیادی → برای کریپتو N/A (جایگزین: آنلاک/فاندینگ)
13. Chartink — فیلترهای بنیادی EPS/ROCE/RONW → N/A
14. edgeful agent — فقط ES/NQ و بسته → فقط ایده (ردیف ۳۱)
15. algojan — خودِ استراتژی ضعیف است (Sharpe 0.41، R:R 0.48) → فقط به‌عنوان الگوی قابل‌تست (ردیف ۲۳)، نه اج
