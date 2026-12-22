// OCRE Laser · referencias de aporte; no son consignas de operación.
const LaserFeeder=(()=>{
 "use strict";
 const model="HLW-BTSSJ-50W";
 const unknown="No sé / no listado";
 const alloys={
  "Acero al carbono":["ER70S-6","ER70S-3",unknown],
  "Acero inoxidable":["ER308L","ER308LSi","ER316L","ER316LSi","ER309L","ER309LSi",unknown],
  "Aluminio":["ER4043","ER4943","ER5356",unknown]
 };
 const diameters=["0.6","0.8","0.9","1.0","1.2","1.4","1.6"];
 const sources={
  jasic:{name:"JASIC · LS-15000F, tabla 3-1",url:"https://device.report/m/8e8b685ce36b4d3b1ffcd5aade831a3185bc6fdad7762e5b2f87f7e3739292cc_optim.pdf#page=17"},
  bodor:{name:"BodorWelder · manual V1.1, tabla 1500 W",url:"https://machinehub.com/download/MachineFileAttachment/58785#page=40"},
  flama:{name:"FLAMA · ficha del modelo",url:"https://flamawelding.com/product/hlw-btssj-50w/"},
  ipg:{name:"IPG LightWELD · selección de aporte y velocidad",url:"https://www.lightweld.com/the-weld-shop/how-to-dial-in-handheld-laser-welding-parameters/"},
  demark:{name:"Demark · manual de otro alimentador, págs. 25–26",url:"https://www.demarkchina.cn/Content/upload/pdf/202328903/Laser-Welding-Machine-Instruction-Manual.pdf?rnd=957#page=26"},
  ipgHardware:{name:"IPG LightWELD · rodillos y guías de alambre",url:"https://www.ipgphotonics.com/products/lightweld/lightweld-handheld-laser-welding-and-cleaning/capabilities"},
  twi:{name:"TWI · factores que afectan la calidad",url:"https://www.twi-global.com/media-and-events/press-releases/2023/handheld-laser-welding-what-to-consider"},
  miller:{name:"Miller · diagnóstico de alimentación de alambre",url:"https://www.youtube.com/watch?v=FChqIZfRrpI"}
 };
 // JASIC: espesor, diámetros, velocidad cm/min, potencia publicada (W).
 // Las filas de 6 mm de doble alambre se excluyen. No se infiere grado de acero.
 const steel=[
  [0.5,["0.8"],"60–80","250–350"],[1,["0.8","1.0","1.2"],"60–80","350–780"],
  [1.5,["0.8","1.0","1.2"],"60–80","400–780"],[2,["0.8","1.0","1.2"],"60–80","450–1000"],
  [2.5,["1.0","1.2"],"40–80","500–1500"],[3,["1.0","1.2"],"40–80","700–1500"],
  [4,["1.0","1.2"],"40–80","700–1500"],[5,["1.6"],"40–60","1200–1700"],
  [6,["1.6"],"40–60","1200–2000"]
 ];
 const al=[
  [1,["1.0","1.2"],"50–70","700–900"],[1.5,["1.0","1.2"],"50–70","750–950"],
  [2,["1.0","1.2"],"50–70","800–1000"],[2.5,["1.0","1.2"],"50–70","800–1100"],
  [3,["1.0","1.2"],"50–70","1000–1300"],[4,["1.0","1.2"],"50–70","1000–1500"],
  [5,["1.2"],"50–70","1000–1500"],[6,["1.2"],"50–70","1000–1500"]
 ];
 // Comparaciones independientes Bodor 1500 W, denominaciones de técnica originales.
 // Se incluyen ejemplos seleccionados; no se interpolan ni se promedian.
 const b={
  "Acero al carbono":[[1,"1.0","SW",75,30],[1,"1.0","FW",70,35],[2,"1.0","SW",70,55],[2,"1.2","FW",65,60],[3,"1.2","SW",65,75],[3,"1.2","FW",65,80],[4,"1.2","SW",60,100],[4,"1.2","FW",60,100],[5,"1.2","SW",50,100],[5,"1.2","FW",50,100]],
  "Acero inoxidable":[[1,"1.0","SW",80,27],[1,"1.0","FW",70,30],[2,"1.0","SW",80,38],[2,"1.0","FW",80,40],[3,"1.2","SW",60,70],[3,"1.2","FW",50,85],[4,"1.2","SW",60,90],[4,"1.2","FW",45,100],[5,"1.2","SW",50,100],[5,"1.2","FW",35,100]],
  "Aluminio":[[1,"1.2","SW",75,37],[1,"1.2","FW",80,40],[2,"1.2","SW",68,58],[2,"1.2","FW",68,70],[3,"1.2","SW",60,90],[3,"1.2","FW",55,100],[4,"1.2","SW",55,100],[4,"1.2","FW",45,100]]
 };
 const gas={"Acero al carbono":["Argón","Nitrógeno"],"Acero inoxidable":["Nitrógeno"],"Aluminio":["Argón"]};
 function lookup(values={},f={}){
  const m=values.material,t=Number(String(values.thickness||"").replace(/ mm$/,""));
  if(values.wire!=="Con aporte"||!alloys[m]?.includes(f.alloy)||f.alloy===unknown||!diameters.includes(f.diameter))return [];
  const out=[];
  if(m!=="Aluminio"||f.alloy==="ER5356"){
   for(const [th,ds,speed,power] of m==="Aluminio"?al:steel)if(t===th&&ds.includes(f.diameter))
    out.push({id:"jasic",source:"jasic",speed,power:power+" W",context:(m==="Aluminio"?"ER5356":"Familia del aporte; grado no indicado")+" · gas y avance no indicados"});
  }
  if(gas[m]?.includes(values.gas))for(const [th,d,tech,speed,power] of b[m])if(t===th&&d===f.diameter)
   out.push({id:"bodor-"+tech,source:"bodor",speed:String(speed),power:power+"% de 1500 W",context:"Técnica "+tech+" · "+values.gas+" · familia del aporte; grado no indicado"});
  return out;
 }
 const fields=[
  ["Wire feed speed","Velocidad de aporte","25 cm/min"],
  ["Start delay","Retardo de inicio","10 ms"],
  ["Retraction length","Longitud de retroceso","5 mm"],
  ["Supplementary length","Longitud de compensación","5 mm"],
  ["Manual wire feed speed","Avance manual","25 cm/min"],
  ["Manual retraction speed","Retroceso manual","25 cm/min"],
  ["Pulse Mode","Pulso del alimentador","OFF"],
  ["Pulse Frequency","Frecuencia de pulso","5 Hz"],
  ["Duty Cycle","Ciclo de trabajo del pulso","50%"]
 ];
 const plate={min:30,max:600,wireMin:0.6,wireMax:1.6};
 return Object.freeze({model,unknown,alloys,diameters,sources,lookup,fields,plate});
})();
if(typeof module!=="undefined")module.exports=LaserFeeder;
