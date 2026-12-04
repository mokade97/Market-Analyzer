'use strict';
/* Read-only RSS/Atom + public Telegram feed fetcher for the Market Analyzer relay.
   Deliberately not a general-purpose proxy: only HTTPS RSS/Atom URLs and public t.me/s/<channel> pages,
   public IPv4 DNS answers, no credentials/custom ports, short timeouts, small bodies, bounded concurrency and cache. */
const https = require('https');
const dns = require('dns').promises;
const net = require('net');

const CACHE_MS = 5 * 60 * 1000;
const MAX_CACHE = 160;
const MAX_BODY = 1024 * 1024;
const MAX_ACTIVE = 6;
const cache = new Map();
let active = 0;

function error(status, message) { const e = new Error(message); e.status = status; return e; }

function isPublicIPv4(address) {
  if (net.isIP(address) !== 4) return false;
  const [a, b, c, d] = address.split('.').map(Number);
  if ([a, b, c, d].some(x => !Number.isInteger(x) || x < 0 || x > 255)) return false;
  // Reject unspecified, private, loopback, link-local, carrier-grade NAT, benchmark,
  // documentation, multicast, and other special-use ranges.
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 192 && b === 0) return false;
  if (a === 192 && b === 2) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  if (a === 255 && b === 255 && c === 255 && d === 255) return false;
  return true;
}

function isFeedPath(url) {
  const p = url.pathname.toLowerCase();
  if (/\.(?:xml|rss|atom|rdf)$/.test(p)) return true;
  if (/(?:^|\/)(?:rss|rss2|atom|feed|feeds)(?:[-_.][a-z0-9_-]+)?(?:\/|$)/.test(p)) return true;
  for (const k of ['feed', 'format', 'output', 'type']) {
    const v = url.searchParams.get(k);
    if (v && /^(?:rss|rss2|atom|xml)$/i.test(v)) return true;
  }
  return false;
}

function normalizeInput(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 2048) throw error(400, 'A valid HTTPS feed URL is required.');
  let u;
  try { u = new URL(value.trim()); } catch (_) { throw error(400, 'The source URL is invalid.'); }
  if (u.protocol !== 'https:') throw error(400, 'Only HTTPS sources are supported.');
  if (u.username || u.password) throw error(400, 'URLs with embedded credentials are not allowed.');
  if (u.port && u.port !== '443') throw error(400, 'Only the standard HTTPS port is supported.');
  u.hash = '';
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host || !host.includes('.') || net.isIP(host) || host.includes(':') || host === 'localhost' || /\.(?:localhost|local|internal|test|invalid)$/.test(host)) {
    throw error(403, 'The source host is not allowed.');
  }
  u.hostname = host;
  const telegramHost = host === 't.me' || host === 'telegram.me';
  if (telegramHost) {
    const m = /^\/s\/([A-Za-z0-9_]{5,64})\/?$/.exec(u.pathname);
    if (!m || u.search) throw error(400, 'Use a public Telegram channel URL such as https://t.me/s/channelname.');
    u.pathname = '/s/' + m[1];
    return { url: u, kind: 'telegram' };
  }
  return { url: u, kind: isFeedPath(u) ? 'rss' : 'website' };
}

async function resolvePublicIPv4(host) {
  let rows;
  try { rows = await dns.lookup(host, { all: true, family: 4, verbatim: true }); }
  catch (_) { throw error(502, 'The source host could not be resolved to a public IPv4 address.'); }
  if (!rows.length || rows.some(r => !isPublicIPv4(r.address))) throw error(403, 'The source host must resolve only to public IPv4 addresses.');
  return rows[0].address;
}

