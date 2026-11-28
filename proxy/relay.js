#!/usr/bin/env node
/* Market-Analyzer data relay (v140) — plain Node, no dependencies. Runs on the user's VPS behind Caddy (HTTPS).
   GET /?u=<encoded https URL>   (also /u?u=…)   → forwards to an allow-list of public market-data hosts, adds CORS, 10 s cache.
   Why: Ourbit's API has no CORS header and its WAF blocks Cloudflare Workers; a plain server is not blocked. GET only, no keys, no private paths. */
const http = require('http'), https = require('https');
const PORT = +process.env.RELAY_PORT || 8788;
const ALLOW = ['futures.ourbit.com', 'api.ourbit.com', 'www.okx.com', 'api.bybit.com', 'api.bitget.com', 'api.gateio.ws', 'fapi.binance.com'];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' };
const cache = new Map(); // url -> {t, status, type, body}
function send(res, status, body, type) { res.writeHead(status, { ...CORS, 'Content-Type': type || 'text/plain' }); res.end(body); }
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, '');
  if (req.method !== 'GET') return send(res, 405, 'GET only');
  const q = new URL(req.url, 'http://x');
  if (q.pathname === '/health') return send(res, 200, JSON.stringify({ ok: true, cache: cache.size }), 'application/json');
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
}).listen(PORT, '127.0.0.1', () => console.log('relay on 127.0.0.1:' + PORT));
