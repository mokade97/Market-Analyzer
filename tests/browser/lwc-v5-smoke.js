/* Browser smoke/regression test for the Lightweight Charts v5 migration.
   Run: cd tests && node browser/lwc-v5-smoke.js
   Requires Playwright Chromium to be installed (npx playwright install chromium). */
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => {
      const url = route.request().url();
      return url.startsWith('file:') || url.startsWith('data:') ? route.continue() : route.abort();
    });
    await page.goto(pathToFileURL(path.resolve(__dirname, '../../index.html')).href);
    await page.waitForTimeout(700);

    const result = await page.evaluate(async () => {
      localStorage.setItem('fc_lang', 'en');
      localStorage.removeItem('fc_lw_style');
      localStorage.removeItem('fc_lw_svp');
      localStorage.removeItem('fc_lw_indwatch');
      localStorage.removeItem('fc_tv_draw_LWC5SMOKE');
      const bars = Array.from({ length: 180 }, (_, i) => {
        const c = 100 + Math.sin(i / 6) * 3 + i * 0.03;
        const o = c + Math.sin(i) * 0.2;
        return { t: Date.UTC(2026, 8, 1, 0, i * 5), o, h: Math.max(o, c) + 0.45, l: Math.min(o, c) - 0.4, c, v: 100 + (i % 17) * 9 };
      });
      const minuteBars = bars.map((bar, i) => ({ ...bar, t: bars[0].t + i * 60000 }));

      const main = document.createElement('div');
      main.style.cssText = 'width:960px;height:520px;position:relative;margin:8px';
      document.body.appendChild(main);
      const chart = window.LWChart.mount({
        el: main,
        sym: 'LWC5SMOKE',
        exchange: 'BINANCE',
        tf: '5m',
        bars,
        periods: ['1m', '5m'],
        onPeriod: async tf => tf === '1m' ? minuteBars : bars,
      });
      if (!chart) throw new Error('LWChart.mount returned null');

      const indicatorMenuButton = [...main.querySelectorAll('.lw-b')].find(button => button.title === 'indicators');
      if (!indicatorMenuButton) throw new Error('indicator menu control is missing');
      indicatorMenuButton.click();
      const indicatorMenu = main.querySelector('.lw-pop');
      const watchRow = indicatorMenu?.querySelector('[data-lw-indicator-watchlist]');
      if (!watchRow || watchRow.previousElementSibling !== indicatorMenu.firstElementChild) throw new Error('indicator watchlist is not the first row in the indicator menu');
      const starButtons = () => [...indicatorMenu.querySelectorAll('[data-indicator-watch]')];
      const indicatorIds = [...new Set(starButtons().map(button => button.dataset.indicatorWatch))];
      if (indicatorIds.length < 16) throw new Error('not enough indicators to exercise the 15-item watchlist cap');
      let overflowId = null;
      for (const id of indicatorIds) {
        const savedNow = JSON.parse(localStorage.getItem('fc_lw_indwatch') || '[]');
        if (savedNow.length === 15) { overflowId = id; break; }
        starButtons().find(button => button.dataset.indicatorWatch === id)?.click();
      }
      if (!overflowId) throw new Error('indicator watchlist did not reach its cap');
      starButtons().find(button => button.dataset.indicatorWatch === overflowId)?.click();
      const watched = JSON.parse(localStorage.getItem('fc_lw_indwatch') || '[]');
      if (watched.length !== 15 || watched.includes(overflowId)) throw new Error('indicator watchlist exceeded the 15-item cap');
      const firstWatched = watched[0];
      const activeBefore = chart.indOn.includes(firstWatched);
      [...watchRow.querySelectorAll('[data-lw-watch-activate]')].find(button => button.dataset.lwWatchActivate === firstWatched)?.click();
      if (chart.indOn.includes(firstWatched) === activeBefore) throw new Error('watchlist chip did not toggle its indicator');
      [...watchRow.querySelectorAll('[data-lw-watch-remove]')].find(button => button.dataset.lwWatchRemove === firstWatched)?.click();
      const afterRemove = JSON.parse(localStorage.getItem('fc_lw_indwatch') || '[]');
      if (afterRemove.length !== 14 || afterRemove.includes(firstWatched)) throw new Error('watchlist remove control failed');
      indicatorMenuButton.click(); // close the indicator popup before testing the chart controls

      const replayLine = {
        name: 'segment',
        points: [
          { timestamp: minuteBars[20].t, value: 101.25 },
          { timestamp: minuteBars[90].t, value: 102.75 },
        ],
        styles: { color: '#f59e0b', size: 2, dash: true },
        extendData: 'Replay trend',
        lock: false,
        hidden: false,
        replayMeta: { origin: 'replay', nested: { keep: true } },
      };
      const replayNote = {
        name: 'note',
        points: [{ timestamp: minuteBars[70].t, value: 101.8 }],
        styles: { color: '#60a5fa', size: 1 },
        extendData: 'Replay note',
        lock: true,
        hidden: true,
      };
      chart.draw.push(replayLine, replayNote);
      chart.saveDrawings();
      const originalReplayDrawings = JSON.stringify(chart.draw);
      await chart.setPeriod('1m');
      if (chart.tf !== '1m' || JSON.stringify(chart.draw) !== originalReplayDrawings) throw new Error('Replay drawings changed or disappeared on the 5m → 1m switch');
      await chart.setPeriod('5m');
      if (chart.tf !== '5m' || JSON.stringify(chart.draw) !== originalReplayDrawings) throw new Error('Replay drawings changed or disappeared on the 1m → 5m switch');
      const persistedReplayDrawings = JSON.parse(localStorage.getItem('fc_tv_draw_LWC5SMOKE') || '[]');
      if (persistedReplayDrawings.length !== 2 || persistedReplayDrawings[0].extendData !== 'Replay trend' || persistedReplayDrawings[1].extendData !== 'Replay note') throw new Error('Replay drawings were not persisted after timeframe changes');

      const quick = main.querySelector('[data-chart-type="svp"]');
      if (!quick) throw new Error('direct Session VP chart-type shortcut is missing');
      quick.click();
      if (chart.style !== 'svp' || localStorage.getItem('fc_lw_style') !== 'svp') throw new Error('quick chart-type selection did not persist');
      chart.setMarks([{ kind: 'mark', t: bars.at(-1).t, side: 'LONG', text: 'L', big: true }]);

      const typeMenuButton = [...main.querySelectorAll('.lw-b')].find(button => button.title.includes('chart types, including Session Volume Profile'));
      if (!typeMenuButton) throw new Error('chart-type menu control is missing');
      typeMenuButton.click();
      const typeMenu = main.querySelector('.lw-pop');
      const menuHasSessionVP = !!typeMenu && [...typeMenu.querySelectorAll('button')].some(button => button.textContent.includes('Session Volume Profile'));
      if (!menuHasSessionVP) throw new Error('Session Volume Profile is not present in chart-type menu');
      typeMenu.remove();

      main.querySelector('.lw-svp-settings').click();
      let modal = document.querySelector('[data-lw-svp-modal]');
      if (!modal) throw new Error('Session VP settings did not open');
      modal.querySelector('[data-k="session"]').value = 'usRth';
      modal.querySelector('[data-k="rows"]').value = '32';
      modal.querySelector('[data-k="va"]').value = '75';
      modal.querySelector('[data-act="save"]').click();
      const persisted = JSON.parse(localStorage.getItem('fc_lw_svp') || '{}');
      if (persisted.session !== 'usRth' || persisted.rows !== 32 || persisted.va !== 75) throw new Error('Session VP settings did not persist');

      const layout = chart.layoutState();
      if (layout.style !== 'svp' || layout.svpCfg.session !== 'usRth' || layout.svpCfg.rows !== 32) throw new Error('layout snapshot lost Session VP settings');
      chart.setStyle('line');
      chart.applyLayout(layout);
      if (chart.style !== 'svp' || chart.svpCfg.rows !== 32) throw new Error('layout restore lost Session VP selection/settings');

      chart.integrateBar({ periods: ['5m'], toggles: [] }); // Replay reuses this chart's toolbar and config.
      const replayQuick = main.querySelector('[data-chart-type="svp"]');
      if (!replayQuick || replayQuick.getAttribute('aria-pressed') !== 'true') throw new Error('Replay toolbar did not reflect shared Session VP selection');
      main.querySelector('.lw-svp-settings').click();
      modal = document.querySelector('[data-lw-svp-modal]');
      if (!modal || modal.querySelector('[data-k="rows"]').value !== '32' || modal.querySelector('[data-k="session"]').value !== 'usRth') throw new Error('Replay settings did not reuse shared Session VP config');
      modal.querySelector('[data-act="close"]').click();

      chart.setStyle('area');
      replayQuick.click();
      if (chart.style !== 'svp') throw new Error('Replay Session VP toggle did not activate');
      replayQuick.click();
      if (chart.style !== 'area') throw new Error('SVP toggle failed to restore previous chart style');
      chart.destroy();
      const restoredRoot = document.createElement('div');
      restoredRoot.style.cssText = 'width:960px;height:520px;position:relative;margin:8px';
      document.body.appendChild(restoredRoot);
      const restoredChart = window.LWChart.mount({ el: restoredRoot, sym: 'LWC5SMOKE', exchange: 'BINANCE', tf: '5m', bars, periods: ['1m', '5m'] });
      if (!restoredChart || restoredChart.draw.length !== 2 || restoredChart.draw[0].extendData !== 'Replay trend' || restoredChart.draw[1].extendData !== 'Replay note') throw new Error('persisted Replay drawings did not restore after remount');
      const restoredMenuButton = [...restoredRoot.querySelectorAll('.lw-b')].find(button => button.title === 'indicators');
      restoredMenuButton?.click();
      const restoredMenu = restoredRoot.querySelector('.lw-pop');
      if (!restoredMenu?.querySelector('[data-lw-indicator-watchlist]') || ![...restoredMenu.querySelectorAll('[data-indicator-watch]')].some(button => button.dataset.indicatorWatch === afterRemove[0] && button.getAttribute('aria-pressed') === 'true')) throw new Error('indicator watchlist did not persist across chart remount');
      restoredChart.closePop();
      restoredChart.destroy();
      restoredRoot.remove();

      const backtestRoot = document.createElement('div');
      backtestRoot.style.cssText = 'width:960px;height:420px;position:relative;margin:8px';
      document.body.appendChild(backtestRoot);
      const backtest = window.BTChart.mount({
        el: backtestRoot,
        bars,
        tf: '5m',
        trades: [{ i: 12, j: 22, t: bars[12].t, side: 'LONG', entry: bars[12].c, sl0: bars[12].c - 1, tp: bars[12].c + 2, exit: bars[22].c, rr: 1.4 }],
        sel: 0,
      });
      if (!backtest || !backtest.markers || typeof backtest.markers.setMarkers !== 'function') throw new Error('Backtest did not create the v5 marker plugin');
      backtest.setSel(0);
      backtest.setTrades([]);
      backtest.destroy();
      backtestRoot.remove();

      return { version: LightweightCharts.version(), mainChart: true, backtestChart: true, sessionVPInTypeMenu: menuHasSessionVP, sharedReplaySettings: true, layoutRoundTrip: true, indicatorWatchlist: true, replayDrawings: true };
    });
    assert.equal(result.version, '5.4.0');
    assert.equal(result.indicatorWatchlist, true);
    assert.equal(result.replayDrawings, true);
    assert.equal(pageErrors.length, 0, pageErrors.join('\n'));
    console.log('Lightweight Charts v5 browser smoke PASS', JSON.stringify(result));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
