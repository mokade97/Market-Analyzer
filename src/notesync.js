/* ==== notesync.js (v147): cross-device sync of the symbol notebook through a file in your GitHub repo (default: Lens-Bot/notes.json).
   Why a repo file: the app is static (GitHub Pages, no server), you already have the Lens-Bot repo + Actions bot, and the bot reads
   the same file to evaluate 🔔 conditions while the app is closed. Auth: a fine-grained PAT (Contents: read/write on that one repo)
   stored only on each device (fc_gh_pat). Merge: per note id, newest `u` wins; deletes are tombstones (del:true) kept 30 days so a
   delete on one device wins over a stale copy on the other. Optional passphrase (fc_sync_pass) → AES-GCM encryption of the file
   (repo is public!); the bot needs the same passphrase in secret NOTES_PASSPHRASE to read the conditions. ==== */
(function(){
const LS=k=>localStorage.getItem(k);
const fa=()=>(typeof lang!=='undefined'?lang:(LS('fc_lang')||'fa'))==='fa';
const cfg=()=>({pat:(LS('fc_gh_pat')||'').trim(),repo:(LS('fc_sync_repo')||'mokade97/Lens-Bot').trim(),path:(LS('fc_sync_path')||'notes.json').trim(),pass:(LS('fc_sync_pass')||'').trim(),on:LS('fc_sync_on')!=='0'});
const api=()=>{const c=cfg();return `https://api.github.com/repos/${c.repo}/contents/${c.path}`;};
const hdr=()=>({Authorization:'Bearer '+cfg().pat,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'});
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,''))));
/* ---- crypto (optional) ---- */
async function keyOf(pass,salt){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode('fc-notes:'+salt),iterations:150000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
const bufB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),b64Buf=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function encrypt(obj,pass){const salt=bufB64(crypto.getRandomValues(new Uint8Array(12)));const iv=crypto.getRandomValues(new Uint8Array(12));const k=await keyOf(pass,salt);const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)));return {v:1,enc:true,salt,iv:bufB64(iv),data:bufB64(ct),updated:Date.now()};}
async function decrypt(doc,pass){const k=await keyOf(pass,doc.salt);const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64Buf(doc.iv)},k,b64Buf(doc.data));return JSON.parse(new TextDecoder().decode(pt));}
/* ---- merge ---- */
function merge(local,remote){const out={};const all=new Set([...Object.keys(local||{}),...Object.keys(remote||{})]);const cutoff=Date.now()-30*864e5;
  all.forEach(sym=>{const by={};[...(local[sym]||[]),...(remote[sym]||[])].forEach(n=>{if(!n||!n.id)return;const p=by[n.id];const nu=n.u||n.t||0;if(!p||nu>(p.u||p.t||0)||(nu===(p.u||p.t||0)&&n.del&&!p.del))by[n.id]=n;});
    const arr=Object.values(by).filter(n=>!(n.del&&(n.u||n.t||0)<cutoff));if(arr.length)out[sym]=arr;});return out;}
const localRaw=()=>{try{const o=JSON.parse(LS('fc_notes')||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}};
const sig=o=>JSON.stringify(o);
let sha=null,busy=false,pendingPush=false,lastErr='',lastSync=0,pushT=null;
const status=()=>({on:cfg().on,configured:!!cfg().pat,lastSync,lastErr,busy});
function setStatus(msg,err){lastErr=err?msg:'';document.dispatchEvent(new CustomEvent('fc-notesync',{detail:{msg,err:!!err}}));}
/* ---- pull: fetch remote, merge into local, push back if local had something remote lacked ---- */
async function pull(){const c=cfg();if(!c.pat||!c.on)return false;if(busy){pendingPush=true;return false;}busy=true;try{
  const r=await fetch(api()+'?ref=main&_='+Date.now(),{headers:hdr(),cache:'no-store'});let remote={};
  if(r.status===404){sha=null;}else{if(!r.ok)throw new Error('GitHub '+r.status);const j=await r.json();sha=j.sha;let doc={};try{doc=JSON.parse(b64d(j.content||''));}catch(e){doc={};}
    if(doc.enc){if(!c.pass)throw new Error(fa()?'فایل رمزگذاری شده؛ رمز همگام‌سازی را وارد کنید':'file is encrypted; enter the sync passphrase');doc=await decrypt(doc,c.pass);}
    remote=doc.notes||{};}
  const local=localRaw();const merged=merge(local,remote);
  if(sig(merged)!==sig(local)){localStorage.setItem('fc_notes',JSON.stringify(merged));document.dispatchEvent(new CustomEvent('fc-notes-changed',{detail:{from:'sync'}}));}
  lastSync=Date.now();localStorage.setItem('fc_sync_last',String(lastSync));setStatus('ok');
  busy=false;if(sig(merged)!==sig(remote)||pendingPush){pendingPush=false;await push();}return true;}catch(e){busy=false;setStatus(e.message,true);return false;}}
/* ---- push: write merged local to the repo (retry once on sha conflict) ---- */
async function push(retry){const c=cfg();if(!c.pat||!c.on)return false;if(busy){pendingPush=true;return false;}busy=true;try{
  const notes=localRaw();let doc={v:1,enc:false,updated:Date.now(),device:LS('fc_device')||'',notes};if(c.pass)doc=await encrypt({notes},c.pass);
  const body={message:'notes: sync from app '+new Date().toISOString().slice(0,16),content:b64e(JSON.stringify(doc)),branch:'main'};if(sha)body.sha=sha;
  const r=await fetch(api(),{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},hdr()),body:JSON.stringify(body)});
  if(r.status===409||r.status===422){busy=false;if(retry)throw new Error('conflict');await pull();return true;}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error('GitHub '+r.status+(j.message?' '+j.message:''));}
  const j=await r.json();sha=j.content&&j.content.sha||sha;lastSync=Date.now();localStorage.setItem('fc_sync_last',String(lastSync));setStatus('ok');busy=false;return true;}catch(e){busy=false;setStatus(e.message,true);return false;}}
function schedulePush(){clearTimeout(pushT);pushT=setTimeout(()=>push(),2500);}
/* local edits → push (debounced); remote-origin changes don't loop */
document.addEventListener('fc-notes-changed',e=>{if(e.detail&&e.detail.from==='sync')return;schedulePush();});
let timer=null;function schedule(){clearInterval(timer);timer=null;if(!cfg().pat||!cfg().on)return;timer=setInterval(()=>{if(navigator.onLine)pull();},5*60000);setTimeout(pull,1500);}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&cfg().pat&&cfg().on&&Date.now()-lastSync>60000)pull();});
if(!LS('fc_device'))localStorage.setItem('fc_device',Math.random().toString(36).slice(2,8));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule);else setTimeout(schedule,0);
window.noteSync={cfg,pull,push,merge,status,schedule,encrypt,decrypt,_setSha:s=>{sha=s;}};
})();
