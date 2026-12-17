const LaserModel = (() => {
  "use strict";
  const modes = ["Soldadura","Corte","Limpieza","Limpieza de cordón"];
  const profiles = Object.freeze({SUP21T:Object.freeze([...modes]),SUP23T:Object.freeze([...modes]),SUP22C:Object.freeze(["Limpieza"])});
  const machineFields = ["equipo","cabezal","fuente","tipoFuente","potenciaNominal","optica","firmware","controlador"];
  const common = ["material","espesor","objetivo"];
  const modeFields = {
    "Soldadura":["union","separacion","aporte","posicion"],
    "Corte":["geometria","gas","borde"],
    "Limpieza":["contaminante","estado","acabado"],
    "Limpieza de cordón":["contaminante","estado","acabado"]
  };
  const safety = ["Área láser clase 4 controlada y señalizada; barreras e interbloqueos verificados","Protección ocular y facial específica para longitud de onda y exposición; terceros protegidos","Extracción adecuada; material y contaminantes identificados; riesgo de incendio controlado","Manual vigente, equipo inspeccionado, operador capacitado y procedimiento autorizado"];
  const required = v => typeof v === "string" && v.trim().length > 0 && !/^(desconocido|sin confirmar|no sé)$/i.test(v.trim());
  const positive = v => required(v) && Number.isFinite(Number(v)) && Number(v)>0;
  const nonnegative = v => required(v) && Number.isFinite(Number(v)) && Number(v)>=0;
  const normalize = v => String(v).trim().toLocaleLowerCase("es").normalize("NFC");
  function compatible(x) {
    const h=String(x?.maquina?.cabezal||"").trim().toUpperCase();
    return Object.hasOwn(profiles,h) && profiles[h].includes(x.modo) && x.maquina.tipoFuente==="CW" && positive(x.maquina.potenciaNominal) && Number(x.maquina.potenciaNominal)<=3000;
  }
  function key(x) {
    if (!x || !modes.includes(x.modo) || !x.maquina || !x.trabajo) return null;
    const mf=machineFields, wf=common.concat(modeFields[x.modo]);
    if (!mf.every(k=>required(x.maquina[k])) || !wf.every(k=>required(x.trabajo[k]))) return null;
    if (!positive(x.maquina.potenciaNominal) || !positive(x.trabajo.espesor)) return null;
    if (!compatible(x)) return null;
    if (x.modo==="Soldadura" && !nonnegative(x.trabajo.separacion)) return null;
    return JSON.stringify([x.modo,...mf.map(k=>k==="potenciaNominal"?String(Number(x.maquina[k])):normalize(x.maquina[k])),...wf.map(k=>["espesor","separacion"].includes(k)?String(Number(x.trabajo[k])):normalize(x.trabajo[k]))]);
  }
  function consult(x, recipes, checks) {
    if (!key(x)) return {state:"incomplete"};
    if (!Array.isArray(checks) || checks.length!==safety.length || !checks.every(v=>v===true)) return {state:"blocked"};
    const matches=(Array.isArray(recipes)?recipes:[]).filter(r=>r && r.estado==="validada" && required(r.id) && required(r.revision) && required(r.aprobador) && required(r.evidencia) && required(r.procedimiento) && required(r.vigenteHasta) && /^\d{4}-\d{2}-\d{2}$/.test(r.vigenteHasta) && Number.isFinite(Date.parse(r.vigenteHasta)) && new Date(Date.parse(r.vigenteHasta)).toISOString().slice(0,10)===r.vigenteHasta && Date.parse(r.vigenteHasta+"T23:59:59Z")>=Date.now() && r.parametros && typeof r.parametros==="object" && !Array.isArray(r.parametros) && Object.keys(r.parametros).length>0 && Object.values(r.parametros).every(required) && key(r.configuracion)===key(x));
    return matches.length===1 ? {state:"validated",recipe:matches[0]} : {state:matches.length>1?"ambiguous":"missing"};
  }
  return {modes,profiles,machineFields,common,modeFields,safety,key,consult,compatible};
})();
if(typeof module !== 'undefined') module.exports=LaserModel;
