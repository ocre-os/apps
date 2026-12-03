'use strict';
const $=id=>document.getElementById(id), MiB=1048576, LIMIT=96*MiB, MAX=32*MiB, MAX_COUNT=8;
const queue=[]; let batch=null, importing=false; const batchActive=()=>!!batch&&batch.items.some(x=>['waiting','reading','queued'].includes(x.status)); let stream=null, token='', ready=false, busy=false, capturing=false, opening=false, connecting=false, sent=0, used=0, timer=null, retryDelay=1000, blocked=false, installEvent, cameraRegistration=null, controlled=false, inflight=null;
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
 const canCapture=!batchActive()&&!importing&&controlled&&ready&&!blocked&&!connecting&&stream&&!capturing&&queue.length<MAX_COUNT&&used+MAX<=LIMIT;
 $('shoot').disabled=!canCapture; $('start').disabled=batchActive()||importing||!controlled||!ready||!!stream||opening||connecting; $('stop').disabled=!stream||capturing;
 $('token').disabled=!controlled||connecting; $('connect').disabled=!controlled||connecting;
 $('retry').disabled=!controlled||!ready||busy||connecting||!queue.length; $('discard').disabled=busy||capturing||importing||(!queue.length&&!batchActive());
 $('importFiles').disabled=!controlled||!ready||blocked||busy||capturing||opening||connecting||importing||queue.length>0||batchActive();
 renderBatch();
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
 finally{connecting=false;$('connect').disabled=false;render();pump();advanceBatch()}
};
function stop(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('mode').textContent='Cámara detenida';render()}
$('start').onclick=async()=>{
 if(!isControlled()||!ready||stream||opening||connecting||batchActive()||importing)return;opening=true;render();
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
 const x=queue[0];const headers={'Content-Type':'image/jpeg','X-Capture-Id':x.id,'X-SHA256':x.hash,'X-Captured-At':x.at,'X-Capture-Method':x.method};if(x.batchId)headers['X-Import-Batch']=x.batchId;const r=await request('POST',headers,x.bytes);
 if(!r.ok){if([400,401,403,409,413,415,422,507].includes(r.status))blocked=true;throw Error(r.status===507?'Capacidad del servidor agotada; conserva las fotos y reintenta al liberar espacio.':'Servidor: '+r.status)}
 const j=await r.json();if(!isControlled()||j.id!==x.id||j.sha256!==x.hash||j.bytes!==x.bytes.byteLength||j.status!=='stored')throw Error('Acuse no coincide; se conserva la foto.');
 queue.shift();used-=x.bytes.byteLength;if(x.item){x.item.status='confirmed';x.item.file=null;}sent++;retryDelay=1000;note('Original confirmado por el servidor.');render()
 }}catch(e){note(e.message+(blocked?' · Revisión necesaria.':' · Reintento automático.'));schedule()}finally{busy=false;render();if(!queue.length&&!blocked)advanceBatch()}
}
$('retry').onclick=()=>{blocked=false;retryDelay=1000;pump();advanceBatch();render()};
$('discard').onclick=()=>{if(busy||capturing||importing||!confirm('¿Descartar los envíos pendientes? Las fotos existentes de la galería no se borrarán.'))return;if(batch){for(const item of batch.items)if(['waiting','reading','queued'].includes(item.status)){item.status='cancelled';item.file=null;}}queue.length=0;used=0;blocked=false;clearTimeout(timer);note('Pendientes descartadas por el usuario.');render()};

function renderBatch(){
 const label=$('batchSummary'), list=$('batchItems');if(!batch){label.textContent='Selecciona las fotos JPEG existentes que deseas enviar.';return;}
 const total=batch.items.length, ok=batch.items.filter(x=>x.status==='confirmed').length, failed=batch.items.filter(x=>['rejected','cancelled'].includes(x.status)).length;
 label.textContent=ok+' de '+total+' confirmadas · '+failed+' no enviadas · '+(total-ok-failed)+' pendientes. '+(ok===total?'Todas confirmadas en esta sesión; puedes revisar y eliminar las copias locales manualmente.':'No elimines las fotografías no confirmadas.');
 list.textContent=batch.items.map((x,i)=>(i+1)+'. '+x.name+' — '+({waiting:'pendiente',reading:'leyendo',queued:'en cola',confirmed:'confirmada',rejected:'no enviada: '+x.reason,cancelled:'cancelada'}[x.status]||x.status)).join('\n');
}
$('importFiles').onchange=()=>{
 const input=$('importFiles'),files=Array.from(input.files||[]);input.value='';
 if(!files.length||!isControlled()||!ready||blocked||busy||capturing||opening||connecting||importing||queue.length||batchActive())return;
 if(files.length>200){note('Selecciona hasta 200 fotografías por lote. No se inició ningún envío.');return;}
 stop();batch={id:crypto.randomUUID(),items:files.map(file=>({file,name:file.name,status:'waiting',reason:''}))};
 for(const item of batch.items){const f=item.file;if(f.type!=='image/jpeg'&&!(f.type===''&&/\.jpe?g$/i.test(f.name))){item.status='rejected';item.reason='formato no admitido (solo JPEG)';item.file=null;}else if(!f.size||f.size>MAX){item.status='rejected';item.reason='tamaño inválido o superior a 32 MiB';item.file=null;}}
 render();advanceBatch();
};
async function advanceBatch(){
 if(!isControlled()||!ready||blocked||busy||connecting||capturing||importing||queue.length||!batchActive())return;
 importing=true;render();
 try{
  while(isControlled()&&ready&&!blocked&&!queue.length){
   const item=batch.items.find(x=>x.status==='waiting');if(!item)break;item.status='reading';render();
   try{
    const bytes=await item.file.arrayBuffer();if(bytes.byteLength!==item.file.size||bytes.byteLength>MAX)throw Error('lectura incompleta');
    const digest=await crypto.subtle.digest('SHA-256',bytes),hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    queue.push({id:crypto.randomUUID(),bytes,hash,method:'import-jpeg',at:new Date().toISOString(),batchId:batch.id,item});used+=bytes.byteLength;item.status='queued';item.file=null;
   }catch(e){item.status='rejected';item.reason='no se pudo leer el archivo';item.file=null;}
  }
 }finally{importing=false;render();pump();}
}

window.addEventListener('online',()=>{retryDelay=1000;pump();advanceBatch()});window.addEventListener('offline',()=>{note('Sin conexión. Las fotos pendientes siguen en memoria.');render()});
window.addEventListener('beforeunload',e=>{if(queue.length||capturing||batchActive()||importing){e.preventDefault();e.returnValue=''}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){pump();advanceBatch()}});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('install').hidden=false});
$('install').onclick=async()=>{if(installEvent){await installEvent.prompt();installEvent=null;$('install').hidden=true}};
if('serviceWorker'in navigator&&window.isSecureContext){navigator.serviceWorker.addEventListener('controllerchange',syncControl);navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(reg=>{cameraRegistration=reg;syncControl()}).catch(()=>{note('No se pudo activar el controlador de cámara.');syncControl()})}else note('Se requiere HTTPS y compatibilidad con service workers.');
render();