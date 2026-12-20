// Datos documentales, no recetas. No importados por LaserModel.consult.
const LaserReferences = (() => {
  "use strict";
  const sources = Object.freeze({
    e15: {name:"Everlast · RedSabre 1500",head:"SUP21T",power:"1500 W",url:"https://www.everlastgenerators.com/sites/everlastgenerators/files/downloads/70ec0b3a66040da7eaec83ba52f670aa.pdf"},
    e23: {name:"Everlast · RedSabre 2000X/3000X",head:"SUP23T",power:"2000 / 3000 W",url:"https://www.everlastgenerators.com/sites/everlastgenerators/files/product_pdf/d01a45fb5d376d78d0f62f62fe88f1a8.pdf"},
    sup: {name:"Wuxi Super Laser · manual SUP22C",head:"SUP22C",power:"Hasta 3000 W (límite del cabezal)",url:"https://grandlasertec.com/wp-content/uploads/2025/05/sup22c.pdf"},
    mega: {name:"Megmeet · LUX-3000C, manual V1.0",head:"SUP22C",power:"3000 W (modelo)",url:"https://www.megmeet-welding.com/uploadfiles/2025/03/LUX-3000C%20Handheld%20Fiber%20Laser%20Cleaning%20Machine%20User%20Mannual%20V1.0.pdf"},
    scotle: {name:"Scotle · manual SUP23T",head:"SUP23T",power:"Potencia nominal no identificada por fila",url:"https://www.manualslib.com/manual/4660708/Scotle-Sup23t.html?page=51"},
    sbm: {name:"SBM Laser Help · ejemplos publicados",head:"No identificado",power:"Varía según ejemplo",url:"https://sbmlaserhelp.com/features/laser-cleaning-parameters/"},
  });
  const rows = [];
  const add = (r) => rows.push(Object.freeze({estado:"documental",...r,values:Object.freeze(r.values)}));
  // Ambos manuales del mismo fabricante publican la misma tabla; no es corroboración independiente.
  const welding = [
    ["Acero",1,400,2.5,0.9],["Acero",2,600,3,1.2],["Acero",3,900,3.5,1.6],
    ["Inoxidable",1,400,2.5,0.9],["Inoxidable",2,700,3,0.9],["Inoxidable",3,900,3.5,0.9],
    ["Aluminio",2,700,2.5,0.9],["Aluminio",3,900,3,1.2]
  ];
  for(const source of ["e15","e23"]){
    for(const [material,thickness,power,width,wire] of welding){
      add({id:`${source}-w-${material}-${thickness}`,source,mode:"Soldadura",material,thickness,lens:"F150",kind:"Tabla orientativa del fabricante",page:25,
        title:`${material} · ${thickness} mm · con aporte`,
        values:{"Potencia publicada":power+" W","Velocidad de barrido":"300 mm/s","Ancho de barrido":width+" mm","Ciclo de trabajo":"100 %","Frecuencia de modulación":"1000 Hz","Diámetro de aporte":wire+" mm"},
        missing:"No identifica aleación exacta, unión, gas por fila, posición, boquilla ni avance manual. El manual usa mm/s en la tabla del alimentador y cm/min en la pantalla; omitimos ese valor por ambigüedad. Tabla idéntica en los dos manuales, no validación independiente."});
    }
    add({id:source+"-gas",source,mode:"Soldadura",material:null,thickness:null,lens:"F150",kind:"Especificación general del fabricante",page:7,title:"Gas de protección · ficha del equipo",
      values:{"Gas indicado en ficha":"Argón 100 %","Caudal general indicado":"15 L/min"},
      missing:"No es una selección de gas por aleación o aporte. La composición, caudal, boquilla y procedimiento deben corresponder a la aplicación; no extrapolar."});
    add({id:source+"-c",source,mode:"Corte",material:null,thickness:null,lens:"F150",kind:"Descripción general del fabricante",page:32,title:"Corte manual · sin tabla por espesor",
      values:{"Ancho de oscilación documentado":"0 mm","Gas descrito":"Aire seco sin aceite o N₂","Presión citada":"65–72 psi","Caudal mínimo citado":"5 cfm a 72 psi"},
      missing:"No hay tabla desglosada por aleación y espesor; el manual menciona máxima potencia, pero no la mostramos como ajuste universal. La capacidad indicada en la ficha difiere de la sección de corte. Requiere boquilla y dispositivo de contención del haz específicos; no usar esta ficha para configurar."});
    add({id:source+"-wc",source,mode:"Limpieza de cordón",material:null,thickness:null,lens:"F150",kind:"Rango orientativo del fabricante",page:31,title:"Remoción de óxido en cordón",
      values:{"Potencia descrita":"200–900 W","Ancho máximo del programa de limpieza":"8 mm"},
      missing:"Rango general, no combinación de parámetros. Sin material, espesor, avance ni ancho elegido; el barrido y potencia deben corresponder al proceso específico. No confundir con limpieza superficial de área amplia."});
  }
  // Tabla de laboratorio de Scotle, p. 51. Selección de filas legibles; no identifica potencia nominal ni óptica.
  // Los picos superiores a 1500 W no se atribuyen a modelos de 1200/1500 W descritos en otra página.
  for(const [material,thickness,peak,scan,wire] of [
    ["Acero",1,350,300,"1 mm"],["Acero",2,700,300,"1.2 mm"],["Acero",4,1500,300,"1.6 mm"],["Acero",6,2200,220,"1.6 mm"],["Acero",8,3000,220,"2 mm"],
    ["Inoxidable",0.5,260,300,"ER304 · 0.8 mm"],["Inoxidable",0.8,300,300,"ER304 · 0.8 mm"],["Inoxidable",2,700,300,"ER304 · 1 mm"],["Inoxidable",4,1500,300,"ER304 · 1.2 mm"],["Inoxidable",6,2200,220,"ER304 · 1.6 mm"],["Inoxidable",8,3000,220,"ER304 · 2 mm"],
    ["Aluminio",1,500,300,"ER5356 · 1 mm"],["Aluminio",4,1800,300,"ER5356 · 1.6 mm"],["Aluminio",5,2000,220,"ER5356 · 1.6 mm"]
  ]){
    add({id:"scotle-"+material+"-"+thickness,source:"scotle",mode:"Soldadura",material,thickness,lens:null,kind:"Tabla de laboratorio publicada · configuración incompleta",page:51,title:material+" · "+thickness+" mm · con aporte",
      values:{"Potencia pico publicada":peak+" W","Velocidad de barrido":scan+" mm/s","Ancho de barrido":"3 mm","Ciclo de trabajo":"100 %","Frecuencia indicada":"2000 Hz","Aporte indicado":wire},
      missing:"La fuente nominal, óptica, gas, unión, posición y avance manual no se identifican por fila. Se omite la velocidad de alambre (unidad de la tabla no cotejada con el controlador). No asignar estos valores a las máquinas de 1200/1500 W que aparecen en otra sección del manual; nunca exceder el límite de la configuración real."});
  }
  // Características y valores de interfaz: se mantienen separados de cualquier ajuste por material.
  for(const [lens,width] of [["F400",150],["F600",225],["F800",300]]){
    add({id:"sup-"+lens,source:"sup",mode:"Limpieza",material:null,thickness:null,lens,kind:"Límite óptico · no ajuste de trabajo",page:4,title:"SUP22C · óptica "+lens,
      values:{"Ancho nominal máximo":width+" mm","Ventana protectora":"D30 × 5 mm","Longitud de onda nominal":"1064 ± 10 nm"},
      missing:"Especificaciones del cabezal, no receta de limpieza. El ancho máximo no es el ancho óptimo; se requiere confirmar la óptica real."});
  }
  add({id:"sup-interface",source:"sup",mode:"Limpieza",material:null,thickness:null,lens:null,kind:"Rangos de interfaz · no receta",page:14,title:"SUP22C · campos de control (manual Wuxi)",
    values:{"Frecuencia de barrido":"30–100 Hz","Frecuencia de modulación":"5–5000 Hz","Ciclo de trabajo":"0–100 %"},
    missing:"La variante Megmeet documenta 10–100 Hz; no combinar. La versión de control determina límites. No se aporta potencia de proceso, óptica específica ni contaminante."});
  add({id:"mega-interface",source:"mega",mode:"Limpieza",material:null,thickness:null,lens:null,kind:"Rangos de interfaz · no receta",page:18,title:"LUX-3000C · campos de control (Megmeet)",
    values:{"Frecuencia de barrido":"10–100 Hz","Frecuencia de modulación":"5–5000 Hz","Ciclo de trabajo":"0–100 %"},
    missing:"La figura 3-4 muestra un barrido fuera del rango de su propia tabla; por ello se usa exclusivamente la tabla de funciones, no la captura ni sus ajustes. Sin receta por contaminante."});
  add({id:"e15-clean-screen",source:"e15",mode:"Limpieza",material:null,thickness:null,lens:null,kind:"Ejemplo de pantalla · no ensayo",page:36,title:"RedSabre 1500 · ejemplo de interfaz de limpieza",
    values:{"Frecuencia de barrido":"50 Hz","Ancho mostrado":"20 mm","Potencia pico mostrada":"500 W","Ciclo mostrado":"100 %","Modulación mostrada":"2000 Hz"},
    missing:"Captura de pantalla, no resultado ni recomendación para óxido/pintura. No especifica óptica de la captura ni material."});
  // Comparación secundaria: no hay cabezal ni óptica identificados; potencia es la clase nominal, no pico.
  for(const [id,title,power,layer,speed,width,scan,duty,freq] of [
    ["rust1","Corrosión intensa",1000,0.12,25,150,80,90,800],
    ["paint2","Pintura / recubrimiento grueso",2000,1.5,15,10,100,100,800],
    ["rust3","Óxido ligero",3000,0.02,50,300,100,100,5000]
  ]){
    add({id:"sbm-"+id,source:"sbm",mode:"Limpieza",material:null,thickness:null,lens:null,kind:"Comparación secundaria · hardware no identificado",page:null,title:title+" · "+power+" W nominales",layer,contaminant:title,
      values:{"Espesor de capa indicado":layer+" mm","Potencia nominal de la clase":power+" W","Avance de limpieza":speed+" mm/s","Ancho de barrido":width+" mm","Frecuencia de barrido":scan+" Hz","Ciclo de trabajo":duty+" %","Frecuencia indicada":freq+" Hz"},
      missing:"No identifica modelo de cabezal, óptica, sustrato, potencia pico efectiva ni condiciones de ensayo. No transferir al SUP22C; se conserva como comparación de variables, no como referencia compatible."});
  }
  function filter({mode="",source="",material="",thickness="",lens="",contaminant=""}={}){
    const exact=(v,expected)=>!expected||v===expected;
    return rows.filter(r=>exact(r.mode,mode)&&exact(r.source,source)&&exact(r.material,material)&&(!thickness||(r.thickness!==null&&r.thickness===Number(thickness)))&&exact(r.lens,lens)&&exact(r.contaminant,contaminant));
  }
  return Object.freeze({sources,rows:Object.freeze(rows),filter});
})();
if(typeof module!=="undefined") module.exports=LaserReferences;
