#!/usr/bin/env node
/* Export the live LWChart registry + the same authored guide text used by the app and PDF. */
const path = require('path');
global.window = globalThis;
global.localStorage = { getItem: () => null, setItem: () => {} };
global.navigator = {};
global.document = {
  createElement: () => ({ textContent: '' }),
  head: { appendChild: () => {} },
};
const root = path.resolve(__dirname, '..');
[
  'src/lwchart.js', 'src/ind2.js', 'src/lspro.js', 'src/obre.js', 'src/ind3.js', 'src/ind4.js', 'src/indhelp.js', 'src/indguide.js',
].forEach(file => require(path.join(root, file)));
const catalog = window.indGuide.all('fa');
if (catalog.length !== 105 || catalog.some(x => !x.what || !x.howToCheck || !x.example || !x.cautions.length)) {
  console.error(`Expected 105 complete indicator guides; got ${catalog.length}, incomplete: ${catalog.filter(x => !x.what || !x.howToCheck || !x.example || !x.cautions.length).map(x => x.id).join(',')}`);
  process.exit(1);
}
process.stdout.write(JSON.stringify({ version: window.LWChart.version, count: catalog.length, indicators: catalog }, null, 2));
