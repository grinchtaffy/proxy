"use strict";
const config={
            apiKey: "AIzaSyBjQ4F-UhswfcW634XUcNqDf3DE0a8O68I",
            authDomain: "chatapp-b0c63.firebaseapp.com",
            databaseURL: "https://chatapp-b0c63-default-rtdb.firebaseio.com",
            projectId: "chatapp-b0c63",
            storageBucket: "chatapp-b0c63.firebasestorage.app",
            messagingSenderId: "920353833960",
            appId: "1:920353833960:web:051f63d23a96b8985f1a5d"
        };
const API='https://livechat-ai.codingboy-ca.workers.dev/livechat-browser/';
const login='https://grinchtaffy.github.io/livechat/?lcBrowserReturn=1';
const gate=document.querySelector('#gate'),status=document.querySelector('#status'),request=document.querySelector('#request'),retry=document.querySelector('#retry');
let auth,db,user,device,frame,prefs={},refs=[],timer,version=0,busy=false,queued=false,ready=false;
function close(message){frame?.remove();frame=null;gate.hidden=false;status.textContent=message;}
function clean(){version++;clearInterval(timer);for(const [r,f] of refs)r.off('value',f);refs=[];frame?.remove();frame=null;request.hidden=true;}
function watch(path,cb){const r=db.ref(path);r.on('value',cb,()=>{});refs.push([r,cb]);}
function sendPrefs(){frame?.contentWindow?.postMessage({type:'lc-browser-prefs',prefs},new URL(API).origin);document.body.classList.toggle('light',!prefs.darkMode);}
async function call(action,u){const token=await u.getIdToken();const response=await fetch(API+action,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({device}),cache:'no-store',signal:AbortSignal.timeout(15000)});return await response.json();}
function mount(ticket){frame=document.createElement('iframe');frame.name='lc-browser-'+crypto.randomUUID();frame.title='LiveChat Browser';frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-modals allow-pointer-lock allow-presentation');frame.allow='fullscreen; autoplay; clipboard-read; clipboard-write';document.body.append(frame);const form=document.createElement('form');form.method='POST';form.action=API+'render';form.target=frame.name;const input=document.createElement('input');input.name='ticket';input.value=ticket;form.append(input);form.hidden=true;document.body.append(form);form.submit();form.remove();gate.hidden=true;}
async function check(){if(!user)return;if(busy){queued=true;return;}busy=true;const v=version,u=user;try{const result=await call(frame?'status':'launch',u);if(v!==version)return;retry.hidden=true;request.hidden=true;if(!result.allowed){close(result.error||'Access denied');request.hidden=!!result.banned||!/approval/.test(result.error||'');retry.hidden=false;return;}prefs=result.prefs||{};if(!frame&&result.ticket)mount(result.ticket);sendPrefs();}catch(e){if(v===version){close('Could not verify access. Please retry.');retry.hidden=false;}}finally{busy=false;if(queued){queued=false;check();}}}
function active(r){return r&&(r.permanent===true||!r.expiresAt||r.expiresAt>Date.now());}
function banWatch(s){if(active(s.val())){version++;close('Access denied: LiveChat Browser is banned for this account or installation.');}check();}
window.addEventListener('message',e=>{if(e.origin===new URL(API).origin&&e.source===frame?.contentWindow&&e.data?.type==='lc-browser-ready')sendPrefs();});
retry.onclick=check;request.onclick=async()=>{if(!user)return;request.disabled=true;try{const r=db.ref('livechatBrowser/requests/'+user.uid);const old=(await r.once('value')).val();if(old){status.textContent='Access request: '+old.status+'. An admin must review or reset it.';}else{await r.set({status:'pending',createdAt:firebase.database.ServerValue.TIMESTAMP});status.textContent='Access requested. An admin will review it.';}}catch(e){status.textContent='Could not send request. Try again later.';}finally{request.disabled=false;}};
try{firebase.initializeApp(config);try{firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider('6LdcyhsuAAAAAHFHOZmCRjoqwufT3M3X9qY0rDnD'),true);}catch{}auth=firebase.auth();db=firebase.database();device=localStorage.getItem('chatapp.deviceId.v1');if(!device){device=crypto.randomUUID();localStorage.setItem('chatapp.deviceId.v1',device);}if(!/^[A-Za-z0-9_-]{12,100}$/.test(device))throw Error('Browser storage unavailable');auth.onAuthStateChanged(u=>{clean();user=u;if(!u){location.replace(login);return;}gate.hidden=false;status.textContent='Checking access…';watch('livechatBrowser/accountBans/'+u.uid,banWatch);watch('livechatBrowser/deviceBans/'+device,banWatch);for(const path of ['livechatBrowser/everyone','livechatBrowser/grants/'+u.uid,'users/'+u.uid+'/prefs'])watch(path,()=>check());timer=setInterval(check,30000);check();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});}catch(e){close('LiveChat Browser could not initialize. Enable browser storage and reload.');}
