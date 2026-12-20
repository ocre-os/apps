# OCRE Laser Assistant v0.2 — piloto documental
Aplicación estática autónoma de capacitación, sin conexión a máquinas ni a Core. Catálogo público por app.json. No publicar datos de clientes ni recetas confidenciales. No hay identidad, roles, sincronización ni autorización real en el navegador. No es un sistema de seguridad funcional ni sustituye manuales o personal calificado.
## Biblioteca documental
La consulta se puede hacer directamente desde la biblioteca sin registrar ensayos ni completar el formulario de trabajo. Las fichas externas tienen fuente, equipo, página, condiciones y campos faltantes. Los filtros son exactos; los valores de diferentes equipos nunca se combinan y no se rellenan datos desconocidos.
Las tablas, límites ópticos, rangos de interfaz, ejemplos de pantalla y comparaciones secundarias no son recetas intercambiables. El catálogo de recetas aprobadas permanece vacío; los documentos no se pasan al motor de autorización. No se requiere ni se simula un resultado de campo para usar la biblioteca.
## Flujo
Alcance inicial: SUP21T y SUP23T multifunción, SUP22C limpieza dedicada, todos limitados a fuente CW y potencia nominal de hasta 3000 W. No supone homologación de la máquina real. Identificar equipo exacto (incluye cabezal, fuente, óptica, controlador y firmware), seleccionar modo y trabajo, verificar checklist, consultar coincidencia exacta de receta. Sin coincidencia no se calculan valores ni se extrapola. Los ensayos registrados localmente son experimentales y nunca se convierten en recetas autorizadas desde el navegador. Exportar JSON para revisión; no subir automáticamente.
## Liberación de recetas
Técnico responsable revisa manual y configuración real, documenta ensayo y criterios de aceptación, riesgos, límites, parámetros y procedimiento; la receta requiere revisión, evidencia, aprobador y vigencia. Integrar catálogo vía PR autorizado; los casos críticos necesitan calificación formal. No versionar información sensible en este repositorio público. Ejemplos en pruebas son ficticios.
## Pendientes
Confirmar modelos SUP y fuente con placa y manual; validar ensayos Veracruz; verificar en teléfono Android físico (Chromium móvil emulado y offline ya probados); revisar autenticación y distribución privada si se incorporan datos reales. Sin control remoto de máquina. Para publicar: revisión/CI y autorización según AGENTS.md; main despliega por FTP.
## Pruebas
Desde raíz: node --test laser/*.test.js. Servir por HTTP local y comprobar los cuatro modos, bloqueo, datos incompletos, registro, exportación y recarga; verificar offline tras instalación del SW. El checklist es autodeclarado, no certifica condiciones físicas.

Fuentes y protocolo: [docs/laser-referencias.md](../docs/laser-referencias.md). Prueba reproducible de Chromium: `docs/laser-browser-test.cjs` (requiere Playwright).
