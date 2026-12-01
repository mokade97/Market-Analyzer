# بررسی کامل awesome-quant برای Market-Analyzer / Lens-Bot

منبع: https://github.com/wilsonfreitas/awesome-quant (README، نسخهٔ ۲۰۲۶-۱۲، ۲۰ بخش، ≈۶۰۰ مورد). همهٔ موارد خوانده و دسته‌بندی شدند.

**معیار داوری — محدودیت‌های ما:**
- اپ = HTML/JS داخل مرورگر (بدون پایتون در زمان اجرا)؛ بات = Node روی GitHub Actions؛ ریله = Node روی VPS ۴۵۴MB.
- داده: Ourbit (اصلی، بدون KYC) → OKX → … ؛ کاربر ایران است → سرویس‌های آمریکایی با ثبت‌نام/کارت بانکی عملاً بسته‌اند.
- بازار: پرپ کریپتو + طلا/نقره + بازارهای مخصوص Ourbit (نفت، گاز، شاخص، فارکس، سهام توکنیزه). **سهام/آپشن/اوراق/A-share/برزیل/ژاپن/هند/پیش‌بینی‌بازار خارج از حوزه است.**

**نشانه‌ها:** ✅ = قابل استفادهٔ مستقیم (کد/داده/الگوریتم قابل پورت به JS یا اجرا در Node)، 🟡 = ایده/مرجع/الهام (خودمان پیاده می‌کنیم)، ⬜ = قبلاً در اپ داریم یا از همین لیست گرفته‌ایم، ❌ = نامرتبط (با دلیل کوتاه).

---

## ۱) Numerical Libraries & Data Structures (۲۵ مورد)
- ❌ numpy, scipy, pandas, polars, statistics, sympy, pymc3, modelx, quantdsl — پایتون؛ مرورگر/Node نداریم.
- 🟡 **ArcticDB** — ایده: ذخیرهٔ ستونی کندل‌ها؛ برای ما همان IndexedDB/JSON ریله کافی است.
- 🟡 **CRNG** — تولید سری تصادفی با دم‌کلفت/خوشهٔ نوسان؛ ایده برای **مونت‌کارلوی واقع‌گرایانه‌تر** در «تست استحکام» (الان shuffle سادهٔ معاملات). قابل پورت ۵۰ خط JS.
- ❌ xts, data.table, sparseEigen, TSdbi, tseries, zoo, tis, tfplot, tframe — R.
- ❌ Temporal.jl, DataFrames.jl, TSFrames.jl, TimeArrays.jl — Julia.
- ❌ jacobian — ریاضی محض/MCP.

## ۲) Financial Instruments & Pricing (≈۹۰ مورد)
بخش عمدتاً آپشن/اوراق/نرخ بهره؛ ما آپشن معامله نمی‌کنیم.
- ❌ PyQL, vollib, py_vollib, vanna, vanilla-option-pricers, StochVolModels, QuantPy, Finance-Python, pynance, tia, pysabr, FinancePy, gs-quant, willowtree, financial-engineering, optlib, tf-quant-finance, stochPathSim, Q-Fin, Quantsbin, finoptions, pypme, AbsBox, mortgagemath, Intrinsic-Value-Calculator, rateslib, fypy, Pyderivatives, quantra, optionlab, flashalpha, BDE Score, implied-expectations — آپشن/اوراق/سهام/DCF.
- ⬜ **ffn** — توابع عملکرد (CAGR، DD، Sharpe/Sortino/Calmar) — در journal/backtest داریم؛ می‌شود ۲–۳ متریک کم‌شده (Calmar, Ulcer, time-under-water) اضافه کرد. 🟡
- ⬜ **Kelly-Criterion** — کارت نیم‌کِلی داریم (v129).
- ✅ **QuantOracle** — API رایگان بدون کلید (۱۰۰۰ کال/روز): قیمت لیکوئید، Kelly، VaR، نوسان/فاندینگ زنده. **قابل استفاده از ریله** به‌عنوان مرجع تطبیق فرمول لیکوئید/فاندینگ ما؛ نه وابستگی اصلی (ریسک قطع برای IP ایران؛ از VPS بزنیم).
- ❌ RQuantLib, quantmod, Rmetrics (fAsianOptions…fPortfolio), sde, YieldCurve, SmithWilsonYieldCurve, ycinterextra, AmericanCallOpt, VarSwapPrice, RND, LSMonteCarlo, OptHedging, tvm, OptionPricing, CustomDerivative, credule, derivmkts, FinCal, r-quant, options.studies, fmbasics, R-fixedincome — R.
- ❌ QuantLib.jl, Miletus.jl — Julia. ❌ Strata, JQuantLib, finmath.net, quantcomponents, DRIP — Java.
- 🟡 **finance.js** — توابع مالی JS (NPV/IRR/…)؛ فقط اگر «ماشین‌حساب مرکب/سود مرکب» بخواهیم.
- ❌ hagan-sabr, svi-vol-surface, compounded-sofr, day-count-conventions, tips-index-ratio, 32nds — TS ولی آپشن/اوراق.
- ❌ quantfin, Haxcel, Ffinar (Haskell) · QuantScale, Scala Quant · QuantMath, RustQuant, stochastic-rs, QoX (Rust) — زبان/حوزه.

