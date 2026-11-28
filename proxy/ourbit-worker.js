/* Market-Analyzer data proxy (v139) — Cloudflare Worker, free tier.
   Why: Ourbit's public API has no Access-Control-Allow-Origin header, so a browser/PWA cannot call it directly. This worker forwards
   GET requests to an allow-list of public market-data hosts, adds CORS and a short edge cache. No keys, no private endpoints.
   Deploy: dash.cloudflare.com → Workers & Pages → Create → paste this file → Deploy → copy the https://….workers.dev URL into the app
   (Screener tab → data source "Ourbit" → proxy URL). Usage: https://<worker>/?u=<encoded full URL>  */
const ALLOW = ['futures.ourbit.com', 'api.ourbit.com', 'www.okx.com', 'api.bybit.com', 'api.bitget.com', 'api.gateio.ws', 'fapi.binance.com'];
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET') return new Response('GET only', { status: 405, headers: CORS });
    const u = new URL(req.url).searchParams.get('u');
    let target; try { target = new URL(u); } catch (e) { return new Response('bad u', { status: 400, headers: CORS }); }
    if (target.protocol !== 'https:' || !ALLOW.includes(target.hostname)) return new Response('host not allowed', { status: 403, headers: CORS });
    if (/private|account|order|withdraw|asset\//i.test(target.pathname)) return new Response('public endpoints only', { status: 403, headers: CORS });
    const cache = caches.default; const key = new Request(target.toString(), { method: 'GET' });
    let res = await cache.match(key);
    if (!res) {
      res = await fetch(target.toString(), { headers: { 'user-agent': 'Mozilla/5.0 (market-analyzer proxy)', 'accept': 'application/json' }, cf: { cacheTtl: 10 } });
      res = new Response(res.body, res); res.headers.set('cache-control', 'public, max-age=10');
      try { await cache.put(key, res.clone()); } catch (e) {}
    }
    res = new Response(res.body, res); Object.entries(CORS).forEach(([k, v]) => res.headers.set(k, v)); return res;
  }
};
