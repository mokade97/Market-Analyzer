#!/usr/bin/env node
/* Market-Analyzer data relay (v152) — plain Node, no dependencies. Runs on the user's VPS behind Caddy (HTTPS).
   GET /?u=<encoded https URL>   (also /u?u=…)   → forwards to an allow-list of public market-data hosts, adds CORS, 10 s cache.
   Why: Ourbit's API has no CORS header and its WAF blocks Cloudflare Workers; a plain server is not blocked. GET only, no keys, no private paths. */
const http = require('http'), https = require('https'), crypto = require('crypto');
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
const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.method !== 'GET') return send(res, 405, 'GET only');
  const q = new URL(req.url, 'http://x');
  if (q.pathname === '/health') return send(res, 200, JSON.stringify({ ok: true, cache: cache.size, okx: !!okxEnv().OKX_KEY, ourbit: !!okxEnv().OURBIT_KEY }), 'application/json');
  if (q.pathname === '/okx/sync') return okxSync(q, res);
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
