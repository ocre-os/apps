(()=>{
"use strict";
const R=LaserReferences,$=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const e=document.createElement(tag); if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const groups=["refmode","refsource","refmaterial","refthickness","reflens","refcontaminant"];
function fillSelect(id,options,placeholder){const s=$(id);s.replaceChildren(new Option(placeholder,""),...options.map(([v,t])=>new Option(t,v)))}
const modes=["Soldadura","Corte","Limpieza","Limpieza de cordón"];
fillSelect("refmode",modes.map(v=>[v,v]),"Todos los procesos");
fillSelect("refsource",Object.entries(R.sources).map(([k,v])=>[k,v.head+" · "+v.name]),"Todas las fuentes");
fillSelect("refmaterial",["Acero","Inoxidable","Aluminio"].map(v=>[v,v]),"Cualquier material");
fillSelect("refthickness",[...new Set(R.rows.filter(r=>r.thickness!==null).map(r=>r.thickness))].sort((a,b)=>a-b).map(v=>[String(v),v+" mm"]),"Cualquier espesor");
fillSelect("reflens",["F150","F400","F600","F800"].map(v=>[v,v]),"Cualquier óptica");
fillSelect("refcontaminant",["Óxido ligero","Corrosión intensa","Pintura / recubrimiento grueso"].map(v=>[v,v]),"Cualquier contaminante");
function render(){
 const mode=$("refmode").value;
 const weld=!mode||mode==="Soldadura",clean=!mode||mode==="Limpieza";
 for(const [id,visible] of [["refmaterial",weld],["refthickness",weld],["refcontaminant",clean]]){
   $(id).parentElement.hidden=!visible;if(!visible)$(id).value="";
 }
 const rows=R.filter({mode,source:$("refsource").value,material:$("refmaterial").value,thickness:$("refthickness").value,lens:$("reflens").value,contaminant:$("refcontaminant").value});
 $("refcount").textContent=rows.length+(rows.length===1?" ficha documental":" fichas documentales")+" · 0 recetas liberadas";
 const box=$("refresults");box.replaceChildren();
 if(!rows.length){box.append(el("article","No existe una ficha publicada que coincida con estos filtros. No se aproximan, combinan ni extrapolan valores. Cambia filtros para comparar fuentes, no para encontrar una receta equivalente."));return}
 for(const r of rows){
   const s=R.sources[r.source],a=el("article",undefined,"reference-card");
   a.append(el("p",r.kind,"refkind"),el("h2",r.title),el("p",s.name+" · "+s.head+" · "+s.power+(r.lens?" · "+r.lens:" · óptica no indicada"),"muted"));
   a.append(el("p","REFERENCIA EXTERNA · NO LIBERADA","refstatus"));
   const details=el("details"),summary=el("summary","Ver datos publicados y restricciones");
   details.append(summary);
   for(const [k,v] of Object.entries(r.values)){const row=el("div",undefined,"param");row.append(el("span",k),el("strong",v));details.append(row)}
   details.append(el("p",r.missing,"refnote"));
   const p=el("p"),link=el("a","Abrir fuente original"+(r.page?" · pág. "+r.page:""));link.href=s.url+(r.page?"#page="+r.page:"");link.target="_blank";link.rel="noopener noreferrer";p.append(link);details.append(p);a.append(details);box.append(a);
 }
}
groups.forEach(id=>$(id).addEventListener("change",render));
$("refclear").onclick=()=>{groups.forEach(id=>$(id).value="");render()};
window.openLaserLibrary=(mode)=>{$("refmode").value=mode||"";groups.slice(1).forEach(id=>$(id).value="");render();document.querySelector('[data-view="library"]').click();};
render();
const query=new URLSearchParams(location.search);if(query.get('view')==='library')window.openLaserLibrary(modes.includes(query.get('mode'))?query.get('mode'):'');
})();
