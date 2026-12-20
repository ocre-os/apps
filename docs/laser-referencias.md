# OCRE Laser Assistant — fuentes y plan de validación
Fecha de consulta: 2026-12-17. Estado: referencia, no receta autorizada.

## Identificación de hardware
- [SUP21T — fabricante](https://www.suplaserweld.com/sup21t-handheld-laser-welding-head-four-in-one.html): multifunción; límite nominal de cabezal 3000 W, refrigeración por agua.
- [SUP23T — fabricante](https://www.suplaserweld.com/sup23t-handheld-laser-welding-head-four-in-one.html): multifunción; límite nominal de cabezal 3000 W, refrigeración por agua.
- [SUP22C — fabricante](https://www.suplaserweld.com/sup22c-handheld-laser-cleaning-head.html): limpieza dedicada; límite nominal de cabezal 3000 W, ópticas múltiples.
- [Centro de manuales SUP](https://www.suplaserweld.com/instruction-manual): seleccionar versión exacta según placa y firmware. No se ha confirmado el modelo de la soldadora de Veracruz.
- [AWS: seguridad en soldadura láser manual](https://www.aws.org/magazines-and-media/welding-digest/2025/january/wd-jan-25-handheld-laser-welding-safety/): área controlada, reflexiones, controles físicos y formación.
- [THEO MA1: manual y tablas](https://theo.inc/knowledge-base/ma1-operator-manual/): precedente de organización de recetas por unión, espesor, aporte y gas; no transferir sus valores a SUP.
- [IPG LightWELD: capacidades](https://www.ipgphotonics.com/products/lightweld/lightweld-handheld-laser-welding-and-cleaning/capabilities): referencia para estructura de presets, no homologación SUP.

## Matriz de capturas (sin valores de producción)
| Modo | Variables a registrar | Evidencia de aceptación |
|---|---|---|
| Soldadura | Aleación y espesor de cada pieza, unión, separación, posición, aporte y gas, campos exactos de pantalla, boquilla, procedimiento y técnica | Inspección y ensayo según requisito; aspecto no demuestra resistencia |
| Corte | Aleación y espesor, geometría, requisito de borde, boquilla, gas, parámetros del controlador | Dimensiones, borde y afectación térmica |
| Limpieza | Sustrato, contaminante identificado, estado superficial, acabado, óptica, parámetros reales | Remoción, integridad del sustrato, criterio de aceptación |
| Limpieza de cordón | Sustrato, condición y acabado, configuración específica de cabezal multifunción | Remoción sin daño, requisito de acabado |

## Liberación
No derivar ajustes a partir del límite nominal del cabezal ni extrapolar entre fuentes, modos, ópticas o espesores. El perfil CW es un alcance conservador del piloto, no certificación de compatibilidad de una máquina concreta.
Antes de probar: responsable de seguridad láser, área controlada, barreras e interbloqueos, EPP adecuado, extracción, identificación de materiales y contaminantes y procedimiento supervisado.
Para cada ensayo: documentar máquina/placa, fuente y emisión, controlador/firmware, óptica, consumibles, referencia de manual, requisitos, resultados y evidencia. La aprobación requiere revisión técnica y procedimiento formal cuando aplique. No publicar datos del cliente en este repositorio público.
El catálogo ejecutable permanece vacío hasta que haya recetas verificadas. La biblioteca documental separada sí incluye valores publicados, sin autorización ni recomendación automática.

## Biblioteca v0.2 — revisión documental 2026-12-20
- Everlast [RedSabre 1500 SUP21T](https://www.everlastgenerators.com/sites/everlastgenerators/files/downloads/70ec0b3a66040da7eaec83ba52f670aa.pdf), páginas 7 y 25, 31–33, 36. Tabla por material y espesor con aporte. F150 en soldadura/corte/limpieza de cordón. La sección del alimentador (pág. 44) muestra cm/min mientras la tabla indica mm/s; no se publica velocidad de alambre. Se omite capacidad máxima de corte por discrepancia entre ficha y cuerpo del manual. Contiene además una captura de limpieza, no una prueba.
- Everlast [RedSabre 2000X/3000X SUP23T](https://www.everlastgenerators.com/sites/everlastgenerators/files/product_pdf/d01a45fb5d376d78d0f62f62fe88f1a8.pdf), págs. 7, 25, 31–33. El contenido de identificación es 2000X/3000X aunque el nombre interno del documento dice 1500. La tabla de soldadura es idéntica al manual de 1500; no cuenta como confirmación independiente. Mismas limitaciones de aporte y capacidad.
- [Wuxi Super Laser SUP22C](https://grandlasertec.com/wp-content/uploads/2025/05/sup22c.pdf), copia del manual del fabricante, págs. 4 y 14: límites ópticos y campos de interfaz. La frecuencia de barrido indicada es 30–100 Hz.
- [Megmeet LUX-3000C V1.0](https://www.megmeet-welding.com/uploadfiles/2025/03/LUX-3000C%20Handheld%20Fiber%20Laser%20Cleaning%20Machine%20User%20Mannual%20V1.0.pdf), pág. PDF 18, tabla de funciones: documenta 10–100 Hz; la captura muestra 300 Hz y contradice su tabla. No se usa la captura como ajuste. No extrapolar entre firmwares.
- [Scotle, manual SUP23T, p. 51](https://www.manualslib.com/manual/4660708/Scotle-Sup23t.html?page=51): selección de filas de otra tabla de laboratorio por material y espesor (0.5–8 mm entre distintos materiales). No identifica fuente nominal, óptica ni gas por fila. La tabla llega a 3000 W pico aunque otra sección describe equipos de 1200/1500 W, por lo que se mantiene como comparación documental con configuración incompleta. No se transfiere al equipo de Veracruz.
- [SBM Laser Help](https://sbmlaserhelp.com/features/laser-cleaning-parameters/): tres ejemplos de comparación publicados para óxido y recubrimiento; no acredita cabezal, óptica, sustrato o potencia pico. No son compatibles acreditados con SUP. Se muestra clase nominal en lugar de confundirla con potencia efectiva.
- Se descartó la tabla Narex/Leapion de limpieza 3000W por configuración óptica distinta (f170/f340) y campos ambiguos. No se estiman recetas intermedias, ni valores para aluminio/cobre no documentados.
- Los valores de la biblioteca están en `laser/references.js`. La interfaz no tiene importación hacia recetas ni ajuste directo de equipo.


