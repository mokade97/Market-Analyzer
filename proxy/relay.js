#!/usr/bin/env node
/* Market-Analyzer data relay (v152) — plain Node, no dependencies. Runs on the user's VPS behind Caddy (HTTPS).
   GET /?u=<encoded https URL>   (also /u?u=…)   → forwards to an allow-list of public market-data hosts, adds CORS, 10 s cache.
   GET /news/fetch?u=<encoded https URL> → bounded RSS/Atom or public t.me/s channel fetch (proxy/news.js).
   Why: Ourbit's API has no CORS header and its WAF blocks Cloudflare Workers; a plain server is not blocked. GET only, no keys, no private paths. */
const http = require('http'), https = require('https'), crypto = require('crypto');
const { fetchNewsFeed } = require('./news');
const PORT = +process.env.RELAY_PORT || 8788;
const ALLOW = ['futures.ourbit.com', 'api.ourbit.com', 'www.okx.com', 'api.bybit.com', 'api.bitget.com', 'api.gateio.ws', 'fapi.binance.com'];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const cache = new Map(); // url -> {t, status, type, body}

/* v159.3 #372 — read-only OKX account sync for the journal. Keys live ONLY in /opt/ma-relay/okx.env on the VPS
   (OKX_KEY, OKX_SECRET, OKX_PASS and/or OURBIT_KEY, OURBIT_SECRET; SYNC_TOKEN). Dependency-free OKX v5 signing (HMAC-SHA256 of ts+method+path, base64).
   GET /okx/sync?token=<SYNC_TOKEN>&days=30 → { positions:[closed swap positions], funding:[bills type 8] }  — never writes, never exposes keys. */