## ۳) Technical Indicators (۳۰ مورد)
- ✅ **Repaint Check (Pine)** — ایدهٔ آزمون «سیگنال در کندل باز بود ولی در کلوز نه». ما ضد-repaint «~» داریم؛ می‌شود **شمارندهٔ repaint برای هر اندیکاتور** در لجر سایه اضافه کرد (TODO پیشنهادی).
- ❌ pandas_talib, Tulipy, talipp, streaming_indicators, QuantWave, TA-Lib Python, ta, bta-lib, yfinance-ta-patterns — پایتون (ما ۸۰+ اندیکاتور خودمان را داریم).
- 🟡 **lppls** — مدل حباب Sornette (LPPLS) — ایدهٔ یک اندیکاتور «ریسک حباب/سقوط» روی 1D؛ پورت ممکن ولی برازش غیرخطی سنگین؛ اولویت پایین.
- ❌ TTR (R) · TALib.jl, Indicators.jl, TechnicalIndicatorCharts.jl, MarketTechnicals.jl, OnlineTechnicalIndicators.jl (Julia) · ta4j (Java) · IndicatorGo (Go) · TradeAggregation, SlidingFeatures, fin-primitives (Rust).
- ✅ **IndicatorTS** — TS، بدون وابستگی: ۴۰+ اندیکاتور + چند استراتژی + بک‌تست. منبع تطبیق فرمول (مثلاً KST, CMF, Vortex, Aroon) اگر در ۸۰تای ما کم باشد.
- ✅ **technical-indicators (Pinxitu)** — TS بدون وابستگی با **تست‌های دست‌قابل‌بررسی و دیتاست مرجع**؛ بهترین منبع برای یک «تست طلایی» اندیکاتورهای ما (RSI/MACD/ATR/ADX/Ichimoku/SuperTrend) در tests/run.js.
- ⬜ **orderflow (tiagosiebler)** — کندل Footprint از WebSocket؛ قبلاً دیده شده (#366–#372). ایدهٔ CVD/delta در LWC؛ وابسته به دیتای trade-by-trade (Ourbit WS از ریله داریم) 🟡.
- ⬜ **Wickra** — ۵۱۴ اندیکاتور استریمینگ، با bindings JS؛ قبلاً دیده شده. حجم بزرگ؛ فقط برای مرجع فرمول.
- ✅ **wickworks** — REST بی‌حالت: کندل بده، RSI/…/**OB/FVG/BOS/CHoCH** بگیر. می‌شود روی VPS به‌عنوان «داور دوم» SMC ما داک کرد و اختلاف‌ها را لاگ گرفت (اعتبارسنجی موتور SMC).
- 🟡 **gamma-seed** — سطوح گاما/max-pain طلا و شاخص‌ها از OI آپشن؛ برای XAU/SPX500/NAS100 جالب است، ولی داده از Eurex/ETF آمریکا — دسترسی سخت؛ فقط اگر JSON عمومی بدهد.

## ۴) Trading & Backtesting (≈۱۵۰ مورد)
### الگوریتم/ایدهٔ مستقیماً قابل پورت
- ✅ **exitkit** — ۲۷ سیاست خروج با یک رابط. ما ۵–۶ تا داریم (ATR-SL, TP R, trail, time-stop #368, vol-stop #368, flip). فهرستش را برای **تکمیل استودیو** بگیریم (chandelier, parabolic, breakeven-after-1R, partial-ladder, signal-reversal…).
- ✅ **honest-signals** — امتیاز الگو نسبت به **baseline بدون الگو** با CI خوشه‌ای، نه نرخ برد در برابر ۵۰٪. دقیقاً نقدی که به patstats ما وارد است؛ پورت فرمول lift+Wilson CI ساده است.
- ✅ **rulelint** — لینتر قوانین: look-ahead، شاخهٔ مرده، آستانهٔ مطلق drift-کرده. ایده برای «لینت استراتژی سفارشی» در Backtest Studio (CUSTOM builder).
- ✅ **purgedcv** — purged/CPCV، walk-forward، **DSR/PBO/MinBTL**. ⬜ DSR/PBO را داریم (#366)؛ CPCV و MinBTL (حداقل طول بک‌تست) را نداریم → MinBTL یک خط فرمول، اضافه کنیم.
- ✅ **tilt-check** — چک پیش از معامله از تاریخچهٔ خودِ معامله‌گر: اولین معاملهٔ روز، ورود مجدد بعد از باخت، جلسات… ⬜ بخش عمده در #374 rulesAudit هست؛ «exit replay روی کندل دقیقه» و «first trade of day» کم است.
- ✅ **lesson-book** — یادآوری قاعده‌مند از درس‌های گذشته بدون LLM. ما «درس این معامله» را ذخیره می‌کنیم؛ کم داریم: **تطبیق الگو و یادآوری هنگام ثبت معاملهٔ مشابه** (همان نماد/جهت/ساعت).
- ✅ **canli-backtest** — «تصمیم در کلوز، اجرا در اوپن بعدی» (⬜ #362 داریم)، فاندینگ point-in-time (🟡 نداریم: فاندینگ تاریخی در بک‌تست)، DSR با شمارش کل آزمایش‌ها (⬜).
- ✅ **backtest-audit-kit / Backtest Integrity Guard / backtest-bias** — ممیزی بک‌تست: look-ahead، بقای ledger، **دوبار شمردن fee/funding**، same-bar exit ambiguity، survivorship. چک‌لیست خوبی برای یک تست خودکار روی موتور bt ما (مخصوصاً same-bar SL/TP که الان قرارداد ثابت داریم).
- ✅ **TokIO** — اهمیت آماری بک‌تست: Romano-Wolf، DSR/PSR، PBO، **breakeven costs**، چک lookahead یک‌کندلی؛ ورودی TradingView export هم می‌گیرد. «هزینهٔ سر‌به‌سر» (چند درصد کارمزد سود را صفر می‌کند) یک عدد مفید برای استودیو است.
- ✅ **falsification-ledger** — «قبل از دیدن داده بنویس چه شواهدی ادعایت را می‌کشد» با زنجیرهٔ sha256. برای بات: **پیش‌ثبت قاعدهٔ پذیرش #358** قبل از هر تغییر مفهوم؛ پیاده‌سازی در repo بات (JSONL + hash) ارزان است.
- ✅ **autonomous-audit** — لاگ ممیزی hash-chained تصمیم‌های ایجنت AI. بات ما تصمیم‌های میزگرد را ذخیره می‌کند؛ hash-chain کردنش ۲۰ خط است و اعتماد به گزارش‌ها را بالا می‌برد.
- ✅ **Evidence Deflator** — «چه بخشی از بک‌تست LLM قبل از cutoff آموزش مدل است؟» — برای میزگرد AI ما مرتبط: نتایج AI روی داده‌های قبل از cutoff مشکوک است؛ ایده: در لجر سایه، بازهٔ قبل/بعد از cutoff مدل را جدا گزارش کنیم.
- ✅ **riskkit** — سایزینگ، کنترل DD، موتور استاپ، **سقف هم‌بستگی و exposure** ؛ ⬜ بیشترش را داریم (heat ≤4R، cluster cap)؛ «correlation limit» عددی (نه خوشهٔ دستی) را نداریم.
- ✅ **Deadlatch** — دروازهٔ ریسک پیش‌معامله با ۱۲ قانون fail-closed + لاگ محلی. ⬜ pre-trade check ما ۸ قانون دارد؛ فهرست ۱۲تایش را مقایسه کنیم.
- 🟡 **mkt-alerts** — دیمن هشدار self-hosted: شرط‌های RSI/MACD و **اجرای Pine v5** خارج از TradingView، تحویل از ntfy/Telegram. ایده برای **هشدار سمت سرور روی VPS** (الان هشدارها فقط وقتی اپ باز است!) — مهم‌ترین شکاف محصول ما. (Pine runtime = PineTS، پایین‌تر.)
- 🟡 **NoEdge-Bench** — بنچمارک نتیجهٔ منفی (هیچ مدلی فید تصادفی را نمی‌زند). ایده: یک **تست «کنترل منفی»** در tests: Lens روی کندل‌های تصادفی باید avgR≈0 بدهد.
- 🟡 **StrateQueue** — یک کد، چند موتور بک‌تست→لایو. مفهوم «همان engine.js در اپ، بات و بک‌تست» را ما داریم.
- 🟡 **LFEST (Rust)** — شبیه‌ساز صرافی پرپ (مارجین/لیکوئید/فاندینگ). مرجع خوب برای **صرافی مجازی** ما (الان فاندینگ را در paper نمی‌گیریم).
- 🟡 **hftbacktest / orderflow-metrics / orderbook / PyLOB / matching-engine** — ریزساختار (OFI, VPIN, Kyle λ, CVD). orderflow-metrics نسخهٔ TS دارد ✅ — اگر از WS اوربیت trade stream بگیریم، CVD/OFI روی LWC شدنی است.
- 🟡 **Blave Agent** — Monte-Carlo permutation + **parameter-plateau scan** + walk-forward؛ ⬜ حساسیت ۹ ترکیبی داریم؛ «plateau scan» دوبعدی گرافیکی نداریم.
- 🟡 **Sharpen / AlphaFinch / AgentQuant / AutoHypothesis** — LLM استراتژی می‌سازد و روی holdout مهر‌وموم‌شده قضاوت می‌شود. برای «مربی/ایجنت» ما ایده: AI فقط پیشنهاد قاعده بدهد، موتور بک‌تست ما داوری کند (نه برعکس).
- 🟡 **TRA (bitra) / midas-core / Inalpha / Desic Terminal** — همگی یک اصل: **LLM پیشنهاد می‌دهد، کد تصمیم می‌گیرد؛ LLM مسیر مستقیم به سفارش ندارد؛ هر چرخه hash می‌شود.** ما همین معماری را داریم (میزگرد سایه). Desic Terminal (OKX perps, Rust/TS, «advisor/copilot/limited_auto» اجرا‌شده در runtime) نزدیک‌ترین پروژه به ماست — مرجع UX.
- 🟡 **Crypto Pump Scanner / Dive Into Crypto / ShowMe / Coinugget** — اسکنرهای پرپ با consensus چندتایم‌فریمی؛ ⬜ اسکرینر ما معادل دارد؛ ایدهٔ «new-listing monitor» (لیست‌شدن جدید در Ourbit) را نداریم.
- 🟡 **AlgoVault** — verdict ترکیبی ۵ صرافی + **آربیتراژ فاندینگ بین صرافی‌ها**؛ ایدهٔ یک کارت «فاندینگ Ourbit در برابر OKX/Bybit» (داده‌اش را داریم).
- 🟡 **Algo-Trading-Skills** — ۵۰۱ «مهارت» برای ایجنت کدنویس: idempotency سفارش، kill switch، point-in-time. منبع چک‌لیست برای بات.
- 🟡 **Lumibot / freqtrade / jesse / OctoBot / nautilus / vectorbt / backtrader / Backtesting.py / zipline / Lean / pysystemtrade / QSTrader / bt / basana / PyBroker / fast-trade / Qlib / FinRL …** — فریم‌ورک‌های پایتون؛ به‌عنوان «مرجع طراحی» بله، به‌عنوان وابستگی خیر. از pysystemtrade (کارور) ایدهٔ **forecast scaling / vol-targeting** قابل پورت است 🟡.
- 🟡 **tradingview-mcp** — اسکرینر/MTF از TradingView برای ایجنت؛ ما tvScan را مستقیم داریم.
- 🟡 **PineForge / PineTS (بخش Cross-Language)** — اجرای Pine در JS. **PineTS (LuxAlgo) ✅** می‌تواند اندیکاتورهای Pine کاربر را داخل اپ ما اجرا کند — اگر روزی خواستیم «اندیکاتور سفارشی Pine» را به LWC اضافه کنیم.
### نامرتبط (دلیل کوتاه)
- ❌ Kaspar-HFT, OrderMatchingEngine, NexusFix, Tolmachёv, TradeFrame, PandoraTrader, TolmachЁv — HFT/FIX/C++.
- ❌ TriDomainMoE, QuantVibe, mt5-httpapi, TradeMux, TickerAll, capitalcom-cli — MetaTrader/بروکر CFD.
- ❌ SHORTLIST, mx-trader-bridge, AI Quant Agents, PRISM-INSIGHT, tw-stock-radar, finlab, aurumq-rl, TraderHarness, quantify(A-share), VerumTrade, Vibe-Trading — سهام چین/تایوان/کره/آمریکا.
- ❌ ERN-WO, income-desk, Optra, flashalpha-fill-simulator, ib_nope, MesoSim — آپشن.
- ❌ pyhood, tda-api, TDAmeritrade.DotNetCore, ibkr-httpapi, IBKR-Telegram, nt8-mcp, Jiji(OANDA), pylivetrader, Alpaca-based (TradeSight, Orallexa) — بروکر آمریکایی/KYC.
- ❌ cl-lp-rotation-scanner, Trading Strategy (DeFi), godzilla — DeFi/LP.
- ❌ binary-martingale — مارتینگل باینری (ضد اصول ما).
- ❌ QuantDinger, DepthSight, the0, QTradeX, PythonTradingFramework, Gunbot Quant, Hikyuu, vnpy, rqalpha, zvt, moonshot, zipline-extensions, pyqstrat, NowTrade, OpenBacktesting, pinkfish, FinClaw, aat, Quantdom, quantitative, qis, finmarketpy, algobroker, YABTE, rust_bt, Manifold-BT, antback, VARRD, JIT-Optimization-Engine, backtester-mcp, Intelligent Trading Bot, fastquant, bulbea, AlphaPy, machine-learning-for-trading, algorithmic-trading-with-python, qf-lib, pytrendseries, Sextant, tradefloor, LR-AutoInvest, Lumina Capital, DeepAlpha, TradeClaw, Investing algorithm framework, Blankly, QuantSoftware Toolkit, TrendFollowingSystems, OctoBot Script, perpbrain-sdk(Hyperliquid), Planar.jl, Strategems.jl, Fastback.jl, Lucky.jl, blotter, quantstrat, backtest(R), pa, QuantTools, QUANTAXIS, PROJ_Option_Pricing_Matlab, Barter, Tai/Workbench/Prop (Elixir), StockSharp, QuantConnect, binance-fix-connector — پایتون/زبان دیگر/حوزهٔ دیگر؛ هیچ ایدهٔ یکتایی فراتر از موارد ✅ بالا ندارند.
- ⬜ **ccxt** — قبلاً بررسی شده؛ Ourbit را پشتیبانی نمی‌کند؛ برای بات Node به‌عنوان پشتیبان OKX/Bybit قابل استفاده ولی وزن زیاد.
- ⬜ **quantstats / jquantstats** — tear-sheet؛ متریک‌هایش را در journal داریم؛ 🟡 گزارش HTML ماهانه از لجر می‌تواند الهام بگیرد.

## ۵) Portfolio Optimization & Risk (۵۰ مورد)
- ✅ **dca-ladder-calculator** — JS بدون وابستگی: میانگین ورود/TP/سر‌به‌سر/**قیمت لیکوئید بعد از هر پلهٔ DCA** (isolated/cross) روی پرپ. ماشین‌حساب ما تک‌ورودی است؛ «پله‌ای» را نداریم → قابل پورت مستقیم.
- ✅ **position-sizing-data** — جدول مشخصات ۱۳۱ ابزار (pip، سایز قرارداد، حداقل گام) + جدول **زوال سرمایه در رشتهٔ باخت و بازیابی DD**. برای فارکس/شاخص/نفتِ Ourbit (که tick-size/قرارداد متفاوت دارند) داده‌اش به‌کار ماشین‌حساب می‌آید.
- ✅ **stochastly-calculators (TS)** — PSR/DSR/MinTRL/PBO(CSCV) با تست و فرمول+مقاله؛ ⬜ DSR/PBO داریم؛ **MinTRL (حداقل طول سابقه)** و «شبیه‌ساز چالش پراپ» نداریم.
- ✅ **riskkit / Deadlatch** (تکرار بالا).
- 🟡 **Prop Trader Compass / Prop Firm Risk Calculator (بخش تجاری)** — ماشین‌حساب ریسک حساب‌های پراپ (daily loss/trailing DD). اگر کاربر به پراپ‌فرم فکر کند، «حالت پراپ» در circuit-breaker ما (سقف روزانه/trailing) ارزان است.
- ⬜ **empyrical / pyfolio / fincore / FinQuant / EigenLedger / visualize-wealth / VisualPortfolio** — متریک‌های عملکرد؛ داریم.
- 🟡 **universal-portfolios** — انتخاب پرتفوی آنلاین؛ برای تخصیص بین مفاهیم بات (LENS|4H, ICHI|1H…) ایدهٔ **وزن‌دهی پویا بر اساس PF اخیر** (الان drift kill-switch صفر/یک است).
- 🟡 **Riskfolio-Lib / PyPortfolioOpt / skfolio / riskparity / OptimalPortfolios / fortitudo (CVaR)** — ایدهٔ «risk parity بین نمادها/مفاهیم» برای بات؛ پیچیده‌تر از نیاز فعلی.
- ❌ portfolio-risk-lab, Multi-Axis Robust PO, AutoHypothesis, factorlasso, Eiten, mlfinlab, DeepDow, goal-based-allocation, QuantLibRisks, XAD, etfray, fecon235, finance, qfrm, risktools, empyrical/pyfolio-reloaded, quantitative-finance-tools, portfolio(R), sparseIndexTracking, riskParityPortfolio, PortfolioAnalytics, PerformanceAnalytics, OnlinePortfolioAnalytics.jl, RiskPerf.jl, portfolio-allocation(JS ولی سهام/ETF), Ghostfolio, rebalance — پرتفوی سهام/ETF یا پایتون/R.

## ۶) Factor Analysis (۱۷ مورد)
- ✅ **factor-qc** — دروازهٔ fail-closed: DSR/PBO/haircut/**MinTRL** + «کالیبراسیون احتمال». ⬜ کالیبراسیون امتیاز (#357) داریم؛ haircut Sharpe نداریم (Harvey-Liu) → یک فرمول.
- ✅ **lookahead-free** — اسکنر look-ahead در کد پژوهشی؛ ایده: تست خودکار که در engine.js هیچ دسترسی به `K[i+1]` خارج از مسیر nextOpen نباشد.
- 🟡 **Lacuna** — اعتبارسنجی نشت/overfit/هزینهٔ غیرواقعی/نبود point-in-time؛ چک‌لیست.
- 🟡 **Perception-XAlpha Lite** — مثال ۲۴ سری نویز خالص → Sharpe 1.11؛ همان «کنترل منفی» برای تست.
- ❌ DUEL, Alpha Skills, alphalens(+reloaded), Spectre, ml-quant-trading, QuantGPT, quant-lab-alpha, pit-release-gate, covFactorModel, FactorAnalytics, Expected Returns — فاکتور سهام/مقطعی.

## ۷) Sentiment & Alternative Data (۵ مورد)
- ❌ Asset News Sentiment Analyzer, Social Stock Sentiment API, CoWorker Fin-Agent, StockKit — سهام/A-share.
- 🟡 **AlphaAI** — خبر تحلیل‌شده per-ticker با MCP، free tier؛ کریپتو محدود، ثبت‌نام لازم؛ ما Gemini-with-search داریم.

## ۸) Time Series Analysis (۲۸ مورد)
- ⬜ **ARCH / rugarch / fGarch / garchmodels** — GARCH(1,1) را برای SL داریم (btSlMode garch).
- 🟡 **tsmoothie** — هموارسازی + تشخیص outlier برداری؛ ایده برای فیلتر wick-های غیرعادی در دادهٔ Ourbit (نقدینگی کم در نفت/سهام).
- 🟡 **wasserstein-btc** — پیش‌بینی توزیعی log-return کریپتو با CRPS در برابر GARCH-t/HAR-RV؛ مرجع علمی برای «پهنای توزیع بازده» در کارت رژیم.
- 🟡 **matrixprofile** — کشف motif/anomaly؛ ایدهٔ «شبیه‌ترین بازهٔ گذشته» (الان Time Machine قاعده‌محور است، نه شکل‌محور).
- 🟡 **etf-pattern-match (DTW)** — همان ایده با DTW؛ JS نسخهٔ سادهٔ DTW ۳۰ خط است.
- ❌ statsmodels, PyFlux, tsfresh, Prophet, pmdarima, gluon-ts, OmniOracle, functime, NoiseFloor, tseries, timeSeries, rmgarch, tidypredict, tidyquant, timetk, tibbletime, TimeSeries.jl, TimeFrames.jl — پایتون/R/Julia، پیش‌بینی سری که در فلسفهٔ ما نیست.
- ✅ **PineForge** — Pine v6 → C++ با MCP، تطبیق trade-for-trade با TradingView؛ برای ما PineTS (مرورگر) مناسب‌تر است.

## ۹) Market Data & Data Sources (≈۱۱۰ مورد)
**قابل استفاده برای ما (کریپتو/فلزات/ماکرو، بدون KYC، بهتر است از VPS):**
- ✅ **pricehub** — ⬜ قبلاً دیده شده (ایدهٔ اتصال یکپارچه؛ ما klinesAny را داریم).
- ✅ **perp-funding-collector** — جمع‌آوری ساعتی فاندینگ از ۵ DEX و پرچم OI<۲M$؛ ایده: **collector فاندینگ Ourbit/OKX روی VPS** (چون Ourbit تاریخچهٔ فاندینگ نمی‌دهد — همان شکافی که الان با OKX پر می‌کنیم). ۳۰ خط Node + فایل JSONL.
- ✅ **commitments-of-traders (TS)** — گزارش COT از CFTC (Socrata، بدون کلید): موقعیت‌گیری هفتگی در **طلا/نقره/نفت/یورو/ین/BTC futures**. برای کارت ماکرو/میزگرد عالی است؛ از ریله بخوانیم (CFTC برای IP ایران ممکن است بسته باشد → VPS).
- ✅ **newyorkfed (TS)** — SOFR/EFFR بدون کلید؛ برای پکت ماکرو (نرخ بدون ریسک) اختیاری.
- ✅ **treasurydirect / treasury-fiscaldata (TS)** — اوراق خزانه/بدهی؛ فقط برای کارت ماکرو حراج‌ها؛ اولویت پایین.
- ✅ **The Gold Barometer** — امتیاز روزانهٔ ۰–۱۰۰ شرایط خرید طلا، JSON رایگان، دیتاست تا ۱۹۷۱؛ برای XAU مستقیم قابل نمایش/تغذیه به میزگرد.
- ✅ **FXMacroData** — تقویم اعلان‌های USD، ۹۰ روز، ۱۰۰ درخواست/روز بدون کلید؛ ما «macro window» (#296) را داریم ولی با تقویم ثابت؛ این می‌تواند تقویم زنده بدهد (از VPS).
- ✅ **finlight** — اخبار مالی/ژئوپلیتیک REST، ۵۰۰۰/ماه رایگان، تأخیر ۱۲ ساعت؛ برای ایجنت ماکرو جایگزین search است.
- ✅ **Shingou** — احساسات خبری ساعتی + رویدادهای تایپ‌دار (hack/regulation/listing/delisting) برای ۳۰ جفت، **point-in-time با hash عمومی** (یعنی برای بک‌تست قابل اعتماد)؛ رایگان BTC/ETH/SOL زنده. بهترین منبع «رویداد» برای رژیم event ما.
- ✅ **CoinPaprika** — ۲۰k کال/ماه بدون کلید، یک سال تاریخچهٔ روزانه؛ پشتیبان CoinGecko (که گاهی برای ایران کند است).
- ✅ **Frostbyte / Sharpe / RealMarketAPI / SiftingIO / TickerLayer / AxionQuant** — قیمت‌های پشتیبان با free tier؛ نیاز فعلی نداریم (Ourbit/OKX کافی است).
- ✅ **Tessera / 0xArchive** — دادهٔ Hyperliquid/Lighter با order-flow؛ فقط اگر Hyperliquid را به زنجیره اضافه کنیم (بدون KYC است! 🟡 کاندید منبع دادهٔ پشتیبان).
- ✅ **OpenChainBench / FillBench** — بنچمارک هزینهٔ اجرا/تأخیر صرافی‌ها؛ برای مستند کردن فرض slippage استودیو.
- ✅ **CoinBeacon** — بوردهای فاندینگ/لیکوئیدیشن/الگو، بدون حساب؛ مرجع تطبیق کارت flow ما.
- ✅ **Backtesting Arena** — ۴ endpoint عمومی «امتیاز چرخهٔ بیت‌کوین/وضعیت بازار»؛ قابل نمایش در تب بازار.
- ✅ **PreReason** — بریفینگ BTC/ماکرو با free tier ۶ بریف؛ مکمل تب بازار AI (یا الهام فرمت).
- ✅ **oilpriceapi** — کلاینت قیمت کالا با RSI/MACD محلی؛ برای **نفت Ourbit** مرجع تطبیق قیمت (spot در برابر پرپ).
- ✅ **Futures Clock** — ساعت باز/بستهٔ ۶۹ قرارداد آتی با **JSON باز با CORS**؛ برای SPX500/NAS100/US30/نفت/طلای Ourbit: نشان دادن «بازار مرجع بسته است → نقدینگی کم» دقیقاً شکافی است که در v159.8 به‌صورت متن گفتیم (scTokStockT).
- ✅ **FinanceDatabase** — ۳۰۰k نماد (فهرست نمادها/دسته)؛ برای نام‌گذاری سهام توکنیزه (NVDA, TSMC…) مفید.
- ✅ **yfinance-ir** — دادهٔ بازار ایران (TSETMC، طلا/دلار TGJU، صرافی‌های کریپتوی ایرانی)! پایتون است، ولی endpointهای TGJU برای **کارت «دلار/طلای داخلی»** قابل خواندن از ریله‌اند — فقط اگر کاربر بخواهد.
- 🟡 **OpenBB / Fincept / Gloom / FinanceToolkit / finagg / findatapy / tessa / defeatbeta / yfinance / yahooquery / alpha_vantage / tiingo / investpy / Massive / Financial Data / London Strategic Edge** — دادهٔ سهام/ماکروی عمومی؛ پایتون یا نیازمند کلید/ثبت‌نام آمریکایی؛ فقط FRED-خانواده (FRB, pystlouisfed, fedfred) برای ماکرو با کلید رایگان FRED از VPS قابل استفاده است 🟡.
- 🟡 **tardis-python / lake-api** — تیک‌دیتای کریپتو (پولی)؛ قبلاً دیده شده؛ برای بک‌تست دقیق اسلیپیج، نه الان.
- 🟡 **BTC Orderbook Microstructure Research** — نوت‌بوک OBI/CVD/spread Binance؛ ایدهٔ تحلیلی.
- 🟡 **Horus Flow / AgentServices / The Stall / financekit-mcp / Helium / coinpulse / ws-wire-audit / Market Brief / Seiche** — ابزار/MCP کلی؛ ایدهٔ خاصی بیش از آنچه داریم ندارند.
- ❌ prop-firm-rules(🟡 فقط اگر حالت پراپ)، Dividend Data Toolkit, Cambio Uruguay, canli-pit-lake, ashare-data-immunity, pit-adjuster, itch-book, googlefinance, AlphaSMO, yahoo-finance, pandas-datareader, pandas-finance, yfinanceapi, yql-finance, jugaad-data, nsetools, wallstreet, stock_extractor, Stockex, SwapAPI, finsymbols, Fonrex, yfi, chinesestockapi, exchange, Chart Library(🟡 ایدهٔ جست‌وجوی شباهت الگو؛ سهام), ticks, pybbg, ccy, tushare, twmarketdata, edinetdb, SECfinAPI, edinet-mcp, estat-mcp, tdnet-disclosure-mcp, bigtech-ai-stakes, cn_stock_src, bronto-python, pdblp, BloombergFetch, metatrader5, akshare, CNEquity, yliveticker, bbgbridge, alphai-tui, FinanceDataReader, python-bcb, swiss-finance-data, market-prices, pandaSDMX, cif, Trading Strategy(DeFi), datamule, fsynth(🟡 دادهٔ مصنوعی Heston برای تست), edgar-sec, edgartools, edgar-full-text-search, edgar-geo-revenue, filingrail-mcp, disclosure-alpha, edgar-traps, buried-events-parser, uk-sic-codes, uk-company-number, veroq, IBrokers, Rblpapi, GetTDData, td(🟡 Twelve Data — کلیدش را در تنظیمات داریم), rbcb, rb3, simfinapi, tidyfinance, CcyConv.jl, CryptoExchangeAPIs.jl, MarketData.jl, OnlineResamplers.jl, PENDAX(⬜ FTX مرده), fin-stream, finalytics, smv-eeff, ninjatrader-to-parquet — سهام/اوراق/کشورهای دیگر/بلومبرگ/زبان دیگر.

## ۱۰) Prediction Markets (۱۴ مورد)
- ❌ pmxt, polymarket-whales, PolyMind, prediction-market-maker, oracle3, marketlens, OpenThomas, polymarket-bot-lab, Live Tennis API, polymm, outcometick, pm-hftbacktest, Telonex, SimpleFunctions — پیش‌بینی‌بازار؛ خارج از حوزه (و برای ایران غیرقابل دسترس).
- 🟡 **QuantRank500** — «commit-reveal قبل از باز شدن بازار + تسویهٔ خودکار + ledger هش‌زنجیره‌ای» — همان الگوی falsification-ledger برای **سابقهٔ عمومی سیگنال‌های بات** (اگر بخواهیم track record قابل‌اثبات بسازیم).

## ۱۱) Calendars & Market Hours (۸ مورد)
- ✅ **us-equity-market-calendar (TS, zero-dep)** — تعطیلات/early close/DST نیویورک؛ برای سهام توکنیزه و شاخص‌های Ourbit و «جلسهٔ NY» در Lens (#324/#332) دقیق‌تر از محاسبهٔ دستی ماست. قابل کپی مستقیم.
- ✅ **sifma-holidays (TS)** — تعطیلات بازار اوراق؛ فقط برای روزهای نیمه‌تعطیل آمریکا (نقدینگی طلا/شاخص).
- 🟡 **fx-value-date** — تاریخ ارزش فارکس؛ برای EUR/JPY Ourbit نامربوط (پرپ است).
- ❌ exchange_calendars, bizdays(py/R), pandas_market_calendars, timeDate — پایتون/R.

## ۱۲) Visualization (۱۴ مورد)
- ✅ **Flowdepth (Rust desktop)** — footprint، heatmap L2، CVD، GEX؛ مرجع بصری برای اگر روزی orderflow به LWC اضافه شد.
- ✅ **Kandle (TS, مرورگر)** — چارت کریپتو/سهام/فارکس با اندیکاتور، **زبان اسکریپت با بک‌تست، هشدار، bar replay و MCP** — شبیه‌ترین پروژه به چارت/بازپخش ما؛ ارزش مطالعهٔ UX و فرمت اسکریپت را دارد.
- ✅ **TradeCanvas (TS)** — ۱۸ نوع چارت، ۱۱۱ اندیکاتور، ابزار رسم، **سفارش روی چارت، replay و backtest**؛ اگر LWC روزی محدود شد، جایگزین/مرجع.
- ✅ **OpenKline / dxcharts-lite / Exeria Charts** — موتورهای چارت Canvas/WebGL؛ جایگزین‌های احتمالی LWC (فعلاً نیاز نیست).
- ❌ D-Tale, mplfinance, finplot, finvizfinance, market-analy (پایتون) · LightweightCharts.jl (Julia) · MyLinedChart (IBKR دسکتاپ).

## ۱۳) Excel & Spreadsheet (۸ مورد)
- ❌ Bilig, xlwings, openpyxl, xlrd, xlsxwriter, xlloop, expy, pyxll — فقط اگر «خروجی XLSX ژورنال» بخواهیم (در مرورگر SheetJS بهتر است). 🟡 openpyxl برای اسکریپت‌های آفلاین گزارش.

## ۱۴) Quant Research Environments (۱۱ مورد)
- ✅ **SmartMoney-Cub** — ژورنال/بازبینی محلی که «پاکت شواهد point-in-time» را منجمد می‌کند، قطعی بازپخش می‌کند و قاعده‌های کاندید را روی ۲۴۰ مورد منجمد ارزیابی می‌کند — دقیقاً معماری «لجر سایه + #374» ما؛ ایدهٔ **ذخیرهٔ پکت Lens لحظهٔ ورود کنار هر معاملهٔ ژورنال** (الان فقط اعداد را داریم) ارزشمند است.
- 🟡 **TradingAgents (TauricResearch)** — چارچوب چندایجنتی (fundamental/technical/news/sentiment + مناظره + ریسک) — میزگرد ما از همین الگو است؛ پرامپت‌هایش منبع خوبی برای بهبود نقش‌هاست.
- 🟡 **thesis-ci** — «عدد بدون ارجاع رد می‌شود؛ آستانه‌ها بعد از نتیجه منجمد؛ Brier score» — برای خروجی میزگرد: ما «حذف اعداد خارج از پکت» (btStrippedT) را داریم؛ Brier برای confidence میزگرد نداریم → مکمل #357.
- ❌ AxonX, Nova-TradingAgent, QFO, dsh-quant, easy-stock, Jupyter Quant, AlphaLattice — A-share/پایتون/محیط پژوهش.

## ۱۵) Cross-Language Frameworks (۷ مورد)
- ✅ **PineTS (LuxAlgo)** — اجرای Pine Script در مرورگر/Node با سازگاری ۱:۱. مهم‌ترین مورد این بخش: اندیکاتورهای Pine که کاربر در TradingView دارد را می‌توان **داخل LWC و بات** اجرا کرد؛ همچنین مسیر «هشدار سمت سرور با Pine» (mkt-alerts).
- ⬜ **TA-Lib (C/Rust/Java…)** — مرجع فرمول‌های ۲۰۰ تابع و الگوهای شمعی؛ ما خودمان داریم.
- ❌ RunMat, QuantLibAAD, XAD, QuantLib(+ports), godzilla.

## ۱۶) Reproducing Works, Training & Books (≈۶۰ مورد)
- ✅ **volatility-trading (Sinclair)** — مجموعهٔ کامل تخمین‌گرهای نوسان (Parkinson, Garman-Klass, Rogers-Satchell, Yang-Zhang). ما فقط ATR/σ کلوز داریم؛ **Yang-Zhang** برای SL/رژیم دقیق‌تر است و ۲۰ خط JS است.
- ✅ **Wyckoff Method Course** — منبع متن برای ماژول آکادمی (ما درس‌های SMC داریم؛ Wyckoff/spring/upthrust کم است).
- ✅ **systematictradingexamples / pysystemtrade_examples (Carver)** — forecast scaling، vol targeting، **buffering سفارش‌ها**؛ برای سایزینگ بات مرجع.
- ✅ **Technical Analysis and Feature Engineering** — اهمیت ویژگی‌های TA در ML؛ برای انتخاب فاکتورهای Lens (کدام فاکتور واقعاً IC دارد) مرجع روش.
- ✅ **AFML / Machine-Learning-for-Asset-Managers (López de Prado)** — meta-labeling، triple-barrier (⬜ ما TP/SL/time = همان triple-barrier)، **sample weights/uniqueness** (⬜ #366 خوشه‌بندی)، DSR؛ کد مرجع.
- ✅ **101_formulaic_alphas** — ۱۰۱ آلفای فرمولی؛ منبع ایده برای «اسکن دستی (شرط‌ساز)» ما.
- 🟡 **cipher-starter** — پلی‌بوک کریپتوی تک‌نفره: risk rails، معماری کیف‌پول ۳لایه، تقویم MVP؛ چک‌لیست عملیاتی.
- 🟡 **KeepRule / EPSILON (Assumption Clinic) / NMOF / QuantEcon / Tidy Finance / Python_Option_Pricing / py4fi2nd / py4at / aiif / dawp / dx / QuantFinanceBook / Computational-Finance-Course / IPythonScripts / ML_Finance_Codes / Hands-On ML for AT / Python-for-Finance-Cookbook / MEDIUM_NoteBook / QuantFinance / Finance (150 programs) / Stock_Analysis_For_Quant / Quant-Finance-With-Python-Code / QuantFinanceTraining / financialnoob-misc / Deep Learning ML Stock / Machine Learning Asset Management / Value Investing Studies / quant / fecon235 / FinanceHub / AlgoTradingLib / Portfolio Optimization Book / python-training (JPM) / cfa-frm-formula-sheets / Derman Papers / GS Research Notes / Differential ML / rough_bergomi / frh-fx / RoughVolatilityWorkshop / modelos_vol_derivativos / book_irds3 / Autoencoder-Asset-Pricing / direct_vola / TradeMux Snippets / QuantTrainer / Special-Relativity / Auto-Differentiation / Quant Sprint / QuantVault / MesoSim library** — آموزشی/آپشن/سهام/مصاحبه؛ برای آکادمی ما فقط به‌عنوان مرجع مطالعه.

## ۱۷) Commercial & Proprietary (≈۷۰ مورد)
موارد ✅ در بخش ۹ آمد (CoinPaprika, Shingou, finlight, FXMacroData, Futures Clock, Backtesting Arena, PreReason, Tessera, 0xArchive, CoinBeacon, FillBench, Sharpe, TickerLayer, RealMarketAPI, SiftingIO, AxionQuant, Frostbyte).
- ✅ **RektCalc** — ماشین‌حساب لیکوئید/PnL/فاندینگ با **فرمول‌های مستند هر صرافی**؛ برای تطبیق فرمول لیکوئید ما (MMR پله‌ای Ourbit).
- ✅ **AlphaAssay** — ماشین‌حساب DSR مرورگری بدون حساب؛ مرجع تطبیق عدد DSR ما.
- ✅ **invinoveritas (EdgeProof)** — ۵ چک رایگان/روز: DSR، permutation، **out-of-sample decay**؛ «زوال خارج‌از‌نمونه» را به‌عنوان متریک نداریم.
- ✅ **VantageGrid** — بازبینی معامله با R-multiple؛ ⬜ ژورنال ما همین است.
- 🟡 **CoinTester / Stingray / Algorier** — سازندهٔ استراتژی no-code؛ ایدهٔ UX برای شرط‌ساز.
- 🟡 **DayTradingBench / NeuPortal** — بنچمارک عمومی LLM با قفل پیش‌رویداد + Brier؛ همان ایدهٔ ارزیابی میزگرد.
- 🟡 **ValueRay / Market Posture Daily / Factor Weave / Quant Data (GEX) / FirmTape (SPX dealer)** — شاخص/آپشن آمریکا؛ GEX برای SPX500 Ourbit جالب ولی ۱۰ کال/روز.
- 🟡 **FXNewsBias** — احساسات ۸ ارز + طلا/نقره/نفت، ۲۵ درخواست/روز رایگان با تأخیر ۳ ساعت؛ برای بازارهای فارکس/کالای Ourbit یک «چیپ احساسات» ارزان.
- 🟡 **Trends MCP / RTPR / EarningsCall / finlight** — خبر؛ Gemini-search ما پوشش می‌دهد.
- ❌ Korea Stock Data, Korean Market Data, DexPaprika, Tradevo, Massive, StockAInsights, bolsai, brapi, Teses da Bolsa, 13F Insight, PortfolioSavvy, Earnings Feed, EDGAR Events, FilingPulse, Filings Flow, SaxoOpenAPI, Nasdaq Data Link, Portfolio Optimizer, Reddit WSB API, UniRateAPI(🟡 نرخ ارز، ۲۰۰/روز), Webb Database, GitDealFlow, Clear Street, Finterm, SPZCO, Katana, Disclosed Capitol, VertData, Agent Toolbelt, ML-Quant(🟡 فهرست مقالات), Wiseek, Dados B3, AtlasYield, Wealthville, EIDEX, Prop Firm Risk Calculator(🟡), TradeMux, TickerAll, AlphaForge — سهام/SEC/برزیل/کره/DeFi/بروکر KYC.

## ۱۸) Historical & Archived (۱۴ مورد)
- ❌ fooltrader, pipeline-live, pybacktest, xlwt, pytdx, dynts, GetHFData, Rbitcoin, Kelp, catalyst, pyalgotrade, qtpylib — آرشیو.
- 🟡 **TuneTA** — انتخاب اندیکاتور با distance correlation + هرس ویژگی؛ ایده برای حذف فاکتورهای هم‌خطی در Lens.
- 🟡 **AutoTrader** — شبیه‌ساز بروکر مجازی؛ مرجع برای paper exchange.

## ۱۹) Related Lists (۲)
- ❌ awesome-sec-filings, CONVEXFI.

---

# جمع‌بندی: چه چیزی واقعاً به کار ما می‌آید (به ترتیب ارزش/هزینه)

| # | مورد | چه می‌دهد | هزینه |
|---|---|---|---|
| A | **mkt-alerts + PineTS** | هشدارهای سمت سرور روی VPS (الان فقط وقتی اپ باز است) | متوسط (Node روی ریله + Telegram که داریم) |
| B | **exitkit** | ۲۰ سیاست خروج کم‌شده در استودیو/بات (chandelier، breakeven، ladder…) | کم–متوسط |
| C | **honest-signals** | امتیاز الگوها نسبت به baseline با CI (اصلاح patstats) | کم |
| D | **volatility-trading (Yang-Zhang)** | تخمین‌گر نوسان بهتر از ATR برای SL/رژیم | کم |
| E | **dca-ladder-calculator + position-sizing-data** | ماشین‌حساب پله‌ای + مشخصات قرارداد فارکس/شاخص/نفت Ourbit | کم |
| F | **commitments-of-traders + Gold Barometer + FXMacroData + Futures Clock** | پکت ماکرو برای XAU/نفت/شاخص: COT، امتیاز طلا، تقویم زنده، ساعت بازار مرجع | کم (از VPS) |
| G | **perp-funding-collector** | تاریخچهٔ فاندینگ Ourbit روی VPS (رفع وابستگی به OKX) | کم |
| H | **factor-qc / stochastly (MinTRL, haircut) + TokIO (breakeven cost) + EdgeProof (OOS decay)** | ۳ متریک کم‌شدهٔ استودیو | کم |
| I | **falsification-ledger / autonomous-audit / QuantRank500** | پیش‌ثبت و hash-chain تصمیم‌های بات؛ سابقهٔ قابل‌اثبات | کم |
| J | **backtest-audit-kit / Integrity Guard / lookahead-free / NoEdge-Bench** | تست‌های ممیزی موتور bt (look-ahead، same-bar، fee double-count، کنترل منفی) | کم |
| K | **us-equity-market-calendar / sifma-holidays** | تقویم دقیق جلسهٔ NY برای Lens و سهام توکنیزه | خیلی کم |
| L | **Shingou / finlight / FXNewsBias / CoinPaprika** | رویداد و احساسات point-in-time + پشتیبان قیمت | کم (کلید رایگان، از VPS) |
| M | **SmartMoney-Cub / lesson-book / tilt-check** | ذخیرهٔ پکت لحظهٔ ورود کنار معامله + یادآوری درس مشابه + first-trade-of-day | متوسط |
| N | **wickworks** | داور دوم برای OB/FVG/BOS ما (اعتبارسنجی SMC) | کم (Docker روی VPS — حافظه را چک کنیم) |
| O | **orderflow-metrics (TS) + Flowdepth/Kandle (UX)** | CVD/OFI روی LWC از WS اوربیت | متوسط–زیاد |
| P | **Hyperliquid (Tessera/0xArchive)** | منبع دادهٔ پشتیبان بدون KYC | متوسط |
| Q | **Desic Terminal / TradingAgents / thesis-ci** | مرجع UX حالت‌های advisor/copilot، پرامپت نقش‌ها، Brier برای confidence | مطالعه |

**هیچ‌کدام از ≈۶۰۰ مورد، چیزی نیست که «باید» به‌عنوان وابستگی نصب کنیم؛** ارزش این لیست برای ما ایده‌ها و فرمول‌های کوچک قابل پورت است (ردیف‌های B–K هرکدام زیر یک روز کار) و یک شکاف بزرگ محصول (ردیف A: هشدار وقتی اپ بسته است).
