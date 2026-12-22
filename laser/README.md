# OCRE Laser v0.3 — asistente de parámetros y guía de operación
Aplicación estática autónoma de consulta diaria, sin conexión a máquinas ni a Core. No es un curso, controlador ni sistema de seguridad funcional. 
## Operador
`index.html`: cuatro procesos mediante opciones cerradas ilustradas; asistente guiado o panel rápido (conserva selección al cambiar). Perfil de consulta guardado localmente (cabezal, fuente nominal y óptica); SUP22C limita a limpieza. El perfil no acredita modelo, firmware o identidad de equipo. La búsqueda usa las 45 fichas de `references.js` sin inventar ni combinar valores. Tablas de soldadura solo por coincidencia exacta de material, espesor y con aporte; las fuentes de configuración incompleta y los rangos generales se muestran separados. Si no hay coincidencia, no se extrapola. No se interpreta el aspecto del cordón como prueba de calidad.
## Área técnica
`technical.html`: biblioteca completa, identificación de equipo exacta y consulta de recetas mediante `LaserModel.consult` sin cambios del modelo. Ensayos locales experimentales, exportación JSON; no se requiere registrar ensayos para consultar documentación. El catálogo de recetas aprobadas está vacío intencionalmente; solo revisión técnica y PR autorizado pueden incorporar recetas. El operador no recibe ajustes autorizados a partir de categorías genéricas del frontend.
No publicar datos de clientes ni recetas confidenciales. Los sistemas láser de clase 4 requieren condiciones seguras y un procedimiento autorizado; la lista no certifica seguridad. Perfil de consulta y ensayos quedan en este navegador, sin identidad ni sincronización.
## Offline y publicación
El SW v0.3 precarga ambas interfaces, catálogo, scripts y estilos; links externos requieren internet. La caché mantiene rutas canónicas incluso al abrir la biblioteca con filtros vía query string. Publicación automática FTP desde main según AGENTS.md.
## Verificación
`node --test laser/*.test.js`; prueba de navegador: `node docs/laser-browser-test.cjs` (Playwright + Chromium). Fuentes: [docs/laser-referencias.md](../docs/laser-referencias.md). Pendiente validar configuración de máquinas en Veracruz y realizar pruebas en Android físico; no se presenta ninguna configuración como validada sin evidencia real.

## v0.4 · Alimentador de aporte

Perfil FLAMA HLW-BTSSJ-50W identificado por placa: 0.3–6 m/min (30–600 cm/min), Ø 0.6–1.6 mm. Las lecturas de las dos pantallas se muestran como observaciones, no consignas. La lectura de 25 cm/min está por debajo del mínimo de placa; requiere aclaración del fabricante. No se dispone de manual de ajustes verificado para ese modelo.

El selector de rollo y diámetro filtra coincidencias documentales, no autoriza recetas. Los datos de JASIC (tabla 3-1, página impresa 16) y BodorWelder V1.1 (tabla 1500 W) son independientes; se conserva el contexto original, no se promedian ni se transfieren a FLAMA. Las fuentes identifican familias de acero, no grados específicos; JASIC identifica ER5356 para aluminio. Bodor se filtra por gas publicado y conserva SW/FW como etiquetas originales. El artículo técnico IPG fundamenta la dependencia entre aporte, avance y parámetros láser. Fuentes enlazadas en feeder-model.js. Sin ensayos ni parámetros aprobados; no se cambia el motor de recetas.
