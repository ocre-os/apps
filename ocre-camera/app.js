'use strict';
const $=id=>document.getElementById(id), MiB=1048576, LIMIT=96*MiB, MAX=32*MiB, MAX_COUNT=8;
const queue=[]; let stream=null, token='', ready=false, busy=false, capturing=false, opening=false, connecting=false, sent=0, used=0, timer=null, retryDelay=1000, blocked=false, installEvent, cameraRegistration=null, controlled=false, inflight=null;
const endpoint=new URL('receive.php',location.href);
const expectedScope=new URL('./',location.href).href, expectedWorker=new URL('sw.js',expectedScope).href;
function isControlled(){return !!(window.isSecureContext&&cameraRegistration?.scope===expectedScope&&navigator.serviceWorker?.controller?.scriptURL===expectedWorker)}
function syncControl(){
 const next=isControlled(); if(!next){if(controlled){ready=false;token='';clearTimeout(timer);inflight?.abort();$('token').value='';stop();} $('connection').textContent='Esperando el controlador exclusivo de OCRE Camera. No introduzcas la clave; vuelve a abrir la aplicación si persiste.';}
 else if(!controlled){$('connection').textContent='Controlador de cámara activo. Introduce la clave de recepción.';}
 controlled=next;render();
}
function note(s){$('message').textContent=s}
function render(){
 const canCapture=controlled&&ready&&!blocked&&!connecting&&stream&&!capturing&&queue.length<MAX_COUNT&&used+MAX<=LIMIT;
 $('shoot').disabled=!canCapture; $('start').disabled=!controlled||!ready||!!stream||opening||connecting; $('stop').disabled=!stream||capturing;
 $('token').disabled=!controlled||connecting; $('connect').disabled=!controlled||connecting;
 $('retry').disabled=!controlled||!ready||busy||connecting||!queue.length; $('discard').disabled=busy||capturing||!queue.length;
 $('counts').textContent=sent+' recibidas · '+queue.length+' pendientes';
 $('memory').value=used/MiB; const label=$('state');
 label.textContent=!controlled?'Controlador pendiente':connecting?'Verificando receptor…':!ready?'Sin conectar':blocked?'Envío bloqueado':queue.length>=MAX_COUNT||used+MAX>LIMIT?'Memoria llena · captura bloqueada':queue.length?(busy?'Enviando…':'Pendientes en memoria'):capturing?'Capturando…':'Sin pendientes';
 label.dataset.state=!controlled||blocked?'error':ready&&!queue.length?'ok':'pending';
}
async function request(method,headers={},body,secret=token){
 if(!isControlled())throw Error('Controlador de cámara no disponible.');
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),45000);inflight=controller;
 try{const response=await fetch(endpoint,{method,headers:{'X-OCRE-Token':secret,...headers},body,cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});if(!isControlled())throw Error('Controlador de cámara cambió; conserva la cola.');return response}finally{clearTimeout(timeout);if(inflight===controller)inflight=null}
}
$('connect').onclick=async()=>{
 if(!isControlled()){syncControl();return}
 if(busy||capturing||opening||connecting){note('Espera a que termine la operación actual.');return}
 const candidate=$('token').value.trim(); if(!candidate)return;
 connecting=true;clearTimeout(timer);$('connect').disabled=true;render(); try{const r=await request('GET',{},undefined,candidate);if(!r.ok)throw Error('Recepción no disponible ('+r.status+')');const j=await r.json();if(j.status!=='ready'||!isControlled())throw Error('Respuesta de recepción incorrecta o controlador cambió');
 token=candidate;ready=true;blocked=false;$('token').value='';$('connection').textContent='Receptor autenticado y disponible.';note(queue.length?'Clave validada; reanudando envíos.':'Abre la cámara.');}
 catch(e){$('connection').textContent=e.message;if(!ready)stop()}
 finally{connecting=false;$('connect').disabled=false;render();pump()}
};
function stop(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('mode').textContent='Cámara detenida';render()}
$('start').onclick=async()=>{
 if(!isControlled()||!ready||stream||opening||connecting)return;opening=true;render();
 try{if(!navigator.mediaDevices?.getUserMedia)throw Error('La cámara necesita HTTPS y un navegador compatible.');
 stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
 if(!isControlled()){stop();throw Error('Controlador cambió durante apertura.');}
 $('video').srcObject=stream;await $('video').play();const t=stream.getVideoTracks()[0];t.addEventListener('ended',stop,{once:true});
 $('mode').textContent=$('video').videoWidth+' × '+$('video').videoHeight+' · vista previa';note('Lista para capturar.');
 }catch(e){stop();note('Cámara: '+e.message)}finally{opening=false;render()}
};
$('stop').onclick=stop;
async function capture(){
 const t=stream.getVideoTracks()[0]; if(typeof ImageCapture==='function'){
 try{const blob=await new ImageCapture(t).takePhoto();if(blob.type==='image/jpeg')return {blob,method:'takePhoto'}}catch(e){note('Captura directa no disponible; usando vista previa.')}
 }
 const v=$('video'),canvas=document.createElement('canvas');canvas.width=v.videoWidth;canvas.height=v.videoHeight;
 try{if(!canvas.width||!canvas.height)throw Error('La cámara aún no está lista.');canvas.getContext('2d').drawImage(v,0,0);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));if(!blob)throw Error('No se pudo capturar.');return {blob,method:'preview-jpeg'}}finally{canvas.width=0;canvas.height=0}
}
$('shoot').onclick=async()=>{
 if($('shoot').disabled)return;capturing=true;render();
 try{const {blob,method}=await capture();if(blob.size>MAX)throw Error('Captura supera 32 MiB; no se conservó. Reduce resolución en esta etapa.');
 const bytes=await blob.arrayBuffer();const digest=await crypto.subtle.digest('SHA-256',bytes);
 const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 queue.push({id:crypto.randomUUID(),bytes,hash,method,at:new Date().toISOString()});used+=bytes.byteLength;note(method==='takePhoto'?'Captura directa en cola.':'Captura de vista previa en cola.');}
 catch(e){note('Captura fallida: '+e.message)}finally{capturing=false;render();pump()}
};
function schedule(){clearTimeout(timer);if(!controlled||!queue.length||blocked)return;timer=setTimeout(pump,retryDelay);retryDelay=Math.min(retryDelay*2,30000)}
async function pump(){
 if(!isControlled()||busy||connecting||!ready||blocked||!queue.length)return;clearTimeout(timer);
 if(!navigator.onLine){note('Sin conexión. Mantén abierta la app.');schedule();render();return}
 busy=true;render();try{while(queue.length){
 const x=queue[0];const r=await request('POST',{'Content-Type':'image/jpeg','X-Capture-Id':x.id,'X-SHA256':x.hash,'X-Captured-At':x.at,'X-Capture-Method':x.method},x.bytes);
 if(!r.ok){if([400,401,403,409,413,415,422,507].includes(r.status))blocked=true;throw Error(r.status===507?'Capacidad del servidor agotada; conserva las fotos y reintenta al liberar espacio.':'Servidor: '+r.status)}
 const j=await r.json();if(!isControlled()||j.id!==x.id||j.sha256!==x.hash||j.bytes!==x.bytes.byteLength||j.status!=='stored')throw Error('Acuse no coincide; se conserva la foto.');
 queue.shift();used-=x.bytes.byteLength;sent++;retryDelay=1000;note('Original confirmado por el servidor.');render()
 }}catch(e){note(e.message+(blocked?' · Revisión necesaria.':' · Reintento automático.'));schedule()}finally{busy=false;render()}
}
$('retry').onclick=()=>{blocked=false;retryDelay=1000;pump();render()};
$('discard').onclick=()=>{if(busy||capturing||!confirm('¿Eliminar definitivamente las capturas no confirmadas?'))return;queue.length=0;used=0;blocked=false;clearTimeout(timer);note('Pendientes descartadas por el usuario.');render()};
window.addEventListener('online',()=>{retryDelay=1000;pump()});window.addEventListener('offline',()=>{note('Sin conexión. Las fotos pendientes siguen en memoria.');render()});
window.addEventListener('beforeunload',e=>{if(queue.length||capturing){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pump()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});
$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}};
if('serviceWorker'in navigator&&window.isSecureContext){navigator.serviceWorker.addEventListener('controllerchange',syncControl);navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{cameraRegistration=reg;syncControl()}).catch(()=>{note('No se pudo activar el controlador de cámara.');syncControl()})}else note('Se requiere HTTPS y compatibilidad con service workers.');
render();