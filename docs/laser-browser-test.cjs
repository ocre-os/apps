// Run with LASER_PLAYWRIGHT_MODULE=/path/to/playwright and optional LASER_CHROMIUM=/path/to/executable
const {chromium,devices}=require(process.env.LASER_PLAYWRIGHT_MODULE||'playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../laser');const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.join(root,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))});
(async()=>{let b;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));b=await chromium.launch({headless:true,...(process.env.LASER_CHROMIUM?{executablePath:process.env.LASER_CHROMIUM}:{})});const c=await b.newContext({...devices['Pixel 7'],acceptDownloads:true});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));const url='http://127.0.0.1:'+server.address().port+'/';await p.goto(url);
const app=p.locator('.ox-app');
assert.equal(await app.getByRole('heading',{name:'¿Qué vas a hacer?'}).isVisible(),true);
await p.getByRole('button',{name:'Equipo',exact:true}).click();
await p.locator('#profile-head').selectOption('SUP21T');await p.locator('#profile-power').selectOption('1500');await p.locator('#profile-lens').selectOption('F150');await p.locator('#profile-save').click();
await app.locator('[data-mode="Soldar"]').click();await app.locator('[data-action="start"]').click();
async function choose(k,v){await app.locator('[data-field="'+k+'"][data-value="'+v+'"]').click()}
async function next(){await app.locator('[data-action="next"]').click()}
await choose('material','Acero al carbono');await choose('thickness','2 mm');await next();
await choose('joint','A tope');await choose('gap','Sin separación');await next();
await choose('wire','Con aporte');await choose('position','Horizontal / plana');await next();
await choose('pattern','Continuo');await choose('goal','Fijación simple');await choose('gas','Argón');await next();
assert.match(await app.innerText(),/Sin ajustes validados/);assert.match(await app.innerText(),/600 W/);assert.match(await app.innerText(),/REFERENCIA DOCUMENTAL/);assert.equal(await app.locator('[data-reference="e15-w-Acero-2"]').count(),1);
async function feed(k,v){await app.locator('[data-feeder-field="'+k+'"][data-feeder-value="'+v+'"]').click()}
await feed('model','HLW-BTSSJ-50W');await feed('alloy','ER70S-6');await feed('diameter','1.2');
assert.match(await app.locator('[data-feeder-reference="jasic"]').innerText(),/60–80 cm\/min/);
assert.match(await app.locator('[data-feeder-reference="bodor-FW"]').innerText(),/65 cm\/min/);
assert.match(await app.locator('[data-feeder-results]').innerText(),/no ajuste autorizado/);
await feed('diameter','1.4');assert.equal(await app.locator('[data-feeder-reference]').count(),0);
assert.match(await app.locator('[data-feeder-results]').innerText(),/No hay coincidencia/);
await feed('diameter','1.2');await app.getByText('Parámetros del FLAMA · pantallas 1 y 2',{exact:true}).click();
assert.match(await app.innerText(),/30–600 cm\/min/);assert.match(await app.innerText(),/pantalla fotografiada muestra 25/);
await app.getByText('Lecturas de las fotos (no recomendadas)',{exact:true}).click();assert.match(await app.innerText(),/25 cm\/min/);
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
console.log('PASS: alimentador FLAMA, fuentes comparadas, valores observados y no extrapolación');
await app.getByText('Resolver problemas',{exact:true}).click();await app.getByRole('button',{name:'Porosidad',exact:true}).click();assert.match(await app.locator('[data-diagnostic]').innerText(),/protección gaseosa/);
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
console.log('PASS: operador guiado, referencia real, guía, diagnóstico y viewport móvil');
await p.getByRole('button',{name:'Rápido',exact:true}).click();await app.locator('[data-action="reset"]').click();await app.locator('[data-mode="Cortar"]').click();
await choose('material','Acero al carbono');await choose('thickness','2 mm');await choose('geometry','Recto');await choose('gas','Nitrógeno');await choose('edge','Borde limpio');await app.locator('[data-action="check"]').click();
assert.equal(await app.getByRole('region',{name:'Alimentador de alambre'}).count(),0);assert.match(await app.innerText(),/Parámetros publicados/);assert.equal(await app.locator('[data-reference="e15-c"]').count(),1);
console.log('PASS: operador rápido, cambio de modo, referencia general');
await p.getByRole('button',{name:'Equipo',exact:true}).click();await p.locator('#profile-head').selectOption('SUP22C');await p.locator('#profile-power').selectOption('3000');await p.locator('#profile-lens').selectOption('F600');await p.locator('#profile-save').click();
assert.equal(await app.locator('[data-mode="Soldar"]').isDisabled(),true);
await app.locator('[data-mode="Limpiar superficie"]').click();await choose('material','Acero al carbono');await choose('thickness','2 mm');await choose('contaminant','Óxido superficial');await choose('condition','Ligera');await choose('finish','Metal limpio');await app.locator('[data-action="check"]').click();
assert.equal(await app.locator('[data-reference="sup-F600"]').count(),1);assert.equal(await app.locator('[data-reference="sup-F400"]').count(),0);
await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await c.setOffline(true);
await p.reload();assert.equal(await app.locator('[data-mode="Soldar"]').isDisabled(),true);
await p.getByRole('link',{name:'Biblioteca',exact:true}).click();assert.equal(await p.locator('#library').isVisible(),true);
await p.locator('#refmode').selectOption('Limpieza');assert.match(await p.locator('#refcount').innerText(),/fichas documentales/);
await c.setOffline(false);console.log('PASS: perfil SUP22C, persistencia y acceso biblioteca offline con query');
await p.goto(url+'technical.html');await p.locator('#m-cabezal').selectOption('SUP21T');await p.locator('#m-tipoFuente').selectOption('CW');for(const [k,v] of Object.entries({equipo:'TEST-01',fuente:'Fuente de prueba',potenciaNominal:'1000',optica:'Óptica de prueba',firmware:'Prueba',controlador:'Prueba'}))await p.locator('#m-'+k).fill(v);
async function fill(mode){await p.locator('input[name=mode][value="'+mode+'"]').check();for(const [k,v] of Object.entries({material:'Acero de prueba',espesor:'1',objetivo:'Prueba no operativa'}))await p.locator('#t-'+k).fill(v);const fields=await p.locator('#job input,#job select').all();for(const f of fields){if(await f.inputValue())continue;const id=await f.getAttribute('id');if(id==='t-union')await f.selectOption('A tope');else if(id==='t-posicion')await f.selectOption('Plana');else await f.fill(id==='t-separacion'?'0':'Dato ficticio')}} 
await fill('Soldadura');await p.getByRole('button',{name:'Consultar receta'}).click();assert.match(await p.locator('#result').innerText(),/seguridad pendiente/);console.log('PASS: bloqueo sin checklist');
for(const f of await p.locator('#safety input').all())await f.check();
for(const mode of ['Soldadura','Corte','Limpieza','Limpieza de cordón']){await fill(mode);await p.getByRole('button',{name:'Consultar receta'}).click();assert.match(await p.locator('#result').innerText(),/Sin receta validada/);console.log('PASS: '+mode+' sin receta')}
await p.locator('#m-cabezal').selectOption('SUP22C');await fill('Soldadura');await p.getByRole('button',{name:'Consultar receta'}).click();assert.match(await p.locator('#result').innerText(),/equipo incompatible/);console.log('PASS: SUP22C bloquea soldadura');
await fill('Limpieza');await p.getByRole('button',{name:'Consultar receta'}).click();assert.match(await p.locator('#result').innerText(),/Sin receta validada/);await p.getByRole('button',{name:'Registrar ensayo supervisado'}).click();await p.locator('#sample').fill('Muestra ficticia');await p.locator('#observed').fill('Sin emisión; prueba de software');await p.locator('#outcome').selectOption('Inconcluso');await p.locator('#notes').fill('Registro ficticio');await p.locator('#photo').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X8PkAAAAASUVORK5CYII=','base64')});await p.getByRole('button',{name:'Guardar ensayo local'}).click();await p.locator('#records img').waitFor();assert.match(await p.locator('#labstatus').innerText(),/guardado localmente/);const download=p.waitForEvent('download');await p.locator('#export').click();const dl=await download;const json=JSON.parse(fs.readFileSync(await dl.path(),'utf8'));assert.equal(json.ensayos[0].estado,'experimental');assert.equal(json.ensayos[0].configuracion.modo,'Limpieza');assert.ok(json.ensayos[0].foto.startsWith('data:image/png'));console.log('PASS: guardar foto y exportar');
await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);await c.setOffline(true);await p.reload();await p.getByRole('button',{name:'Ensayos'}).click();assert.match(await p.locator('#records').innerText(),/Muestra ficticia/);console.log('PASS: recarga offline y persistencia');await p.getByRole('button',{name:'Guía'}).click();assert.equal(await p.locator('#joints .joint').count(),6);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(await p.locator('.beadgrid .joint').count(),4);console.log('PASS: guía, viewport móvil y patrones de cordón');
await p.getByRole('button',{name:'Biblioteca',exact:true}).click();assert.match(await p.locator('#refcount').innerText(),/45 fichas/);assert.equal(await p.locator('#refresults details').count(),45);console.log('PASS: biblioteca offline sin ensayo previo');
await p.locator('#refmode').selectOption('Soldadura');await p.locator('#refsource').selectOption('e15');await p.locator('#refmaterial').selectOption('Inoxidable');await p.locator('#refthickness').selectOption('2');assert.match(await p.locator('#refcount').innerText(),/1 ficha documental/);await p.locator('#refresults summary').click();assert.match(await p.locator('#refresults').innerText(),/700 W/);assert.match(await p.locator('#refresults').innerText(),/NO LIBERADA/);assert.match(await p.locator('#refresults').innerText(),/cm\/min/);console.log('PASS: filtro soldadura y fuente, unidades ambiguas visibles');
await p.locator('#reflens').selectOption('F800');assert.match(await p.locator('#refresults').innerText(),/No existe una ficha/);console.log('PASS: no coincidencia, no extrapolación');
await p.locator('#refclear').click();await p.locator('#refmode').selectOption('Limpieza');await p.locator('#refsource').selectOption('sup');await p.locator('#reflens').selectOption('F600');assert.equal(await p.locator('#refresults details').count(),1);await p.locator('#refresults summary').click();assert.match(await p.locator('#refresults').innerText(),/225 mm/);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);console.log('PASS: filtro limpieza, óptica y viewport móvil');
await p.getByRole('button',{name:'Trabajo',exact:true}).click();await p.locator('#quicklibrary').click();assert.equal(await p.locator('#refmode').inputValue(),'Soldadura');assert.equal(await p.locator('#library').isVisible(),true);console.log('PASS: acceso directo documental');
assert.deepEqual(errors,[]);console.log('PASS: sin errores JS; Chromium '+b.version());await c.close()}finally{if(b)await b.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
