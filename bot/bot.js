#!/usr/bin/env node
/* ============================================================================
   Lens Bot — 24/7 paper-trading & alert agent for «تحلیل‌گر بازار» (Market Analyzer)
   - Runs headless (GitHub Actions cron / VPS / Termux). No exchange keys. Never places real orders.
   - Uses the SAME engine as the app (engine.js is generated from src/lens.js): score, 4-quadrant regime,
     extension, SMC zones, classic patterns, structure (BOS/CHoCH, divergence, fib), sweep+CHoCH+FVG model,
     Time Machine backtest. Then applies the app's Risk-Check rules, and (optionally) asks a SEPARATE
     Gemini key to judge each candidate (LONG/SHORT/WAIT/SKIP + reasons in Persian).
   - Paper positions are managed on CLOSED candles only: SL −1R, T1 (half) then SL = +0.25R, T2 = +2.25R/+3R,
     timeout 40 bars = mark-to-market. Costs (fee+slippage+funding) are deducted.
   - Output: state.json (full) + public/bot.json (compact, read by the app's 🤖 Bot card).
   ============================================================================ */
const fs = require('fs'); const path = require('path');
const lens = require('./engine.js');
const researchAudit = require('./research_audit.js');
const ROOT = __dirname;
const JUDGE_AUDIT_FILE = path.join(ROOT, 'judge-audit.jsonl');
const CFG = Object.assign({
  symbols: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'BNBUSDT', 'DOGEUSDT', 'ADAUSDT', 'LINKUSDT', 'AVAXUSDT', 'XAUUSDT'],
  timeframes: ['4H', '1H'],
  minScore: 70, account: 1000, riskPct: 1, minRR: 2, noCounterHtf: true, maxOpen: 6, maxBars: 40,
  feePct: 0.1, slipPct: 0.03, fundPer8h: 0.01, // feePct/slipPct are modeled as aggregate round-trip % of entry notional; funding is % per 8h
  useGemini: true, geminiModel: 'gemini-3.6-flash', minConfidence: 60,
  shadowMinOosN: 50, shadowStressSlipPct: 0.05, shadowValidatedPairs: [], maxJudgeAuditBytes: 8 * 1024 * 1024,
  exchanges: ['okx', 'bitget', 'gate'], keepAlerts: 60, keepClosed: 400
}, readJSON(path.join(ROOT, 'config.json'), {}));
const STATE_FILE = path.join(ROOT, 'state.json');
try { lens.setThr && lens.setThr(CFG.minScore); } catch (e) { } // audit #14: threshold actually applied to the engine
const S = Object.assign({ version: 1, positions: [], closed: [], alerts: [], seen: {}, lastRun: null, runs: 0, errors: [] }, readJSON(STATE_FILE, {}));

function readJSON(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } }
const r6 = x => x == null ? null : +(+x).toFixed(6);
const TFMS = { '15m': 9e5, '1H': 36e5, '4H': 144e5, '1D': 864e5 };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

/* ---------------- data: same exchanges & fallbacks as the app ---------------- */
async function J(u) { const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(u, { signal: c.signal, headers: { 'User-Agent': 'lens-bot/1.0' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
const EX = {
  okx: async (s, tf, n) => { const d = await J(`https://www.okx.com/api/v5/market/candles?instId=${s.replace('USDT', '-USDT-SWAP')}&bar=${tf === '1D' ? '1Dutc' : tf}&limit=${n}`); return d.data.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })).reverse(); },
  bitget: async (s, tf, n) => { const d = await J(`https://api.bitget.com/api/v2/mix/market/candles?productType=USDT-FUTURES&symbol=${s}&granularity=${tf === '1D' ? '1Dutc' : tf}&limit=${n}`); return d.data.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })); },
  gate: async (s, tf, n) => { const m = { '1D': '1d', '4H': '4h', '1H': '1h', '15m': '15m' }; const d = await J(`https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=${s.replace('USDT', '_USDT')}&interval=${m[tf]}&limit=${n}`); return d.map(x => ({ t: x.t * 1000, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v })); }
};
let dataSrc = null;
async function klinesAny(sym, tf, n) { for (const e of CFG.exchanges) { try { const k = await EX[e](sym, tf, n); if (k && k.length > 50) { dataSrc = e; k._source = e; return k; } } catch (err) { } } return null; }
function pairSymbolFor(sym) { const base=String(sym||'').toUpperCase().replace(/USDT$/,'');if(['XAU','XAG','XPT'].includes(base))return null;return base==='BTC'?'ETHUSDT':'BTCUSDT'; }
function costModel(){return {fee_pct_round_trip:+CFG.feePct,slip_pct_round_trip:+CFG.slipPct,funding_pct_per_8h:+CFG.fundPer8h,basis:'entry notional; fee/slippage are aggregate round-trip assumptions; funding scales with holding time',fee_slippage_source:'configured constants; not observed fills',funding_source:'flat configured rate; not instrument-specific historical funding',market_impact:'UNMEASURED_NO_BID_ASK_OR_DEPTH_FEED',post_fill_markout:'UNMEASURED'};}

