// OCRE Laser · documentary selection, never an approval engine.
const LaserOperator = (() => {
 "use strict";
 const labels=Object.freeze({"Soldar":"Soldadura","Cortar":"Corte","Limpiar superficie":"Limpieza","Limpiar cordón":"Limpieza de cordón"});
 const material=Object.freeze({"Acero al carbono":"Acero","Acero inoxidable":"Inoxidable","Aluminio":"Aluminio"});
 const contaminant=Object.freeze({"Óxido superficial":"Óxido ligero","Óxido intenso":"Corrosión intensa","Pintura":"Pintura / recubrimiento grueso"});
 const heads=["SUP21T","SUP23T","SUP22C"], powers=["1000","1200","1500","2000","3000","other"], lenses=["F150","F400","F600","F800","other"];
 const documentedNominal={e15:["1500"],e23:["2000","3000"],mega:["3000"]};
 function profile(raw={}) {
  const exact=(v,choices)=>choices.includes(v)?v:"";
  return {head:exact(raw?.head,heads),power:exact(raw?.power,powers),lens:exact(raw?.lens,lenses)};
 }
 function allowed(mode,raw) {const p=profile(raw);return Object.hasOwn(labels,mode)&&(!p.head||p.head!=="SUP22C"||mode==="Limpiar superficie");}
 function search({mode,values={},profile:raw={}},refs) {
  const p=profile(raw),m=labels[mode],mat=material[values.material],thickness=Number(String(values.thickness||"").replace(/ mm$/,"")),cont=contaminant[values.contaminant];
  const exact=[],general=[],comparison=[];
  if(!allowed(mode,p))return {exact,general,comparison};
  for(const r of refs.rows){
   if(r.mode!==m)continue;
   const source=refs.sources[r.source];
   if(p.head&&source.head!=="No identificado"&&source.head!==p.head)continue;
   if(p.lens&&r.lens&&r.lens!==p.lens)continue;
   if(p.power&&documentedNominal[r.source]&&!documentedNominal[r.source].includes(p.power))continue;
   // No transfer of unknown source nominal or unverified comparisons.
   if(r.material!==null){
    if(m!=="Soldadura"||!mat||r.material!==mat||r.thickness!==thickness||values.wire!=="Con aporte")continue;
    const peak=Number(String(r.values["Potencia publicada"]||r.values["Potencia pico publicada"]||"").replace(/ W$/,""));
    if(p.power&&p.power!=="other"&&Number.isFinite(peak)&&peak>Number(p.power))continue;
    if(!documentedNominal[r.source]||!r.lens){comparison.push(r);continue;}
    exact.push(r);
   }else if(r.contaminant){
    if(cont===r.contaminant)comparison.push(r);
   }else{general.push(r);}
  }
  return {exact,general,comparison};
 }
 function identified(row,raw,refs){
  const p=profile(raw),s=refs.sources[row.source];
  return Boolean(p.head&&p.power&&p.lens&&p.head===s.head&&row.lens===p.lens&&documentedNominal[row.source]?.includes(p.power));
 }
 function labelFor(mode){return labels[mode]||"";}
 return Object.freeze({profile,allowed,search,identified,labelFor});
})();
if(typeof module!=="undefined")module.exports=LaserOperator;
