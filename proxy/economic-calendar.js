'use strict';
/* Pure validation/build helpers for the read-only economic-calendar relay route. */
const ENDPOINT='https://economic-calendar.tradingview.com/events';
const DEFAULT_COUNTRIES=['US','EU','GB','JP','CA','AU','NZ','CH','CN','IN','WW'];
const DAY=864e5,MAX_RANGE=31*DAY;
function readParam(query,key){if(query&&typeof query.get==='function')return query.get(key);return query&&query[key]!=null?String(query[key]):null;}
function parseDate(value,fallback,label){if(value==null||value==='')return fallback;const n=Date.parse(String(value));if(!Number.isFinite(n))throw new Error('invalid calendar '+label);return n;}
function parseCountries(raw){const values=raw==null||raw===''?DEFAULT_COUNTRIES:String(raw).toUpperCase().split(',');const codes=[...new Set(values.map(x=>String(x).trim().toUpperCase()).filter(Boolean))];if(!codes.length||codes.length>20||codes.some(x=>!/^([A-Z]{2}|WW)$/.test(x)))throw new Error('invalid calendar country filter');return codes;}
function buildRequest(query,now=Date.now()){
 const rawFrom=parseDate(readParam(query,'from'),now-DAY,'from'),rawTo=parseDate(readParam(query,'to'),now+7*DAY,'to');
 if(rawTo<=rawFrom||rawTo-rawFrom>MAX_RANGE)throw new Error('calendar range must be positive and no longer than 31 days');
 /* Snap to five-minute buckets so identical near-now requests share the relay's short cache. */
 const bucket=5*60*1000,from=Math.floor(rawFrom/bucket)*bucket,to=Math.ceil(rawTo/bucket)*bucket;
 if(to<=from||to-from>MAX_RANGE)throw new Error('calendar range must be positive and no longer than 31 days');
 const countries=parseCountries(readParam(query,'countries'));const url=new URL(ENDPOINT);
 url.searchParams.set('from',new Date(from).toISOString());url.searchParams.set('to',new Date(to).toISOString());url.searchParams.set('countries',countries.join(','));
 return {url,from,to,countries};
}
function parsePayload(payload,limit=2500){if(!payload||!Array.isArray(payload.result))throw new Error('calendar upstream response has no result array');return payload.result.slice(0,limit);}
module.exports={ENDPOINT,DEFAULT_COUNTRIES,buildRequest,parsePayload};
