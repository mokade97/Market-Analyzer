#!/usr/bin/env node
/* Export the exact JavaScript calculation sources for the live 105-item chart registry. */
const path = require('path');
global.window = globalThis;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.navigator = {};
global.document = { createElement: () => ({ textContent: '' }), head: { appendChild: () => {} } };
const root = path.resolve(__dirname, '..');
[
  'src/lwchart.js', 'src/ind2.js', 'src/lspro.js', 'src/obre.js', 'src/ind3.js', 'src/ind4.js', 'src/indhelp.js', 'src/indguide.js',
].forEach(file => require(path.join(root, file)));
const guide = window.indGuide.all('fa');
if (guide.length !== 105) throw new Error(`Expected 105 formulas, got ${guide.length}`);
const indicators = guide.map(item => {
  const d = window.LWChart.IND[item.id];
  if (!d) throw new Error(`Missing indicator: ${item.id}`);
  // Volume is a native OHLCV chart series rather than a registry calc(). Preserve its
  // actual input-series formula explicitly instead of exporting a renderer wrapper.
  const nativeFormula = item.id === 'VOL'
    ? 'function calc(bars) { return { v: bars.map(bar => Number(bar.v) || 0) }; }'
    : null;
  const formulaJS = d.formulaSource || (typeof d.calc === 'function' ? d.calc.toString() : nativeFormula);
  if (typeof formulaJS !== 'string' || !formulaJS.trim()) throw new Error(`Missing calculation source: ${item.id}`);
  return {
    id: item.id, nameFa: item.name, label: item.label, group: item.group, pane: item.pane,
    params: d.params || {},
    calcKind: typeof d.calc === 'function' ? 'registered-function' : 'native-volume-series',
    formulaJS,
    notes: item.cautions,
  };
});
const result = { version: window.LWChart.version, count: indicators.length, generatedFrom: 'src/lwchart.js + registered indicator modules', indicators };
process.stdout.write(JSON.stringify(result, null, 2));