const fs = require('fs');
function okxEnv() { try { const o = {}; fs.readFileSync(process.env.OKX_ENV || '/opt/ma-relay/okx.env', 'utf8').split(/\r?\n/).forEach(l => { const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(l); if (m) o[m[1]] = m[2].replace(/^["']|["']$/g, ''); }); return o; } catch (e) { return {}; } }
function okxGet(env, path) { return new Promise((ok, no) => { const ts = new Date().toISOString(); const sign = crypto.createHmac('sha256', env.OKX_SECRET).update(ts + 'GET' + path).digest('base64');
  const rq = https.request({ hostname: 'www.okx.com', path, method: 'GET', headers: { 'OK-ACCESS-KEY': env.OKX_KEY, 'OK-ACCESS-SIGN': sign, 'OK-ACCESS-TIMESTAMP': ts, 'OK-ACCESS-PASSPHRASE': env.OKX_PASS, 'Content-Type': 'application/json' }, timeout: 15000 }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { const j = JSON.parse(b); j.code === '0' ? ok(j.data || []) : no(new Error('okx ' + j.code + ' ' + (j.msg || ''))); } catch (e) { no(new Error('okx bad json ' + r.statusCode)); } }); });
  rq.on('error', no); rq.on('timeout', () => rq.destroy(new Error('okx timeout'))); rq.end(); }); }
/* Ourbit futures (MEXC-compatible private API on futures.ourbit.com; read-only key, no KYC needed): headers ApiKey, Request-Time (ms), Signature = HMAC-SHA256(secret, apiKey + time + sortedQuery). */
function ourbitGet(env, path, params) { return new Promise((ok, no) => { const qs = Object.keys(params || {}).sort().map(k => k + '=' + params[k]).join('&'); const ts = String(Date.now()); const sign = crypto.createHmac('sha256', env.OURBIT_SECRET).update(env.OURBIT_KEY + ts + qs).digest('hex');
  const rq = https.request({ hostname: 'futures.ourbit.com', path: path + (qs ? '?' + qs : ''), method: 'GET', headers: { 'ApiKey': env.OURBIT_KEY, 'Request-Time': ts, 'Signature': sign, 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 ma-relay' }, timeout: 15000 }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { const j = JSON.parse(b); j.success ? ok(j.data) : no(new Error('ourbit ' + j.code + ' ' + (j.message || ''))); } catch (e) { no(new Error('ourbit bad json ' + r.statusCode)); } }); });
  rq.on('error', no); rq.on('timeout', () => rq.destroy(new Error('ourbit timeout'))); rq.end(); }); }
async function ourbitSync(env, days) { const after = Date.now() - days * 864e5; const pg = await ourbitGet(env, '/api/v1/private/position/list/history_positions', { page_num: 1, page_size: 100 }); const list = Array.isArray(pg) ? pg : (pg && pg.resultList) || [];
  const positions = list.filter(p => +p.updateTime >= after && +p.state === 3).map(p => ({ id: 'ourbit-' + p.positionId + '-' + p.updateTime, inst: p.symbol, symbol: String(p.symbol).replace('_', ''), dir: +p.positionType === 1 ? 'LONG' : 'SHORT', openTs: +p.createTime, closeTs: +p.updateTime, entry: +p.openAvgPrice, exit: +p.closeAvgPrice, lev: +p.leverage, pnl: +p.realised /* net: closeProfitLoss − fee + holdFee (verified 2026-12-01) */, gross: +p.closeProfitLoss, pnlRatio: p.profitRatio != null ? +p.profitRatio : null, fee: -Math.abs(+p.fee || 0), funding: +p.holdFee || 0, closeType: p.liquidatePrice && +p.closeAvgPrice && Math.abs(+p.closeAvgPrice - +p.liquidatePrice) / +p.liquidatePrice < 0.002 ? 'liquidation' : '', mgnMode: +p.openType === 1 ? 'isolated' : 'cross', openMaxPos: +p.closeVol }));
  let funding = []; try { const f = await ourbitGet(env, '/api/v1/private/position/funding_records', { page_num: 1, page_size: 100 }); funding = ((f && f.resultList) || []).filter(x => +x.settleTime >= after).map(x => ({ ts: +x.settleTime, inst: x.symbol, amt: +x.funding, ccy: 'USDT' })); } catch (e) { funding = { error: e.message }; }
  let open = []; try { const o = await ourbitGet(env, '/api/v1/private/position/open_positions', {}); open = (Array.isArray(o) ? o : []).filter(p => +p.state === 1 && +p.holdVol > 0).map(p => ({ id: 'ourbit-open-' + p.positionId, inst: p.symbol, symbol: String(p.symbol).replace('_', ''), dir: +p.positionType === 1 ? 'LONG' : 'SHORT', openTs: +p.createTime, entry: +p.holdAvgPrice || +p.openAvgPrice, lev: +p.leverage, vol: +p.holdVol, liq: +p.liquidatePrice || null, im: +p.im || null, funding: +p.holdFee || 0, mgnMode: +p.openType === 1 ? 'isolated' : 'cross', note: 'OURBIT open · lev ' + p.leverage + 'x · ' + (+p.openType === 1 ? 'isolated' : 'cross') + (p.liquidatePrice ? ' · liq ' + p.liquidatePrice : '') })); } catch (e) { open = null; }
  return { positions, funding, open }; }
let okxBusy = false;
async function okxSync(q, res) {
  const env = okxEnv(); const hasOkx = env.OKX_KEY && env.OKX_SECRET && env.OKX_PASS, hasOurbit = env.OURBIT_KEY && env.OURBIT_SECRET;
  if (!hasOkx && !hasOurbit) return send(res, 503, JSON.stringify({ error: 'okx.env not configured on the relay (OKX_* or OURBIT_*)' }), 'application/json');
  if (!env.SYNC_TOKEN || q.searchParams.get('token') !== env.SYNC_TOKEN) return send(res, 401, JSON.stringify({ error: 'bad token' }), 'application/json');
  if (okxBusy) return send(res, 429, JSON.stringify({ error: 'busy' }), 'application/json'); okxBusy = true;
  try { const days = Math.min(90, Math.max(1, +q.searchParams.get('days') || 30)); const after = Date.now() - days * 864e5;
    const want = q.searchParams.get('ex') || (hasOkx ? 'okx' : 'ourbit');
    if (want === 'ourbit' || !hasOkx) { const r = await ourbitSync(env, days); return send(res, 200, JSON.stringify({ ok: true, ex: 'ourbit', days, positions: r.positions, funding: r.funding, open: r.open, at: new Date().toISOString() }), 'application/json'); }
    const pos = await okxGet(env, `/api/v5/account/positions-history?instType=SWAP&limit=100&begin=${after}`);
    const positions = pos.map(p => ({ id: 'okx-' + p.posId + '-' + p.uTime, inst: p.instId, symbol: String(p.instId).replace(/-SWAP$/, '').replace('-', ''), dir: p.direction === 'long' ? 'LONG' : p.direction === 'short' ? 'SHORT' : (+p.realizedPnl >= 0 ? 'LONG' : 'SHORT'), openTs: +p.cTime, closeTs: +p.uTime, entry: +p.openAvgPx, exit: +p.closeAvgPx, lev: +p.lever, pnl: +p.realizedPnl, pnlRatio: +p.pnlRatio, fee: +p.fee, funding: +p.fundingFee, closeType: p.type, mgnMode: p.mgnMode, openMaxPos: +p.openMaxPos }));
    let funding = []; try { const bills = await okxGet(env, `/api/v5/account/bills?instType=SWAP&type=8&limit=100&begin=${after}`); funding = bills.map(b => ({ ts: +b.ts, inst: b.instId, amt: +b.pnl || +b.balChg, ccy: b.ccy })); } catch (e) { funding = { error: e.message }; }
    send(res, 200, JSON.stringify({ ok: true, ex: 'okx', days, positions, funding, at: new Date().toISOString() }), 'application/json');
  } catch (e) { send(res, 502, JSON.stringify({ error: e.message }), 'application/json'); } finally { okxBusy = false; }
}
function send(res, status, body, type) { res.writeHead(status, { ...CORS, 'Content-Type': type || 'text/plain' }); res.end(body); }

/* v152 #242b: websocket bridge for Ourbit-only symbols —  wss://<relay>/ws?sym=BTC_USDT&tf=1H  → wss://futures.ourbit.com/edge sub.kline.
   Dependency-free (RFC 6455 server frames by hand); the upstream client uses Node's built-in WebSocket (node >=22, or node 20 with --experimental-websocket).
   Public market data only; one upstream socket per browser socket; max 40 clients. */
const WS_TF = { '1m': 'Min1', '5m': 'Min5', '15m': 'Min15', '30m': 'Min30', '1H': 'Min60', '4H': 'Hour4', '1D': 'Day1', '1W': 'Week1' };
let wsClients = 0;
function wsFrame(str) { const b = Buffer.from(str); const L = b.length; let h; if (L < 126) h = Buffer.from([0x81, L]); else if (L < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(L, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(L), 2); } return Buffer.concat([h, b]); }
function wsParse(buf) { /* returns [{op, payload}], leftover */ const out = []; let i = 0; while (i + 2 <= buf.length) { const op = buf[i] & 0x0f, masked = buf[i + 1] & 0x80; let L = buf[i + 1] & 0x7f, j = i + 2; if (L === 126) { if (j + 2 > buf.length) break; L = buf.readUInt16BE(j); j += 2; } else if (L === 127) { if (j + 8 > buf.length) break; L = Number(buf.readBigUInt64BE(j)); j += 8; } let m = null; if (masked) { if (j + 4 > buf.length) break; m = buf.slice(j, j + 4); j += 4; } if (j + L > buf.length) break; const pl = Buffer.from(buf.slice(j, j + L)); if (m) for (let k = 0; k < L; k++) pl[k] ^= m[k & 3]; out.push({ op, payload: pl }); i = j + L; } return [out, buf.slice(i)]; }
function wsUpgrade(req, sock) {
  const q = new URL(req.url, 'http://x'); const sym = String(q.searchParams.get('sym') || '').toUpperCase().replace(/[^A-Z0-9_]/g, ''); const tf = WS_TF[q.searchParams.get('tf') || '']; const key = req.headers['sec-websocket-key'];
  if (q.pathname !== '/ws' || !sym || !tf || !key || typeof WebSocket === 'undefined' || wsClients >= 40) { sock.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  wsClients++; let up = null, dead = false, left = Buffer.alloc(0); const die = () => { if (dead) return; dead = true; wsClients--; try { sock.destroy(); } catch (e) { } try { if (up) up.close(); } catch (e) { } };
  try { up = new WebSocket('wss://futures.ourbit.com/edge'); } catch (e) { die(); return; }
  up.onopen = () => { try { up.send(JSON.stringify({ method: 'sub.kline', param: { symbol: sym, interval: tf } })); } catch (e) { } };
  const ping = setInterval(() => { try { up.send(JSON.stringify({ method: 'ping' })); } catch (e) { } }, 15000);
  up.onmessage = ev => { if (dead) return; let j; try { j = JSON.parse(String(ev.data)); } catch (e) { return; } if (j.channel !== 'push.kline' || !j.data) return; const d = j.data; sock.write(wsFrame(JSON.stringify({ src: 'ourbit', sym, bar: { t: d.t * 1000, o: +d.o, h: +d.h, l: +d.l, c: +d.c, v: +(d.q || d.a || 0) } }))); };
  up.onclose = () => { clearInterval(ping); die(); }; up.onerror = () => { clearInterval(ping); die(); };
  sock.on('data', buf => { left = Buffer.concat([left, buf]); const [fr, rest] = wsParse(left); left = rest; for (const f of fr) { if (f.op === 8) { die(); return; } if (f.op === 9) { try { const b = Buffer.concat([Buffer.from([0x8a, f.payload.length]), f.payload]); sock.write(b); } catch (e) { } } } });
  sock.on('close', () => { clearInterval(ping); die(); }); sock.on('error', () => { clearInterval(ping); die(); });
}

/* ==== v160 (#376/#377, awesome-quant phase 2) — server-side jobs. All state lives in DATA_DIR (default /opt/ma-relay/data). ====
   1) Funding collector (perp-funding-collector pattern): every hour the Ourbit ticker (all symbols, one request) is snapshotted to funding.jsonl
      → GET /funding/hist?sym=BTC_USDT&days=30 → {sym, rows:[[t,rate]...]}  (Ourbit has no public funding history; this builds our own).
   2) Cloud alerts (mkt-alerts pattern): the app pushes its price/funding rules; the relay checks the Ourbit ticker every 2 min and notifies via
      Telegram and/or ntfy.sh even while the app is closed. GET /alerts/set?token=&d=<base64url JSON {tg:{token,chat},ntfy,rules:[{id,sym,kind:above|below|fundAbove|fundBelow,v,note}]}>
      GET /alerts/get?token= → {rules, fired, lastCheck}. GET /listings/new → recent Ourbit listings (v160.5). v160.4: rules may also be {kind:'lens',sym,tf,v:minScore,side} → engine.js on the relay (see 2b). One-shot: a rule fires once, then is marked.
   3) Macro: GET /macro/cot → CFTC legacy COT (Socrata, no key) for gold/silver/oil/EUR/JPY/BTC/ES/NQ: net speculative position, weekly change, 52-week percentile. 6-hour cache. */
const path = require('path');
const DATA_DIR = process.env.RELAY_DATA || '/opt/ma-relay/data';
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { }
const jget = (url, hdr) => new Promise((ok, no) => { const r = https.get(url, { headers: Object.assign({ 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', accept: 'application/json' }, hdr || {}), timeout: 20000 }, up => { const ch = []; up.on('data', d => ch.push(d)); up.on('end', () => { try { ok(JSON.parse(Buffer.concat(ch).toString('utf8'))); } catch (e) { no(new Error('bad json ' + up.statusCode)); } }); }); r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', no); });
const jpost = (url, body) => new Promise((ok, no) => { const u = new URL(url); const data = Buffer.from(JSON.stringify(body)); const rq = https.request({ hostname: u.hostname, path: u.pathname + u.search, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': data.length }, timeout: 15000 }, up => { const ch = []; up.on('data', d => ch.push(d)); up.on('end', () => ok({ status: up.statusCode, body: Buffer.concat(ch).toString('utf8') })); }); rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.on('error', no); rq.end(data); });
const b64u = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
async function ourbitTicker() { const j = await jget('https://futures.ourbit.com/api/v1/contract/ticker'); const list = (j && j.data) || []; const m = {}; list.forEach(t => { if (t && t.symbol) m[t.symbol] = { p: +t.lastPrice, f: +t.fundingRate, oi: +t.holdVol, a: +t.amount24 }; }); return m; }
/* --- 1) funding collector --- */
const FUND_FILE = path.join(DATA_DIR, 'funding.jsonl');
let lastFundHour = -1;
async function fundingTick() { const h = Math.floor(Date.now() / 36e5); if (h === lastFundHour) return; try { const m = await ourbitTicker(); const rates = {}; Object.keys(m).forEach(s => { if (isFinite(m[s].f)) rates[s] = +m[s].f.toFixed(6); }); if (!Object.keys(rates).length) return; fs.appendFileSync(FUND_FILE, JSON.stringify({ t: h * 36e5, r: rates }) + '\n'); lastFundHour = h; fundingTrim(); } catch (e) { console.error('funding tick', e.message); } }
function fundingTrim() { try { const st = fs.statSync(FUND_FILE); if (st.size < 40e6) return; const lines = fs.readFileSync(FUND_FILE, 'utf8').split('\n').filter(Boolean); fs.writeFileSync(FUND_FILE, lines.slice(-24 * 60).join('\n') + '\n'); } catch (e) { } }
function fundingHist(sym, days) { const after = Date.now() - days * 864e5; const by = new Map(); try { fs.readFileSync(FUND_FILE, 'utf8').split('\n').forEach(l => { if (!l) return; try { const j = JSON.parse(l); if (j.t >= after && j.r && j.r[sym] != null) by.set(j.t, j.r[sym]); } catch (e) { } }); } catch (e) { } return [...by.entries()].sort((a, b) => a[0] - b[0]); }
/* --- 2) cloud alerts --- */
const AL_FILE = path.join(DATA_DIR, 'alerts.json');
let AL = { tg: null, ntfy: '', rules: [], fired: [], lastCheck: 0 };
try { AL = Object.assign(AL, JSON.parse(fs.readFileSync(AL_FILE, 'utf8'))); } catch (e) { }
const alSave = () => { try { fs.writeFileSync(AL_FILE, JSON.stringify(AL)); } catch (e) { } };
async function notify(text) { const out = []; if (AL.tg && AL.tg.token && AL.tg.chat) { try { const r = await jpost('https://api.telegram.org/bot' + AL.tg.token + '/sendMessage', { chat_id: AL.tg.chat, text }); out.push('tg:' + r.status); } catch (e) { out.push('tg:' + e.message); } }
  if (AL.ntfy) { try { const r = await new Promise((ok, no) => { const rq = https.request({ hostname: 'ntfy.sh', path: '/' + encodeURIComponent(AL.ntfy), method: 'POST', headers: { 'Title': 'Market Analyzer', 'Tags': 'bell' }, timeout: 15000 }, up => { ok(up.statusCode); up.resume(); }); rq.on('error', no); rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.end(text); }); out.push('ntfy:' + r); } catch (e) { out.push('ntfy:' + e.message); } }
  return out.join(' '); }
async function alertsTick() { const live = AL.rules.filter(r => !r.firedAt && r.kind !== 'lens'); if (!live.length) return; try { const m = await ourbitTicker(); const now = Date.now(); for (const r of live) { const t = m[r.sym]; if (!t) continue; let hit = false, cur = null; if (r.kind === 'above') { cur = t.p; hit = t.p >= r.v; } else if (r.kind === 'below') { cur = t.p; hit = t.p <= r.v; } else if (r.kind === 'fundAbove') { cur = t.f; hit = t.f >= r.v; } else if (r.kind === 'fundBelow') { cur = t.f; hit = t.f <= r.v; }
      if (hit) { r.firedAt = now; r.firedAt_v = cur; const txt = `🔔 ${r.sym.replace('_', '')} ${r.kind === 'above' ? '≥' : r.kind === 'below' ? '≤' : r.kind} ${r.v}${/fund/.test(r.kind) ? ' (funding ' + (100 * cur).toFixed(4) + '%)' : ' (now ' + cur + ')'}${r.note ? '\n' + r.note : ''}`; const d = await notify(txt); AL.fired.unshift({ t: now, sym: r.sym, kind: r.kind, v: r.v, cur, note: r.note || '', delivery: d }); AL.fired = AL.fired.slice(0, 50); } }
    AL.lastCheck = now; alSave(); } catch (e) { console.error('alerts tick', e.message); } }
/* --- 2b) v160.4 Lens-score cloud alerts: the SAME engine as the app (engine.js, generated from src/lens.js) runs on the relay.
   Rule {kind:'lens', sym:'BTC_USDT', tf:'15m|1H|4H|1D', v:minScore, side:'ANY|LONG|SHORT'} — edge-triggered: notifies when the
   closed-bar score crosses ≥ v (re-arms once it drops below), at most once per closed bar. --- */
let LENS = null; try { LENS = require(path.join(__dirname, 'engine.js')); } catch (e) { console.error('engine.js missing — lens alerts off:', e.message); }
const TF_SEC = { '15m': 900, '1H': 3600, '4H': 14400, '1D': 86400 }, TF_OB = { '15m': 'Min15', '1H': 'Min60', '4H': 'Hour4', '1D': 'Day1' };
async function ourbitK(sym, tf, n) { const end = Math.floor(Date.now() / 1000), start = end - TF_SEC[tf] * n; const j = await jget(`https://futures.ourbit.com/api/v1/contract/kline/${sym}?interval=${TF_OB[tf]}&start=${start}&end=${end}`); const x = (j && j.data) || {}; const t = x.time || []; return t.map((tt, i) => ({ t: tt * 1000, o: +x.open[i], h: +x.high[i], l: +x.low[i], c: +x.close[i], v: +x.vol[i] })); }
function lensEval(r, k) { /* pure: rule + klines → {bar, score, side, p} using closed bars only */
  if (!LENS || !k || k.length < 120) return null; const closed = k.slice(0, -1); const bar = closed[closed.length - 1].t; const p = LENS.packet(r.sym.replace('_', ''), r.tf, closed, null, 'N/A'); if (!p || !p.scores) return null;
  const L = +p.scores.long || 0, S = +p.scores.short || 0; let side = L >= S ? 'LONG' : 'SHORT', score = Math.max(L, S); if (r.side === 'LONG') { side = 'LONG'; score = L; } else if (r.side === 'SHORT') { side = 'SHORT'; score = S; }
  return { bar, score, side, p }; }
async function lensTick() { if (!LENS) return; const rules = AL.rules.filter(r => r.kind === 'lens'); if (!rules.length) return; const now = Date.now(); let dirty = false;
  for (const r of rules) { try { const sec = TF_SEC[r.tf] || 3600; const curBar = Math.floor(now / 1000 / sec) * sec * 1000 - sec * 1000; if (r.lastBar === curBar) continue; const k = await ourbitK(r.sym, r.tf, 420); const e = lensEval(r, k); if (!e) continue; r.lastBar = e.bar; r.lastScore = Math.round(e.score); dirty = true; const hit = e.score >= r.v;
      if (hit && !r.active) { r.active = true; r.firedCount = (r.firedCount || 0) + 1; const tr = e.p.trade || {}; const txt = `🔭 Lens ${r.sym.replace('_', '')} ${r.tf}: ${e.side} score ${Math.round(e.score)} ≥ ${r.v}` + (e.p.regime_quadrant ? ` · ${e.p.regime_quadrant}` : '') + (tr.entry ? `\nentry ${tr.entry} · stop ${tr.stop} · T1 ${tr.target_1}` : '') + (r.note ? '\n' + r.note : ''); const d = await notify(txt); AL.fired.unshift({ t: now, sym: r.sym, kind: 'lens ' + r.tf + ' ' + e.side, v: r.v, cur: Math.round(e.score), note: r.note || '', delivery: d }); AL.fired = AL.fired.slice(0, 50); }
      else if (!hit && r.active) r.active = false; await new Promise(ok => setTimeout(ok, 400)); } catch (e) { console.error('lens tick', r.sym, e.message); } }
  if (dirty) alSave(); }
setInterval(lensTick, 5 * 60e3); setTimeout(lensTick, 12e3);
/* --- 2c) v160.5 new-listing monitor (Crypto Pump Scanner idea): diff Ourbit's contract list every 10 min; new perps → notify + GET /listings/new --- */
const LIST_FILE = path.join(DATA_DIR, 'listings.json'); let LIST = { known: [], seeded: false, recent: [], lastCheck: 0 };
try { LIST = Object.assign(LIST, JSON.parse(fs.readFileSync(LIST_FILE, 'utf8'))); } catch (e) { }
function listingsDiff(known, now) { /* pure: previous symbol list + current list → {added, removed} */ const K = new Set(known || []), N = new Set(now || []); return { added: [...N].filter(s => !K.has(s)), removed: [...K].filter(s => !N.has(s)) }; }
async function listingsTick() { try { const j = await jget('https://futures.ourbit.com/api/v1/contract/detail'); const rows = ((j && j.data) || []).filter(x => x && x.symbol && /_USDT$/.test(x.symbol)); if (rows.length < 100) return; const now = rows.map(x => x.symbol); const t = Date.now();
    if (!LIST.seeded) { LIST.known = now; LIST.seeded = true; LIST.lastCheck = t; fs.writeFileSync(LIST_FILE, JSON.stringify(LIST)); return; }
    const d = listingsDiff(LIST.known, now); if (d.added.length && d.added.length <= 25) { const meta = {}; rows.forEach(x => { if (d.added.includes(x.symbol)) meta[x.symbol] = { lev: x.maxLeverage, base: x.baseCoin }; }); d.added.forEach(s => LIST.recent.unshift({ sym: s, t, lev: meta[s] && meta[s].lev })); LIST.recent = LIST.recent.slice(0, 50); try { await notify('🆕 Ourbit new listing: ' + d.added.map(s => s.replace('_USDT', '') + (meta[s] && meta[s].lev ? ' (' + meta[s].lev + 'x)' : '')).join(', ') + '\nDay-one perps: thin book, funding spikes, no history — observe, do not chase.'); } catch (e) { } }
    LIST.known = now; LIST.lastCheck = t; fs.writeFileSync(LIST_FILE, JSON.stringify(LIST)); } catch (e) { console.error('listings tick', e.message); } }
setInterval(listingsTick, 10 * 60e3); setTimeout(listingsTick, 20e3);
/* --- 3) COT --- */
const COT_MK = { GOLD: 'GOLD - COMMODITY EXCHANGE INC.', SILVER: 'SILVER - COMMODITY EXCHANGE INC.', WTI: 'WTI-PHYSICAL - NEW YORK MERCANTILE EXCHANGE', EUR: 'EURO FX - CHICAGO MERCANTILE EXCHANGE', JPY: 'JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE', BTC: 'BITCOIN - CHICAGO MERCANTILE EXCHANGE', ES: 'E-MINI S&P 500 - CHICAGO MERCANTILE EXCHANGE', NQ: 'NASDAQ MINI - CHICAGO MERCANTILE EXCHANGE', DXY: 'USD INDEX - ICE FUTURES U.S.' };
let cotCache = { t: 0, data: null };
async function cot() { if (cotCache.data && Date.now() - cotCache.t < 6 * 36e5) return cotCache.data; const out = {}; for (const [k, name] of Object.entries(COT_MK)) { try { const rows = await jget('https://publicreporting.cftc.gov/resource/6dca-aqww.json?$limit=56&$order=report_date_as_yyyy_mm_dd%20DESC&market_and_exchange_names=' + encodeURIComponent(name)); if (!Array.isArray(rows) || !rows.length) continue; const net = rows.map(r => +r.noncomm_positions_long_all - +r.noncomm_positions_short_all); const comm = rows.map(r => +r.comm_positions_long_all - +r.comm_positions_short_all); const oi = +rows[0].open_interest_all; const cur = net[0]; const yr = net.slice(0, 52); const pct = Math.round(100 * yr.filter(v => v <= cur).length / yr.length); out[k] = { market: rows[0].market_and_exchange_names, date: String(rows[0].report_date_as_yyyy_mm_dd).slice(0, 10), oi, spec_net: cur, spec_change_1w: cur - (net[1] == null ? cur : net[1]), spec_change_4w: cur - (net[4] == null ? cur : net[4]), spec_pct_of_oi: oi ? +(100 * cur / oi).toFixed(1) : null, comm_net: comm[0], pct_52w: pct, extreme: pct >= 90 ? 'CROWDED_LONG' : pct <= 10 ? 'CROWDED_SHORT' : null, series: net.slice(0, 26).reverse() }; } catch (e) { out[k] = { error: e.message }; } }
  cotCache = { t: Date.now(), data: { at: new Date().toISOString(), source: 'CFTC legacy futures-only (6dca-aqww)', note: 'spec_net = non-commercial long − short; pct_52w = where today sits in the last 52 weekly reports (≥90 crowded long, ≤10 crowded short — a contrarian context, not a signal)', markets: out } }; return cotCache.data; }
/* --- 4) Iranian domestic market (yfinance-ir idea): TGJU free feed, 5-min cache. Values in IRR (rial). Derived: tether premium vs free-market dollar, 18k gold bubble vs (ounce × dollar). --- */
let irCache = { t: 0, data: null };
async function irMarket() { if (irCache.data && Date.now() - irCache.t < 5 * 6e4) return irCache.data; const j = await jget('https://call1.tgju.org/ajax.json'); const c = (j && j.current) || {}; const num = k => { const v = c[k] && c[k].p; return v == null ? null : +String(v).replace(/,/g, ''); }; const row = k => c[k] ? { p: num(k), dp: +c[k].dp || 0, ts: c[k].ts || null } : null;
  const KEYS = { dollar: 'price_dollar_rl', eur: 'price_eur', tether: 'crypto-tether-irr', gold18: 'geram18', gold24: 'geram24', mesghal: 'mesghal', coin_emami: 'sekee', coin_bahar: 'sekeb', coin_half: 'nim', coin_quarter: 'rob', coin_gram: 'gerami', ounce_usd: 'ons', silver_usd: 'silver', btc_usd: 'crypto-bitcoin', btc_irr: 'crypto-bitcoin-irr' };
  const out = {}; Object.entries(KEYS).forEach(([k, v]) => out[k] = row(v));
  const d = num('price_dollar_rl'), u = num('crypto-tether-irr'), g18 = num('geram18'), ons = num('ons');
  const derived = {}; if (d && u) derived.tether_premium_pct = +((u / d - 1) * 100).toFixed(2); if (d && g18 && ons) { const fair18 = ons * d / 31.1035 * 0.75; derived.gold18_fair_irr = Math.round(fair18); derived.gold18_bubble_pct = +((g18 / fair18 - 1) * 100).toFixed(2); } if (d && num('sekee') && ons) { const fairCoin = ons * d / 31.1035 * 0.9 * 8.133; derived.coin_emami_fair_irr = Math.round(fairCoin); derived.coin_emami_bubble_pct = +((num('sekee') / fairCoin - 1) * 100).toFixed(2); }
  irCache = { t: Date.now(), data: { at: new Date().toISOString(), source: 'tgju.org (free feed)', unit: 'IRR', quotes: out, derived, note: 'tether_premium = USDT/IRR vs free-market USD/IRR (positive = crypto on-ramp pricier than cash dollar); gold18 bubble = domestic 18k gram vs ounce×dollar parity (0.75 purity); coin bubble = Emami coin vs 8.133 g × 0.9 purity' } }; return irCache.data; }
/* --- 5) v160.3 #378 live order flow (orderflow-metrics idea): ONE Ourbit WebSocket (sub.deal) for a small watch set → per-minute buy/sell taker notional
   (USD, via contractSize) → CVD / delta / imbalance. 24h ring per symbol, persisted every 5 min. GET /flow/cvd?sym=BTC_USDT&tf=5&bars=120 (tf minutes: 1|5|15|60).
   Requesting a symbol adds it to the watch set (max 14, LRU; dropped after 12h without requests). Needs node --experimental-websocket (same as /ws). --- */
const FLOW_FILE = path.join(DATA_DIR, 'flow.json');
const FLOW = { watch: {}, mins: {}, cs: {}, ws: null, subs: new Set(), lastMsg: 0, backoff: 2000 };
try { const j = JSON.parse(fs.readFileSync(FLOW_FILE, 'utf8')); FLOW.mins = j.mins || {}; FLOW.watch = j.watch || {}; FLOW.cs = j.cs || {}; } catch (e) { }
['BTC_USDT', 'ETH_USDT', 'XAU_USDT', 'SOL_USDT'].forEach(s => { if (!FLOW.watch[s]) FLOW.watch[s] = Date.now(); });
async function contractSize(sym) { if (FLOW.cs[sym]) return FLOW.cs[sym]; try { const j = await jget('https://futures.ourbit.com/api/v1/contract/detail?symbol=' + sym); const c = j && j.data && +j.data.contractSize; if (c > 0) { FLOW.cs[sym] = c; return c; } } catch (e) { } return null; }
function flowOnDeal(sym, d) { const cs = FLOW.cs[sym]; if (!cs || !d) return; const usd = (+d.v || 0) * cs * (+d.p || 0); if (!(usd > 0)) return; const m = Math.floor((+d.t || Date.now()) / 6e4) * 6e4; let arr = FLOW.mins[sym] = FLOW.mins[sym] || []; let b = arr[arr.length - 1]; if (!b || b.t !== m) { if (b && m < b.t) return; b = { t: m, b: 0, s: 0, nb: 0, ns: 0, c: +d.p, h: +d.p, l: +d.p }; arr.push(b); if (arr.length > 1500) arr.splice(0, arr.length - 1440); } if (+d.T === 1) { b.b += usd; b.nb++; } else { b.s += usd; b.ns++; } b.c = +d.p; if (+d.p > b.h) b.h = +d.p; if (+d.p < b.l) b.l = +d.p; }
function flowConnect() { if (typeof WebSocket === 'undefined') return; if (FLOW.ws) { try { FLOW.ws.close(); } catch (e) { } } let ws; try { ws = new WebSocket('wss://futures.ourbit.com/edge'); } catch (e) { return; } FLOW.ws = ws; FLOW.subs = new Set();
  ws.onopen = () => { FLOW.backoff = 2000; flowSync(); }; ws.onmessage = ev => { FLOW.lastMsg = Date.now(); let j; try { j = JSON.parse(String(ev.data)); } catch (e) { return; } if (j.channel === 'push.deal' && j.symbol) flowOnDeal(j.symbol, j.data); };
  const dead = () => { if (FLOW.ws !== ws) return; FLOW.ws = null; setTimeout(flowConnect, FLOW.backoff); FLOW.backoff = Math.min(60000, FLOW.backoff * 2); }; ws.onclose = dead; ws.onerror = () => { try { ws.close(); } catch (e) { } }; }
async function flowSync() { const ws = FLOW.ws; if (!ws || ws.readyState !== 1) return; const want = Object.keys(FLOW.watch); for (const s of want) { if (FLOW.subs.has(s)) continue; if (!(await contractSize(s))) continue; try { ws.send(JSON.stringify({ method: 'sub.deal', param: { symbol: s } })); FLOW.subs.add(s); } catch (e) { } } for (const s of [...FLOW.subs]) { if (!FLOW.watch[s]) { try { ws.send(JSON.stringify({ method: 'unsub.deal', param: { symbol: s } })); } catch (e) { } FLOW.subs.delete(s); } } }
function flowWatch(sym) { const now = Date.now(); if (!FLOW.watch[sym]) { const keys = Object.keys(FLOW.watch); if (keys.length >= 14) { const old = keys.sort((a, b) => FLOW.watch[a] - FLOW.watch[b])[0]; delete FLOW.watch[old]; } FLOW.watch[sym] = now; flowSync(); } else FLOW.watch[sym] = now; }
function flowAgg(sym, tfMin, bars) { const arr = FLOW.mins[sym] || []; if (!arr.length) return []; const step = tfMin * 6e4; const by = new Map(); arr.forEach(m => { const t = Math.floor(m.t / step) * step; let b = by.get(t); if (!b) { b = { t, buy: 0, sell: 0, nb: 0, ns: 0, c: m.c, h: m.h, l: m.l }; by.set(t, b); } b.buy += m.b; b.sell += m.s; b.nb += m.nb; b.ns += m.ns; b.c = m.c; if (m.h > b.h) b.h = m.h; if (m.l < b.l) b.l = m.l; }); const out = [...by.values()].sort((a, b) => a.t - b.t).slice(-bars); let cvd = 0; out.forEach(b => { b.delta = b.buy - b.sell; cvd += b.delta; b.cvd = Math.round(cvd); b.buy = Math.round(b.buy); b.sell = Math.round(b.sell); b.delta = Math.round(b.delta); }); return out; }
function flowStats(sym) { const arr = FLOW.mins[sym] || []; if (!arr.length) return null; const now = Date.now(); const win = min => { const a = arr.filter(m => m.t >= now - min * 6e4); const buy = a.reduce((q, m) => q + m.b, 0), sell = a.reduce((q, m) => q + m.s, 0); return { buy: Math.round(buy), sell: Math.round(sell), delta: Math.round(buy - sell), imbalance_pct: buy + sell ? +((100 * buy / (buy + sell))).toFixed(1) : null, n: a.length }; }; const w5 = win(5), w15 = win(15), w60 = win(60), w240 = win(240), w1440 = win(1440); const a60 = arr.filter(m => m.t >= now - 36e5); const pxChg = a60.length > 1 ? (a60[a60.length - 1].c / a60[0].c - 1) * 100 : null; let div = null; if (pxChg != null && w60.n >= 20) { if (pxChg > 0.15 && w60.delta < 0) div = 'BEAR_DIV (price up, net selling — absorption/short covering)'; else if (pxChg < -0.15 && w60.delta > 0) div = 'BULL_DIV (price down, net buying — absorption/long trapped)'; } return { last_price: arr[arr.length - 1].c, minutes_tracked: arr.length, d5m: w5, d15m: w15, d1h: w60, d4h: w240, d24h: w1440, price_change_1h_pct: pxChg == null ? null : +pxChg.toFixed(2), divergence_1h: div, note: 'taker-side notional from Ourbit trades (buy = taker bought). delta>0 = aggressive buying. imbalance 50 = balanced. Only hours tracked are comparable; a new symbol starts empty.' }; }
function flowSave() { try { fs.writeFileSync(FLOW_FILE, JSON.stringify({ watch: FLOW.watch, mins: FLOW.mins, cs: FLOW.cs })); } catch (e) { } }
setInterval(() => { const now = Date.now(); Object.keys(FLOW.watch).forEach(s => { if (now - FLOW.watch[s] > 12 * 36e5 && !['BTC_USDT', 'ETH_USDT', 'XAU_USDT', 'SOL_USDT'].includes(s)) delete FLOW.watch[s]; }); flowSync(); if (FLOW.ws && FLOW.lastMsg && now - FLOW.lastMsg > 120e3) { try { FLOW.ws.close(); } catch (e) { } } }, 60e3);
setInterval(flowSave, 5 * 60e3); setTimeout(flowConnect, 3000);
setInterval(fundingTick, 60e3); setInterval(alertsTick, 120e3); setTimeout(fundingTick, 5e3); setTimeout(alertsTick, 8e3);
function v160Routes(q, res) {
  const json = o => send(res, 200, JSON.stringify(o), 'application/json');
  if (q.pathname === '/news/fetch') {
    const sourceUrl = q.searchParams.get('u') || '';
    fetchNewsFeed(sourceUrl).then(data => json({ ok: true, ...data })).catch(e => send(res, e.status || 502, JSON.stringify({ error: e.message || 'news fetch failed' }), 'application/json'));
    return true;
  }
  if (q.pathname === '/listings/new') return json({ known: LIST.known.length, lastCheck: LIST.lastCheck, recent: LIST.recent.slice(0, +q.searchParams.get('n') || 20) });
  if (q.pathname === '/funding/hist') { const sym = String(q.searchParams.get('sym') || 'BTC_USDT').toUpperCase().replace(/USDT$/, '_USDT').replace('__', '_'); const days = Math.min(90, +q.searchParams.get('days') || 30); return json({ sym, rows: fundingHist(sym, days) }); }
  if (q.pathname === '/flow/cvd') { const sym = String(q.searchParams.get('sym') || 'BTC_USDT').toUpperCase().replace(/[-:]/g, '').replace(/_?USDT$/, '') + '_USDT'; const tf = [1, 5, 15, 60].includes(+q.searchParams.get('tf')) ? +q.searchParams.get('tf') : 5; const bars = Math.min(1440, +q.searchParams.get('bars') || 120); flowWatch(sym); return json({ sym, tf, ws: !!(FLOW.ws && FLOW.ws.readyState === 1), watching: Object.keys(FLOW.watch).length, stats: flowStats(sym), bars: flowAgg(sym, tf, bars) }); }
  if (q.pathname === '/ir/market') { irMarket().then(json).catch(e => send(res, 502, JSON.stringify({ error: e.message }), 'application/json')); return true; }
  if (q.pathname === '/macro/cot') { cot().then(json).catch(e => send(res, 502, JSON.stringify({ error: e.message }), 'application/json')); return true; }
  if (q.pathname === '/alerts/set' || q.pathname === '/alerts/get' || q.pathname === '/alerts/test') { const env = okxEnv(); if (!env.SYNC_TOKEN || q.searchParams.get('token') !== env.SYNC_TOKEN) return send(res, 401, JSON.stringify({ error: 'bad token' }), 'application/json');
    if (q.pathname === '/alerts/set') { let d; try { d = JSON.parse(b64u(q.searchParams.get('d') || '')); } catch (e) { return send(res, 400, JSON.stringify({ error: 'bad d' }), 'application/json'); } const prev = {}; AL.rules.forEach(r => prev[r.id] = r); AL.tg = d.tg && d.tg.token ? { token: String(d.tg.token), chat: String(d.tg.chat || '') } : null; AL.ntfy = String(d.ntfy || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64); AL.rules = (Array.isArray(d.rules) ? d.rules : []).slice(0, 200).map(r => { const o = { id: String(r.id), sym: String(r.sym || '').toUpperCase(), kind: String(r.kind), v: +r.v, note: String(r.note || '').slice(0, 120), firedAt: prev[String(r.id)] ? prev[String(r.id)].firedAt : null }; if (r.kind === 'lens') { o.tf = /^(15m|1H|4H|1D)$/.test(r.tf) ? r.tf : '1H'; o.side = /^(LONG|SHORT)$/.test(r.side) ? r.side : 'ANY'; o.firedAt = null; const pv = prev[o.id]; if (pv) { o.lastBar = pv.lastBar; o.active = pv.active; o.lastScore = pv.lastScore; } } return o; }).filter(r => r.sym && isFinite(r.v) && /^(above|below|fundAbove|fundBelow|lens)$/.test(r.kind)); alSave(); setTimeout(alertsTick, 500); return json({ ok: true, rules: AL.rules.length, tg: !!AL.tg, ntfy: !!AL.ntfy }); }
    if (q.pathname === '/alerts/test') { notify('✅ Market Analyzer cloud alerts: test message').then(d => json({ ok: true, delivery: d })).catch(e => json({ ok: false, error: e.message })); return true; }
    return json({ rules: AL.rules, fired: AL.fired, lastCheck: AL.lastCheck, tg: !!AL.tg, ntfy: AL.ntfy || '' }); }
  return false; }
const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.method !== 'GET') return send(res, 405, 'GET only');
  const q = new URL(req.url, 'http://x');
  if (q.pathname === '/health') return send(res, 200, JSON.stringify({ ok: true, cache: cache.size, v: 160.5, lens: !!LENS, flow: Object.keys(FLOW.mins).length, alerts: AL.rules.length, okx: !!okxEnv().OKX_KEY, ourbit: !!okxEnv().OURBIT_KEY }), 'application/json');
  if (q.pathname === '/okx/sync') return okxSync(q, res);
  if (v160Routes(q, res) !== false) return;
  let t; try { t = new URL(q.searchParams.get('u')); } catch (e) { return send(res, 400, 'bad u'); }
  if (t.protocol !== 'https:' || !ALLOW.includes(t.hostname) || /private|account|order|withdraw|asset\//i.test(t.pathname)) return send(res, 403, 'not allowed');
  const key = t.toString(), c = cache.get(key);
  if (c && Date.now() - c.t < 10000) return send(res, c.status, c.body, c.type);
  const r = https.get(t, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', accept: 'application/json' }, timeout: 15000 }, up => {
    const chunks = []; up.on('data', d => chunks.push(d)); up.on('end', () => {
      const body = Buffer.concat(chunks), type = up.headers['content-type'] || 'application/json';
      if (up.statusCode === 200) { cache.set(key, { t: Date.now(), status: 200, type, body }); if (cache.size > 2000) cache.delete(cache.keys().next().value); }
      send(res, up.statusCode, body, type);
    });
  });
  r.on('timeout', () => r.destroy(new Error('timeout'))); r.on('error', e => send(res, 502, e.message));
});
server.on('upgrade', (req, sock) => { try { wsUpgrade(req, sock); } catch (e) { try { sock.destroy(); } catch (e2) { } } });
server.listen(PORT, '127.0.0.1', () => console.log('relay on 127.0.0.1:' + PORT));
