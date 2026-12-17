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
El catálogo ejecutable permanece vacío hasta que haya recetas verificadas. No contiene recomendaciones numéricas.