function requestOnce(url, kind) {
  return resolvePublicIPv4(url.hostname).then(address => new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn, value) => { if (settled) return; settled = true; fn(value); };
    const accept = kind === 'telegram' || kind === 'website'
      ? 'text/html, text/plain;q=0.8'
      : 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/plain;q=0.8, */*;q=0.1';
    const options = {
      hostname: url.hostname, port: 443, path: url.pathname + url.search, method: 'GET', agent: false,
      servername: url.hostname, timeout: 12000,
      // Pin the TLS connection to the validated DNS answer to prevent DNS-rebinding SSRF.
      lookup: (_host, opts, cb) => {
        if (typeof opts === 'function') { cb = opts; opts = {}; }
        if (opts && opts.all) return cb(null, [{ address, family: 4 }]);
        cb(null, address, 4);
      },
      headers: { 'User-Agent': 'MarketAnalyzer-News/1.0', Accept: accept, 'Accept-Encoding': 'identity' }
    };
    const req = https.request(options, res => {
      const code = +res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(code)) {
        const location = res.headers.location;
        res.resume();
        return done(resolve, { redirect: location || null });
      }
      if (code < 200 || code >= 300) { res.resume(); return done(reject, error(502, 'The source returned HTTP ' + code + '.')); }
      const contentType = String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const typeOk = kind === 'telegram' || kind === 'website'
        ? contentType === 'text/html' || contentType === 'text/plain'
        : /(?:xml|rss|atom)/.test(contentType) || contentType === 'text/plain';
      if (!typeOk) { res.resume(); return done(reject, error(415, 'The website did not return an RSS/Atom feed.')); }
      const declared = +(res.headers['content-length'] || 0);
      if (declared > MAX_BODY) { res.resume(); return done(reject, error(413, 'The source response is too large.')); }
      const chunks = []; let size = 0;
      res.on('data', chunk => {
        size += chunk.length;
        if (size > MAX_BODY) {
          res.destroy(); req.destroy();
          return done(reject, error(413, 'The source response is too large.'));
        }
        chunks.push(chunk);
      });
      res.on('end', () => done(resolve, { body: Buffer.concat(chunks).toString('utf8'), contentType }));
      res.on('error', e => done(reject, error(502, e && e.code === 'ETIMEDOUT' ? 'The source timed out.' : 'The source response could not be read.')));
    });
    req.on('timeout', () => req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
    req.on('error', e => done(reject, error(502, e && e.code === 'ETIMEDOUT' ? 'The source timed out.' : 'The source request failed.')));
    req.end();
  }));
}

async function download(info, redirects) {
  const result = await requestOnce(info.url, info.kind);
  if (!Object.prototype.hasOwnProperty.call(result, 'redirect')) return { url: info.url.href, kind: info.kind, contentType: result.contentType, body: result.body };
  if (!result.redirect) throw error(502, 'The source redirect was invalid.');
  if (redirects >= 3) throw error(502, 'The source redirected too many times.');
  let target;
  try { target = normalizeInput(new URL(result.redirect, info.url).href); }
  catch (e) { throw error(e.status || 400, 'The source redirected to an unsupported URL.'); }
  if (target.kind !== info.kind && !(info.kind === 'website' && target.kind === 'rss')) throw error(403, 'The source redirect changed feed type.');
  return download(target, redirects + 1);
}

function decodeHtml(value) {
  return String(value).replace(/&amp;/gi, '&').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(0x10ffff, +n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(0x10ffff, parseInt(n, 16)))).replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'");
}
function discoverFeed(html, pageUrl) {
  const tags = String(html).match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = {};
    tag.replace(/^<link\b|\/?\s*>$/gi, '').replace(/([a-z_:][-a-z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi, (_, k, a, b, c) => { attrs[k.toLowerCase()] = decodeHtml(a ?? b ?? c ?? ''); return ''; });
    if (!String(attrs.rel || '').toLowerCase().split(/\s+/).includes('alternate')) continue;
    if (!/(?:rss|atom|xml)/i.test(attrs.type || '')) continue;
    if (!attrs.href) continue;
    try { const candidate = normalizeInput(new URL(attrs.href, pageUrl).href); if (candidate.kind === 'rss') return candidate.url.href; } catch (_) { }
  }
  return '';
}

async function fetchNewsFeed(input) {
  const info = normalizeInput(input);
  const key = info.url.href;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return Object.assign({ cached: true }, hit.data);
  if (active >= MAX_ACTIVE) throw error(429, 'The relay is busy fetching other news feeds. Try again shortly.');
  active++;
  try {
    let data = await download(info, 0);
    if (data.kind === 'website') {
      const feedUrl = discoverFeed(data.body, data.url);
      if (!feedUrl) throw error(422, 'No RSS/Atom feed was found on this website. Enter the direct feed URL instead.');
      data = await download(normalizeInput(feedUrl), 0);
    }
    const record = { t: Date.now(), data };
    cache.set(key, record);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    return Object.assign({ cached: false }, data);
  } finally { active--; }
}

module.exports = { fetchNewsFeed, normalizeInput, isFeedPath, isPublicIPv4, discoverFeed };
