'use strict';
/*
 * Pure helpers for the paper-bot research and execution audit.
 * These functions do not generate or alter a trading signal.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROMPT_VERSION = 'paper-judge-v1.2';
const SHADOW_VERSION = 'asia4h-qt-ssmt-shadow-v1';
const TFMS = { '15m': 15 * 60e3, '1H': 36e5, '4H': 144e5, '1D': 864e5 };
const mean = xs => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const sha256 = text => crypto.createHash('sha256').update(String(text == null ? '' : text), 'utf8').digest('hex');
const numberOrNull = x => {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  if (typeof x !== 'string' || !/^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:[eE][+-]?\d+)?$/.test(x.trim())) return null;
  const n = Number(x); return Number.isFinite(n) ? n : null;
};

function stripExperimentalFields(packet) {
  if (!packet || typeof packet !== 'object') return packet;
  const out = Object.assign({}, packet);
  if (packet.v149 && typeof packet.v149 === 'object') {
    out.v149 = Object.assign({}, packet.v149);
    // Remove all experimental and pair-derived fields from the deterministic judge input.
    ['asia4h_profile', 'qt', 'ssmt', 'smt', 'smt_context'].forEach(k => { delete out.v149[k]; });
    if (out.v149.liq_ladder && typeof out.v149.liq_ladder === 'object') {
      out.v149.liq_ladder = Object.assign({}, out.v149.liq_ladder);
      delete out.v149.liq_ladder.smt_div;
    }
  }
  return out;
}

function researchShadow(packet, candidateSide, pairSource, overrides) {
  overrides = overrides || {};
  const v = packet && packet.v149 || {};
  const q = overrides.qt || v.qt || null;
  const s = overrides.ssmt || v.ssmt || null;
  const ap = v.asia4h_profile || null;
  const latest = ap && (ap.latest || ap) || null;
  const c1 = latest && latest.c1 || null;
  const c2 = latest && latest.c2 || null;
  const validSide = !!(s && s.available && (s.side === 'BULLISH' || s.side === 'BEARISH'));
  const aligned = validSide && candidateSide
    ? ((s.side === 'BULLISH') === (candidateSide === 'LONG'))
    : null;
  const qcur = q && q.current || null;
  const qto = q && q.true_open || null;
  return {
    version: SHADOW_VERSION,
    mode: 'SHADOW_ONLY',
    affects_decision: false,
    pair_source: pairSource || null,
    pair_relation: overrides.pair_relation || 'unvalidated heuristic reference pair; correlation is not established',
    qt: q ? {
      available: !!q.available,
      cycle: q.cycle || null,
      quarter: qcur && qcur.quarter || null,
      cycle_number: qcur && qcur.cycle_number || null,
      start_et: qcur && qcur.start_et || null,
      end_et: qcur && qcur.end_et || null,
      start_t: qcur && qcur.start_t || null,
      end_t: qcur && qcur.end_t || null,
      complete: qcur ? !!qcur.complete : null,
      progress_pct: qcur && qcur.progress_pct != null ? qcur.progress_pct : null,
      time_anchors: qcur && qcur.time_anchors || [],
      true_open: qto ? { time_et: qto.time_et || null, price: numberOrNull(qto.price), exact: !!qto.exact, source: qto.source || null, price_vs_open: qto.price_vs_open || null } : null,
      resolution_ok: q.resolution_ok == null ? null : !!q.resolution_ok,
      note: q.note || null
    } : { available: false, cycle: null, quarter: null, note: 'QT data absent.' },
    ssmt: s ? {
      available: !!s.available,
      status: s.status || (s.available ? 'NO_DIVERGENCE' : 'UNAVAILABLE'),
      side: s.side || null,
      pair_symbol: s.pair_symbol || null,
      primary_symbol: s.primary_symbol || packet && packet.symbol || null,
      aligned_with_candidate: aligned,
      comparison_eligible: !!(s.available && s.cycle === 'day6h' && s.pair_symbol && s.primary_symbol),
      pair_correlation_validated: false,
      current_quarter: s.current && s.current.quarter || null,
      previous_quarter: s.previous && s.previous.quarter || null,
      current: s.current || null,
      previous: s.previous || null,
      coverage: s.coverage || null,
      event_time: s.event_time || null,
      note: s.note || null
    } : { available: false, status: 'UNAVAILABLE', side: null, aligned_with_candidate: null, comparison_eligible: false, pair_correlation_validated: false, note: 'SSMT data absent.' },
    asia4h: latest ? {
      available: !!(ap && ap.available),
      start_date: latest.start_date || latest.date || null,
      c1: c1 ? { high: c1.high, low: c1.low, range: c1.range, complete: !!c1.complete, bars: c1.bars, coverage_pct: c1.coverage_pct, data_quality: c1.data_quality } : null,
      c2: c2 ? { high: c2.high, low: c2.low, range: c2.range, complete: !!c2.complete, bars: c2.bars, coverage_pct: c2.coverage_pct, data_quality: c2.data_quality } : null,
      note: ap.note || '4H Asia ranges are descriptive OHLC context, not a volume profile or setup.'
    } : { available: false, note: 'Asia 4H data absent.' }
  };
}

function normalizeJudgeResponse(value, expectedSide) {
  const d = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const allowed = new Set(['LONG', 'SHORT', 'WAIT', 'SKIP']);
  const rawDecision = String(d.decision || '').toUpperCase();
  const proposedDecision = allowed.has(rawDecision) ? rawDecision : null;
  const confidence = numberOrNull(d.confidence);
  const prices = { entry: numberOrNull(d.entry), stop: numberOrNull(d.stop), target_1: numberOrNull(d.target_1), target_2: numberOrNull(d.target_2) };
  const errors = [];
  if (!proposedDecision) errors.push('decision must be LONG, SHORT, WAIT, or SKIP');
  if (confidence == null || confidence < 0 || confidence > 100) errors.push('confidence must be a number from 0 to 100');
  Object.keys(prices).forEach(k => { if (prices[k] == null || prices[k] <= 0) errors.push(k + ' must be a positive finite price'); });
  if (!Array.isArray(d.reasons) || d.reasons.length > 3) errors.push('reasons must be an array of at most 3 items');
  if (!Array.isArray(d.concerns) || d.concerns.length > 3) errors.push('concerns must be an array of at most 3 items');
  if (typeof d.invalidation !== 'string') errors.push('invalidation must be a string');
  const cleanList = x => Array.isArray(x) ? x.slice(0, 3).map(v => String(v).slice(0, 500)) : [];
  const schemaValid = errors.length === 0;
  return {
    decision: schemaValid ? proposedDecision : 'WAIT',
    proposed_decision: proposedDecision,
    confidence: schemaValid ? confidence : null,
    ...prices,
    reasons: cleanList(d.reasons),
    concerns: cleanList(d.concerns),
    invalidation: typeof d.invalidation === 'string' ? d.invalidation.slice(0, 500) : '',
    schema_valid: schemaValid,
    schema_errors: errors,
    expected_side: expectedSide || null
  };
}

function tradeMetrics(trades, options) {
  options = options || {};
  const stressSlipPct = Math.max(0, Number.isFinite(+options.stressSlipPct) ? +options.stressSlipPct : 0.05);
  const a = (Array.isArray(trades) ? trades : []).filter(x => x && numberOrNull(x.rr) != null);
  const n = a.length;
  if (!n) return { n: 0, win: 0, avg: null, total: 0, pf: null, maxDD: null, breakEvenHitPct: null, avgCostR: null, grossAvgR: null, stressSlipPct, stressAvgR: null, costModelTrades: 0, costModelCoveragePct: 0, markoutTrades: 0 };
  const ordered = a.slice().sort((x, y) => Date.parse(x.closedAt || x.openedAt || 0) - Date.parse(y.closedAt || y.openedAt || 0));
  const wins = a.filter(x => +x.rr > 0), losses = a.filter(x => +x.rr < 0);
  const total = a.reduce((s, x) => s + +x.rr, 0);
  const gain = wins.reduce((s, x) => s + +x.rr, 0);
  const loss = -losses.reduce((s, x) => s + +x.rr, 0);
  const avgWin = mean(wins.map(x => +x.rr));
  const avgLoss = mean(losses.map(x => -x.rr));
  const breakEvenHitPct = avgWin != null && avgLoss != null && avgWin + avgLoss > 0 ? +(100 * avgLoss / (avgWin + avgLoss)).toFixed(2) : null;
  const costRows = a.filter(x => x.cost_model && numberOrNull(x.costR) != null);
  const avgCostR = mean(costRows.map(x => +x.costR));
  const grossAvgR = mean(a.map(x => numberOrNull(x.gross) != null ? +x.gross : +x.rr));
  const stressCosts = a.map(x => {
    const risk = Math.abs((+x.entry || 0) - (+x.stop || 0));
    const extraR = risk > 0 && +x.entry > 0 ? (+x.entry * stressSlipPct / 100) / risk : 0;
    return +x.rr - extraR;
  });
  let equity = 0, peak = 0, maxDD = 0;
  ordered.forEach(x => { equity += +x.rr; peak = Math.max(peak, equity); maxDD = Math.max(maxDD, peak - equity); });
  const markoutTrades = a.filter(x => numberOrNull(x.post_fill_markout_r) != null).length;
  return {
    n,
    win: Math.round(100 * wins.length / n),
    avg: +(total / n).toFixed(3),
    total: +total.toFixed(3),
    pf: loss ? +(gain / loss).toFixed(2) : null,
    maxDD: +maxDD.toFixed(2),
    breakEvenHitPct,
    avgCostR: avgCostR == null ? null : +avgCostR.toFixed(3),
    grossAvgR: grossAvgR == null ? null : +grossAvgR.toFixed(3),
    stressSlipPct,
    stressAvgR: +mean(stressCosts).toFixed(3),
    costModelTrades: costRows.length,
    costModelCoveragePct: Math.round(100 * costRows.length / n),
    markoutTrades
  };
}

function shadowComparison(trades, options) {
  options = options || {};
  const maxBars = Math.max(1, +options.maxBars || 40);
  const timeframes = Array.isArray(options.timeframes) ? options.timeframes : ['1H', '4H'];
  const minOosN = Math.max(1, +options.minOosN || 50);
  const all = (Array.isArray(trades) ? trades : []).filter(x => x && x.status === 'CLOSED' && numberOrNull(x.rr) != null && x.research_shadow && x.research_shadow.version === SHADOW_VERSION);
  const ssmtFor = x => x.research_shadow.ssmt || {};
  const eligible = all.filter(x => {
    const s = ssmtFor(x);
    return s.available && s.comparison_eligible && s.current_quarter && s.pair_symbol && s.primary_symbol;
  });
  const aligned = eligible.filter(x => ssmtFor(x).aligned_with_candidate === true);
  const availableAny = all.filter(x => ssmtFor(x).available);
  const pairKeys = [...new Set(eligible.map(x => String(ssmtFor(x).primary_symbol) + ':' + String(ssmtFor(x).pair_symbol)))].sort();
  const validated = new Set((Array.isArray(options.validatedPairs) ? options.validatedPairs : []).map(x => String(x).toUpperCase()));
  const isPairValidated = x => {
    const s = ssmtFor(x), key = (String(s.primary_symbol) + ':' + String(s.pair_symbol)).toUpperCase();
    const rev = (String(s.pair_symbol) + ':' + String(s.primary_symbol)).toUpperCase();
    return validated.has(key) || validated.has(rev);
  };
  const times = eligible.map(x => Date.parse(x.openedAt || x.closedAt || '')).filter(Number.isFinite).sort((a, b) => a - b);
  const maxTfMs = Math.max(0, ...timeframes.map(tf => TFMS[tf] || 0));
  const embargoMs = maxBars * maxTfMs;
  let splitAt = null, oosStart = null, ins = [], oos = [];
  if (times.length >= 3) {
    splitAt = times[Math.min(times.length - 1, Math.floor(times.length * 0.7))];
    oosStart = splitAt + embargoMs;
    ins = eligible.filter(x => Date.parse(x.openedAt || x.closedAt || '') < splitAt);
    oos = eligible.filter(x => Date.parse(x.openedAt || x.closedAt || '') >= oosStart);
  }
  const isAligned = a => a.filter(x => ssmtFor(x).aligned_with_candidate === true);
  const metric = a => tradeMetrics(a, { stressSlipPct: options.stressSlipPct });
  const insBase = metric(ins), insFiltered = metric(isAligned(ins));
  const oosBase = metric(oos), oosFiltered = metric(isAligned(oos));
  const delta = oosBase.avg == null || oosFiltered.avg == null ? null : +(oosFiltered.avg - oosBase.avg).toFixed(3);
  const enough = oosBase.n >= minOosN && oosFiltered.n >= minOosN;
  const pairsValidated = eligible.length > 0 && eligible.every(isPairValidated);
  const preliminary = !enough ? 'INSUFFICIENT_OOS_SAMPLE' : delta > 0 ? 'POSITIVE_DESCRIPTIVE_DELTA' : 'NO_OOS_IMPROVEMENT';
  const status = !enough ? 'INSUFFICIENT_OOS_SAMPLE' : !pairsValidated ? 'PAIR_VALIDATION_REQUIRED' : delta > 0 ? 'REVIEW_ONLY' : 'NO_OOS_IMPROVEMENT';

  const groupedMetrics = (rows, keyFn) => {
    const groups = new Map();
    rows.forEach(x => { const key = keyFn(x) || 'UNAVAILABLE'; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(x); });
    return Object.fromEntries([...groups.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0]))).map(([k,a])=>[k,metric(a)]));
  };
  const qtRows = all.filter(x => x.research_shadow.qt && x.research_shadow.qt.available);
  const asiaRows = all.filter(x => x.research_shadow.asia4h && x.research_shadow.asia4h.available);
  const asiaCoverage = {
    trades_with_context: asiaRows.length,
    c1_complete: asiaRows.filter(x => x.research_shadow.asia4h.c1 && x.research_shadow.asia4h.c1.complete).length,
    c2_complete: asiaRows.filter(x => x.research_shadow.asia4h.c2 && x.research_shadow.asia4h.c2.complete).length,
    c1_quality: groupedMetrics(asiaRows.filter(x=>x.research_shadow.asia4h.c1),x=>x.research_shadow.asia4h.c1.data_quality||'UNKNOWN'),
    c2_quality: groupedMetrics(asiaRows.filter(x=>x.research_shadow.asia4h.c2),x=>x.research_shadow.asia4h.c2.data_quality||'UNKNOWN')
  };
  return {
    version: SHADOW_VERSION,
    mode: 'SHADOW_ONLY',
    automatic_activation: false,
    candidate_filter: 'exploratory daily-cycle SSMT: retain a candidate only when aligned SSMT is available and points in the candidate direction; this is not a live rule',
    sample_scope: 'closed paper positions already opened by the existing bot; this is conditional descriptive evidence, not a full replay of rule rejects, AI rejects, capacity rejects, or missed candidates',
    cost_basis: 'uses each closed position’s net rr after the stored configured fee, slippage and flat funding assumptions; these are not exchange-specific realized fills or historical funding rates',
    execution_measurement: { fee_slippage_funding: 'MODELED_ASSUMPTIONS', bid_ask_depth: 'UNAVAILABLE', post_fill_markout: 'UNMEASURED', market_impact: 'UNMEASURED', crowding: 'UNMEASURED_NOT_INFERRED_FROM_OHLCV' },
    split: splitAt == null ? null : { train_cutoff: new Date(splitAt).toISOString(), oos_start_after_embargo: new Date(oosStart).toISOString(), embargo_ms: embargoMs, rule: 'chronological 70/30 entry-time split within eligible SSMT records; embargo = max configured holding bars × longest configured timeframe' },
    counts: { closed_shadow: all.length, ssmt_available_any_cycle: availableAny.length, ssmt_daily_cycle_eligible: eligible.length, aligned: aligned.length, unaligned_or_no_divergence: eligible.length - aligned.length, pair_keys: pairKeys, validated_pair_records: eligible.filter(isPairValidated).length },
    in_sample: { baseline_eligible: insBase, ssmt_aligned: insFiltered },
    out_of_sample: { baseline_eligible: oosBase, ssmt_aligned: oosFiltered, delta_avg_r: delta, preliminary_status: preliminary },
    descriptive_only: {
      qt: { records_with_context: qtRows.length, by_quarter: groupedMetrics(qtRows,x=>x.research_shadow.qt.quarter||'UNAVAILABLE'), by_true_open_side: groupedMetrics(qtRows,x=>x.research_shadow.qt.true_open&&x.research_shadow.qt.true_open.price_vs_open||'UNAVAILABLE'), note: 'QT has no pre-registered directional trading rule here; buckets are descriptive, not a filter comparison.' },
      asia4h: { ...asiaCoverage, note: 'No precise reversal/expansion rule has been pre-registered; OHLC-range coverage is descriptive only, not a with/without edge estimate.' }
    },
    minimum_oos_trades_per_arm_for_review: minOosN,
    pair_validation: { status: pairsValidated ? 'CONFIGURED_FOR_ALL_ELIGIBLE_PAIRS' : 'UNVALIDATED', configured_pairs: [...validated], eligible_pairs: pairKeys },
    status,
    promotion_gate: ['complete candidate replay including rejected/blocked candidates', 'repeated time-ordered walk-forward with leakage controls', 'validated correlated-pair mapping for SSMT', 'net expectancy positive after realistic fees, slippage and instrument-specific funding', 'bid/ask/depth and post-fill markout/impact measurements', 'human review; no automatic activation'],
    note: status === 'REVIEW_ONLY'
      ? 'This descriptive OOS comparison cleared the configured sample and pair gates, but it is not proof or authorization. Require repeated walk-forward windows and measured execution quality before human review.'
      : status === 'PAIR_VALIDATION_REQUIRED'
        ? (preliminary === 'POSITIVE_DESCRIPTIVE_DELTA' ? 'The provisional OOS mean is higher, but the pair mapping is not validated; keep shadow-only.' : 'Pair mapping is not validated; keep shadow-only regardless of this preliminary comparison.')
        : status === 'NO_OOS_IMPROVEMENT'
          ? 'No OOS improvement in this descriptive split; keep the context shadow-only.'
          : 'Not enough time-ordered eligible OOS trades in both arms; keep the context shadow-only.'
  };
}

function appendBoundedJsonl(file, record, maxBytes) {
  maxBytes = Math.max(65536, +maxBytes || 8 * 1024 * 1024);
  const line = JSON.stringify(record) + '\n';
  const lineBytes = Buffer.byteLength(line);
  if (lineBytes > maxBytes) throw new RangeError('audit record exceeds maxBytes');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.statSync(file).size + lineBytes > maxBytes) {
    const old = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
    const keep = [];
    let bytes = 0;
    const keepLimit = Math.min(Math.floor(maxBytes * 0.75), maxBytes - lineBytes);
    for (let i = old.length - 1; i >= 0; i--) {
      const size = Buffer.byteLength(old[i]) + 1;
      if (bytes + size > keepLimit) break;
      keep.unshift(old[i]); bytes += size;
    }
    fs.writeFileSync(file, keep.length ? keep.join('\n') + '\n' : '', 'utf8');
  }
  fs.appendFileSync(file, line, 'utf8');
}

module.exports = {
  PROMPT_VERSION, SHADOW_VERSION, sha256, stripExperimentalFields, researchShadow,
  normalizeJudgeResponse, tradeMetrics, shadowComparison, appendBoundedJsonl
};