/* ---------------- rule check (mirror of the app's Risk Check) ---------------- */
function ruleCheck(p, side) {
  const fails = [], warns = [];
  const Q = p.regime_quadrant; if (Q && Q.quadrant === 'Q4') fails.push('رژیم Q4 (آشوب) — بیرون بمان');
  const hb = p.trend && p.trend.htf_bias; if (CFG.noCounterHtf && ((side === 'LONG' && hb === 'DOWN') || (side === 'SHORT' && hb === 'UP'))) fails.push('خلاف سوگیری تایم‌فریم بالاتر');
  const e = p.extension_atr_from_ema50; if (e != null) { if ((side === 'LONG' && e >= 4) || (side === 'SHORT' && e <= -4)) fails.push('کش‌شده از EMA50 (' + e + '×ATR)'); else if ((side === 'LONG' && e >= 2.5) || (side === 'SHORT' && e <= -2.5)) warns.push('نسبتاً کش‌شده (' + e + '×ATR)'); }
  const x = p.structure_extras || {}; if (x.last_event) { const ch = x.last_event.type; const bad = (side === 'LONG' && ch.endsWith('BEARISH')) || (side === 'SHORT' && ch.endsWith('BULLISH')); if (bad) (ch.startsWith('CHOCH') ? fails : warns).push(ch.replace('_', ' ') + ' خلاف جهت'); }
  const dv = (x.divergences || []).filter(d => d.type.startsWith('REGULAR') && d.type.endsWith(side === 'LONG' ? 'BEARISH' : 'BULLISH')); if (dv.length) warns.push('واگرایی منظم خلاف جهت (' + dv.map(d => d.indicator).join('/') + ')');
  const cp = (p.chart_patterns && p.chart_patterns.patterns) || []; cp.forEach(pt => { const opp = pt.bias === (side === 'LONG' ? 'BEARISH' : 'BULLISH'); if (opp) (pt.status !== 'FORMING' ? fails : warns).push('الگوی ' + pt.name.replace(/_/g, ' ') + ' خلاف جهت'); });
  const z = p.smc_zones; if (z) { const opp = side === 'LONG' ? z.nearest_resistance : z.nearest_support; if (opp && Math.abs(opp.distance_atr) < 1) warns.push('ناحیه‌ی ' + opp.type + ' فقط ' + Math.abs(opp.distance_atr) + '×ATR جلوتر'); }
  const R = Math.abs(p.trade.entry - p.trade.stop), rr = R ? Math.abs(p.trade.target_2 - p.trade.entry) / R : 0; if (rr < CFG.minRR) fails.push('R:R در T2 = ' + rr.toFixed(2) + ' < ' + CFG.minRR);
  return { fails, warns, rr: +rr.toFixed(2), sizeMult: Q ? Q.size_multiplier : 1 };
}

