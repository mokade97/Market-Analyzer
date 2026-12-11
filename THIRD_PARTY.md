# Third-party components

- **KLineCharts 9.8.12** — Apache-2.0 — https://github.com/klinecharts/KLineChart — bundled as `src/klinecharts.js` (candlestick engine for Backtest/Replay charts).
- **KLineChart Pro 0.1.1** — Apache-2.0 — https://github.com/klinecharts/pro — bundled as `src/klpro.js` + `src/klpro.css` (TradingView-style toolbar: periods, indicator modal, drawing tools, settings, screenshot, fullscreen). Persian locale strings added by this app in `src/tvchart.js`.
- **TradingView Lightweight Charts™ 5.4.0** — Apache-2.0 — https://github.com/tradingview/lightweight-charts — bundled as `src/lwc.js`; chart integrations use the v5 unified `addSeries` API and `createSeriesMarkers`. Full license text: `LICENSE-Lightweight-Charts-5.4.0.txt`. The library's default TradingView attribution logo/link remains enabled in charts.
- Drawing-UX concepts (hover state, handles, object tree, extend L/R, keyboard shortcuts) ported in-house from OpenCharts (MIT) — https://github.com/dylanpersonguy/OpenCharts
- **Vazir font 30.1.0** — OFL-1.1 — https://github.com/rastikerdar/vazir-font — `assets/Vazir-Regular.ttf` and `assets/Vazir-Bold.ttf` are used for Persian text in the indicator-guide PDF; license: `assets/Vazir-OFL.txt`.

## PineTS (assets/pinets.min.browser.js)
- https://github.com/LuxAlgo/PineTS — Pine Script® runtime for JavaScript, v0.13.1, © LuxAlgo. License: AGPL-3.0 (commercial licence available). Used unmodified, loaded only inside the sandboxed custom-indicator iframe. Pine Script® and TradingView® are trademarks of TradingView, Inc.; PineTS and this app are not affiliated with TradingView.
