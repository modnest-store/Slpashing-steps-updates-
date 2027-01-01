// Browser version: provides what the Android app's native side provides, backed by IndexedDB.
(()=>{const rows=new Map();let db,pic,mob,cap,tok='',tokEnd=0;
// Google's own sign-in window. It returns straight to this page, so it also works where Safari blocks Firebase's in-between page.
const askGoogle=(client,scope,o)=>new Promise((ok,no)=>{const err=c=>no(Object.assign(new Error(c),{code:c}));if(!window.google?.accounts?.oauth2){loadGoogle();return err('google-not-loaded')}
google.accounts.oauth2.initTokenClient({client_id:client,scope,...o,callback:r=>r.error?err(r.error):ok(r.access_token),error_callback:e=>err(e.type||'unknown')}).requestAccessToken()});
const loadGoogle=()=>{if(document.getElementById('gis'))return;const s=document.createElement('script');s.id='gis';s.async=true;s.src='https://accounts.google.com/gsi/client';s.onerror=()=>s.remove();document.head.append(s)};
loadGoogle();addEventListener('online',loadGoogle);
const store=f=>new Promise((ok,no)=>{const t=db.transaction('docs','readwrite');f(t.objectStore('docs'));t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)}).catch(e=>{console.error(e);window.saveFailed?.()});
const day=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
window.Native={web:true,
load:()=>JSON.stringify([...rows]),
put(j){const a=JSON.parse(j);a.forEach(([k,v])=>rows.set(k,v));store(s=>a.forEach(([k,v])=>s.put(v,k)));return true},
remove(j){const a=JSON.parse(j);a.forEach(k=>rows.delete(k));store(s=>a.forEach(k=>s.delete(k)));return true},
reset(){rows.clear();store(s=>s.clear());return true},
checkUpdate(){},installUpdate(){},backupState:()=>{try{return JSON.stringify({last:localStorage['drive:'+(firebase.auth().currentUser?.email||'')]||''})}catch{return'{}'}},
// Saves one file a day in the owner's own Google Drive. The permission covers only files this app made.
async setupDrive(){const u=firebase.auth().currentUser;if(!u)return pageNote('Sign in with Google first.');const SC='https://www.googleapis.com/auth/drive.file',say=window.pageNote;let step='';
try{if(!tok||Date.now()>tokEnd){const t=await askGoogle(window.googleClient,'openid email '+SC,{login_hint:u.email,prompt:''}),who=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{authorization:'Bearer '+t}}).then(r=>r.json());if((who.email||'').toLowerCase()!==u.email.toLowerCase())throw Object.assign(new Error('user'),{code:'auth/user-mismatch'});tok=t;tokEnd=Date.now()+3e6}
say('Saving to Google Drive…');const call=async(url,o={})=>{const r=await fetch('https://www.googleapis.com/'+url,{...o,headers:{authorization:'Bearer '+tok,...o.headers}});const j=await r.json().catch(()=>({}));if(!r.ok){if(r.status===401)tok='';step=j.error?.errors?.[0]?.reason||j.error?.status||String(r.status);throw new Error(step)}return j};
const find=q=>call('drive/v3/files?fields=files(id)&q='+encodeURIComponent(q+' and trashed=false')).then(r=>r.files[0]?.id),J={'content-type':'application/json'},F='application/vnd.google-apps.folder';
const dir=await find(`name='Splashing Steps backup' and mimeType='${F}'`)||(await call('drive/v3/files',{method:'POST',headers:J,body:JSON.stringify({name:'Splashing Steps backup',mimeType:F})})).id;
const name=`splashing-steps-backup-${day()}.json`,id=await find(`name='${name}' and '${dir}' in parents`)||(await call('drive/v3/files',{method:'POST',headers:J,body:JSON.stringify({name,parents:[dir],mimeType:'application/json'})})).id;
const body=this.backupFile(),r=await call(`upload/drive/v3/files/${id}?uploadType=media&fields=size`,{method:'PATCH',headers:J,body});if(+r.size!==new Blob([body]).size)throw new Error('size');
localStorage['drive:'+u.email]=day();backupDone(true)}
catch(e){console.warn('drive',step,e);if(/popup_closed|access_denied/.test(e.code))return;say(e.code==='popup_failed_to_open'?'The browser blocked the Google window. Allow pop-ups for this site, then try again.':/accessNotConfigured|SERVICE_DISABLED/.test(step)?'Google Drive is not switched on for this app yet.':/insufficient/i.test(step)?'Tick the Google Drive box in the Google window, then try again.':e.code==='auth/user-mismatch'?'Choose the same Google account you signed in with.':'Backup was not saved. Check the internet and try again.');if(/insufficient/i.test(step))tok=''}},
// iPhone drops the picture when text is shared with it, so the text is copied, ready to paste as the caption.
async sendPic(){const say=window.pageNote;if(mob){const and=/Android/.test(navigator.userAgent);if(!and)navigator.clipboard?.writeText(cap).catch(e=>console.warn(e));return navigator.share(and?{files:[pic],text:cap}:{files:[pic]}).catch(e=>{if(e.name!=='AbortError'){console.warn(e);say('The picture could not be shared. Press and hold the picture to copy it.')}})}
try{await navigator.clipboard.write([new ClipboardItem({'image/png':pic})]);say('QR picture copied. Press Ctrl+V in the chat.')}catch(e){console.warn(e);say('The picture could not be copied. Right-click the picture and choose Copy image.')}},
backupFile(){const o={app:'zumba-class',v:1,date:day(),config:{},members:[],payments:[],attendance:[]};for(const[k,v]of rows){if(k[0]==='_')continue;const i=k.indexOf('/');if(k.startsWith('config/'))o.config=JSON.parse(v);else o[k.slice(0,i)].push([k.slice(i+1),JSON.parse(v)])}
return JSON.stringify(o)},
downloadBackup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([this.backupFile()],{type:'application/json'}));a.download=`splashing-steps-backup-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)},
// A web page cannot attach a picture to WhatsApp, so the QR picture is copied for the person to paste.
async shareQr(phone,text,png,link,name){pic=new File([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],'Fees-QR.png',{type:'image/png'});mob=this.phone();
window.pageSend(link,URL.createObjectURL(pic),mob,name,cap=text,mob&&!/Android/.test(navigator.userAgent));if(!mob)this.sendPic()},
// An iPad calls itself a Macintosh, but it has a touch screen.
phone(){const ua=navigator.userAgent;return(/iPhone|iPad|iPod|Android/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)&&!!navigator.canShare?.({files:[new File(['x'],'a.png',{type:'image/png'})]})},
googleIn(client){askGoogle(client,'openid email profile',{prompt:'select_account'}).then(t=>firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null,t))).then(()=>window.googleDone()).catch(e=>{
console.warn('sign-in',e);googleFail(/popup_closed|access_denied/.test(e.code)?'cancel':e.code==='popup_failed_to_open'?'popup':'error',e.code||e.message)})},
googleOut(){}};
const stop=t=>{const s=document.getElementById('state');s.textContent=t;s.hidden=false};
const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('splashing-steps',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const start=async()=>{try{db=await open();await new Promise((ok,no)=>{const q=db.transaction('docs').objectStore('docs').openCursor();q.onsuccess=()=>{const c=q.result;if(!c)return ok();rows.set(c.key,c.value);c.continue()};q.onerror=()=>no(q.error)});navigator.storage?.persist?.();window.bootApp()}catch(e){console.error(e);stop('This browser could not open its storage. Turn off private mode, or use Chrome.')}};
// Only one tab at a time may hold the unsent changes.
if(navigator.locks)navigator.locks.request('splashing-steps',{ifAvailable:true},l=>{if(!l){stop('Splashing Steps is already open in another tab or window. Use that one, or close it and reload this page.');return}start();return new Promise(()=>{})});else start();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(console.warn)})();
