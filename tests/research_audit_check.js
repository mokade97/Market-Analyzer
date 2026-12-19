'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const A = require('../bot/research_audit.js');

let pass = 0;
function ok(name, condition) { assert.ok(condition, name); pass++; console.log('✓', name); }

const packet = {
  schema: 'ai-agent-lens/v1', symbol: 'BTCUSDT',
  v149: {
    qt: { available: true, cycle: 'day6h', current: { quarter: 'Q2', complete: true, start_et: '00:00', end_et: '06:00' }, true_open: { price: 101, price_vs_open: 'ABOVE' } },
    asia4h_profile: { available: true, latest: { start_date: '2026-09-20', c1: { high: 110, low: 100, complete: true }, c2: { high: 115, low: 105, complete: false } } },
    ssmt: { available: true, side: 'BULLISH', cycle: 'day6h', primary_symbol: 'BTCUSDT', pair_symbol: 'ETHUSDT' },
    smt: { available: true }, smt_context: { read: 'REVERSAL_CANDIDATE' },
    liq_ladder: { ltf: { direction: 'UP' }, htf: { direction: 'UP' }, smt_div: { available: true } }
  }
};
const stripped = A.stripExperimentalFields(packet);
ok('judge packet omits experimental Asia/QT/SSMT and legacy pair-derived fields', !('qt' in stripped.v149) && !('asia4h_profile' in stripped.v149) && !('ssmt' in stripped.v149) && !('smt' in stripped.v149) && !('smt_context' in stripped.v149) && !('smt_div' in stripped.v149.liq_ladder));
ok('stripping is copy-on-write and preserves non-experimental packet fields', packet.v149.qt.available && packet.v149.liq_ladder.smt_div.available && stripped.symbol === packet.symbol && stripped.v149.liq_ladder.ltf.direction === 'UP');
const shadow=A.researchShadow(packet,'LONG','okx');
ok('shadow capture records experimental fields with an explicit non-decision flag and candidate alignment',shadow.mode==='SHADOW_ONLY'&&shadow.affects_decision===false&&shadow.ssmt.aligned_with_candidate===true&&shadow.qt.quarter==='Q2'&&shadow.asia4h.c1.high===110&&shadow.pair_source==='okx');

const validResponse = A.normalizeJudgeResponse({ decision: 'LONG', confidence: '76', entry: '100', stop: '95', target_1: 108, target_2: 115, reasons: ['A'], concerns: [], invalidation: 'close below 95' }, 'LONG');
ok('judge response normalizer accepts a complete, bounded JSON schema', validResponse.schema_valid && validResponse.decision === 'LONG' && validResponse.confidence === 76 && validResponse.entry === 100);
const invalidResponse = A.normalizeJudgeResponse({ decision: 'LONG', entry: null, stop: 95, target_1: 108, target_2: 115, reasons: [], concerns: [], invalidation: '' }, 'LONG');
ok('missing confidence and null prices fail closed to WAIT (null is not coerced to zero)', !invalidResponse.schema_valid && invalidResponse.decision === 'WAIT' && invalidResponse.confidence === null && invalidResponse.entry === null);

const m = A.tradeMetrics([
  { rr: 1, gross: 1.2, costR: 0.2, entry: 10000, stop: 9900, cost_model: {}, closedAt: '2026-01-02T00:00:00Z' },
  { rr: -1, gross: -0.8, costR: 0.2, entry: 10000, stop: 9900, cost_model: {}, closedAt: '2026-01-03T00:00:00Z' }
], { stressSlipPct: 0.05 });
ok('metrics report net/gross, cost coverage, break-even hit rate, and stress slip', m.n === 2 && m.avg === 0 && m.grossAvgR === 0.2 && m.avgCostR === 0.2 && m.breakEvenHitPct === 50 && m.stressAvgR === -0.05 && m.costModelCoveragePct === 100);

const trades = Array.from({ length: 100 }, (_, i) => ({
  status: 'CLOSED', openedAt: new Date(Date.UTC(2025, 0, 1 + i)).toISOString(), closedAt: new Date(Date.UTC(2025, 0, 1 + i, 1)).toISOString(),
  rr: i % 2 ? -0.5 : 1, gross: i % 2 ? -0.4 : 1.1, costR: 0.1, entry: 100, stop: 99, cost_model: {},
  research_shadow: { version: A.SHADOW_VERSION, qt: { available: true, quarter: ['Q1', 'Q2', 'Q3', 'Q4'][i % 4], true_open: { price_vs_open: i % 2 ? 'BELOW' : 'ABOVE' } }, asia4h: { available: true, c1: { complete: true, data_quality: 'OK' }, c2: { complete: true, data_quality: 'OK' } }, ssmt: { available: true, comparison_eligible: true, cycle: 'day6h', current_quarter: 'Q' + (i % 4 + 1), primary_symbol: 'BTCUSDT', pair_symbol: 'ETHUSDT', aligned_with_candidate: i % 2 === 0 } }
}));
const comparison = A.shadowComparison(trades, { maxBars: 1, timeframes: ['1H'], minOosN: 10, stressSlipPct: 0.05 });
ok('OOS comparison is chronological, embargoed, cost-net, and cannot auto-activate', comparison.automatic_activation === false && comparison.split && comparison.out_of_sample.baseline_eligible.n >= 10 && comparison.out_of_sample.ssmt_aligned.n >= 10 && comparison.out_of_sample.delta_avg_r != null && comparison.pair_validation.status === 'UNVALIDATED' && comparison.status === 'PAIR_VALIDATION_REQUIRED');
const validated = A.shadowComparison(trades, { maxBars: 1, timeframes: ['1H'], minOosN: 10, validatedPairs: ['BTCUSDT:ETHUSDT'] });
ok('even validated descriptive improvement is REVIEW_ONLY, never automatic activation', validated.status === 'REVIEW_ONLY' && validated.automatic_activation === false && /not proof|not authorization/i.test(validated.note));
ok('QT and Asia results remain descriptive without a preregistered rule', comparison.descriptive_only.qt.records_with_context === 100 && comparison.descriptive_only.asia4h.trades_with_context === 100 && /descriptive only/i.test(comparison.descriptive_only.asia4h.note));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'market-audit-'));
try {
  const f = path.join(tmp, 'audit.jsonl');
  A.appendBoundedJsonl(f, { id: 1, blob: 'a'.repeat(24000) }, 65536);
  A.appendBoundedJsonl(f, { id: 2, blob: 'b'.repeat(24000) }, 65536);
  A.appendBoundedJsonl(f, { id: 3, blob: 'c'.repeat(24000) }, 65536);
  const rows = fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
  ok('bounded JSONL retains recent complete records after rotation', rows.map(x => x.id).join(',') === '2,3' && fs.statSync(f).size <= 65536);
  let threw = false; try { A.appendBoundedJsonl(f, { blob: 'z'.repeat(70000) }, 65536); } catch (_) { threw = true; }
  ok('bounded JSONL rejects an oversized single audit record', threw);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`\nResearch audit checks: ${pass} passed`);