/* ---------------- separate AI judge (Gemini, own key) ---------------- */
async function judge(p, side, rc, bt) {
  const key = process.env.GEMINI_API_KEY;
  const judgePacket = researchAudit.stripExperimentalFields(p);
  const requestedAtMs = Date.now();
  const proposal = { side, entry: p.trade.entry, stop: p.trade.stop, target_1: p.trade.target_1, target_2: p.trade.target_2, score: side === 'LONG' ? p.scores.long : p.scores.short };
  const timeMachine = bt ? { all: bt.all, with_htf: bt.with_htf, against_htf: bt.against_htf, range: bt.from + '..' + bt.to } : null;
  const auditInputs = { proposal, rule_check: rc, time_machine: timeMachine, packet: judgePacket };
  const prompt = `PROMPT_VERSION: ${researchAudit.PROMPT_VERSION}
You are the independent risk judge of an automated PAPER-trading desk. You receive a Lens packet computed from closed exchange candles, the deterministic engine proposal, a rule-check result, and the Time Machine record for this symbol. Give a second opinion on the proposal. Use only supplied evidence; never invent levels, statistics, news, crowding, or quotes. This is not live execution. No bid/ask, order-book depth, fills, or post-fill midpoint feed is supplied: market impact, crowding, and adverse-selection markout are UNMEASURED. Fee, slippage, and funding figures are configured assumptions, not observed fills or historical funding. The experimental Asia-4H, QT, and sequential-SMT fields are intentionally excluded; they are shadow-only and must not affect this judgement. Return one JSON object only, text fields in Persian:
{"decision":"LONG|SHORT|WAIT|SKIP","confidence":0-100,"entry":number,"stop":number,"target_1":number,"target_2":number,"reasons":["max 3, concise"],"concerns":["max 3, concise"],"invalidation":"one line"}
PROPOSAL: ${JSON.stringify(proposal)}
RULE_CHECK: ${JSON.stringify(rc)}
TIME_MACHINE: ${JSON.stringify(timeMachine)}
PACKET: ${JSON.stringify(judgePacket)}`;
  const promptHash = researchAudit.sha256(prompt), inputHash = researchAudit.sha256(JSON.stringify(auditInputs));
  const model = CFG.useGemini && key ? CFG.geminiModel : null;
  const auditBase = { prompt_version: researchAudit.PROMPT_VERSION, prompt_sha256: promptHash, input_snapshot_sha256: inputHash, configured_model: model, temperature: 0.2, response_format: 'json_object', requested_at: new Date(requestedAtMs).toISOString(), prompt_sent: !!(CFG.useGemini && key) };
  if (!CFG.useGemini || !key) return { decision: side, confidence: null, reasons: ['بدون قاضی AI — مسیر موجودِ موتور قوانین'], concerns: rc.warns, judge: 'rules', audit: Object.assign({}, auditBase, { status: 'RULES_ONLY', completed_at: new Date().toISOString() }) };
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CFG.geminiModel}:generateContent`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }) });
      const j = await r.json(); if (!r.ok) { if (r.status === 429 || r.status === 503) { await new Promise(s => setTimeout(s, 4000 * (attempt + 1))); continue; } throw new Error(j.error && j.error.message || ('HTTP ' + r.status)); }
      const txt = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || []).map(x => x.text || '').join('');
      const m = txt.match(/\{[\s\S]*\}/); const parsed = JSON.parse(m ? m[0] : txt); const d = researchAudit.normalizeJudgeResponse(parsed, side);
      d.judge = CFG.geminiModel; d.audit = Object.assign({}, auditBase, { status: d.schema_valid ? 'OK' : 'INVALID_SCHEMA_WAIT', schema_valid: d.schema_valid, schema_errors: d.schema_errors, response_model_version: j.modelVersion || j.model_version || null, usage_metadata: j.usageMetadata || null, completed_at: new Date().toISOString(), duration_ms: Date.now() - requestedAtMs }); d._auditPrompt = prompt; d._rawResponse = txt; return d;
    } catch (e) { if (attempt === 2) return fallback(e.message || e); }
  }
  return fallback('rate limit 429/503');
  function fallback(why) { return { decision: side, confidence: null, reasons: ['قاضی AI در دسترس نبود؛ رفتار قبلیِ fallback به موتور قوانین حفظ شد.'], concerns: [String(why).slice(0, 400)], judge: CFG.geminiModel + '(rules-fallback)', audit: Object.assign({}, auditBase, { status: 'API_ERROR_RULES_FALLBACK', error: String(why).slice(0, 400), completed_at: new Date().toISOString(), duration_ms: Date.now() - requestedAtMs }), _auditPrompt: prompt, _rawResponse: null }; }
}

/* ---------------- paper position management ---------------- */
function manage(pos, k) {
  const closedBars = k.slice(0, -1).filter(b => b.t > pos.lastBarT); if (!closedBars.length) return null;
  const R = Math.abs(pos.entry - pos.stop); const LG = pos.side === 'LONG'; let out = null, rr = 0;
  for (const b of closedBars) {
    pos.bars++; pos.lastBarT = b.t;
    const hs = LG ? b.l <= pos.stop : b.h >= pos.stop, h1 = LG ? b.h >= pos.t1 : b.l <= pos.t1, h2 = LG ? b.h >= pos.t2 : b.l <= pos.t2;
    if (hs) { const fill = LG ? Math.min(pos.stop, b.o) : Math.max(pos.stop, b.o); const m = (LG ? fill - pos.entry : pos.entry - fill) / R; out = pos.t1hit ? 'T1_THEN_SL' : 'SL'; rr = pos.t1hit ? 0.75 + 0.5 * m : m; break; } // audit #5: gap through the stop fills at the open
    if (h2) { out = 'T2'; rr = (pos.t1hit || h1) ? 2.25 : 3; break; }
    if (h1 && !pos.t1hit) pos.t1hit = true;
    if (pos.bars >= CFG.maxBars) { const m = (LG ? b.c - pos.entry : pos.entry - b.c) / R; rr = pos.t1hit ? 0.75 + m / 2 : m; out = 'TIMEOUT'; break; }
    pos.mtm = +(((LG ? b.c - pos.entry : pos.entry - b.c) / R)).toFixed(2);
  }
  if (!out) return null;
  const hoursHeld=pos.bars*(TFMS[pos.tf]||144e5)/36e5,cm=Object.assign(costModel(),pos.cost_model||{});const costPct=(+cm.fee_pct_round_trip||0)+(+cm.slip_pct_round_trip||0)+(+cm.funding_pct_per_8h||0)*hoursHeld/8;const costR=R>0?pos.entry*(costPct/100)/R:0;
  return { out, rr: +(rr - costR).toFixed(2), gross: +rr.toFixed(2), costR: +costR.toFixed(3), hoursHeld: +hoursHeld.toFixed(2), costPct: +costPct.toFixed(4) };
}
function stats(arr) { const m=researchAudit.tradeMetrics(arr,{stressSlipPct:CFG.shadowStressSlipPct});if(!m.n)return null;return {n:m.n,win:m.win,avgNetR:m.avg,avg:m.avg,total:m.total,pf:m.pf,maxDD:m.maxDD,breakEvenHitPct:m.breakEvenHitPct,avgCostR:m.avgCostR,grossAvgR:m.grossAvgR,stressSlipPct:m.stressSlipPct,stressAvgR:m.stressAvgR,costModelTrades:m.costModelTrades,costModelCoveragePct:m.costModelCoveragePct,markoutTrades:m.markoutTrades}; }
function by(arr, f) { const m = {}; arr.forEach(x => { const k = f(x) || '—'; (m[k] = m[k] || []).push(x); }); const o = {}; Object.entries(m).forEach(([k, a]) => o[k] = stats(a)); return o; }

/* ---------------- main ---------------- */
(async () => {
  const started = Date.now(); S.runs++; S.errors = []; const newAlerts = [];
  for (const sym of CFG.symbols) for (const tf of CFG.timeframes) {
    try {
      const k = await klinesAny(sym, tf, 320); if (!k) { S.errors.push(sym + ' ' + tf + ': no data'); continue; }
      const signalSource=k._source||null;dataSrc=signalSource||dataSrc;
      const htf = lens.HTF[tf]; const hk = htf !== tf ? await klinesAny(sym, htf, 120) : null;
      // 1) manage open paper positions of this sym/tf
      for (const pos of S.positions.filter(x => x.sym === sym && x.tf === tf)) {
        const res = manage(pos, k); if (res) { Object.assign(pos, res, { status: 'CLOSED', closedAt: new Date().toISOString() }); S.cumR = +((S.cumR || 0) + res.rr).toFixed(4); S.cumUSD = +((S.cumUSD || 0) + res.rr * (pos.riskUSD || 0)).toFixed(2); S.closed.unshift(pos); S.positions = S.positions.filter(x => x !== pos); log('CLOSE', sym, tf, pos.side, res.out, res.rr + 'R'); }
      }
      // 2) analyse last CLOSED candle with the full engine
      /* Keep pair data outside the deterministic packet. Experimental SSMT is computed separately below. */
      const p = lens.packet(sym, tf, k, hk, hk ? htf : 'N/A'); if (!p) continue;
      let sweep = null; try { sweep = lens.sweepSignals(k.slice(0, k.length - 1), lens.series(k, null).atr).live; } catch (e) { }
      p.sweep_choch_fvg_live = sweep;
      const side = p.event === 'LONG_SETUP' ? 'LONG' : p.event === 'SHORT_SETUP' ? 'SHORT' : (sweep && sweep.status === 'ENTRY_TRIGGERED' && sweep.bars_ago === 0 ? sweep.side : null); // audit #2: only the entry bar, not the 3 bars after
      if (!side) continue;
      const score = side === 'LONG' ? p.scores.long : p.scores.short; const barKey = `${sym}|${tf}|${side}|${p.time}`;
      if (S.seen[barKey]) continue; S.seen[barKey] = Date.now();
      if (p.event === 'CANDLE' && score < CFG.minScore - 15) continue; // sweep model alone needs at least a decent score
      /* Compute SSMT separately, after signal generation: pair data cannot alter the packet, rules, or judge. */
      const pairSymbol = pairSymbolFor(sym); let pairK = null;
      let shadowSmt = { available:false,status:'UNAVAILABLE',cycle:'day6h',primary_symbol:sym,pair_symbol:pairSymbol||null,note:tf==='1H'?'Reference-pair candles unavailable.':'SSMT collection is limited to 1H; 4H resolution is too coarse for this cycle.' };
      if (tf === '1H' && pairSymbol && pairSymbol !== sym) {
        pairK = await klinesAny(pairSymbol, tf, Math.min(320, k.length)); if (pairK) pairK.sym = pairSymbol;
        if (pairK && globalThis.lens2 && typeof globalThis.lens2.sequentialSmt === 'function') {
          try { shadowSmt = globalThis.lens2.sequentialSmt(k, k.length - 2, pairK, TFMS[tf] || 36e5, 'day6h', sym); } catch (e) { shadowSmt = { available:false,status:'UNAVAILABLE',cycle:'day6h',primary_symbol:sym,pair_symbol:pairSymbol,note:String(e.message||e) }; }
        }
      }
      dataSrc=signalSource||dataSrc;
      const researchShadow=researchAudit.researchShadow(p,side,pairK&&pairK._source,{ssmt:shadowSmt,pair_relation:pairSymbol?'heuristic reference pair only; correlation is not validated by this bot':'no pair configured for this asset'});
      if (p.trade && p.trade.side !== side) { const R0 = 1.5 * (p.volatility && p.volatility.atr || Math.abs(p.trade.entry - p.trade.stop) / 1.5); const sg = side === 'LONG' ? 1 : -1, e0 = p.trade.entry; p.trade = Object.assign({}, p.trade, { side, stop: r6(e0 - sg * R0), target_1: r6(e0 + sg * 1.5 * R0), target_2: r6(e0 + sg * 3 * R0) }); } /* audit #1 */
      const rc = ruleCheck(p, side); let bt = null; try { bt = lens.backtest(k, hk, { tf }); } catch (e) { }
      const alert = { ts: new Date().toISOString(), barTime: p.time, sym, tf, side, score, quad: p.regime_quadrant && p.regime_quadrant.quadrant, regime: p.regime, htf: p.trend.htf_bias, event: p.event, sweep: sweep && sweep.status, entry: p.trade.entry, stop: p.trade.stop, t1: p.trade.target_1, t2: p.trade.target_2, rr: rc.rr, fails: rc.fails, warns: rc.warns, tm: bt && bt.all ? { n: bt.all.n, win: bt.all.win_rate, avg: bt.all.avg_r, pf: bt.all.profit_factor } : null, src: k._source || null, data_sources: {signal:k._source||null,htf:hk&&hk._source||null,pair:pairK&&pairK._source||null}, cost_model:costModel(), research_shadow:researchShadow };
      if (rc.fails.length) { alert.status = 'REJECTED_RULES'; alert.reasons = rc.fails; S.alerts.unshift(alert); log('REJECT', sym, tf, side, rc.fails.join('; ')); continue; }
      // 3) independent AI judge; the new QT/SSMT/Asia fields were stripped inside judge(), so they cannot affect this decision.
      const d = await judge(p, side, rc, bt); const auditPrompt=d._auditPrompt||null,rawResponse=d._rawResponse||null;delete d._auditPrompt;delete d._rawResponse;let auditWriteFailed=false;
      try{const response=Object.assign({},d);delete response.audit;researchAudit.appendBoundedJsonl(JUDGE_AUDIT_FILE,{audit:d.audit||null,candidate:{id:barKey,sym,tf,side,barTime:p.time,score},data_sources:alert.data_sources,cost_model:alert.cost_model,prompt:auditPrompt,raw_response_text:rawResponse,response},CFG.maxJudgeAuditBytes);}catch(e){auditWriteFailed=true;S.errors.push(sym+' '+tf+': judge audit log failed ('+(e.message||e)+')');}
      if(auditWriteFailed&&d.audit&&d.audit.prompt_sent){d.decision='WAIT';d.confidence=null;d.audit.status='AUDIT_LOG_FAILED_WAIT';}
      alert.judgeAudit=d.audit||null;
      alert.judge = d.judge; alert.confidence = d.confidence; alert.reasons = d.reasons || []; alert.concerns = d.concerns || []; alert.invalidation = d.invalidation || '';
      const rulesFallback=['RULES_ONLY','API_ERROR_RULES_FALLBACK'].includes(d.audit&&d.audit.status);
      const approved=(d.decision===side)&&(d.confidence==null?rulesFallback:d.confidence>=CFG.minConfidence);
      if (!approved) { alert.status = 'REJECTED_AI'; alert.aiDecision = d.decision; S.alerts.unshift(alert); log('AI-SKIP', sym, tf, side, d.decision, d.confidence); continue; }
      const _A=p.volatility&&p.volatility.atr||0,_R=Math.abs(d.entry-d.stop),_rr2=_R?Math.abs(d.target_2-d.entry)/_R:0;
      const validAiLevels=_A>0&&d.entry>0&&d.stop>0&&d.target_1>0&&d.target_2>0&&((side==='LONG'&&d.stop<d.entry&&d.target_1>d.entry&&d.target_2>d.target_1)||(side==='SHORT'&&d.stop>d.entry&&d.target_1<d.entry&&d.target_2<d.target_1))&&Math.abs(d.entry-p.trade.entry)<=0.5*_A&&_R>=0.5*_A&&_R<=3*_A&&_rr2>=CFG.minRR;
      if(validAiLevels){alert.entry=d.entry;alert.stop=d.stop;alert.t1=d.target_1;alert.t2=d.target_2;alert.rr=+_rr2.toFixed(2);}else if(d.audit&&d.audit.status==='OK'){alert.concerns.push('AI price levels failed deterministic direction/ATR/R:R validation; engine levels retained.');}
      // 4) open paper position (if capacity and not already in this symbol)
      const busy = S.positions.some(x => x.sym === sym); const cap = S.positions.length >= CFG.maxOpen;
      const R = Math.abs(alert.entry - alert.stop); const riskUSD = CFG.account * CFG.riskPct / 100 * rc.sizeMult; const size = R ? riskUSD / R : 0;
      alert.size = +size.toPrecision(5); alert.riskUSD = +riskUSD.toFixed(2); alert.sizeMult = rc.sizeMult;
      if (busy || cap) { alert.status = busy ? 'ALERT_ONLY_BUSY' : 'ALERT_ONLY_CAP'; S.alerts.unshift(alert); newAlerts.push(alert); log('ALERT', sym, tf, side, alert.status); continue; }
      const pos = { id: barKey, sym, tf, side, entry: alert.entry, stop: alert.stop, t1: alert.t1, t2: alert.t2, size: alert.size, riskUSD: alert.riskUSD, quad: alert.quad, score, confidence: d.confidence, openedAt: alert.ts, barTime: p.time, lastBarT: Date.parse(p.time), bars: 0, t1hit: false, mtm: 0, status: 'OPEN', reasons: alert.reasons, cost_model: costModel(), judge_audit: alert.judgeAudit, research_shadow: researchShadow, data_sources: alert.data_sources };
      S.positions.push(pos); alert.status = 'OPENED_PAPER'; S.alerts.unshift(alert); newAlerts.push(alert); log('OPEN', sym, tf, side, '@', alert.entry, 'SL', alert.stop, 'T1', alert.t1, 'conf', d.confidence);
    } catch (e) { S.errors.push(sym + ' ' + tf + ': ' + (e.message || e)); } finally { await new Promise(r => setTimeout(r, 250)); } // audit #15: throttle also on continue
  }
  // housekeeping
  S.alerts = S.alerts.slice(0, CFG.keepAlerts); S.closed = S.closed.slice(0, CFG.keepClosed);
  const cutoff = Date.now() - 14 * 864e5; Object.keys(S.seen).forEach(k => { if (S.seen[k] < cutoff) delete S.seen[k]; });
  S.lastRun = new Date().toISOString(); S.durationSec = Math.round((Date.now() - started) / 1000); S.dataSrc = dataSrc;
  S.stats = { all: stats(S.closed), byQuad: by(S.closed, x => x.quad), byTf: by(S.closed, x => x.tf), bySide: by(S.closed, x => x.side), bySym: by(S.closed, x => x.sym) };
  S.researchAudit = {
    schema: 'paper-bot-research-audit/v1',
    judge: { prompt_version: researchAudit.PROMPT_VERSION, log_file: 'judge-audit.jsonl', mode: CFG.useGemini && process.env.GEMINI_API_KEY ? 'AI_DECISION_GATE_FOR_PAPER_ENTRIES' : 'RULE_ENGINE_FALLBACK', skill_runner_consistency: 'UNRESOLVED: skill describes a shadow opinion, while this runner uses a valid AI vote as an entry gate; do not interpret its sample as an independent shadow experiment.' },
    execution: { cost_model: costModel(), bid_ask_depth: 'UNAVAILABLE', post_fill_markout: 'UNMEASURED', market_impact: 'UNMEASURED', crowding: 'UNMEASURED_NOT_INFERRED_FROM_OHLCV' },
    shadowComparison: researchAudit.shadowComparison(S.closed, { maxBars: CFG.maxBars, timeframes: CFG.timeframes, minOosN: CFG.shadowMinOosN, stressSlipPct: CFG.shadowStressSlipPct, validatedPairs: CFG.shadowValidatedPairs })
  };
  if (S.cumR == null) { S.cumR = +(S.closed.reduce((s, x) => s + x.rr, 0)).toFixed(4); S.cumUSD = +(S.closed.reduce((s, x) => s + x.rr * (x.riskUSD || 0), 0)).toFixed(2); } S.equityR = +S.cumR.toFixed(2); S.equityUSD = +S.cumUSD.toFixed(2); // audit #13: not truncated by keepClosed
  S.config = { symbols: CFG.symbols, timeframes: CFG.timeframes, minScore: CFG.minScore, account: CFG.account, riskPct: CFG.riskPct, maxOpen: CFG.maxOpen, judge: CFG.useGemini && process.env.GEMINI_API_KEY ? CFG.geminiModel : 'rules-only', judgeMode: S.researchAudit.judge.mode, feePctAssumption: CFG.feePct, slipPctAssumption: CFG.slipPct, fundingPctPer8hAssumption: CFG.fundPer8h };
  fs.writeFileSync(STATE_FILE, JSON.stringify(S, null, 1));
  const pub = { v: 1, lastRun: S.lastRun, durationSec: S.durationSec, dataSrc, config: S.config, equityR: S.equityR, equityUSD: S.equityUSD, stats: S.stats, researchAudit: S.researchAudit, positions: S.positions, alerts: S.alerts.slice(0, 40), closed: S.closed.slice(0, 60), errors: S.errors.slice(0, 10) };
  fs.mkdirSync(path.join(ROOT, 'public'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'public', 'bot.json'), JSON.stringify(pub));
  log(`done in ${S.durationSec}s · open ${S.positions.length} · closed ${S.closed.length} · new alerts ${newAlerts.length} · equity ${S.equityR}R · src ${dataSrc} · errors ${S.errors.length}`);
  if (S.errors.length) console.log(S.errors.join('\n'));
})();
