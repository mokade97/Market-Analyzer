# TODO — Market Analyzer / Lens-Bot
_Last full audit: 2026-12-01 (v156: section A + #351–#356 implemented; see help v156). Next new item: **#375**._

## 0. Dashboard (read this first)
Legend: 🔧 engine work (do when user says "go", one version at a time) · ⏳ waiting for live data (date = earliest review) · 👤 owner action · ✅ shipped.
Rule: every educational link → numbered item here (or `ext:` line) **and** ≤2-sentence rule in the AI skill playbook; push both repos in one go.

### A. Ready to implement (🔧) — v156 SHIPPED #339–#346; #347–#350 closed in v157; #357–#362 SHIPPED in v158 (Claude/ChatGPT framework review take-aways)
| # | Item | Where | Size | Depends on |
|---|------|-------|------|-----------|
| 341 | Act on 5-year Monte Carlo: 1H setups only as timing under 1D bias; up-weight 1D small/mid caps + gold; CRT T1 partial as the reliable concept; exclude LTC & intraday metals | lens-bot engine.js (signal gate), src/lens.js (scores), screener scoreRow | M | bt5y/REPORT_partA.md |
| 344 | IRL↔ERL draw-chain per TF (4H/1H/15m) + alignment flag | engine/lens packet | M | smcZones (have) |
| 342 | CRT entry-object tagger (first OB / breaker / FVG after the sweep) → `crt.entryObj` | engine/lens packet | S | CRT detector (have) |
| 343 | HTF-candle composition read (LTF sweep bar, rejection, close-through) | lens packet (needs 15m fetch) | M | klinesAny 15m |
| 345 | Rectangle-continuation detector (≥3 flat touches, close+retest, target = height) → screener preset `rect` + Lens event | src/screener.js PRESETS, lens.js | S | EQH/EQL (have) |
| 346 | Session split of R (Asia/London/NY, trailing 4 w) in journal + bot stats; suggest dropping a session at n≥15 & avgR<−0.1 | journal2.js, botui.js, bot.js stats | S | journal timestamps (have) |
| 339 | Per-concept confidence multiplier from multi-symbol robustness panel (ROBUST 1.0× / UNSTABLE 0.7× / NO_EDGE 0.5×) | bot.js | S | a week of v149 panel data (available now) |
| ~~357~~ ✅v158 | Confidence calibration: reliability bins + Brier score of Lens score / setup grade vs realised outcome (ledger + shadow); show 'score X ≈ Y% hit' in botui stats; flag over-confident buckets | bot.js stats, botui.js, journal2.js | M | ≥~60 closed ledger/shadow trades |
| ~~358~~ ✅v158 | Written strategy acceptance rule in tradedesk/skill + Backtest Studio badge: OOS PF>1.3, maxDD<20%, n≥150, avgR sign stable at ±20% params, cost ×1.5 still ≥0; else label RESEARCH | src/tradedesk, backtest.js, skill.txt | S | — |
| ~~359~~ ✅v158 | Live-vs-backtest drift kill-switch: rolling 30-trade avgR < backtest mean − 2σ (or PF<0.8) → auto-pause bot signals for that concept/TF, require manual resume; log reason | bot.js, botui.js | M | #339 panel + ledger |
| ~~360~~ ✅v158 | Mandatory counter-thesis in Lens packet (`counter_thesis`: rival explanation, confirming event, reaction) + COUNTER chip + skill rule (no TRADE verdict without it; STRONG → WAIT) | src/lens2.js, lensui.js, skill | S | — |
| ~~361~~ ✅v158 | Human-override audit: taken/skip/flip buttons with reason on active bot signals (localStorage fc_override), outcome joined from bot ledger, your book vs system book after n≥30 | src/botui.js | S | bot ledger |
| ~~362~~ ✅v158 | Execution delay in backtests: entry at next bar open (engine `opts.nextOpen`, Studio checkbox) + EV split by TP/SL/time exit. Measured on bt5y (8 syms): next-open+0.05% vs close entry — 1D −0.049 vs −0.063R, 4H −0.093 vs −0.074R, 1H −0.248 vs −0.211R (intraday loses ~0.03R to the fill) | src/lens.js, src/backtest.js | S | — |
| ~~366~~ ✅v159.3 | Backtest significance (from TokIO / López de Prado): Deflated Sharpe Ratio + Probability of Backtest Overfitting (CSCV) + breakeven-cost + 1-bar lookahead self-check over the bt5y variant grid; report whether 1D GOLD/ATOM edges survive multiple-testing correction | tests/oracle.py, bt5y/REPORT | M | #362 results (have) |
| ~~367~~ ✅v159.3 | Backtest-validation checklist (awesome-quant docs/choosing-backtesting.md): frozen 6-month holdout never used for tuning; log every tried variant to bt5y/VARIANTS.md; survivorship note for the symbol list; pinned data snapshot hash | tests/, bt5y/, TODO rule | S | — |
| ~~368~~ ✅v159.3 | Exit-policy grid (from exitkit, 27 policies): add time-stop, volatility-stop (ATR-expansion), signal-reversal and trailing-chandelier exits to engine/backtest opts; compare EV per exit per TF | src/quant.js backtest opts, Studio | M | #362 |
| ~~369~~ ✅v159.3 | Risk-rule cross-check vs riskkit: correlation limit (max open R in correlated cluster, ρ>0.7 trailing 60d), portfolio exposure cap by regime; fold into tradedesk heat rule | bot/desk.js, skill tradedesk | S | #346 |
| ~~370~~ ✅v159.3 | Volatility estimators (Sinclair, volatility-trading): Parkinson / Garman-Klass / Yang-Zhang in quant.js; use Yang-Zhang instead of ATR% in driftGuard (#359) + regime classifier; A/B on bt5y | src/quant.js, engine | S | — |
| ~~371~~ ✅v159.3 | UI: Persian font → Vazir everywhere (all tabs, modals, dialogs, chart tooltips, toasts, bot UI, journal, settings; also `button/input/select/textarea` which browsers do not inherit) — self-host Vazirmatn woff2 in assets/, @font-face with unicode-range, fallback Tahoma; verify numbers (Persian digits off) | src/index.template.html CSS, build.py asset copy, sw.js cache | S | — |
| ~~372~~ ✅v159.4 (Ourbit live) | dependency-free OKX v5 relay route `/okx/sync` + journal button: import real trades with a read-only OKX key (`fetchMyTrades`, `fetchPositionsHistory`, `fetchFundingHistory`) → journal entries + calibration (#357) + override audit (#361); key stays on VPS, relay exposes a token-protected `/journal/sync` | lens-bot (npm ccxt), /opt/ma-relay, journal2.js | M | user's OKX read-only API key |
| 373 | ccxt market specs + live liquidations: `fetchMarkets` (contract size, tick, min lot, leverage tiers) feeding the position calculator; VPS relay collects `watchLiquidationsForSymbols` (OKX/Binance/Bybit, 24 h ring buffer) → Lens packet `liq_clusters` + `fetchMarkOHLCV` option for backtests (#362) | relay.js, src/index.template.html calc, lens packet, quant.js | M | #372 relay plumbing |
| ~~374~~ ✅v159.5 | Real journal vs. rules audit: every closed (imported) trade checked against lev cap, session stop, day −2R, cluster cap, high-lev long holds, one-sided streaks; card in journal with PnL split and top violations | index.template.html rulesAudit | S | #372 |
| — | Part B of the AI-skill backtest: aggregator → bt5y/REPORT_partB.md (AI vs engine R, agreement, gate counterfactual) | bt5y/ | S | ≥~100 samples (23 so far; 20 req/day/model on free tier) |

### B. Waiting for live data (⏳) — review dates
| # | What to check | Earliest |
|---|---------------|----------|
| 275 | AI Shadow verdict (now records score≥50; judge ≥70 band): publish only if avgR>0.1, PF≥1.2, t≥1.5 over 25 settled | ≈2026-12-28 (restart counted from v155) |
| 249 | `node tests/funnel_live.js state.json` — ACTIVE/week vs ≤6; altExits at n≥100 | 2026-12-20 |
| 254 | funnel_live deepPicked live/shadow split; ICHI 4H no longer queued | now (1 week on v136 passed) — run with #249 |
| 247 | CHASE gate re-check with filterReport; ICHI LONG only if shadow avgR>0 over ≥30 clusters | with #249 |
| 233 | decide #230/#231 after ≥20 clusters / ≥40 trading days of shadow | 2026-12-20 |
| 273 | MOM live evidence after 20 weekly rebalances (≈60 signals); drop if negative | ≈2027-03 |
| 256 | `flow:` arms in weekly report (≥20 clusters per side) | 2027-01 |
| 245 D1 | Live 1 % bridge: run live.enabled+dryRun ≥1 week, inspect LIVE log lines → then demo | when owner enables |
| 245 D2 | Execution audit (#222) + weekly shadow→decision report (#223) — "inconclusive" until several weeks of liveFill | with D1 |
| 259 | Chart actions in Market-AI tab + screenshot modal — after a week of chart-chat use | user feedback |

### C. Owner actions (👤)
- #270 Lens-Bot workflow: delete step 'Fetch mm-lab report' + `git add public/mm.json` (PAT lacks workflow scope — I cannot push .github/workflows).
- Gemini key is free tier (20 req/day/model): enable billing or accept ~20 Part-B samples/day. AvalAI prices checked 2026-12-01: tutor → claude-sonnet-5 ($2/$10); bot/screener → deepseek-v4-flash ($0.22/$0.66) or gpt-5-mini ($0.25/$2); Lens/chat → gemini-4-hydrogen ($1.50/$7.50, thinking low).
- Decide on `ccxt` real-order layer (old backlog): still gated on shadow ledger proving edge (N≥40 judge, ≥30 trades avgR>0) — not met.

### D. Old "Backlog (user)" audit (2026-12-01) — what is actually left
Verified present in src: ALMA, DEMA/TEMA, VWMA, Vortex, Fisher, Choppiness, Coppock, TSI, KAMA/KER, Adaptive Supertrend, Volume Exhaustion, Confluence Oscillator, Range Detector, EQH/EQL, VCP, MSB-OB, Pivot Points, Relative Volume, Trade Grader (journal2), Heikin Ashi/hollow/line/area, compare symbol, custom indicator editor (indeditor.js), NR7/NR4 + Qullamaggie + Stockbee presets.
Still open from that list (not numbered before — numbered now):
- [x] #347 Log / percent price scale — already existed (lwchart H.setScale, menu 'scale'); audit error, closed v157
- [x] #348 (v157) RVGI indicator (ind2.js)
- [x] #349 (v157) Screener snapshot-card view (▦ toggle, sparkline 3M + SMA20 + volume)
- [x] #350 pandas-ta oracle — already existed (tests/oracle.py + oracle_dump.js, G34); audit error, closed v157
- Dropped (closed by evidence / out of scope): Polymarket latency-arb, Vest PnL flex, mm-lab (removed v140), "Trend + Sharp-Reversal" regime (5y backtest negative), TradeUniv Pine transpiler (reference only).

### E. External / not engine (ext) — kept for the skill only
See `ext:` lines at the end of each batch section; latest batch 2026-12-01 (29 X links → 8 playbook rules, #342–#346).

---

## Parked (apply with next batch of changes)
- Twelve Data (twelvedata.com) as SECOND source only, in the "AI market" tab:
  - XAU/USD + XAG/USD spot (real metals price/hours) alongside OKX XAU-USDT/XAG-USDT perps
  - DXY / SPX / US10Y as fallback for the macro agent (Yahoo currently flaky)
  - Free plan: 800 req/day, 8 req/min, ~1-15 min delay -> only few requests/day, daily TF
  - Needs user API key (store in localStorage, optional); never used for bot or paper exchange
- Paper exchange: add optional profile "ICHI + no-chase" (research/REPORT.md section 5):
  skip ICHI 4H signal when 60-bar return in trade direction > +16% (f_ret60 > 16.3, cut from IS tercile).
  Runs side by side with the standard profile for comparison. Bot untouched.
  Optional second variant: skip when 20-bar realized vol (log-return stdev) > 2.23%.
- AI roundtable: add "Laws of Trading" (Agustin Lebron) principles as a checklist to the critic/risk agent prompt
  (motivation/who is on the other side, adverse selection, risk only when paid, liquidity, edge must be stated in one
  sentence + numbers, models break, costs are the only certainty, edges decay -> monitor). Principles only, no book text.
- Screener: add OKX fallback (GET /api/v5/market/tickers?instType=SWAP) when scanner.tradingview.com (tvScan) fails,
  for the symbol list, quick price/change columns and price alerts (checkAlerts). Bot/paper/backtest/chart already OKX-only.

## Release rule (user instruction, 2026-11-22)
- From now on ship ONLY changed files as a delta zip (e.g. market-analyzer-update-v113.zip) with the same relative paths
  as the Pages repo; full package only when the user asks. Always include index.html + sw.js (version/cache bump).


## v114 (2026-11-23) — applied
- Chart freeze on touch after drawing (replay / in-app KLineCharts): root cause = a finger landing within hit-tolerance of any drawn line "pressed" the overlay (dragged it or did nothing) instead of panning; plus KLineCharts' sticky long-tap crosshair mode. Fix in tvchart.js: touch-safe drawings (finished drawings locked; tap selects+unlocks; tap elsewhere re-locks), locked overlay touch starts a pan, crosshair mode released on touchend, hand button + long-press cancel an unfinished drawing.
- Chart tab tool strip (chartbar.js): Lens / Roundtable in a bottom sheet (same DOM, moved while open), Replay/Backtest jump with symbol+tf, Chat, Vision. NOTE: the main chart is a TradingView iframe — Lens SL/TP lines cannot be drawn inside it; they are shown on the in-app replay chart (plan lines) only.
- Twelve Data second source (features.js, key fc_td_key in settings): spot XAU/XAG + DXY/SPX/US10Y added as macro_twelvedata in the AI-market desk LIVE_DATA. Not used by bot/Lens/paper.
- Paper exchange profile "nochase" (balanced + skip when 60-bar return in trade direction > 16.3%).
- Laws of Trading checklist (7 questions) in the roundtable risk-manager prompt (agents.js).
- Screener: tvScan falls back to OKX tickers (price/24h/volume only; indicator columns null) when scanner.tradingview.com fails.
Parked items from the previous list are now all applied; the list is empty.
- v114b (video 2026-11-22): landscape replay showed candles squeezed into a strip + blank chart. Cause: fullscreen fit ran 350ms after the tap, before the phone rotated → bar spacing from portrait width. Fix: ResizeObserver-based refit on real width change (replay.js), fit() ignores widths <160px, min 12 visible bars on both scroll limits (tvchart.js).
- v114c: replay chart integrated TradingView-style — the duplicate toolbar above the chart is gone; timeframes use the Pro header, extra indicators (Ichimoku…Stoch, Swings, strategy signals) live in a ƒx+ dropdown in the header, visible-candle count in ⤢, the Pro fullscreen button routes to the app fullscreen (orientation lock), ✋ cancel + ↶ undo appended to the Pro drawing bar (TVChart.integrateBar). Compact header CSS on phones.
- v114d: (a) ƒx+ "createIndicator of null" — a stale chart instance (from before a header timeframe change) re-injected its menu into the new chart; now instances are id-tagged, listeners use AbortController and observers are disconnected on destroy. (b) Drawing bar: whole menu box tappable, touch-action:manipulation, our ✋/↶ re-added after the bar is re-opened. (c) Auto-play freeze on Android WebView (candle pane stopped repainting while the time axis moved): throttled forced resize() per step (≤1/700ms). Not reproducible in Chromium; mitigation.
- v114e: (a) price-axis touch scaling — KLineCharts only supports it with a mouse; touch shim mirrors the mouse path (touchstart on yAxis sets _prevYAxisRange/_mouseDownWidget, touchmove -> pressedMouseMoveEvent, touchend releases; double-tap on the axis resets auto-scale). (b) landscape: drawing-bar popovers were clipped by the bar's own overflow (max-height media rule) -> lifted out with position:fixed when the bar scrolls.
- v115: new src/tvtools.js — 19 extra drawing tools (crossline; fib time zone / trend-based fib time / fib channel / fib arcs / fib wedge; flat top-bottom, disjoint channel; 4 pitchforks; position forecast, bars pattern, ghost feed, sector; anchored VWAP, fixed-range & anchored volume profile), injected as 5 groups into the Pro drawing bar (replay too), + ⚙ properties dialog (color/width/style/hide/lock/delete; also on double-click/right-click of a drawing) + ☰ objects tree (drawings & indicators with show/lock/edit/delete). Persistence stores styles/hidden/lock.
- v115a: screener detail: 'send chart to Gemini' button replaced by 'open chart for this symbol' (sets tvSym/tvInt from detail TF, opens Chart tab, loadTv).
- v115c (self-audit): eslint (no-undef/dupe-keys/unreachable…) over all src + bot → 0 real findings (all "undefined" names are template globals, verified); Playwright sweep over every tab/button, backtest run, replay (+10/+1/auto/trade), screener detail + Lens/risk/journal/flow/alert/watch/no-AI report, tools, bot card, calc, EN/FA switch, sw asset list, manifest icons → 0 page errors, 0 console errors. Bot `node bot/bot.js` one run: 0 errors (OKX). Fixes: OKX/Bybit/Bitget/Gate `meta()` crashed with "Cannot read properties of undefined (reading 'oiCcy')" for symbols not listed on that exchange → clean "not listed" message; fc_watch JSON.parse guarded.
- v116 (external audit #1, Claude — 17 findings triaged; 15 confirmed & fixed, 2 partially): bot: setThr(minScore) now applied (#14); sweep entry only on bars_ago 0 (#2); plan rebuilt when sweep side != engine plan (#1); LLM levels sanity-checked vs ATR/direction (#3); throttle in finally (#15); cumulative equity not truncated by keepClosed (#13); gap-aware SL fill (#5, also paper.js); OKX/Bitget 1D→1Dutc so all exchanges share the UTC day (#8, app+bot); Gemini key moved to x-goog-api-key header (bot + model list). app: backtest BE/trail applied only after the SL test of the same bar (#6); tvExch gate→GATEIO (#7); kline cache fallback rejected when older than 2 bars (#9); race tokens in screener loadDetail and replay load (#10); paper: lab verdict gates only the live bar (#4), save() guarded + seen capped (#11); settings import validates https + confirms endpoint changes (#17); sw network-first with 4s timeout (#16). Not done: #12 (paper recompute every 5 min — perf only), P3 list (cost constants, innerHTML esc, popstate, EMA seed) — tracked below.
- TODO (P3 from audit): unify fee defaults (lens 0.3% / bot 0.13% / paper 0.15%); esc() for r.display/e.message in innerHTML; single popstate dispatcher; checkAlerts re-read after await; backtest loop end n-2.
- v116a (external audit #2, ChatGPT — 12 findings): confirmed & fixed: paper historical replay processed the entry bar (not yet closed at time tt) → manage() now uses close-time semantics (b.t+TF<=uptoT) and the time-walk passes tt; partial exits release margin proportionally; RSI flat market → 50 (lens/backtest/engine); tvchart period-change responses guarded by request id; screener coin list escapes symbol/display + strict symbol regex; agent prompts sanitize sym/tf. Already fixed in v116: stale cache, trailing-stop ordering (same-bar), key in query. Rejected/not applicable: missing klpro.css/icons (only absent from the audit pack, present in repo); R-based DD naming (strategy lab is explicitly R-based); localStorage keys (by design — local-only app, documented + wipe button); backtester close-entry vs paper next-open (documented research convention). Deferred: AbortController per exchange request (perf).
- v116b (external audit #3, Kimi — 12 findings): confirmed & fixed: replay called lens.backtest without {tf} → funding cost 16× on 15m / 6× too low on 1D (#1, real P0 for the strategy tester rows); AI JSON rendered raw into innerHTML → deepEsc() of model output + md() escapes > and " + e.message escaped (#5); replay load() stops autoplay (#7); Binance klines paginate past the 1500 cap + 5m mapping (#8); build.py appends a bundle hash to the SW cache name (#9); watcher JSON.parse guarded (#11); export asks before including API keys (#6 partial); revokeObjectURL in paper export (#12). Already fixed earlier: cache TTL (#4), paper seen cap (#10), replay race (#7 token). FALSE: #2 (icons missing — only from the audit pack), #3 (swing-stop "mirrored" — Kimi's own arithmetic shows sl = lvl − 0.1·ATR; the clamps are intentional).
- v116c (external audit #4, Grok — 17 items): only #14 applied (separator touch listeners now on the chart's AbortController; was harmless since the nodes die with the chart). FALSE: #1 swingsAt (j ≤ i+n ≤ L by construction — no look-ahead, Grok's "fix" is a no-op), #2 volumeProfile (i ≤ L−40 → j ≤ L−30), #3 duplicated last candle (intentional: packet treats the last element as the forming bar, L=len−2), #4 bot/paper "stop never moved after T1" (model is T1=+1.5R half, remainder to original SL → net +0.25R, arithmetic consistent; v116 already made the SL leg gap-aware), #9 key echoed to DOM (inputs are type=password), #11/#13 no issue. Already fixed: #7 cache TTL, #10 prompt sanitize, #12 SW build id. Documented modelling choices, unchanged: #5 SL-first on shared bar, #6 funding per bar approximation.
- Regression (real OKX data, v115c-before-audit vs v116c): engine lens.backtest identical on 12 sym/TF combos (no behavioural change intended there); Backtest Studio ICHI: unchanged when T1/trail off (SOL 4H identical), with T1/trail trades −1..−2 and results shift (BTC 4H −6.4R→−2.8R, XAU 4H +3.8R→+10.5R, ETH 1H −8.2→−7.6R) because same-bar BE exits no longer happen; Paper 120d/22 syms: 65→63 closed, win 48%→43%, +13.0R→+4.8R, maxDD 9.7%→8.4%, no negative margin, 0 errors — more conservative as expected after removing the entry-bar look-ahead and lab gating.
- v116d (bot): CORRECTION — the v116 bot patches had been applied to the stale template futures-calculator/bot/bot.js (pre-v100, no shadow/desk/judge) and that file was shipped in the update zips. The real bot is lens-bot/ (v111b). Re-checked against the audits: v107 side-rebuild (= Claude #1), v110 number lock (≈ #3), v111b setThr (#14) already present; pool-based scan makes #15 moot; applied the one missing fix (#2: SWEEP nominates only when bars_ago === 0). engine.js identical in both. Bot now ships separately as lens-bot-v116.zip.
- v116d (external audit #5, "manual-verified" report, 26 items): fixed #3 stored XSS (journal symbol/why/note/lesson, alerts sym/label escH; bot panel deep-escapes remote JSON), #12 display sanitized before prompt, #14 SW install allSettled (hardening; icons DO exist), #15 saveLog try/catch, #16 flow.js AbortSignal.timeout guard, #17 clipboard .catch, #21 aiData re-render on lang switch (was never reached — TDZ/let), #22 fa tdKeyL + setLang keeps text when key missing, #23 chat history capped 40, #24 overscroll-behavior-y. FALSE: #1 Bitget reverse (v2 API returns oldest-first — checked live), #11 trail (ratchet already applied next bar since v116). Already fixed: #2 (v116 #6), #4 okx 300, #5/#6 race guards, #7 TTL, #9 paper gap, #13 key export confirm. Design/deferred: #8 slippage per layer (lens is deliberately conservative live), #10 TP slippage, #18 Sharpe years, #19 (see Grok #3), #20, #25, #26.

## DONE v117 (user-approved, ship with the first v117 change)
- Screener "manual scan" (inspired by alphakademi.com): condition builder — indicator (EMA/SMA/RSI/ATR/BB width/ADX/relVol/Supertrend/Ichimoku/price/change%) · bars-ago shift · operator (< > crosses) · number OR another indicator×k · AND/OR; named presets (BB squeeze, 52-period breakout, relVol 2× + above EMA9 "smart money", SMA50>SMA200 & ADX>25, Supertrend flip, momentum top movers); save filters (localStorage); result table with the condition columns + existing "📈 فراخوانی چارت" button; CSV export. Runs on the screener's cached klines via lens.series/labSeries (no new data). Both languages.


## v117 (done)
- KLineCharts perf phase 1: TF switch in-place (no chart recreate), click-queue while loading, cull off-screen overlays, event-driven sepShim, DPR cap 2, memoised calcTextWidth.
- Screener manual scan (src/mscan.js): 33 indicators, n-bars-ago, 6 operators incl. cross, AND/OR, 9 presets, saved filters, CSV, chart link.
- Phase 2 candidate: LWC migration (overlay-count scaling in KL remains: 160 fib overlays → 6fps).

## v118 (done) — chart engine switched to Lightweight Charts
- src/lwchart.js: LWChart.mount() with the same surface as TVChart (push/setMarks/setLines/setExt/fit/setPeriod/integrateBar/destroy).
  Own drawing layer (single canvas, viewport-culled): 24 tools (lines, rays, channels, fib retr/seg/ext, rect/ellipse/triangle, brush/highlighter,
  long/short position, measure, text/note, price line), select/move/handles, props panel (color/width/dash/text/hide/delete), magnet, undo, clear,
  Esc/Delete keys, long-press cancel. Drawings share storage key fc_tv_draw_<sym> with the KL engine.
  Indicators: EMA, EMA9/21, SMA, BOLL, VWAP, Supertrend, Donchian, Ichimoku (lines), VOL, RSI, MACD, ATR, ADX, OBV (sub-panes = synced charts).
- replay.js: engine selector fc_engine (default lwc; 'kl' fallback via ƒx menu toggle). Lens line in stats() debounced (was ~100ms per step on phone).
- Bench (CPU 4×, phone viewport, pan/zoom/crosshair fps): 0 drawings 48/46/56 · 40 → 50/45/54 · 160 → 41/38/37 (KL: 47/49/53 · 31/24/21 · 13/13/15).
  Step cost 8–13ms (KL 27–45ms).
- TODO next: Ichimoku cloud fill, props for sys lines, pinch-zoom check on real device, backtest page still uses btchart.js (LWC read-only) — could reuse LWChart.

## v120 (done)
- KLineCharts removed entirely (klinecharts.js/klpro.js/klpro.css/tvchart.js/tvtools.js → attic/, not bundled). Bundle 1.33 MB → 0.86 MB.
- LWChart: global 🔒 lock + per-drawing lock; selection only by TAP (pan/pinch starting on a drawing never grabs it).
- TV-style tools: fib retracement 11 levels w/ coloured bands, regression trend (Pearson R, two-colour fill), parallel/price channel (mid + quartiles).
- Ichimoku cloud filled (overlay layer). 15 new indicators: KC, ENV, HMA, WMA, SAR, STOCH, STOCHRSI, CCI, WPR, MFI, CMF, AROON, ROC, SQZ (TTM), + existing.
- HD toggle gone (was the DPR cap of the KL engine).

## v121 (done)
- Backtest tab: segmented sub-tabs «بک‌تست | بازپخش» (btSeg → btPane/rpPane; remembered in fc_bt_pane). Replay pane has own symbol input (rpSym, synced to btSym) + load button; auto-loads on first open.
- Replay bottom compacted: trade settings collapsed in <details>, 4 action buttons one row, stats 3-col compact grid, candle/date split.

## v122 (done)
- Replay header redesigned: symbol field → slider → [بارگذاری بازپخش | TradingView] button row (standard .btns), status line below.
- src/sympick.js: universal symbol picker (▾ next to every symbol input: tvSym, btSym, rpSym, cSym, sym, customSym). Bottom sheet with search + tabs (all/recent/metals/crypto/forex-note); crypto = top-150 OKX USDT spot-volume with perps (6h cache fc_univ), stablecoins excluded; metals XAU/XAG/XPT/PAXG; recent list fc_sym_recent. Forex tab explains pairs are bot-only.
- v123: calculator symbol field restored to plain input (picker removed there per user).

## v124 (done)
- 🔐 Entry lock: 4-digit PIN gate before anything renders (SHA-256 hash in index.template.html, session-scoped unlock, keypad + keyboard, JS SHA-256 fallback for non-secure contexts). Change: replace var HASH.
- Help: new pages for 📊 بک‌تست (studio + replay/tools/indicators/lock), 🤖 ربات (bot + ledger), 🏦 صرافی مجازی; tools help trimmed to Lens/lab/roundtable/watch; chart/screener/settings updated (symbol picker ▾, PIN). FA + EN.
- README rewritten from scratch (features, tabs, deploy, PIN, keys, bot incl. state.json warning, update, structure, privacy, troubleshooting). No PIN inside.
- Playwright scripts set sessionStorage fc_unlocked.

## v126 (done) — strategy research
- research/: lib.js engine, triggers.js (9 trigger families × regime × score), research2/3/4.js grids, wf.js quarterly walk-forward; REPORT.md (FA).
- Verdict: sweep+score idea has no edge; score filter useless. TEP (engulf pullback in EMA200/EMA50-slope regime, 2×ATR stop, hold to opposite signal) on 4H: 10/10 symbols positive, WF OOS +169R/189 trades; edge is in the long hold (300 bars), 21% win, short-heavy. 1H not robust.
- 5-year test (2021-11→2026-11, deep.js): n1023, avg +0.41R, PF 1.48, 5/5 years, 8/10 symbols, DD 50R; yearly WF OOS +0.41R (2025 ≈ 0). Longs dominate over 5y (shorts dominated last 15m).
- lens.js: STRATS.TEP + per-strategy `exit` override in simulate (sl, flip, maxBars) → bot/engine.js reproduces (+380R).
- Volume-profile test (vp.js/vp_wf.js): mean-reversion to POC NEGATIVE everywhere; VAB (value-area acceptance breakout + trail3) robust: 45/45 grid positive, every year positive, WF OOS +0.14R, DD 27R, corr with TEP 0.41. Ported: STR.VAB (strat2.js, vprof cache) + STRATS.VAB (lens.js, trail exit support in simulate). Visual VP indicator intentionally not built.
- paper.js (صرافی مجازی): multi-strategy — CFG.strats (ICHI/TEP/VAB checkboxes in settings; TEP/VAB 4H-only), per-position exit model pos.ex {sl,trail,flip,maxBars}: trail ratchets stop from extreme ∓ trail×ATR14(prev bars), FLIP exit via cached series, no T1/T2 for trend strategies; ICHI-only filters (no-chase, maxExtAtr) not applied to TEP/VAB; stop0 kept for R; strategy shown under side in tables. Offline e2e (tests/px_check.js, 4 syms × 120d): TEP 18 / VAB 7 / ICHI 4 trades, no errors.
- strat2.js: STR.TEP added (params trend/slope/ma/adx). App engine reproduces research (246 trades, +198.9R vs 250/+195.2R).

## v125 (done) — QUEUE.md List 1 (A–G)
- A: ind2.js — 55 new indicators (DEMA…LSMA, MAX, RIB, PIV, ATRTS, ADST, DMI, UO, CMO, FISH, TSI, TRIX, DPO, COPP, %B, AO, MOM, BOP, KER, RVI, RSIB(+RSI trendlines), CONF, TEC, ADL, CHO, PVT, VOSC, EFI, RVOL, VEX, HV, BBW, SD, CHOP, VTX, NR, REG5). lwchart v1.2: `_shapes`/`_markers` API, grouped ƒx popup + search.
- B: LVL (strength ★1–5, sweep/BRK/PB), EQ, RNG (+premium/discount), PDA, VOB, FVG(CE), MSB (fib 0.273 confirm + OB), SQZB, TL, WOLFE (beta), VCP, LIQ.
- C: strat2.js — MADEUCE, TWRB, LIQ, SCORE(N/16), REG5, TEC, CONF, SQZB, NR7, LVLPB, SWEEP, MAX, VCP (marker-based ones are causal). Anti-repaint: all signals on closed bars (existing). Report: BACKTEST_v125.md.
- D: mscan presets NR7/NR4/range-expansion/N-day-fall/Stockbee 4%/20%/$vol movers/TML/97 Club/strike zone/over-extended; badges Stage·RS·ext×ATR·RVOL·🎯; card view with mini candle charts (▦), new-entrant alert, universe avg ATR%.
- E: journal2.js — ctx tags on saved trades (session/tf/regime/day), Trade Grader by side×regime×tf×session×day×tags, Morning plan / Session recap, day tags.
- F: indeditor.js (sandboxed JS indicators); chart type (HA/hollow/line/area), log/% scale, compare symbol, candle countdown, share link; replay random/date start + limit/stop pending orders.
- G: tests/oracle.py + oracle_dump.js (pandas-ta oracle, 48/48 within tolerance); tests/run.js +8 tests (57 total).
- Deferred (not in v125): Pine-subset transpiler (F32 second half), multi-chart grid beyond scanner cards (D30 partial), WOLFE broadening variant, MSB MTF.

## Backlog (user)
- ccxt execution layer for Lens-Bot (real orders, trade-only key, off by default) — only after shadow ledger proves edge (N≥40 judge, ≥30 trades Avg R>0).
- Indicators queue (user will say when): Adaptive Supertrend (factor = base × ATR ratio), Kaufman Efficiency Ratio pane, signal grade/conviction label (ER + regime + distance) in replay.
- Indicators queue (cont.): Volume Exhaustion candles (vol ≥ k×SMA20 after ≥ n×ATR move, dots in pane); Confluence Oscillator (fast/slow RSI-type two-line −100..+100, ±25 bands, ▲▼ when exit from band + cross + optional divergence) — open-source re-implementation inspired by BigBeluga Nautilus look, not a copy.
- Indicators queue (cont.): Liquidity Levels + Sweeps overlay (ZigZag swing H/L lines until touched; wick-through + close-back → sweep box + "hunted level" line; untouched nearby = dashed next-hunt levels). Visual layer over existing Lens sweep logic.
- Indicators queue (cont.): TSI (25/13 + signal 13 + histogram); RSI with MA + dynamic ±σ bands; Trend-Entry Composite (momentum histogram flip + fast/slow cross + exit from lower adaptive band → dated vertical event line). Inspired by leventn68 "Dip indikatörü" look.
- Tooling: use pandas-ta (pip, sandbox only) as reference oracle for indicator tests (compare lwchart IND outputs vs pandas-ta on same OHLCV).
- Optional indicator menu (from pandas-ta coverage, not yet requested): ALMA, DEMA/TEMA, VIDYA, ZLEMA, KAMA, Vortex, Choppiness, UO, Fisher, Coppock, KST, PPO, AO, RVGI, QQE, Mass Index, Ulcer, HV, A/D, PVT, EOM, NVI/PVI, VWMA, Z-Score, LinReg slope/R², more candle patterns.
- Indicators queue (cont.): Range Detector (consolidation box: N bars with range<k×ATR or low ADX; high/low/EQ 50%/premium-discount); EQH/EQL equal highs/lows lines (swings within 0.1–0.2×ATR); "Ma Deuce" ICT strategy for replay/lab: range + sweep of EQH/EQL + MSS/displacement + FVG → entry at FVG, SL behind sweep, TP opposite side of range (scalp LTF).
- Screener presets queue (from Chartink formulas, verified): NR7/NR4 (yesterday range < prior 6 ranges; SMA10>SMA50>SMA200; vol filter) + candle marker in replay; Range-Expansion Breakout (today H-L > max of prior 4; green; close > weekly open & monthly open; $vol ≥ X; low > prev close −0.45%); N-day Fall + Reversal candle (≥3 down closes + confirmed hammer/engulfing). Fundamental filters (EPS/ROCE) N/A for crypto.
- Queue (cont., Minervini/Komar): VCP detector (≥2–3 contractions with shrinking depth on ZigZag pivots, vol10/vol50<1 dry-up, pivot line = last contraction high, breakout close>pivot with vol>1.5×avg, stop under last contraction low); Base Finder (flat base ≥N bars, range<15%, higher lows, vol ratio); 5-star checklist score 0–5 (Stage2, near 52W high, RS, base, dry volume) in Lens card/screener.
- Screener UI queue (Finviz/Syncster-style): Snapshot card view (sparkline 3M + MA + volume + 4–6 key numbers) toggle vs table; Relative Volume column/filter (vol ÷ 3M avg); screen-entry alerts (notify when a new symbol enters a preset's results; app-open or bot).
- Queue (cont.): MSB-OB overlay (à la EmreKb "Market Structure Break & Order Block"): ZigZag len param, MSB lines (BOS/CHoCH) with fib-factor breakout confirmation (0.273 of prior leg), bullish/bearish OB boxes extended until mitigated, MTF option (HTF OBs on LTF chart). Reuse lens.js structure/OB engine; new drawing layer in lwchart.
- Feature backlog (edgeful-agent idea): personal Trade Grader (on journal/calc entry: stats from own journal + ledger for same conditions side×regime×TF×hour×day-condition → win%, avg R, N, grade A–D, "what works for you here"); Day Conditions tags (gap vs prev close, open inside/outside prior day range, first-4h/IB break) as journal field + stats dimension; Morning plan / Session recap cards.
- Standard indicator base (from Wickline's 55, missing in lwchart): DEMA, TEMA, SMMA, VWMA, ALMA, LSMA, MA-Cross, Pivot Points overlay, Ultimate Osc, CMO, Fisher, TSI, TRIX, DPO, Coppock, %B, Awesome Osc, Momentum, Balance of Power, Elder Force, Vortex, Choppiness, A/D, Chaikin Osc, PVT, Volume Osc, Historical Vol, BB Width, StdDev. Reference impl: github.com/keptaduona/wickline (MIT) + pandas-ta.
- Chart features backlog (Wickline): custom JS indicator/strategy editor (sandboxed), Heikin Ashi/line/area/hollow chart types, log/percent scale, compare symbol, bar-close countdown, replay start at date/random, limit/stop orders in paper/replay, shareable link.

## Indicator queue — STP PB + ATR Trailing Stop + RSI Trendlines (Emrahgulez, TV protected-source; via eczilkerdogan RT)
- [x] S/R از سوئینگ‌ها (lookback 100) → خطوط افقی سبز؛ «STP» وقتی سطح شکسته شد؛ «STP PB» وقتی قیمت به ناحیهٔ شکسته برگشت (pullback/retest) — ✅ v130: STPSR
- [x] ATR Trailing Stop با رنگ‌آمیزی کندل (سبز/قرمز) + پرکردن ناحیه بین قیمت و استاپ (fill) — ✅ v130: ATRTS upgrade (candle colour + fill)
- [x] باکس‌های ناحیهٔ ۲ کندل آخر (قرمز = عرضه بالای قیمت، آبی = تقاضا زیر قیمت) با خط میانی — ✅ v130: SDZ (v129)
- [x] پنل RSI با MA و خطوط روند خودکار روی RSI (شکست خط روند نزولی RSI → برچسب Bull / صعودی → Bear) + سطوح 20/40/60/80 — ✅ v130: RSIB (shipped earlier)

## Feature queue — Setup Scorecard (LEVENT__SEN1977 YEOTK chart، همان leventn68 ستاپ Dip)
- [x] کارت امتیاز ستاپ روی چارت: «N/16 شرط | X امتیاز» + وضعیت UYGUN/UYGUN DEĞİL (مناسب/نامناسب) با آستانهٔ قابل تنظیم (حتی 87.5 هم رد شده → شرط‌های اجباری + امتیاز) — ✅ v129
- [x] برچسب خودکار GİRİŞ/STOP/HEDEF1-3 از سیگنال AL: ورود، استاپ زیر سوئینگ، اهداف با R-multiple (≈1.1R/2.0R/3.0R در نمونه) + ناحیهٔ سایه‌دار فعال‌بودن ستاپ — ✅ v130: PLAN
- [x] ایده‌ی لایهٔ ترکیبی: ایچیموکو (کومو/تنکان/کیجون) + چند Supertrend + پیوت‌های پله‌ای + MA‌ها زیر یک پریست «Dip Setup» — ✅ v130: DIP preset

## Indicator queue — "Trend + Sharp-Reversal" 5-state regime (fuumin_trader / F_wizard، TV invite-only ¥3300، کد بسته)
- [x] پنج حالت بازار با رنگ پس‌زمینه/fill: ① روند صعودی (آبی) ② ناحیهٔ پولبک در روند صعودی ③ رنج (زرد) ④ روند نزولی (صورتی) ⑤ ناحیهٔ ریترِیس در روند نزولی — ✅ v130: REG5 (shipped earlier)
- [x] خط MA مرکزی رنگ‌شونده بر اساس حالت + fill بین قیمت و MA — ✅ v130: MAFILL
- [x] سیگنال Buy/Sell = (crash/spike اخیر: حرکت N٪ یا kσ در چند کندل) ∧ (حالت پولبک/ریترِیس) ∧ تأیید چند اندیکاتور (RSI/استوک/کندل بازگشتی) → مثلث + آلرت — ✅ v130: REG5 markers (shipped earlier)
- [x] می‌تواند با Lens regime (ADX/ATR/Hurst) و Range Detector موجود در صف ترکیب شود — ❌ closed by 5y backtest (research/REPORT.md §۶): ADX filter on VAB unstable across years/symbols (+0.13→+0.16R, 2023 reversed, 4/10 symbols reversed); TEP insensitive to ADX. No filter added.

## Backlog (not applicable) — Polymarket sports latency-arb bot (linda6248130564 video)
- خارج از دامنهٔ اپ (پیش‌بینی‌بازار ورزشی، نیاز به فید امتیاز کم‌تأخیر، 1¢ سود/معامله × ~1100 معامله/روز). فقط برای ثبت؛ اقدام ندارد.

## Indicator queue — samichart Arabic "all-in-one" overlay (EVAA short، کد در تلگرام خصوصی؛ منطق از اسکرین‌شات)
- [x] S/R با «تعداد برخورد»: برچسب «مقاومت ×2 ★ / دعم ×1 ★» (★ = سطح قوی) — شمارش تاچ‌ها برای Liquidity Levels موجود در صف — ✅ v130: LVL ★/× (shipped earlier)
- [x] خطوط روند خودکار با شمارش تاچ و وضعیت: «ترند صاعد ×4 (رئيسي) — مكسور» (شکسته) / «ترند هابط ×2 — مرجعي» + نقطه‌چین برای روند مرجع — ✅ v130: TL ×n active/broken (shipped earlier)
- [x] برچسب‌های «شراء قوي / بيع قوي» (ورود قوی) + مارکر ⚡ (مومنتوم) آبی/نارنجی — ✅ v130: STRONG
- [x] ریبون MA دوبل رنگ‌شونده (سبز/قرمز) با fill — ✅ v130: MAFILL ribbon

## Chart feature note — TradeUniv (tradeuniv.com/chart): Pine v4-v6 / thinkScript / MQL5 در مرورگر
- [x] ارجاع برای آیتم «ویرایشگر اندیکاتور سفارشی» در صف: گام اول JS editor (از Wickline)؛ گام بعدی (اختیاری/سنگین) ترنسپایلر زیرمجموعهٔ Pine (ta.sma/ema/rsi/atr, plot, input, strategy.entry) → JS. MQL5/thinkScript خارج از دامنه. — ✅ v130: JS editor stage 1 shipped (indEditor); Pine transpiler out of scope by decision

## Strategy queue — "Time-Window Range Breakout" (algojan ↔ Roboquant "MNQ Range Breakout"، MES 2020-26: +107.9%، DD 37.7%، PF 1.37، WR 74%، 158 trades)
- قوانین: یک پنجرهٔ ۱۵ دقیقه‌ای ثابت در روز (ساعت محلی + آفست UTC) → باکس High/Low؛ بعد از بسته‌شدن پنجره، اولین کندل ۱m که بالای High ببندد = لانگ / زیر Low = شورت؛ استاپ سمت مقابل رنج؛ تارگت = RR × ارتفاع رنج؛ فقط یک معامله برای هر رنج؛ فیلتر: اگر ارتفاع رنج > X٪ قیمت → رد؛ حالت Reverse اختیاری (بعد از استاپ، یک معاملهٔ معکوس با RR جدا)؛ ریست روزانه.
- [x] پیاده‌سازی در Backtest به‌صورت استراتژی پارامتری: windowStart (HH:MM + tz)، windowLen (15m)، RR، maxRangePct، reverse on/off + reverseRR، flattenTime — ✅ v130: TWRB (v129)
- [x] برای کریپتو ۲۴h: پنجرهٔ ۰۰:۰۰ UTC (daily open) و ۱۳:۳۰ UTC (NY open) به‌عنوان پریست — ✅ v130: TWRB presets (v129)
- نقد: Sharpe 0.41، Sortino 0.07، Calmar 0.09، Avg R:R 0.48 (Avg loss 2× avg win)، CAGR 11.5٪ با DD 37.7٪؛ ۱۵۸ معامله در ۶.۵ سال (~۲/ماه) → از نظر آماری ضعیف و حساس به پارامتر (ساعت پنجره). فقط به‌عنوان الگوی قابل‌تست، نه اج.

## Reference — walidkssa/pine-script-v6-examples (MIT، 22 اسکریپت آموزشی کوچک از edgoro.com)
- کاربرد مستقیم: کم (Pine، سطح مبتدی؛ EMA-cross+RSI، pivot S/R، ATR trailing، position sizing را داریم/در صف داریم)
- [x] نکتهٔ قابل‌برداشت: «barstate.isconfirmed» → در چارت/بات ما سیگنال‌ها فقط روی کندل بسته‌شده نهایی شوند و سیگنال داخل‌کندلی با برچسب «موقت» نشان داده شود (ضد-repaint) — ✅ v130: forming-bar markers get '~' prefix in lwchart (anti-repaint); SCORE '~' provisional
- [x] pivot-support-resistance.pine: الگوی تغییر وضعیت خط به «شکسته» بعد از عبور معتبر → همان آیتم samichart — ✅ v130: STPSR broken-state line
- مرجع نمونه‌های Pine ساده برای تست ترنسپایلر Pine→JS اگر روزی ساخته شد

## Coverage check — "25 Trading Indicators" cheat-sheet (marketintelOG)
- داریم (22/25): MA, EMA, RSI, MACD(+hist), BB, ATR, Volume, OBV, Stoch, SAR, Ichimoku, VWAP, Fib (ابزار رسم), CCI, ADX, MFI, KC, Donchian, StochRSI, ROC, CMF
- [x] DMI: خطوط +DI / −DI به پنل ADX اضافه شود (الان فقط ADX) — ✅ v130: DMI (shipped earlier)
- [x] RVI (Relative Vigor/Volatility Index) — ۱۰ دوره + سیگنال؛ در هیچ صفی نبود — ✅ v130: RVI (shipped earlier)
- Pivot Points → قبلاً در «standard base» صف هست

## Indicator queue — AlphaCore (AlphaCoreICT/AlphaCore، Pine v6 ۳۷۴ خط، بدون LICENSE صریح؛ منطق خوانده شد)
- داریم در lens.js smcZones: FVG، VI، OB (تعریف OB فعلی: کندل مخالف + شکست 20-bar high در ۵ کندل بعد)، mitigation٪، Breaker
- [x] Volumetric OB (روش AlphaCore): OB = کندلِ کمترین Low بین pivotHigh(len 5) و کندل شکست (close > PH)؛ متریک حجم: Σvol از OB تا شکست + سهم خرید/فروش (close≥open) → نوار Buy/Sell داخل باکس + درصد — ✅ v130: VOB buy/sell share bar (shipped earlier)
- [x] حالت‌های اندازهٔ OB: Full / Middle (نصف) / Accurate (سقف 1×ATR) / Precise (0.5×ATR و بدنه)؛ Hide Overlap؛ خط میانی — ✅ v130: VOB: Accurate (1×ATR cap) + mid line; other size modes not exposed (no per-indicator params UI)
- [x] FVG: حالت‌های mitigation Touch / Middle (CE 50٪) / Full؛ min gap ×ATR (0.15)؛ نوع OG (Opening Gap: شکاف بین close قبلی و open)؛ MTF gap timeframe؛ extend N bar — ✅ v130: FVG + OG opening gaps; CE 50% mitigation; Touch/Full modes & MTF not exposed
- [x] Premium/Discount Arrays: dealing range = highest/lowest(50) → نوارهای Premium (۵٪ بالا)، Equilibrium (±۲.۵٪ وسط)، Discount (۵٪ پایین) + برچسب — در اپ نداریم — ✅ v130: PDA (shipped earlier)
- [x] آلرت: OB جدید، ورود به FVG — ✅ v130: watcher.js SMC alerts (opt-in awSmc)

## Backlog (not applicable) — OkalaNQT / Vest Markets PnL flex
- ویدیو: شورت NQ perp با اهرم 50× روی vestmarkets.com (DEX پرپ روی شاخص‌ها)، PnL نمایش‌داده‌شده ~۳.۱k$ (ادعا ۱۰k$)؛ بدون ستاپ/اندیکاتور. فقط ایده: Vest به‌عنوان منبع قیمت NQ/ES perp اگر روزی شاخص‌ها اضافه شد.

## UI queue — Bullflow mobile "Charts" layout (اسکرین‌شات؛ بدون اندیکاتور/کد)
- [x] نمای Multi-chart موبایل: یک چارت بزرگ + گرید ۴×۲ مینی‌چارت از واچ‌لیست (نماد، قیمت، لِوِل‌های کلیدی)؛ تپ روی مینی → نمای اصلی؛ تایم‌فریم مشترک پایین (1m…8h) — ✅ v129
- [x] روی هر مینی‌چارت سطوح «کلیدی» به‌صورت خط زرد/بنفش + برچسب قیمت (برای ما: Liquidity Levels / S-R از lens، نه GEX) — ✅ v129
- [x] ریبون MA رنگ‌شونده با fill (مشابه fuumin/samichart) — ایدهٔ تکراری، ادغام شود — ✅ v130: MAFILL

## Screener queue — "Guru Scans" dashboard (SteveDJacobs؛ خروجی اسکنر خودش، بدون کد)
- [x] نمای «کارت به ازای هر اسکن»: هدر رنگی با تعداد نتایج + ردیف نمادها با Δ٪ و نشان‌ها (نمادی که در چند اسکن است تکرار می‌شود) — ✅ v129
- [x] پریست‌های اسکن برای کریپتو (معادل‌سازی): Qullamaggie Breakout (رالی ۳۰–۱۰۰٪ در ۱–۳ ماه → تثبیت تنگ → شکست با حجم)، Minervini Trend Template (داریم/در صف 5-star)، Stockbee 4٪ روزانه با حجم > روز قبل، 20٪ هفتگی، «9M Movers» → حجم دلاری > X، TML/Liquid Growth → حجم دلاری ≥ 24M$ و ATR٪ ≥ 3، «97 Club» → رتبهٔ قدرت نسبی ≥ 97 صدک در کل یونیورس — ✅ v130: mscan presets (v125)
- [x] نشان‌ها روی هر نماد: 📏 کشیدگی ATR از SMA50 (= (close−SMA50)/ATR)، 📈 Stage analysis (1/2A/2B/3/4 به سبک Weinstein)، ⚾ Strike Zone (نزدیکی به ناحیهٔ ورود)، رتبهٔ RS (عدد در دایره)؛ Earnings برای کریپتو → جایگزین: رویداد/آنلاک/فاندینگ — ✅ v130: mscan badges (v125)
- [x] فیلتر یونیورس: حداقل حجم دلاری + حداقل ATR٪ با نمایش میانگین ATR٪ کل یونیورس — ✅ v129

## Indicator queue — ZTAN "LEVEL POWER" + "SQUEEZE BREAKOUT" (ZehraTanbuga، XU100 4H؛ اندیکاتور گروه خصوصی، منطق از توضیح+تصویر)
- [x] LEVEL POWER: سطوح شکسته‌نشده (سوئینگ‌ها) با امتیاز قدرت 1–5 (= سن + دفعات نگه‌داشتن)؛ خط پررنگ=قوی/کم‌رنگ=ضعیف؛ برچسب کنار خط: قیمت · سن(روز) · تعداد hold — ✅ v129
- [x] جدول سمت راست: «قوی‌ترین سطح نزدیک» (نوع/فاصله٪/سن/hold) + ردیف‌های مقاومت بالای قیمت، ردیف زرد قیمت فعلی، حمایت‌ها پایین؛ ستون‌ها: FİYAT، UZAKLIK٪، GÜÇ (۵ مربع)، TUTMA، YAŞ — مکمل Liquidity Levels و «شمارش تاچ» samichart در صف — ✅ v129
- [x] SQUEEZE BREAKOUT: ناحیهٔ فشردگی قیمت → باکس؛ تفکیک حجم خرید/فروش داخل باکس (Alış/Satış با عدد)؛ برچسب «Break» و جهت حل‌شدن (بالا/پایین) + مثلث سیگنال — ✅ v130: SQZB (shipped earlier)
- [x] OB با وضعیت mitigated (داریم) + خط‌چین امتداد تا مصرف — ✅ v130: VOB dashed stroke when touched (shipped earlier)

## Pattern queue — Wolfe Wave / Wedge detector با پلن معامله (metadoloji، Brent 1D؛ اندیکاتور «Diagonaller» خصوصی ترکی، منطق از ۷ اسنپ‌شات)
- [x] تشخیص Rising/Falling Wedge و Broadening از ۵ نقطهٔ سوئینگ a-b-c-d-e (ZigZag)، برچسب‌گذاری نقاط، خط‌ترند b-d و a-c — ✅ v130: WOLFE (shipped earlier)
- [x] Wolfe Wave: خط EPA (a→d امتداد) = هدف؛ چک‌لیست وضعیت: شکست انجام شد / b-d شکست و e قفل شد / d رد شد / در انتظار هدف — ✅ v130: WOLFE EPA/status (shipped earlier)
- [x] پلن خودکار: ورود = شکست b-d؛ استاپ = نوک e ± 1 ATR؛ TP1 = 38.2٪، TP2 = خط EPA، TP3 = نقطهٔ صفر (رأس گوه)؛ نمایش R هر هدف و هشدار «R:R ضعیف (TP1<1R)» — ✅ v130: WOLFE TP3 apex + weak R:R warning
- [x] نسخهٔ Broadening/Bullish: اهداف = W×0.618 / W×1 (حرکت اندازه‌گیری‌شده) / W×1.618 با R — ✅ v130: WOLFE broadening W×0.618/1/1.618
- [x] باکس‌های ریسک (قرمز) / ریوارد (سبز) از نقطهٔ ورود — مشابه Long/Short position tool ولی خودکار — ✅ v130: PLAN risk/reward boxes
- lens.js فعلاً chartPatterns دارد → بررسی شود Wedge هست یا فقط H&S/مثلث/پرچم

## Strategy/Indicator queue — "sami_algo Liquidity / رادار السيولة PRO+" (TV protected، توضیح کامل منتشر شده؛ مکمل آیتم samichart قبلی)
- دو ستاپ: (1) Liquidity Sweep: شکست آخرین کف/سقف سوئینگ با بازگشت و بسته‌شدن داخل رنج با کندل مخالف؛ (2) Expansion Break: فشردگی (رنج تنگ) سپس کندل قوی بسته بالای 20-bar high / زیر 20-bar low
- فیلترها: EMA200 جهت، HTF هم‌جهت (مثلاً 5m→15m)، سشن GMT (پیش‌فرض 0700-2000)، cooldown بین سیگنال‌ها، حداقل امتیاز
- [x] امتیاز 0–6 به ازای: جهت EMA، HTF هم‌جهت، حجم قوی، تاچ S/R، بدنهٔ بزرگ، ساختار (BOS/CHoCH) هم‌جهت → برچسب «خرید 4/6» — همان آیتم «signal grade» صف را دقیق می‌کند — ✅ v129
- [x] پلن: ورود=close کندل سیگنال، استاپ=ATR×1.5 یا پشت کندل، TP=1R/2R/3R؛ علامت ✓/✗ روی چارت وقتی هدف/استاپ خورد؛ سیگنال مخالف = بستن — ✅ v129
- [x] پنل آمار درون‌چارتی: تعداد، WR، نرخ رسیدن به هر TP، نرخ استاپ مستقیم، Net R (قانون: اگر SL و TP در یک کندل → ضرر) — ✅ v129
- [x] آلرت با متن کامل (ورود/استاپ/اهداف/امتیاز) — ✅ v129
- در اپ: sweep/CHoCH/FVG در lens، Squeeze داریم → قابل ساخت به‌عنوان پریست Backtest + مارکر چارت
## v127 (done) — Trading Academy + Tutor AI settings (AvalAI/OpenRouter/Anthropic/Gemini/DeepSeek/custom)

## v128 — mm-lab (removed in v140, verdict: unprofitable); historical:
- [x] Inject research-evidence summary (same block as `<evidence>` in `src/learn_data3.js` LEARN_SKILL) into `bot/skill.txt` so bot text reports cite TEP/VAB/ICHI stats and negative results. No effect on mechanical signals; redeploy bot after. — ✅ v129
- [x] Research: "enter only after pullback to the order" (Coil-Reclaim rubber-band idea) as a quality filter on 4H breakouts (VAB retest entry). Coil-Reclaim itself tested negative on 15m/1H (REPORT §۵پ) — do not port. — ❌ closed by 5y backtest (research/REPORT.md §۶): retest entry drops VAB from +0.13R (t2.4, DD36R) to +0.03…0.05R (t<1, DD 75–92R); hybrid +0.056R. Not ported.
- [x] Bot config: `judgeShadow:true` option → AI judge also scores shadow-only setups (faster n≥40 for verdict; more quota use). — ✅ v129
- [x] Bot config: move SWEEP to shadow-only (no edge in 5y research; 6 live trades −0.21R), like RSI2. — ✅ v129: already shadow-only via `liveStrategies:["ICHI"]` (SWEEP/LENS/RSI2 never trade live)
- [x] Bot: scan-source setups must apply the `extended` (>2×ATR from EMA20) filter as strictly as watch-source (scan −0.36R vs watch +0.69R; extended 35 trades −0.3R). — ✅ v129: chase (>maxExtAtr) cards are shadow-only for every source via `chaseShadow` (nominate() runs before source split)
- [x] Backtest Studio: per-factor stats — avg R with/without each filter (volume, regime, extended, HTF, session) for the selected strategy/symbol (idea from WillyAlgoTrader v2.3 dashboard). — ✅ v129
- [x] Bot judge v2: ask for calibrated probability ("P(T1 before SL)") instead of LONG/SHORT/SKIP; track Brier score + calibration buckets in shadow ledger (idea from Calibrain Harness: labellable questions, EV in code). Reaches a verdict with fewer samples than agree/against counting. — ✅ v129
- [x] Academy m5l1: add 6th family 'market making' (edge = spread, risks = adverse selection + inventory; needs L2/websocket infra, Hummingbot; not for retail without maker rebates) — from Jane Street challenge thread. — ✅ v129
- [x] Academy m6l2: add example "correct stat, zero edge" — Herman NQ inside-bar study (88% next candle touches one side; no direction → no money). Mention Zeiierman-style per-signal historical win% = our Time Machine, with its pitfalls (repaint pivots, no costs/R). — ✅ v129
- [x] Academy: add quants.md (QuantJourney, Apache-2.0, 50 classic strategies w/ honest stats: Sharpe 0.2–0.6, CAGR single-digit) to LEARN_BOOKS + m6l3 'expectation calibration' paragraph. — ✅ v129
- [x] **v129 planned** (from roan-maverick/MIT-trader-skill, MIT lic, 51 tests pass): (1) GARCH(1,1) MLE port to JS → GARCH-stop vs ATR-stop in Lens backtest (MAE/MFE, stop-out rate); (2) Benjamini-Hochberg FDR + weekly-clustered t over parameter variants in research lens; (3) planted-edge unit test for the stats engine; (4) half-Kelly info display in calculator (capped by fixed risk). — ✅ v129
- [x] Academy: examples — Polymarket 0.99 limit-buy (1:99 payoff, queue competition, tail risk); thin-book movement / absorption as order-flow context (not for 4H); footprint end-of-move triad: absorption, exhaustion (shrinking volume at new extremes), delta flip — one = attention, two = setup (needs tick data). — ✅ v129
- [x] Academy (portfolio lesson): one-paragraph Black-Litterman note — market-implied returns + personal views with confidence; without a good view it collapses to market-cap weights (UChicago case3 example: views were supplied by the contest, PnL simulated). — ✅ v129

## v132 (open)
- [x] #221 Remove dead FreeCharting/TheFreeChart code: srcSeg fc/fr buttons, frHint/fcExtHint/fcHint markup, frParams/frFullUrl/extChartUrl fc-fr branches in screener.js, T.fa/en strings (frHint, frOpen, frNoSym, frNet, fcHint, fcThemeHint, tvExtHint); keep tvExt ↗ (TradingView/LWC only).
- [x] #222 Execution audit card (journal + bot): avg slippage in R by symbol/hour/volatility from btFill + journal fills
- [x] #223 Weekly shadow→decision report in bot tab: per-filter (AI judge / ADX / HTF) with-vs-without cumulative R, clustered n≥20 gate
- [x] #224 Behavioural circuit breakers enforced in paper exchange (3 losses → 24h lock, daily loss stop) with logged override
- [x] #225 Chart Lab skill ratings (Elo per skill) + tutor picks next task from weakest skill
- [x] #226 Journal "review with tutor": numeric entry/exit chart context → 3 Socratic questions
- [x] #227 Module quizzes with certificate
- [x] #228 Live 1% mode: paperX → real OKX orders with hard notional cap (gated on shadow stats)
- [x] #229 Live portfolio correlation (30d) before 2nd position; >0.8 → half risk

## Pending decisions (not tasks yet — revisit later)
- [ ] D1 Live 1% bridge (#228): real OKX orders are untested from the sandbox. Run with live.enabled=true + dryRun=true for ≥1 week, inspect `LIVE` log lines in the bot run output; then decide: move to demo (dryRun=false, demo=true) → only after weeks of clean demo, real (demo=false).
- [ ] D2 Execution audit (#222) & weekly shadow→decision report (#223) will show "inconclusive" until the bot has accumulated several weeks of liveFill data / ≥20 clusters per arm. Revisit when the Bot tab shows a KEEP/DROP verdict repeated on two consecutive weekly reports; then decide on config changes (AI judge / ADX / HTF / Q4 filters, slip-blocked symbols).


## v133 (open)
- [x] #230 order-flow shadow fields via order-flow-mcp (bot/orderflow.js, 4 filterReport arms, config.orderflow disabled by default)
- [x] #231 day-gate shadow A/B ("first win of UTC day = stop / max 3 tries") → state.dayGateAB
- [x] #232 Fib Structure Engine ideas (3-bar sweep return window, protected-swing CHoCH) — backtested, rejected (reports/v133-sweep-ab.md)
- [ ] #233 decide on #230/#231 after ≥20 clusters / ≥40 trading days of shadow data

## v133b
- [x] #234 percentile SCORE grade (Willy) — backtested, rejected; re-test only if SCORE becomes continuous (reports/v133b-score-percentile.md).
- [x] #235 `of.deltaDivAgainst` shadow flag + filterReport arm (spxomega "delta without acceptance").
- [x] #236 desk-note report structure (channel → squeeze → levels w/ age+holds → critical threshold → invalidation) in Lens agent + roundtable technical prompts (ZTAN-style).
- [x] #238 ORB-60m-UTC backtest (PhenLabs idea) — zero gross edge, −0.65R net; rejected (reports/v133c-orb-ab.md).
- [x] #237 v148: Time Machine: empirical level hit-rate after setup (PDH/PDL, VWAP, 1×/1.5×/2× R or structure) — from PhenLabs hit-rate map idea; low priority.

## v134
- [x] #239 Academy: full-length lesson text for all 38 lessons (src/learn_full1–4.js, ~120k chars): deep explanation, every formula, numeric example, 1–2 solved problems, self-check exercise with answer. Rendered as collapsible "📖 متن کامل درس" under the summary; fed to tutor as LESSON_FULL. Lesson minutes ×2.5.

- [x] #240 v134b: کندل زنده از WebSocket عمومی OKX با پولینگ پشتیبان و نشانگر زنده/تأخیری
- [x] #241 v134b: انتخاب منطقهٔ زمانی نمایش چارت (UTC پیش‌فرض، تهران، دستگاه، سفارشی) — محاسبات UTC
- [x] v151 #242 (OKX→Bybit→Binance WS chain, fc_ws_chain) منبع دوم وب‌سوکت (Binance) برای نمادهایی که در OKX نیستند
- [x] #243 v134c: دکمه‌های «ارسال برای تحلیل» و «ارسال به گفتگو» در پنجرهٔ اسکرین‌شات LWC
- [x] #244 v134d: حالت گفتگوی آزاد / تحلیل ساختاریافته در چت چارت
- [x] #245 v135: bot signals[]/funnel/coverage + seen bug fix + Signals card (active/watch/rejected, explained empty states, id-deduped notifications)
- [x] #246 v135: funnel backtest ICHI 4H (20 syms, 5y, walk-forward) → Time Machine gate dropped for ICHI; HTF neutral (kept); CHASE inconsistent (kept shadow)
- [ ] #247 after 2–3 weeks of v135 shadow data: re-check CHASE gate with filterReport; consider ICHI LONG only if shadow avgR>0 over ≥30 clusters
- [x] #248 v135b: DONCHIAN20 1D walk-forward → rejected for live (IS t≈0, regime-dependent); stays lab/shadow. Report BACKTEST_v135b_donchian.md
- [ ] #249 ~2026-12-20: run `node tests/funnel_live.js state.json` (≥3 weeks) → real ACTIVE/week vs ≤6 ceiling; altExits decision at n≥100
- [x] #250 v136 policy judge in app (policy.js, Lens card) — mirrors bot shadowWhy via bot.json coverage
- [x] #251 v136 one trade ticket (signals card 🎫 + Lens AI decision), sized from app account, policy-labelled
- [x] #252 v136 bot: maxShadowDeep=2 + shadow cards rank below live-eligible (funnel.shadowDeferred)
- [x] #253 v136 one account: sync button app←bot (coverage.sizing)
- [ ] #254 after 1 week on v136: funnel_live.js — deepPicked split live/shadow, confirm ICHI 4H no longer queued (shadowDeferred>0 and labRejected/rulesRejected now mostly ICHI)
- [x] #255 v136b flow snapshot (OKX REST, shadow-only): 4 `flow:` filter arms; app hides empty orderflow rows + shows flow line
- [ ] #256 ~2027-01: first look at `flow:` arms in the weekly report (need ≥20 clusters each side); until then no rule change
- [x] #257 v136c bot: session arms (00:00 / 16:00 UTC, 4H) in filterReport — report-only
- [x] #258 v137 chart actions: AI → chart (draw/indicator/alert/chart/jsIndicator) with approve card; indEditor.add
- [ ] #259 chart actions in Market-AI tab and screenshot modal (same card) — after a week of use in chart chat
- [x] #260 v136d bot: judge `size` FULL/HALF recorded (aiSize) + filterReport arm — shadow-only
- [x] #261 v136e bot: HAR-RV vol forecast recorded (volF) + filterReport arm — shadow-only; compare with existing volMult/q4Size when n allows
- [x] #262 v137b Triple RSI (QS) backtested on crypto 1D/4H → rejected (research/v137-trirsi.md); TRIRSI in lab STRATS only
- [x] #263 v137b bot: judge `counterparty` field recorded on signals (no gating)
- [x] #264 v138 LWC: TradingView-style indicator legend rows (⚙ settings with Inputs/Style/Help tabs, 👁, ✕); core indicators parametrised (`params` + `calc(k,P)`), settings saved in `fc_lw_indcfg`
- [x] #265 v138 LWC: global 👁 (hide/show all indicators without removing) + 💾 layouts (≤10, symbol-independent, `fc_lw_layouts`, JSON export/import)
- [x] #266 v138 chart actions: `{"indicator":ID,"on":true,"params":{…}}` + prompt lists current indicators and tunable inputs; help updated (FA/EN)
- [x] #267 v139 Ourbit as data source (public futures API via user-deployed Cloudflare Worker `proxy/ourbit-worker.js`, `fc_proxy`); 24 Ourbit-only symbols (oil/gas/copper/indices/FX/stocks) in the picker, auto-routed to Ourbit + LWC; no execution
- [x] #268 v140 relay moved to user's VPS (proxy/relay.js + Caddy HTTPS via sslip.io, install-vps.sh); Cloudflare Worker dropped (Ourbit WAF blocks Workers)
- [x] #269 v140 market-making lab removed from app/bot/VPS after 5-day sim: all 6 units negative (see README v140)
- [ ] #270 Lens-Bot workflow step 'Fetch mm-lab report' + `git add public/mm.json` must be deleted by the owner (PAT lacks workflow scope)
- [x] #271 v140e external review merge (lensui/learn/skill); config.json proposal rejected pending Combo B backtest (tests/combo_b.js in Lens-Bot)
- [x] #272 v141 show per-signal sizing + MOM hold in bot card; help FA/EN
- [ ] #273 MOM live evidence: review after 20 weekly rebalances (≈ 60 signals) — expect ≈0R; drop if negative
- [x] #274 v142 AI Shadow card in bot tab (reads aiShadow from Lens-Bot v137g); help FA/EN
- [ ] #275 AI Shadow verdict review after 25 settled samples (≈ 4 weeks) — publish only if avgR>0.1, PF≥1.2, t≥1.5
- [x] #276 v142a hotfix: sigRow sizing line called fa() (boolean) → bot card render error once sizing signals appeared
- [x] #270 done by owner 2026-11-28 (mm-lab step removed from bot.yml)
- [x] #277 v143 landscape fullscreen button first in LWC bar
- [x] #278 v143 AI coach: live screenshot + CHART STATE per message, remove/move/label actions, coach chips, skill in free mode
- [x] #279 v148: bot-card render test with a sizing signal fixture (prevent v142a-class errors)
- [x] #280 v143a fullscreen button missing in Chart tab (mount option ignored by bar); chat screenshot optional, CANDLES text added
- [x] #281 coach chat: when the AI names a chart pattern on the user chart, show a "pattern card" next to it with Time Machine stats of that pattern on that symbol (n, avgR, PF) — apply with the next app change
- [x] #282 LWC chart indicator `VP` (lean port of ATLAS core, open-source Pine by ChartsLector): per-period volume profile (D/W/M selectable), VAH/POC/VAL per period, untouched VPOCs as horizontal lines until tested, developing profile of the current period; no diagnostic tables. Exposed in CHART STATE for the AI coach — ship with #281 in the next app version
- [x] #283 bot backtest harness (tests/combo_b.js): trials counter + Deflated Sharpe / min-t for multiple testing (Bailey & López de Prado) printed next to PF/t in every backtest report — pending owner approval
- [x] #284 bot desk.js macroPrompt: adopt deep-research skill rules (google-gemini/demolab) — primary source + date per claim, verified vs unverified split, no extra LLM calls
- [x] #285 coach chat: preset "SMC checklist" (BOS → FVG in zone → fib 0.618–0.786 confluence → stop beyond structure → liquidity target) graded on the user chart with the Time Machine stats of SWEEP/LENS on that symbol — ship with #281/#282
- [x] #286 LWC XABCD tool: auto-PRZ — draw point D as a zone from the overlap of XA 0.786/0.886/1.27, BC 1.27–2.24 and AB=CD projections (Carney); label the ratios; exposed in CHART STATE
- [x] #287 LWC FVG indicator: `inverted` option — FVGs whose CE/full gap is broken are kept and re-coloured as iFVG (opposite S/R) until re-broken; exposed in CHART STATE

- [x] #288 v145: per-symbol notebook (📝 in LWC bar, screener/watchlist badge+preview, detail box, multichart badge, TRADER NOTES in coach context, fc_notes in export).
- [x] #289 v146: notebook alerts — 🔔 flag+tf on notes, AI (Gemini JSON) confirms condition on closed candles, separate in-app alert list, system notification, Telegram Bot API push, dedupe per bar + cooldown.
- [x] #290 v147: notebook sync via repo file (notes.json, PAT, AES-GCM optional, tombstones), 🔔 alerts page + header button, bot-side note alerts (Lens-Bot v138) surfaced in app via bot.json.
- [x] #291 v148: LWC indicator `PAT` (inspired by TV "Price Action Patterns | Sattam", open-source): replay lens.chartPatterns bar-by-bar (reuse patstats) and DRAW confirmed patterns on the chart — pattern lines / neckline, breakout bar (close beyond line only), Entry = broken line at breakout, SL per Sattam rules (double/triple: mid extreme↔neckline; H&S: mid shoulders↔neckline; wedge/triangle/flag/pennant: last opposite swing; rectangle: box mid), TP = pattern height from breakout; forming patterns dashed grey; cancel rules (close beyond opposite side / apex reached / no breakout within N bars); label each drawing with this symbol's stats (n · avgR · PF from patstats). Add PENNANT (bull/bear) to the engine; add apex/bars-to-wait cancel to the patstats simulation. Also expose to the AI coach: when PAT is on, CHART STATE lists the drawn patterns (name, status, entry/SL/TP, stats row) so the coach can reference/grade them. Also fold in Breakout Pattern Setup [WillyAlgoTrader] (open source, tradingview.com/script/MaFckffw): for wedge/triangle/pennant use boundary-fit (best pair among last 15 pivots: no pivot beyond line >0.3·ATR, max touches within 0.15·ATR), validate convergence ≥2% + width between minW·ATR and 10·ATR + volume inside < 85% of before; breakout strength 0–100 = penetration/ATR 25% + body ratio 15% + body-midpoint beyond line 15% + vol>SMA20×mult 25% + RSI side 20% (Strong ≥65 / Medium / Weak <35); pre-break directional score = slope 35% + RSI 35% + position-in-channel 30%; TP1/2/3 = ⅓/⅔/1 × max width, SL = opposite boundary, SL→BE after TP1; report win rate (TP1 before SL).
- [x] #292 v148: SMC structure: label the QML (Quasimodo level = the higher-high swing before a CHoCH lower-low) on the chart in VOB/structure output and name it in CHART STATE / Lens packet; retest of QML = the existing SWEEP/CHoCH pullback setup (source: x.com/tdatadriven 2127121032985133397). Also label QMR (mirror for bullish structure). Time Machine experiment: SWEEP target = previous HTF candle high/low ("CRT-H/L" = PDH/PDL or prior 4H range) instead of fixed T2 — keep only if stats improve (x.com/TREND__FLOW 2127072667161280628).
- [x] #293 v148: backtest honesty label: print OVERFIT when out-of-sample Sharpe/avgR < 0.5 × in-sample (next to DSR in lens-bot combo_b report and in the app Time Machine summary). Source: x.com/51bodila 2127151682652197070 (rest of that OpenBB terminal prompt = already covered / out of scope).
- [x] #294 v148: TL v2 (Edo Trendlines Auto, open source, tradingview.com/script/jMbQguCT): upgrade existing `TL` indicator — score every pair of the last 8 confirmed pivots (28 candidates/side) instead of consecutive pairs only; score = touches×10 − crossings×15 (touch: wick reaches zone ±0.15·ATR14, body stays inside; crossing: body/wick beyond zone without close beyond); break = close beyond zone after 2nd anchor → discard; qualify: ≥3 touches, ≤2 crossings, line within 6·ATR of close; best score wins (tie → newer anchor); replace only if strictly higher; show "usable from" diamond (dotted left of acceptance bar, solid right); channel parallel through farthest opposite swing; label `TL ×n score S`. Expose top support/resistance to Lens/AI coach.
- [x] #295 v148: Lens: volume-profile skew of the last impulse leg (tdatadriven 2127316866976641119): build a profile over the bars of the current leg; if ≥60% of volume sits in the first half of the leg (price left value quickly → thin bottom/top) label "VP ✓ continuation"; if volume piles at the leg's extreme (b/P-shape at the end) label "VP ? acceptance — wait for confirmation". Feed the label to the AI coach context and to the Lens score as a small ± factor; verify with Time Machine before weighting.
- [x] #296 v148: ICT macro windows (benizazyfx 2127093621136785740): optional session overlay/filter "MACRO" — NY-time windows 7:50–8:10, 8:50–9:10, 9:50–10:10, 10:50–11:10, 11:50–12:10, 13:20–13:40, 14:50–15:10, 15:15–15:45, 15:50–16:10 (DST-aware). Shade on chart, flag `inMacro` in Lens packet/AI coach, and add as a Backtest Studio factor (✓/✗ avg R) for BTC/XAU on 1m–5m. Model in the post: sweep → IFVG (entry 1) → breaker (entry 2), 1:2R — already covered by SMC sweep/IFVG/BB tags.
- [x] #297 v148: Daily bias from PDH/PDL sweep (AtlasOnChainx 2127221568623296525): classify yesterday's candle vs the day before — swept PDH & closed back inside → bearish; swept PDL & closed above PDH → strong bullish; swept both → no bias (stay out); inside day → wait for breakout; swept PDH & closed below PDL → strong bearish (mirrors for bullish). Show `BIAS` chip in Lens header + packet.daily_bias for AI coach/bot; Time Machine factor to measure hit-rate per symbol.
- [x] #298 v148: CVD confirmation on FVG retest (TradesByAnand 2127275180032733373): approximate cumulative delta from Binance aggTrades (buyer-maker flag) for the last N minutes, or taker buy volume from klines field 9; add `CVD` sub-pane indicator + rule in Lens: FVG retest counts as confirmed only when CVD slope agrees with direction; contradicting CVD → "wait" tag.
- [x] #299 v148: SMC: "Reaper FVG" tag (Drevaxtrades 2127374020249264288): an FVG that sits inside a confirmed breaker block's range, in the discount half (bullish) / premium half (bearish) of the breaker's impulsive leg; nested IFVG+FVG inside the same breaker = higher grade. Add as `BB+FVG` nested tag in smc_zones with first-return flag; expose to AI coach.
- [x] #300 v148: CHoCH grade (tdatadriven 2127106043956306077): after a CHoCH count how many prior same-side pivots were closed through (1 = weak, likely sweep; ≥2 = strong) and whether price then respects the latest opposite zone (supply/demand/OB) — emit `choch_grade: weak|strong` in packet.structure, downgrade Lens entry score for weak CHoCH; verify via Time Machine. (label-only: choch_grade in packet + agent prompt; no automatic score downgrade)
- [x] #301 v148: Monday range / weekly AMD overlay (marko_vrecko 2127022336796758017): draw Monday high/low on intraday charts (crypto: UTC Monday; also previous-week high/low WCRH/WCRL); tag day-of-week C1 accumulation (Mon) / C2 manipulation (sweep of Monday range, usually Tue–Wed) / C3 distribution; packet.weekly_amd {monday_hi, monday_lo, swept_side, day}. Measure in Time Machine before weighting.
- [x] v149 #302 VP+VWAP regime rule (TradesByAnand 2127394718623695029): bullish = close holds above VWAP AND accepted above VAH (≥2 closes) AND session POC drifting up; bearish mirror; CHOP flags = VWAP crossed ≥4× in 20 bars / price inside value area / POC flat. Output `packet.vp_vwap {regime, flags[]}` + Context chip; entry only on pullback to VWAP or HVN with confirmation candle. Reuses ind2 VP (poc/vah/val) + VWAP — no new maths. Add-on (TradesByAnand 2127424921391284720): a BOS whose break level lies within 0.3 ATR of POC/VAH/VAL gets `bos_at_hvn=true`; entry = retest of that high-volume level, not the BOS bar.
- [x] v149 #303 CRT (Candle Range Theory) detector on HTF (benizazyfx 2127373810982875449 + BedaKakuru 2127419510432956857): 3-candle model on 4H/1H — C1 sets range, C2 sweeps C1 low/high and CLOSES back inside, C3 = expansion; valid only when C1/C2 sits on a key level (HTF FVG, PDH/PDL, Monday H/L). Marker on LWC (CRT High/Low lines) + `packet.crt {side, level, c2_close_inside, ltf_entry}`; LTF entry = turtle-soup at the swept extreme (memory: TBS). Refinements (DimidGarkavy 2127486752969687308, kingofcrt1 2127243601386279361): 4H CRT candles are the ones opening at NY 01:00/05:00/09:00 (key time ≈ 09:15 NY for the C3 trigger); variant 'CRT + inside bar' = C2 is an inside bar of C1 then the sweep comes on C3; 'Model 2' = sweep of CRL + TBS at a key level with target CRH (mirror). Output `crt.model: CLASSIC|INSIDE_BAR|MODEL2` and `crt.key_time` bool.
- [x] v149 #304 MMXM phase label (MMAacadmy 2127174432095383895, low priority): consolidation → engineered higher-lows → sweep of BSL at HTF level (prev month/week high) + MSS + FVG retest → target opposite SSL. Mostly derivable from weekly_amd + choch_grade + qml; add `structure_extras.mmxm_phase` (ACCUMULATION / MANIPULATION / DISTRIBUTION) only if it can be computed without new pivots.
- [x] v149 #305 Liquidation-candle proxy (Zeiierman "Liquidation Volume" is PROTECTED, concept only): bar volume ≥ 3×SMA20 AND OI drops ≥ 1 % within the same 5m/15m window (OKX OI already in lens-bot flowSnap) → mark LONG_LIQ / SHORT_LIQ; use as a "snap-back" context flag in the bot report (shadow, n≥20 before any gate).
- [x] v149 #306 Evidence tier for strategies (TraderMorin 2127449986321576093 map): tag each strategy in the picker/help as EVIDENCE (TSMOM, cross-sectional momentum, Donchian/Turtle, 52w-high, ORB, VWAP trend, S/R, short-term reversal) vs RETAIL (RSI OB/OS, MACD cross, SAR, Ichimoku, Elliott, OB-only, Martingale); no logic change, label + one-line note.
- [x] skip: StratsLabs options ranking (not applicable), mybookmojo fib cheat sheet (already in Lens fib), AtlasOnChainx liquidity video (covered by sweep/EQH/EQL logic).
- [x] v149 #307 STANDING PROCESS (owner request 2026-11-30): every educational link/chart the owner sends is processed in two steps — (1) engine-worthy ideas → numbered TODO item, (2) the distilled rule → one line in the shared SKILL "Field playbook" section (src/index.template.html SKILL_TXT → exported to bot/skill.txt + lens-bot/skill.txt by build.py), referencing the packet field it maps to. Keep lines ≤ 2 sentences, no copied text, cite the source handle in the TODO only.
- [x] v149 #308 CHOP box filter (kanara_26 "testere" idea): when the ATR-trail/Supertrend line is flat for ≥ N bars (slope < 0.05 ATR over 12 bars) draw ONE box from candle BODIES of that stretch (wicks ignored); inside the box every strategy/Lens signal becomes WAIT; it re-arms only on a CLOSE above the box top or below the box bottom. LWC overlay (last box only) + `packet.regime.chop_box {top,bottom,bars}` + backtest factor 'chopbox'.
- [x] v149 #309 Execution-discipline guard (jtrader self-sabotage cycle): journal gets a 6-item pre-trade checklist (setup in model / confirmation / fixed risk / SL not moved / no revenge / not emotional) and an "execution score" (% rules followed) next to PnL; policy: after 2 consecutive losses size is capped at the base size and a 3rd loss locks new entries for the rest of the session (soft lock, dismissible with a note). Weekly report prints execution score vs expectancy.
- [x] v149 #310 Session-open guard (amoutrader): first 15 min after London 08:00 / NY 09:30 open flagged `session_open=true` in packet.macro_window; Lens/strat treat entries inside it as WAIT unless the setup was already armed before the open (order flush, not a wave).
- [x] v149 #311 Dynamic swing-anchored VWAP (Zeiierman concept; TV strategy wrapper gjFSGRCo is open): re-anchor VWAP at every confirmed swing pivot (ind2.piv), regime = last pivot type (low newer than high → bullish); draw the current segment colour-coded; optional EWMA half-life. LWC indicator `AVWAP` + `packet.avwap {anchor_t, value, regime}`; use as dynamic S/R in Lens.
- [x] skip: tdatadriven liquidity map (covered: sweep/EQH/EQL/PDH/PWH logic — playbook line only), benizazyfx candlestick basics (Academy m1), marketintelOG OB vs FVG (covered), piru4o pattern video (PAT), el4san11 Trend MAster Pro (PROTECTED).
- [x] v149 #312 Liquidity map in the packet (yigitalagozoglu + tdatadriven; NOT yet in Lens — only sweep events exist): detect pools = equal highs/lows (≥2 pivots within 0.15 ATR), untouched swing H/L, PDH/PDL, PWH/PWL, Monday H/L, session H/L; output `packet.liquidity {above:[{price,type,tf,touches}], below:[…], nearest_above, nearest_below}`; Lens TP rule: TP1 = nearest pool in trade direction; if there is no pool within 3R mark `no_liquidity_target` and downgrade the setup (yigit: "no equal highs/lows at the target → no trade"). Draw pools as dotted lines on LWC (indicator `LIQ`).
- [x] v149 #313 PO3 / single-candle AMD on the daily (Xaulord "one model"): relative to the daily open — accumulation = range around the open, manipulation = sweep of BSL/SSL on the other side of the open, CISD = close through the opening price of the last opposite-colour candle series, distribution = run to the opposite pool. `packet.po3 {open, phase, manipulation_side, cisd_level, target}` + playbook; shares code with weekly_amd (Monday) and daily_bias.
- [x] v149 #314 PAT liquidity-confirmed grade (shillcoin58): double top/bottom and H&S get `liq_confirmed=true` only when the 2nd top/bottom (or head) WICKS beyond the previous extreme (sweep) AND the neckline break is followed by a retest of the last opposite-colour candle (OB); +15 strength when confirmed, −20 when the 2nd top is lower without a sweep (plain pattern = not a reversal signal by itself).
- [x] v149 #315 OB validity grade (marketTrader92 four OB types): in smcZones mark each OB `grade`: VALID = preceded by a liquidity sweep AND followed by an FVG (imbalance) in the displacement; NO_SWEEP / NO_IMBALANCE = secondary; MITIGATION_TRAP = OB already traded through once and price returns (treat as breaker, opposite side). Packet `smc_zones.ob_*.grade`; Lens entry only on VALID.
- [x] v149 #316 IFVG (inverted FVG) as S/R (rennnd ERL→IRL→ERL): an FVG closed through becomes an inverse zone (support if it was bearish and price closed above); track in smcZones `ifvg_*`; ERL/IRL framing in packet (`range_state: ERL_TO_IRL | IRL_TO_ERL`) using the 4H swing extremes (ERL) and 1H FVG/OB (IRL).
- [x] skip: benizazyfx CRT+TBS, CRT_femme swing-highs video, TREND__FLOW CRT×SLP teaser → all inside #303.
- [x] v149 #317 CISD trigger (zaruww MSS vs CISD; also needed by #313 PO3): after a sweep, the first CLOSE through the opening price of the last opposite-colour candle series (not through a swing) = change in state of delivery → earlier, tighter entry than MSS/CHoCH; `structure_extras.cisd {level, bar, side}` + LWC marker; Lens: CISD + sweep = entry, CHoCH = confirmation; SL beyond the sweep wick.
- [x] v149 #318 Value-migration state from 3 sessions' value areas (hieutrades AMT): compute VAH/VAL/POC per session (last 3 days, reuse ind2 VP); OVERLAPPING (≥50 % overlap) = balance → fade edges to POC; MIGRATING_UP (each VA above the last, no overlap) → buy pullbacks to prior VAH; MIGRATING_DOWN mirror. `packet.value_migration {state, prior_vah, prior_val}` + Context chip; complements #302.
- [x] v149 #319 Master candle / 4-bar inside range (benizazyfx): a candle whose range contains the next 4 candles (1H+ only) → breakout box; trade the break of its H/L in the break direction, SL mid-range; LWC marker + `packet.master_candle`; related to #308 chop box (same box, different trigger).
- [x] v149 #320 Zone volume confirmation (WaveLabCrypto): every S/D zone, OB and FVG in smcZones gets `vol_ratio` = volume of the creating displacement / SMA20 volume; < 1.0 → tag `UNCONFIRMED` and Lens treats it as draw-only; ≥ 1.5 → `CONFIRMED`; show in zone tooltip.
- [x] v149 #321 Fib + OB + sweep confluence (marketintelOG): in Lens setup builder, when a bullish BOS exists, check for an OB inside the 0.618–0.786 retracement of the BOS leg and a sweep (trendline/swing) into it → `setup.confluence.fib_ob_sweep=true` (+score); SL below 0.786 / OB low, target the BOS high. Mirror for shorts.
- [x] skip: tdatadriven MACD basics (playbook line only), kanara_26 Sniper Pro feature list (premium; its items are already #308/#302/…), strykertrades TradeZoro ad, yoshiretails CRT video (#303), mybookmojo demand-zone cheat sheet (covered by OB/S-D logic).
- [x] skip: taking_prophets behaviour matrix (playbook line; discipline already #309), TASI_SHARK VP infographic (#302/#318), Mr1CT XAU chart (no rule), toriotrades NQ order-flow commentary (desk-specific), TraderMorin BTC video, BigBoyOrderflow teaser, Theothercandle BIST chart.
- [x] v149 #322 BPR — balanced price range (theflipperspace guide): a bullish FVG and a bearish FVG that overlap within a few bars (two opposing displacements) → the overlap is a BPR, a stronger S/R than either gap; detect in smcZones (`bpr_above/bpr_below {high,low,age}`), draw as hatched box, Lens treats a retest of the BPR edge as an A-grade entry with SL beyond the far side of the overlap.
- [x] skip: OPHBILAL CRT daily-bias guide (same 6 cases as #297: sweep+close-inside, close-through, inside/outside = AVOID — already implemented), tdatadriven Model 1 (= Lens sweep_choch_fvg; playbook line), marketintelOG channel breakout (covered), TheHunterSetup London model chart, The_ICT_mentor + nakatani videos, TREND__FLOW CRT×SLP motivational.
- [x] v148a SKILL: merged the external "TradeDesk" skill (Kimi-authored, owner-supplied) as a reviewed `<tradedesk>` section — hard rules (heat ≤4R, session stop −2R/3 losses, stop only toward profit, net-of-cost targets), regime size multipliers, setup families + disqualifiers, stop/size/expectancy arithmetic, trade-card template, management, pre-mortem, journal + weekly 3-output review, system validation, crypto module. Bot signal_protocol thresholds untouched (TP1 1.5R stays for the bot; RR≥2 gate applies to discretionary cards).
- [x] v148a Academy: module m9 (8 lessons, 16 quizzes) + tiered 48-book LEARN_BOOKS/LEARN_BOOK_TIERS from the owner's reading list; tutor LEARN_SKILL reading-path rule; SKILL methodology +8 lines; learnexam certificate text 10 modules; help fa/en.
- [x] v149 #323 FVG third-candle grade (AtlasOnChainx 2127457450894745732; extends #320): after a bullish FVG forms, classify bar 3: CONSOLIDATION (small body inside bar-2 range) → expect a retest of the gap first; REJECTION (close back into/through the gap) → likely failure → candidate IFVG (#316); STRONG (body ≥ 60 % of range in gap direction, close near high) → breakaway gap, do not wait for a retest. `smc_zones.fvg_*.third_candle` + strength ±; Lens: only CONSOLIDATION-grade FVGs are "retest entries", STRONG ones are "momentum, enter on LTF pullback".
- [x] v149 #324 Hourly session-range sweep stats (iamdisplacement 2127389830321508704, Edgeful data on NQ: after a sweep of the 08:00–09:00 NY range, 80 % reach the midpoint, 63 % the opposite side): implement `session_range {start,end,high,low,mid,swept_side}` for configurable windows (08–09 NY, 09:30–10:00 ORB, London 08–09) and let Time Machine measure midpoint/opposite-side hit-rates per symbol (level_hits already exists) — publish the empirical numbers, never the borrowed ones.
- [x] v149 #325 Expected-move levels (yaseeen76 pivots: P × V/100 / √252 with VXN; crypto version with Deribit DVOL or realized vol): daily open ± 1σ and ± 0.5σ as dotted levels + `packet.expected_move {sigma_day, up1, dn1, used_pct}`; Lens: a TP beyond +1σ on the day is low-probability unless an event is scheduled; a stop inside ±0.25σ is noise (Sinclair rule, m9l5).
- [x] v149 #326 (optional) TDFI — Trend Direction Force Index (causecelebre, open source on TV): smoothed normalised force of price change as a trend filter with ±0.05 thresholds; cheap to add to ind4 as a sub-pane; evaluate as a backtest factor before exposing in Lens.
- [x] skip: AtlasOnChainx 5m scalp drill (replay exercise → could be an Academy app-task later), BedaKakuru/marketintelOG W-pattern (#314/PAT), MindMathMoney VCP (m9l7), mybookmojo EMA ride, TA_Equity_India image-only, RealJGBanks hype, anandfx job-vs-trading video, tdatadriven/Mrvicck/IamMavion/AtlasOnChainx S&D videos, TASI_SHARK VP (covered), YgtKyn TDFI (#326), 8trades_ invalidation (TradeDesk rule 7), theflipperspace IPDA→ODF top-down (playbook), imaginarytrades weekly/daily cycle (too vague).
- [x] v149 #303 ext (kingofcrt1 2127337934403858936, "kiss of death"): CRT sequence ends when, after the sweep + manipulation candle, price returns and *touches the manipulation candle's open/close level from the other side* (KOD) → that is the last pullback before distribution; expose `crt.kod_level` + `kod_touched` and let the distribution target be the opposite CRH.
- [x] v149 #327 Setup confluence stack (nakatani12jj 2127291008732049455 + Kelvintalent_ framework): one scored object `setup_stack` = HTF draw-on-liquidity (direction) + dealing-range position (discount/premium, #312/#316) + MTF zone (15M DM/OB) + LTF trigger (30M CRT or IFVG) ; count layers 0–4 and print missing layers; Lens verdict A requires ≥3 aligned layers. Replaces ad-hoc narrative; RR claims such as 1:10 are ignored unless the sample is in Time Machine.
- [x] v149 #328 EMA-cross volume gate (tdatadriven 2127265702981558705): for any 20/50 EMA crossover flag, attach `cross_vol_ratio` (= volume of crossing bar / 20-bar avg) and require >1.2 with price holding above/below both EMAs for 3 bars; otherwise label "line cross, no participation" (ties to #320 volume-confirms-zones).
- [x] skip: mariosatomi SLP/CRT video, I_Am_The_ICT homework video, Mr1CT XAU chart, Fun_Trades1 video, Team2Trading IWM post-hoc, marketintelOG ICT bearish (sweep→MSS→FVG = Model 1, covered), WaveLabCrypto breakout-retest & stop-hunt (covered).
- [x] v149 #329 Secondary-delta reversal trigger (Oncha1nd 2127452862078976283; extends order_flow CVD #302-family): inside a VWAP/σ-band regime, detect a "secondary auction" = a second push to the band extreme whose delta (CVD slope) is weaker than the first; trigger = sweep of that secondary high/low then reclaim; invalidation beyond the sweep extreme, fixed 2R target; expose `order_flow.secondary_delta {dir, delta1, delta2, swept, reclaimed}` and let Time Machine score it (fits #306 evidence tiers).
- [x] v149 #330 Screener preset "volume breakout, not extended" (__BenWade__ 2127461384015224892): price>EMA20>EMA50, RSI 50–70, MACD>signal, RVOL>1.5 and 10d avg vol>30d avg vol, ADX 15–30, 3-day change <10 %, day change 0–6 %, close above upper Bollinger — add as a saved preset in the screener (all inputs exist in features.js) with the "not a buy signal, check resistance" caveat in its tooltip.
- [x] v149 #331 Liquidity ladder per TF (imaginarytrades 2127223021333270763 MMSM): a `liq_ladder` list stating for each TF (4H/1H/15m) whether price is travelling ERL→ERL, ERL→IRL or IRL→ERL (extends #316); SMT divergence check with a correlated pair (BTC/ETH, NQ/ES) at quarter boundaries (90m Q1–Q2) as an optional confirmation flag `smt_div`.
- [x] skip: tdatadriven double top/bottom retest (covered #314), AneesTrades 4H CRT + 5m Model 1 (#303/Model 1), BedaKakuru FVG vs BAG video, acceptblies CISD process post (TradeDesk journal rule), CRT_ALPHA1 IRL/ERL video, ICT2023Trader alignment screenshot (no text).
- [x] v149 #331 ext (Yasir_FX_ 2127446651388494222, two-stage SSMT): `smt_div` should be graded by stages — stage 1 = HTF SMT at the HTF swing (one asset sweeps, the correlated one does not), stage 2 = LTF SMT inside the entry window confirming the same direction; only stage 2 after stage 1 counts as "confirmed", a lone LTF SMT is noise.
- [x] v149 #310 ext (FrankOf369 2127410839762395504): session-open guard should know the 08:30 → 09:30 NY "manipulation then distribution" cycle: when the 08:30 news candle sweeps one side of the Asia/London range and 09:30 opens on the other side of VWAP, the 09:30 move is distribution — tag `session_open.cycle = 'manip_08:30→dist_09:30'` and bias with the 09:30 direction, not against it.
- [x] skip: WhizzTrades indicator ad, AtifHussainOG daily setup (= Model 1 sweep→OB retest), QRFX/Mr1CT trade recaps, Kenyaku EMA20×15m (no rules in text), KoroushAK exit masterclass video/article (TradeDesk exits), ChartMantra VCP (m9l7), jtrader quote-only, ICT_Analist CRT video.
- [x] v149 #332 Session-half profiling / 210-minute candles (ninetrades9 2127453746854764963, 8trades_ "210m 08:00 shift"): build a 210-minute (3.5 h) aggregation anchored at 00:00 NY so that each 7 h session splits into two halves; rule: mark the first-half high/low, wait for the second half to take one side, confirm with a body close back above the taking candle's 50 % (median body), target the opposite first-half extreme. Reuses #324 session_range plumbing; `session_half {h1_high,h1_low,taken_side,median_confirm}`; Time Machine stats per symbol before any claim.
- [x] v149 #313 ext (marko_vrecko 2127377119311458438, C1/C2/C3 model): daily PO3 can be run on three consecutive session candles — C1 (Asia) sets the range, C2 (London) sweeps one side and closes back inside, C3 (NY) is the traded candle on LTF towards the opposite side of C1; the same C1→C2→C3 pattern applies to 3 consecutive 4H/daily candles. Expose `po3.c123 {c1_range, c2_sweep_side, c3_bias}`.
- [x] skip: marketintelOG falling wedge (PAT), benizazyfx CRT graphic (#303), tdatadriven OB definition (#315), Mrvicck/marketTrader92/yoshiretails CRT & sweep videos, TA_Equity image-only, 8trades_ 0.5R recap (TradeDesk: banking partials when momentum stalls is already a rule).
- [x] v149 #312 ext (Liquidity_Thry 2127329105758573051, "smooth edges get jagged"): liquidity map should grade pool *shape* — SMOOTH edge = several equal highs/lows forming a flat line (strong magnet, expect a return and a jagged sweep spike through it), JAGGED = a single spike beyond that already took the smooth edge (reversal candidate). `liquidity_map.pools[].shape = smooth|jagged`, `touches`, `swept_by_spike`; Lens: smooth edges are targets, jagged extremes are where reversals are allowed.
- [x] v149 #312 ext-b (chartsurferr "18:00 unestablished LOD"): track whether the day's low/high (session from 18:00 NY open) was "established" (retested and held) or "unestablished" (single print); unestablished extremes are preferred draws.
- [x] skip: Seeker_Tradez/Ayolanee/prodi_mmxm/AndrewTradesNQ/FreshMMXM recaps (GXT sequence, HRLR condition, MMBM 09:30 manipulation, CISD+FVG entry — all within Model 1/MMXM/#317), AmanAgg GTT orders video, sirrillahfx indicator-name reply.
- [x] v149 #312 ext-c (TTrades_edu 2127425858965242045, "trade to the extreme you can't trust"): daily_bias / liquidity_map should output `trust_hod`, `trust_lod` (established = retested & held with displacement, or formed during a high-volume window → trusted; single-print / no retest → untrusted) and the rule "draw = the extreme you cannot trust"; when both are trusted → range day, when neither → no framing. Also allow a correlated-pair reversal (YM at its highs) to frame the primary (NQ back to daily open).
- [x] v149 daily_bias ext (marketintelOG 2127429987787534620, 1D close vs prior day H/L matrix): bias classes — wick above PDH & close inside → bearish; sweep below PDL & close above PDH → strongly bullish; sweep above PDH & close below PDL → strongly bearish; both sides swept → avoid; inside day → avoid. Already partially in daily_bias; add the two "strong" outside-bar classes + "both swept = avoid" explicitly.
- [x] skip: Theothercandle/borsa_pusulas BIST stock chatter, ShourTrades recap (ES sweep → NQ long = SMT, covered), Trend_Tao SPY levels, benizazyfx CRT + OB Model 1 (#303), StoicTA opinion article, repeats (WaveLabCrypto, tdatadriven double top, Oncha1nd secondary delta already #329).
- [x] v149 #303 ext-b (hariviks 2127389275515998236): CRT targets are staged — T1 = 50 % of the range candle (always), T2 = opposite CRT extreme; a CRT may legitimately fail after T1, so partials at 50 % are part of the model; `crt.t1_50pct`, `crt.t2_opposite`, `reached_t1`.
- [x] v149 #316 ext (fundedsociety_ 2127224973177577576): IFVG only qualifies when the inversion was preceded by a liquidity take — price takes a low (or high), then a *body* closes through the gap, then the inverted gap is the entry zone; IFVGs without a prior sweep are not graded. `ifvg.swept_before = bool` required for grade A.
- [x] v149 #309 ext (marketTrader92 2127314058957193511 "breakout or liquidity trap"): a four-step breakout confirmation flag — structure (BOS on closing basis) + sweep context (did the break occur after a sweep of the opposite side?) + volume (breakout bar ≥ 1.5× avg) + retest hold (first pullback holds the level on a close) → `breakout_confirm 0–4`; fewer than 3 = treat as potential trap.
- [x] skip: ICT_Lord breaker video, FXDannyG candlestick cheat-sheet (m1l2), CRT_ALPHA1 video, aleee_740/AxenCharts/_De_ReaLity/MoStylzz/Imbalce_Inefncy/nanaT3 recaps & promo, TempoICT, vihapa video.
- [x] v149 SHIPPED: lens2.js (packet.v149: 20 detectors), pretrade.js checklist, screener VB preset, Lens chips + CONTEXT_v149, skill 'v149 engine block' G–K + Stack output line, Academy module m10 (6 lessons), tests 195. Deferred honestly: SMT divergence (needs correlated-pair data in the packet → #333), OI-based liquidation confirmation (#305 uses volume/range proxy → #334), TDFI as a backtest factor (#335), session_range stats in Time Machine UI (currently inside packet.v149.session.range_stats → #336).
- [x] v150 #333 SMT two-stage divergence: feed a correlated pair (BTC/ETH, NQ/ES via TV) into lens2.ladder → smt_div stage1/stage2.
- [x] v150 #334 OI feed for liquidation_candle (OKX open-interest history) → `oi_change` instead of 'unavailable'.
- [x] v150 #335 TDFI as a Time Machine factor (filter on/off A/B) before any Lens weight.
- [x] v150 #336 Time Machine panel for session_range / session_half hit-rates per symbol (surface v149.session.range_stats with ≥20 days).
- [x] v150 SHIPPED: lens2 smt() + oiContext() + fetchContext() (pair klines + OKX OI via relay fallback), evidence149() in backtest() → Time Machine '🧱 v149 evidence' panel + TIME_MACHINE.v149_evidence in the Lens prompt, TDFI A/B buckets, session range stats, bot.js passes pair/OI context, skill L+M, Academy m11 (2 lessons), 195 tests.
- [x] v151 #337 evidence149 across symbols: aggregate by_concept over the watchlist (mscan) to separate real edges from single-symbol data-mining; publish only concepts positive on ≥3 symbols and both halves.
- [x] v151 #338 costs in evidence149 (apply fc_stfee/fc_stslip like backtest()) once the panel has been used for a week.
- [x] v151 SHIPPED: evidence149 costs + halves (#338), lens2.evidenceAcross + Time Machine button (#337), live-chart WS source chain OKX→Bybit→Binance (#242), skill N, help v151.
- [x] #339 (v156) after a week with the multi-symbol panel: list which concepts came out ROBUST on 1H/4H and feed that list to the bot as a per-concept confidence multiplier (ROBUST 1.0×, UNSTABLE 0.7×, NO_EDGE 0.5×).
- [x] v152 SHIPPED: relay.js websocket bridge (/ws?sym&tf → futures.ourbit.com/edge sub.kline) + chart source 'ourbit' for Ourbit-only symbols; deployed on VPS (ma-relay with --experimental-websocket).
- [x] v152b skill: 'Audit layer' section (8 rules) merged from the user's external multi-market analyst prompt — header+missing list, 3 counter-arguments, [observed]/[computed]/[judgment] labels, scenario tree with trap check, positioning extremes = risk, correlated exposure as one unit, instrument-specific revenge flag + no averaging down, TRADE/WAIT/NO TRADE + flip condition. Already covered, not duplicated: structure-first, indicators secondary, ATR stops, RR≥2, 1 % risk (ours 0.5 %), event risk, time stop, no chase.
- [x] v154 #340 UI: show [observed]/[computed]/[judgment] tags in the Lens decision panel (engine fields auto-tagged observed/computed; model text = judgment).
- [x] v153 SHIPPED: chart fullscreen drawer (⇄ symbol switch with recent/watchlist chips, 💬 AI chat moved into the drawer, ~1/3 width, collapsible ⟩, ✕).
- [x] v154 SHIPPED: epistemic tags O/C/J in the Lens decision panel + J on the AI verdict card (#340); signal ledger (ledger.js, ldCard, recording hooks) removed — redundant with the bot shadow ledger and analysis audit; data key fc_ledger left intact.
- [x] v155 SHIPPED: gemini-4 models + thinking level/max tokens settings (gemTune), AI-shadow records score>=50 with >=70 band + skip reason, screener Lens column on 1D.
- [x] #341 (v156) Act on the 5-year Monte Carlo (bt5y/REPORT_partA.md): (a) 1H Lens setups → timing only under a 1D bias, never standalone (1H avgR −0.21, 18 % of windows positive); (b) raise 1D weight for small/mid caps and gold (1D/small +0.09R, GOLD 1D +0.36R); (c) CRT partial at T1 is the one concept stable across TFs (T1 70 %, T2 45 %, invalid 27 %); (d) LTC and intraday metals as exclusions.
- [x] #342 (v156) (2026-12-01 X batch) CRT entry-method tagger: when a CRT sweep fires, tag the first LTF OB / breaker / FVG formed by the displacement and expose it as the entry zone in the Lens packet (crt.entryObj: type, zone, distance to level).
- [x] #343 (v156) HTF-candle composition read: for the last closed 1H/4H candle, summarize its LTF (5m/15m) build — sweep bar index, rejection size, close-through yes/no — so the AI reads the sequence, not the pattern name (ties to #324 pin-bar logic).
- [x] #344 (v156) IRL↔ERL draw-chain per TF (4H/1H/15m): compute whether price is between internal and external liquidity and in which direction the next draw is; alignment flag across the three TFs (playbook rule added).
- [x] #345 (v156) Rectangle-continuation detector: ≥3 touches of flat highs/lows inside a trend, close beyond + retest, measured target = range height; add as screener preset 'rect' (1D/4H) and Lens event.
- [x] #346 (v156) Session-performance split in the journal/bot stats: R by session (Asia/London/NY) over the trailing 4 weeks; auto-suggest dropping a session with n≥15 and avgR<−0.1.
- ext: 2026-12-01 batch — videos (5 ICT entry models, CRT strategy, daily bias in 30 s, ICT price-action workshop, AMD lecture, candlestick strength) have no retrievable text; EMA 20/50/100 ribbon & 8/21 cross already covered (#196-era MA rules); Arabic TA roadmap, Turkish S/R primer, sector→stock→fundamentals screen (equities) and live NQ/XAU/BTC trade recaps are not engine items.
- [x] #351 (v156) (2026-12-01 X batch 2) Three-swing Turtle Soup + CISD detector: range = 3 alternating swings, 3rd swing sweeps extreme, next candle body-closes back through the sweep candle → event TS_CISD with target = opposite range edge, invalidation beyond wick (4H/1H).
- [x] #352 (v156) Volume-climax bar box: single bar vol ≥3× SMA20 → box high/low for N bars; break-out close beyond box = entry trigger, stop at opposite extreme, T1 = range projected; chart marker + Lens field (volClimax).
- [x] #353 (v156) Bollinger setting by horizon: BB default per TF (1m–15m 10/1.5, 1H–4H 20/2, 1D 50/2.5, 1W 200/2.5) in indicator defaults + indhelp note; screener bbW preset should use the matching TF setting.
- [x] #354 (v156) SSMT/SMT context tag: when an SMT divergence fires, attach position vs the session true open (above/below) and a coarse AMD stage (A/M/D by time-of-day + range) so the AI can label it reversal vs pullback (playbook rule added).
- ext: 2026-12-01 batch 2 — videos (MSS+FVG entry model ×2, CRT+TBS, gap types talk, EURUSD recap, promo) no text; ERL→IRL universal model & analysis<confirmation<execution went to the playbook only; TASI Volume Profile infographic (POC/VAH/VAL/HVN/LVN) already covered (v126 value-area rules); discipline quote and live-application chart not engine items.
- [x] #355 (v156) (2026-12-01 X batch 3) Divergence type classifier (regular / hidden / exaggerated) for RSI, MACD and CVD in lens packet (`div.type`, `div.side`), feeding the playbook rule; chart marker label with type.
- [x] #356 (v156) Setup grade A/B/C from the three-factor checklist (HTF sweep × session window × CISD) exposed as `setup.grade` in Lens + bot signal text; size multiplier A 1.0 / B 0.6 / C 0.4 (already the tradedesk convention).
- [~] #365 DROPPED (v159): Google-login bridge via Antigravity CLI — account region (IR) is ineligible; reverted to API keys. Not worth re-attempting unless the Google account region changes.
- [x] #364 (v158.1) (2026-12-01 X batch 4, mybookmojo) Rising/Falling Three Methods 5-bar continuation in screener candlePattern ('3-Methods▲/▼', strict: 5th close beyond first counter-candle open) + playbook rule.
- [x] #363 (v158.2) (2026-12-01 X batch 4, DeFiTracer) 'origin pullback vs post-break OB': tag in smc_zones which of the two candidate levels is still unfilled (last pullback swing before `last_bos` vs first OB after it) → `entry_level.preferred` in packet + chip; playbook rule already added. Size S; depends on smcZones (have).
- ext: 2026-12-01 batch 4 — CRT_femme IRL/ERL video → covered (#344 draw-chain + ERL→IRL→ERL rule); AneesTrades XAU 1H CRT (4H 01:00 expansion / 1H FVG key level + 00:00 CR-low purge / 1m model #1 AMD) → covered by CRT timing + entry-object rules (#342); 'master time frame' video (BedaKakuru) — no text, generic; Arabic 'indicator before or after the event' → playbook rule (anti-repaint '~' already in app).
- ext: 2026-12-01 batch 3 — FVG third-candle video (Liquidity_Thry) already covered by playbook rule (v150 era) incl. IFVG/breakaway; CRT 3-step (Arabic, SheirkoTrading) → playbook only; MMAacadmy 'CIC chapter 2' mentorship leak video — no text, not retrievable; NQ London 'A' setup recap → rule + #356.
- [x] #375 (v160) awesome-quant phase 1 (docs/awesome-quant-review.md rows C/D/E/H/J/K): quant.js psr/dsr/minTRL/breakevenCost/oosDecay/wilson/lift/nyCalendar; Backtest Studio validity card with per-symbol trial counter; patstats baseline lift + Wilson CI; DCA ladder card (src/dca.js); session.ny_market in packet; negative-control test.
- [ ] #376 awesome-quant phase 2a (small): exitkit-style exits in Backtest Studio (chandelier, breakeven-after-1R, partial ladder, signal-reversal), haircut Sharpe, funding collector on the relay (perp-funding-collector), Futures Clock JSON for Ourbit indices/oil/stocks, lesson-book recall when logging a similar journal trade, first-trade-of-day flag in rulesAudit.
- [ ] #377 awesome-quant phase 2b (medium): server-side alerts on the VPS (mkt-alerts pattern, Telegram), COT (CFTC Socrata) + Gold Barometer + FXMacroData macro packet via relay, falsification-ledger/hash-chain for bot decisions, wickworks as second SMC judge, PineTS evaluation, CVD/OFI from Ourbit WS.
