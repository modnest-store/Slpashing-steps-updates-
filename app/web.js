// Browser version: provides what the Android app's native side provides, backed by IndexedDB.
(()=>{const rows=new Map();let db;
const store=f=>new Promise((ok,no)=>{const t=db.transaction('docs','readwrite');f(t.objectStore('docs'));t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)}).catch(e=>{console.error(e);window.saveFailed?.()});
const day=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
window.Native={web:true,
load:()=>JSON.stringify([...rows]),
put(j){const a=JSON.parse(j);a.forEach(([k,v])=>rows.set(k,v));store(s=>a.forEach(([k,v])=>s.put(v,k)));return true},
remove(j){const a=JSON.parse(j);a.forEach(k=>rows.delete(k));store(s=>a.forEach(k=>s.delete(k)));return true},
reset(){rows.clear();store(s=>s.clear());return true},
checkUpdate(){},installUpdate(){},backupState:()=>'{}',
setupDrive(){const o={app:'zumba-class',v:1,date:day(),config:{},members:[],payments:[],attendance:[]};for(const[k,v]of rows){if(k[0]==='_')continue;const i=k.indexOf('/');if(k.startsWith('config/'))o.config=JSON.parse(v);else o[k.slice(0,i)].push([k.slice(i+1),JSON.parse(v)])}
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download=`splashing-steps-backup-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
// A web page cannot attach a picture to WhatsApp, so the QR picture is copied for the person to paste.
async shareQr(phone,text,png,link){let ok=false;try{const b=Uint8Array.from(atob(png),c=>c.charCodeAt(0));await navigator.clipboard.write([new ClipboardItem({'image/png':new Blob([b],{type:'image/png'})})]);ok=true}catch(e){console.warn(e)}
window.pageNote?.(ok?'QR picture copied. In the WhatsApp chat, press Ctrl+V to add it, then Send.':'The QR picture could not be copied. The message has the UPI ID.');if(!window.open(link,'_blank','noopener')){}},
googleIn(){const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});firebase.auth().signInWithPopup(p).then(()=>window.googleDone()).catch(e=>{
if(/popup-closed|cancelled-popup/.test(e.code))googleFail('cancel','');else googleFail(e.code==='auth/popup-blocked'?'popup':'error',e.code||e.message)})},
googleOut(){}};
const stop=t=>{const s=document.getElementById('state');s.textContent=t;s.hidden=false};
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('splashing-steps',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const start=async()=>{try{db=await open();await new Promise((ok,no)=>{const q=db.transaction('docs').objectStore('docs').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();rows.set(c.key,c.value);c.continue()};q.onerror=()=>no(q.error)});navigator.storage?.persist?.();window.bootApp()}catch(e){console.error(e);stop('This browser could not open its storage. Turn off private mode, or use Chrome.')}};
// Only one tab at a time may hold the unsent changes.
if(navigator.locks)navigator.locks.request('splashing-steps',{ifAvailable:true},l=>{if(!l){stop('Splashing Steps is already open in another tab or window. Use that one, or close it and reload this page.');return}start();return new Promise(()=>{})});else start();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(console.warn)})();
