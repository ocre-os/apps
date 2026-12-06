const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const raiz=path.join(__dirname,'..');
const library=fs.readFileSync(path.join(raiz,'index.html'),'utf8');
const css=fs.readFileSync(path.join(raiz,'library.css'),'utf8');
const js=fs.readFileSync(path.join(raiz,'biblioteca.js'),'utf8');
const php=fs.readFileSync(path.join(raiz,'catalogo.php'),'utf8');
const secciones=JSON.parse(fs.readFileSync(path.join(raiz,'secciones.json'),'utf8'));
// Fichas app.json de cada carpeta (lo que muestra el portal a través de catalogo.php)
const fichas=Object.fromEntries(fs.readdirSync(raiz,{withFileTypes:true})
 .filter(d=>d.isDirectory()&&!d.name.startsWith('.')&&fs.existsSync(path.join(raiz,d.name,'app.json')))
 .map(d=>[d.name,JSON.parse(fs.readFileSync(path.join(raiz,d.name,'app.json'),'utf8'))]));

test('el catálogo conserva las 6 herramientas y sus destinos originales',()=>{
 for(const carpeta of ['os-status','polimob-sync','limpiador-mozaik','cizalla','escuadra','alineacion-laser'])assert.ok(fichas[carpeta],carpeta);
 assert.equal(fichas['polimob-sync'].accion.href,'OCRE-Polimob-Sync-Installer.cmd');
 for(const c of ['os-status','limpiador-mozaik','cizalla','escuadra'])assert.ok(fs.existsSync(path.join(raiz,c,'index.html')),c);
 const nombres=Object.values(fichas).map(f=>f.nombre);
 for(const title of ['OCRE OS Status','OCRE Polimob Sync','Limpiador Mozaik KDT','Cizalla Hidráulica Krass','Escuadra Gantry','Alineación Óptica Láser'])assert.ok(nombres.includes(title),title);
 assert.equal(fichas['os-status'].destacada,true);
 assert.equal(fichas['alineacion-laser'].estado.tipo,'pending');
});
test('versions distinguish interface from actual apps',()=>{
 assert.match(library,/Biblioteca <strong>v2\.1<\/strong>/);
 assert.equal(fichas['os-status'].version,'v2 · interfaz');
 const versiones=Object.values(fichas).map(f=>f.version);
 for(const version of ['v0.6.5','v3','Actual','En desarrollo'])assert.ok(versiones.includes(version),version);
 assert.match(js,/Sin versión publicada/);
});
test('mantiene las advertencias existentes y el enlace de descarga',()=>{
 assert.equal(fichas['polimob-sync'].accion.descarga,true);
 assert.match(js,/setAttribute\('download'/);
 assert.equal(fichas['limpiador-mozaik'].estado.texto,'Revisión y simulación');
 assert.equal(fichas['alineacion-laser'].estado.texto,'Pendiente de migrar');
 assert.match(library,/deben revisarse antes de usarse en máquina/);
});
test('cada ficha usa una sección, un icono y un estado válidos',()=>{
 const ids=new Set(secciones.map(s=>s.id));
 for(const [c,f] of Object.entries(fichas)){
  assert.ok(f.nombre&&f.descripcion,c);
  assert.ok(ids.has(f.seccion),c+': sección '+f.seccion);
  assert.ok(js.includes(f.icono+':'),c+': icono '+f.icono);
  assert.ok(['available','review','pending'].includes(f.estado.tipo),c);
 }
});
test('el portal se arma desde el catálogo de forma segura',()=>{
 assert.match(library,/<script src="biblioteca\.js/);
 assert.match(library,/id="catalogo"/);
 assert.match(js,/fetch\('catalogo\.php'/);
 assert.doesNotMatch(js,/innerHTML\s*=\s*[^'"<]*app\./);   // los textos de las fichas nunca van como HTML
 assert.match(php,/glob\("\$raiz\/\*\/app\.json"\)/);
 assert.match(php,/\\\.\\\./);                               // rechaza enlaces con «..»
});
test('la biblioteca es responsive y conserva foco visible',()=>{
 assert.match(css,/@media\(max-width:620px\)/);
 assert.match(css,/:focus-visible/);
});
