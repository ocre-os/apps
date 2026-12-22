const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('./feeder-model.js');
const values={material:'Acero al carbono',thickness:'2 mm',wire:'Con aporte',gas:'Argón'};
const sel={model:F.model,alloy:'ER70S-6',diameter:'1.2'};
test('carbono 2 mm: fuentes independientes y unidades',()=>{
 const rows=F.lookup(values,sel);assert.deepEqual(rows.map(r=>[r.id,r.speed]),[['jasic','60–80'],['bodor-FW','65']]);
 assert.ok(rows.every(r=>r.context.includes('grado no indicado')));
});
test('no inventa combinaciones sin coincidencia ni alambre',()=>{
 for(const v of [{...values,thickness:'8 mm'},{...values,wire:'Sin aporte'},{...values,material:'No sé / no listado'}])assert.deepEqual(F.lookup(v,sel),[]);
 for(const f of [{...sel,diameter:'1.4'},{...sel,alloy:'ER5356'},{...sel,alloy:F.unknown},{...sel,diameter:''}])assert.deepEqual(F.lookup(values,f),[]);
});
test('JASIC distingue ER5356 de los otros aportes Al',()=>{
 const v={...values,material:'Aluminio',gas:'Otro / no sé'};
 assert.deepEqual(F.lookup(v,{alloy:'ER5356',diameter:'1.2'}).map(r=>r.speed),['50–70']);
 assert.deepEqual(F.lookup(v,{alloy:'ER4043',diameter:'1.2'}),[]);
 const b=F.lookup({...v,gas:'Argón'},{alloy:'ER4043',diameter:'1.2'});
 assert.deepEqual(b.map(r=>r.source),['bodor','bodor']);assert.ok(b.every(r=>r.context.includes('grado no indicado')));
});
test('Bodor inoxidable solo nitrógeno y sin inventar técnica',()=>{
 const v={...values,material:'Acero inoxidable'},s={alloy:'ER308L',diameter:'1.0'};
 assert.equal(F.lookup(v,s).length,1);assert.equal(F.lookup({...v,gas:'Nitrógeno'},s).length,3);
});
test('placa y lectura observada se mantienen separadas',()=>{
 assert.equal(F.plate.min,30);assert.equal(F.plate.max,600);assert.equal(F.fields.length,9);
 assert.equal(F.fields[0][2],'25 cm/min');assert.equal(F.fields[6][2],'OFF');
});
test('espesor 2.5 mm disponible, sin extrapolar',()=>{
 assert.deepEqual(F.lookup({...values,thickness:'2.5 mm'},sel).map(r=>r.speed),['40–80']);
});
