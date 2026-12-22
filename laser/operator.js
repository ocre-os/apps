
(()=>{
"use strict";
const root=document.getElementById('ocre-laser-ux'),O=LaserOperator,R=LaserReferences;
const profileKey='ocre-laser-operator-profile-v1',layoutKey='ocre-laser-operator-layout-v1';
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
let profile=O.profile();try{profile=O.profile(JSON.parse(read(profileKey)||'{}'))}catch{}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const profileText=()=>profile.head?[profile.head,profile.power&&profile.power!=='other'?profile.power+' W':'Potencia sin identificar',profile.lens&&profile.lens!=='other'?profile.lens:'Óptica sin identificar'].join(' · '):'Equipo sin identificar · consulta documental';
const docsLink=mode=>'technical.html?view=library&mode='+encodeURIComponent(O.labelFor(mode));
function card(row,open=false){const s=R.sources[row.source];return '<details '+(open?'open':'')+' class="ox-reference" data-reference="'+esc(row.id)+'"><summary>'+esc(row.title)+' · '+esc(s.head)+'</summary><span class="ox-doclabel">REFERENCIA DOCUMENTAL · NO VALIDADA PARA TU EQUIPO</span><p class="ox-source">'+esc(s.name)+' · '+esc(s.power)+(row.lens?' · '+esc(row.lens):' · óptica no indicada')+'<br>'+esc(row.kind)+'</p><div class="ox-values">'+Object.entries(row.values).map(([k,v])=>'<div class="ox-value"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div><p class="ox-source">'+esc(row.missing)+'</p><p class="ox-source"><a href="'+esc(s.url+(row.page?'#page='+row.page:''))+'" target="_blank" rel="noopener noreferrer">Fuente original'+(row.page?' · pág. '+row.page:'')+'</a></p></details>'}
function references(s){const result=O.search({mode:s.mode,values:s.values,profile},R);const exact=[...result.exact].sort((a,b)=>Number(O.identified(b,profile,R))-Number(O.identified(a,profile,R)));let out='<section class="ox-refgroup" aria-label="Referencias documentales"><h3>Parámetros publicados</h3><p>Valores de fuentes originales, no una receta para operar.</p>';
 if(exact.length)out+=exact.map((r,i)=>card(r,i===0&&O.identified(r,profile,R))).join('');
 else out+='<div class="ox-summary">No hay tabla publicada que coincida con los datos del trabajo y el perfil. No se extrapolan parámetros.</div>';
 if(result.general.length)out+='<details><summary>Especificaciones generales ('+result.general.length+')</summary><p>Rangos, límites y ejemplos; no son ajustes de trabajo.</p>'+result.general.map(r=>card(r)).join('')+'</details>';
 if(result.comparison.length)out+='<details><summary>Comparaciones con configuración incompleta ('+result.comparison.length+')</summary><p>Equipo, potencia u óptica no confirmados. No trasladar valores a la máquina.</p>'+result.comparison.map(r=>card(r)).join('')+'</details>';
 return out+'<a class="ox-link" href="'+docsLink(s.mode)+'">Ver biblioteca completa de este proceso</a></section>';}
const defects={Soldar:[['Porosidad','Revisar material, limpieza y protección gaseosa según el procedimiento.'],['Falta de fusión / penetración','Detener el trabajo y comprobar preparación de la unión y procedimiento con el responsable.'],['Deformación o perforación','Detener y revisar espesor y procedimiento.'],['Cordón irregular','Verificar preparación, aporte, posición y técnica del procedimiento.']],Cortar:[['No termina el corte','Detener y comprobar espesor, material y configuración aprobada.'],['Borde irregular','Revisar accesorios y procedimiento.'],['Exceso de afectación térmica','Detener y revisar el procedimiento.']],'Limpiar superficie':[['La capa no se retira','Verificar contaminante, sustrato y procedimiento.'],['Daño al sustrato','Detener y revisar óptica y procedimiento antes de continuar.'],['Remoción irregular','Comprobar sustrato, óptica y procedimiento.']],'Limpiar cordón':[['Se conserva la oxidación','Verificar contaminante y procedimiento.'],['Daño visible al cordón','Detener y solicitar inspección del cordón.'],['Remoción irregular','Revisar configuración y procedimiento.']]};
function diagnostic(s){return '<details class="ox-guide"><summary>Resolver problemas</summary><div class="ox-choices">'+(defects[s.mode]||[]).map(([v],i)=>'<button type="button" class="ox-option" data-defect="'+i+'" aria-pressed="'+(s.defect===i)+'">'+esc(v)+'</button>').join('')+'</div><p class="ox-help" data-diagnostic role="status">'+(s.defect!==null?esc(defects[s.mode]?.[s.defect]?.[1]||''):'Selecciona el defecto que observas.')+'</p></details>'}


function feeder(s){
 if(s.mode!=='Soldar')return '';
 if(s.values.wire!=='Con aporte')return '';
 const F=LaserFeeder,f=s.feeder,alloys=F.alloys[s.values.material]||[];
 const select=(field,label,items)=>'<div class="ox-group"><div class="ox-label">'+esc(label)+'</div><div role="group" aria-label="'+esc(label)+'" class="ox-choices">'+items.map(([v,l])=>'<button type="button" class="ox-option cursor-interaction" data-feeder-field="'+field+'" data-feeder-value="'+esc(v)+'" aria-pressed="'+(f[field]===v)+'">'+esc(l)+'</button>').join('')+'</div></div>';
 const link=id=>'<a href="'+esc(F.sources[id].url)+'" target="_blank" rel="noopener noreferrer">'+esc(F.sources[id].name)+'</a>';
 let out='<section class="ox-refgroup" aria-label="Alimentador de alambre"><h3>Alimentador de alambre</h3>'+select('model','¿Qué alimentador tienes?',[[F.model,'FLAMA · '+F.model],['other','Otro / sin identificar']]);
 if(alloys.length)out+=select('alloy','¿Qué aporte dice el rollo?',alloys.map(v=>[v,v]));
 else out+='<p class="ox-help">Confirma el material de la pieza para seleccionar el aporte.</p>';
 if(f.alloy&&f.alloy!==F.unknown)out+=select('diameter','¿Qué diámetro dice el rollo?',F.diameters.map(v=>[v,v+' mm']));
 if(f.model&&f.alloy&&f.alloy!==F.unknown&&f.diameter){
  const rows=F.lookup(s.values,f);
  out+='<div class="ox-summary"><strong>Preparación del alimentador</strong><p>Ø '+esc(f.diameter)+' mm · '+(s.values.material==='Aluminio'?'Rodillo U y guía de baja fricción para alambre blando.':'Rodillo V liso y guía para alambre sólido duro.')+' Coincidir con el diámetro del rollo. Verifica que FLAMA admita esos accesorios.</p><p class="ox-help">'+link('ipgHardware')+'</p></div><div class="ox-summary" data-feeder-results><strong>Velocidad de aporte · Wire feed speed</strong><p class="ox-help">Comparación de otros equipos, no ajuste autorizado para el tuyo.</p>';
  if(rows.length)out+=rows.map(r=>'<div class="ox-value" data-feeder-reference="'+esc(r.id)+'"><span>'+esc(F.sources[r.source].name)+'</span><strong>'+esc(r.speed)+' cm/min</strong><span>'+esc(r.context)+' · potencia publicada '+esc(r.power)+'</span><span>'+link(r.source)+'</span></div>').join('');
  else out+='<p>No hay coincidencia documental con el material, espesor, aporte, diámetro y gas seleccionados. No se extrapola.</p>';
  out+='</div>';
 }else out+='<p class="ox-help">Elige alimentador, aporte y diámetro para consultar velocidades publicadas.</p>';
 if(f.model===F.model){
  out+='<details class="ox-guide"><summary>Parámetros del FLAMA · pantallas 1 y 2</summary><p>Placa: 0.6–1.6 mm de alambre; 30–600 cm/min. Confirma rodillo, guía y boquilla compatibles. La placa marca 30 cm/min como mínimo; la pantalla fotografiada muestra 25. Verificar antes de usar.</p><p class="ox-doclabel">Sin valores de operación validados para este modelo</p>';
  F.fields.forEach(([en,es],i)=>{if(i===6)out+='<h4>Pantalla 2 · pulso</h4>';if(i===0)out+='<h4>Pantalla 1 · avance</h4>';out+='<div class="ox-value"><span>'+esc(es)+' · '+esc(en)+'</span><strong>'+ (i===0?'Consultar referencias arriba':i>6?'Según modo de pulso autorizado':'Según procedimiento del equipo')+'</strong></div>';});
  out+='<details><summary>Comparación de ajustes auxiliares (otro equipo)</summary><p>Demark documenta para su propio controlador: retardo de 0 ms, retroceso de 10 mm, compensación igual al retroceso y avance/retroceso manual de 300 cm/min como valores habituales. Su controlador de pulso es diferente. No copiar al FLAMA; confirmar sus especificaciones y secuencia.</p><p>'+link('demark')+'</p></details><details><summary>Lecturas de las fotos (no recomendadas)</summary>'+F.fields.map(([name,es,value])=>'<div class="ox-value"><span>'+esc(es)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'<p>No son valores de fábrica confirmados ni ajustes de trabajo.</p></details><p class="ox-help">'+link('flama')+'</p></details>';
 }
 out+='<details><summary>Cómo seleccionar el aporte</summary><p>Usa la clasificación del rollo indicada por el procedimiento. La velocidad también depende del avance, potencia, ancho y unión. Los pulsos del alimentador no son los pulsos del láser ni equivalen a un cordón de escama.</p><p>'+link('ipg')+' · '+link('twi')+' · '+link('miller')+'</p></details></section>';
 return out;
}

const unknown='No sé / no listado';
const modes=[['Soldar','weld','Unir piezas'],['Cortar','cut','Separar piezas'],['Limpiar superficie','clean','Óxido o suciedad'],['Limpiar cordón','seam','Después de soldar']];
const material=[['Acero al carbono','metal'],['Acero inoxidable','inox'],['Aluminio','al'],[unknown,'']];
const pick=(id,label,options)=>({id,label,options:options.map(o=>typeof o==='string'?[o,'']:o)});
const common=[pick('material','¿De qué material es la pieza?',material),pick('thickness','¿Qué espesor tiene?',['0.5 mm','0.8 mm','1 mm','1.5 mm','2 mm','2.5 mm','3 mm','4 mm','5 mm','6 mm','8 mm',unknown])];
const weld=[pick('joint','¿Cómo se unen las piezas?',[['A tope','butt'],['En T','tee'],['Traslapada','lap'],['Esquina','corner'],unknown]),pick('gap','¿Hay separación entre las piezas?',['Sin separación','Hasta 0.5 mm','0.5–1 mm','Más de 1 mm',unknown]),pick('wire','¿Usarás alambre?',['Con aporte','Sin aporte',unknown]),pick('position','¿En qué posición?',['Horizontal / plana','Vertical','Sobre cabeza',unknown]),pick('pattern','¿Qué tipo de cordón pide el trabajo?',[['Continuo','cont'],['Intermitente','interm'],['Puntos','spot'],['Escama','scale'],unknown]),pick('goal','¿Para qué es la unión?',['Fijación simple','Sellado','Unión estructural',unknown]),pick('gas','¿Qué gas está instalado?',['Argón','Nitrógeno','Otro / no sé'])];
const cut=[pick('geometry','¿Qué vas a cortar?',['Recto','Contorno','Perforación',unknown]),pick('gas','¿Qué gas está instalado?',['Nitrógeno','Aire preparado','Otro / no sé']),pick('edge','¿Qué acabado se solicita?',['Borde limpio','Separar material',unknown])];
const clean=[pick('contaminant','¿Qué quieres retirar?',['Óxido superficial','Óxido intenso','Pintura','Grasa / aceite','Óxido de soldadura',unknown]),pick('condition','¿Qué tan adherida está la capa?',['Ligera','Moderada','Gruesa',unknown]),pick('finish','¿Qué resultado quieres?',['Metal limpio','Preparar para pintar','Conservar acabado',unknown])];
function fields(mode){return [...common,...(mode==='Soldar'?weld:mode==='Cortar'?cut:clean)]}
const safety=LaserModel.safety;
function art(a){return a?'<span class="ox-art '+a+'" aria-hidden="true"></span>':''}
function options(f,s){const illustrated=f.options.some(o=>o[1]);return '<div class="ox-group"><div class="ox-label">'+f.label+'</div><div role="group" aria-label="'+f.label+'" class="ox-choices '+(illustrated?'ox-picture':'')+'">'+f.options.map(([v,a])=>'<button type="button" class="ox-option cursor-interaction" data-field="'+f.id+'" data-value="'+v+'" aria-pressed="'+(s.values[f.id]===v)+'">'+art(a)+'<span>'+v+'</span></button>').join('')+'</div></div>'}
function modeButtons(s){return '<div class="ox-grid">'+modes.map(([m,a,desc])=>'<button type="button" class="ox-option ox-mode cursor-interaction" data-mode="'+m+'" '+(O.allowed(m,profile)?'':'disabled aria-disabled="true"')+' aria-pressed="'+(s.mode===m)+'">'+art(a)+'<span>'+m+'</span><span>'+desc+'</span></button>').join('')+'</div>'}
function yes(v){return !!v&&!v.includes('no sé')&&v!==unknown;}
function render(app,s){
 const quick=app.dataset.layout==='quick', fs=fields(s.mode), stages=s.mode==='Soldar'?[fs.slice(0,2),fs.slice(2,4),fs.slice(4,6),fs.slice(6)]:[fs.slice(0,2),fs.slice(2)];
 let body='',footer='';
 const top='<div class="ox-status"><b></b> '+esc(profileText())+'</div>';
 if(s.page==='result'){
  let all=fs.every(f=>yes(s.values[f.id]));
  body='<h2 class="ox-heading">Parámetros y guía</h2><p class="ox-sub">'+esc(s.mode)+' · '+esc(s.values.material)+' · '+esc(s.values.thickness)+'</p>'+top+'<div class="ox-alert" role="status"><b>'+(all?'Sin ajustes validados':'Hay datos por confirmar')+'</b>Consulta los valores documentales. No son ajustes autorizados para el equipo.</div>'+references(s)+feeder(s);
  body+='<details><summary>Resumen del trabajo</summary><p>'+fs.slice(2).map(f=>esc(s.values[f.id]||'Pendiente')).join(' · ')+'</p></details>';
  const guide={Soldar:['Verifica el modo de soldadura y los accesorios del procedimiento aprobado.','Confirma unión, aporte, posición y tipo de cordón con el procedimiento de trabajo.','Revisa fusión, defectos y criterios de aceptación según el procedimiento.'],Cortar:['Verifica el modo de corte, la boquilla y el gas que indica el procedimiento del equipo.','Confirma material, espesor y condiciones de contención del proceso.','Revisa dimensiones, borde y afectación térmica.'],'Limpiar superficie':['Verifica el modo de limpieza y la óptica instalada.','Confirma el sustrato y el contaminante antes de elegir el procedimiento.','Revisa remoción de la capa y que no haya daño al sustrato.'],'Limpiar cordón':['Verifica que el controlador y cabezal admitan limpieza de cordón.','Confirma material, acabado y accesorios según el procedimiento.','Revisa la remoción y el estado del cordón.']}[s.mode]||[];
  const selectedPattern=weld.find(f=>f.id==='pattern').options.find(x=>x[0]===s.values.pattern);
  body+='<details open class="ox-guide"><summary>Guía de operación</summary><ol>'+guide.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+(s.mode==='Soldar'&&selectedPattern?.[1]?'<div class="ox-summary"><strong>Cordón seleccionado: '+esc(selectedPattern[0])+'</strong>'+art(selectedPattern[1])+'<p class="ox-help">La apariencia no demuestra penetración ni resistencia. El procedimiento determina la técnica.</p></div>':'')+'</details>'+diagnostic(s)+'<details><summary>Verificación antes de operar</summary><p>La lista no certifica la seguridad ni autoriza la emisión láser.</p>'+safety.map((t,i)=>'<label class="ox-check"><input type="checkbox" data-check="'+i+'" '+(s.checks[i]?'checked':'')+'><span>'+t+'</span></label>').join('')+'</details>';
  footer='<button class="ox-secondary cursor-interaction" data-action="back">← Editar</button><button class="ox-primary cursor-interaction" data-action="reset">Nuevo trabajo</button>';
 }else if(s.page==='home'&&!quick){
  body=top+'<h2 class="ox-heading">¿Qué vas a hacer?</h2><p class="ox-sub">Selecciona el proceso para consultar sus parámetros.</p>'+modeButtons(s);
  footer='<button class="ox-primary cursor-interaction" data-action="start" '+(s.mode?'':'disabled')+'>Continuar →</button>';
 }else if(quick){
  body=top+'<h2 class="ox-heading">Nuevo trabajo</h2>'+modeButtons(s);
  if(s.mode)body+='<div class="ox-fields">'+fs.map(f=>'<div class="ox-group '+(s.focus===f.id?'ox-expanded':'')+'"><button type="button" class="ox-fieldhead cursor-interaction" data-focus="'+f.id+'" aria-expanded="'+(s.focus===f.id)+'"><span>'+f.label+'</span><small>'+(s.values[f.id]||'Elegir')+' '+(s.focus===f.id?'▴':'▾')+'</small></button>'+(s.focus===f.id?options(f,s):'')+'</div>').join('')+'</div>';
  footer='<button class="ox-secondary cursor-interaction" data-action="reset">Limpiar</button><button class="ox-primary cursor-interaction" data-action="check" '+(s.mode&&fs.every(f=>s.values[f.id])?'':'disabled')+'>Consultar parámetros →</button>';
 }else{
  const current=stages[s.step];body='<div class="ox-progress" aria-label="Paso '+(s.step+1)+' de '+stages.length+'">'+stages.map((_,i)=>'<i class="'+(i<=s.step?'on':'')+'"></i>').join('')+'</div><p class="ox-sub">'+s.mode+' · Paso '+(s.step+1)+' de '+stages.length+'</p><h2 class="ox-heading">'+(s.step===0?'Identifica el material':s.step===1?'Describe el trabajo':s.step===2?'Elige la técnica':'Últimos detalles')+'</h2>'+current.map(f=>options(f,s)).join('');
  footer='<button class="ox-secondary cursor-interaction" data-action="back">← Atrás</button><button class="ox-primary cursor-interaction" data-action="next" '+(current.every(f=>s.values[f.id])?'':'disabled')+'>'+(s.step===stages.length-1?'Consultar parámetros':'Continuar')+' →</button>';
 }
 app.innerHTML='<div class="ox-head"><div class="ox-brand"><img src="icon.svg" alt="" width="30" height="30"><span>OCRE <small>LASER</small></span></div><small>ASISTENTE DE OPERACIÓN</small></div><div class="ox-content" aria-live="polite">'+body+'</div><div class="ox-foot">'+footer+'</div><div class="ox-bottom">Asistente de consulta · No controla el equipo</div>';
}
root.querySelectorAll('.ox-app').forEach(app=>{
 let quick=read(layoutKey)==='quick';app.dataset.layout=quick?'quick':'guided';const s={mode:'',values:{},page:'home',step:0,checks:[false,false,false,false],focus:'material',defect:null,feeder:{}};
 const layoutButtons=[...root.querySelectorAll('[data-layout-choice]')];
 function showLayout(){layoutButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layoutChoice===app.dataset.layout)));}
 showLayout();render(app,s);
 layoutButtons.forEach(b=>b.addEventListener('click',()=>{quick=b.dataset.layoutChoice==='quick';app.dataset.layout=quick?'quick':'guided';write(layoutKey,app.dataset.layout);if(s.page!=='result'){s.page=quick?'home':s.mode?'steps':'home';s.step=0;}showLayout();render(app,s);}));
 const panel=document.getElementById('profile-panel'),toggle=document.getElementById('profile-toggle');
 const controls={head:document.getElementById('profile-head'),power:document.getElementById('profile-power'),lens:document.getElementById('profile-lens')};
 for(const k of Object.keys(controls))controls[k].value=profile[k];
 toggle.addEventListener('click',()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));});
 document.getElementById('profile-save').addEventListener('click',()=>{profile=O.profile(Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value])));const ok=write(profileKey,JSON.stringify(profile));if(s.mode&&!O.allowed(s.mode,profile)){s.mode='';s.values={};s.feeder={};s.page='home';s.step=0;s.focus='material';s.checks=[false,false,false,false];}document.getElementById('profile-message').textContent=ok?'Perfil guardado.':'Perfil usado en esta sesión; no se pudo guardar.';if(ok){panel.hidden=true;toggle.setAttribute('aria-expanded','false');}render(app,s);});
 app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.mode&&O.allowed(b.dataset.mode,profile)){s.mode=b.dataset.mode;s.defect=null;s.values={};s.feeder={};s.focus='material';s.checks=[false,false,false,false];}
 if(b.dataset.focus){s.focus=s.focus===b.dataset.focus?'':b.dataset.focus;}
 if(b.dataset.field){if(['material','wire'].includes(b.dataset.field)&&s.values[b.dataset.field]!==b.dataset.value)s.feeder={};s.values[b.dataset.field]=b.dataset.value;if(quick){const fs=fields(s.mode);const i=fs.findIndex(f=>f.id===b.dataset.field);s.focus=fs[i+1]?.id||'';}s.checks=[false,false,false,false];}
 if(b.dataset.feederField){const k=b.dataset.feederField,v=b.dataset.feederValue;if(k==='alloy'&&s.feeder.alloy!==v)s.feeder.diameter='';s.feeder[k]=v;render(app,s);[...app.querySelectorAll('[data-feeder-field]')].find(x=>x.dataset.feederField===k&&x.dataset.feederValue===v)?.focus({preventScroll:true});return;}
 if(b.dataset.defect!==undefined){const idx=Number(b.dataset.defect);if(defects[s.mode]?.[idx]){s.defect=idx;app.querySelectorAll('[data-defect]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.defect)===idx)));app.querySelector('[data-diagnostic]').textContent=defects[s.mode][idx][1];}return;}
 const action=b.dataset.action;
 if(action==='reset'){s.mode='';s.defect=null;s.values={};s.feeder={};s.page='home';s.step=0;s.focus='material';s.checks=[false,false,false,false];}
 if(action==='start'&&O.allowed(s.mode,profile)){s.page='steps';s.step=0;}
 if(action==='next'){const count=s.mode==='Soldar'?4:2;if(s.step===count-1&&O.allowed(s.mode,profile)&&fields(s.mode).every(f=>s.values[f.id]))s.page='result';else if(s.step<count-1)s.step++;}
 if(action==='check'&&O.allowed(s.mode,profile)&&fields(s.mode).every(f=>s.values[f.id])){s.page='result';}
 
 if(action==='back'){if(s.page==='result')s.page=quick?'home':'steps';else if(s.step>0)s.step--;else s.page='home';}
 render(app,s);
 if(action||b.dataset.mode){app.querySelector('.ox-heading')?.scrollIntoView?.({block:'start'});}
 if(b.dataset.field){const next=[...app.querySelectorAll('[data-field]')].find(x=>x.dataset.field===b.dataset.field&&x.dataset.value===b.dataset.value);if(next)next.focus({preventScroll:true});}
 });
 app.addEventListener('change',e=>{if(e.target.dataset.check!==undefined){s.checks[Number(e.target.dataset.check)]=e.target.checked;}});
});
const status=document.getElementById('offline-status');
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./service-worker.js').then(()=>navigator.serviceWorker.ready).then(()=>{status.textContent='Consulta offline preparada';}).catch(()=>{status.textContent='Consulta offline aún no confirmada';});else status.textContent='Consulta offline no confirmada';
})();
