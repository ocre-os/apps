# OCRE Camera v0.1 — transferencia primero

PWA aislada, en ocre-camera/. No depende de Core. El receptor PHP queda cerrado (503) hasta configurar un archivo privado. No se publican fotos ni claves en Git. No usar con evidencias reales hasta superar las pruebas de campo.

## Configuración en cPanel

Crear manualmente, fuera de cualquier raíz web, un directorio privado de recepción con permisos 0700 y un archivo config.json (0600). En la instalación prevista: /home/ocre/ocre-camera-private/config.json; almacenamiento separado /home/ocre/ocre-camera-private/inbox. Confirmar las raíces reales antes de habilitar. Generar un token aleatorio de al menos 32 caracteres (32 bytes aleatorios en hexadecimal recomendado); guardar solo SHA-256 del token en config.json, con claves token_sha256 y storage_dir. Nunca copiar token a Git, URL o logs. PHP debe poder leer el config y escribir el inbox. Si hace falta, definir OCRE_CAMERA_CONFIG del lado servidor. Verificar límite de solicitud >=32 MiB y PHP >=7.4 (8.1+ recomendado). HTTPS obligatorio en producción. Restringir acceso web a la carpeta privada y comprobar con petición externa. No activar despliegue ni publicar credenciales desde esta rama.

## Uso y alcance

Instalar desde Chrome Android en HTTPS; conectar con la clave, abrir cámara, disparar. Se intenta ImageCapture.takePhoto; alternativa JPEG de vista previa con calidad .95. El modo se registra; no se afirma calidad Samsung nativa. Cola volátil: máximo 8 fotos / 96 MiB, máximo 32 MiB por foto, reserva conservadora antes de captura. No se utiliza IndexedDB, localStorage, descargas, galería ni archivos de fotos. El service worker solo cachea recursos estáticos. Una PWA no garantiza que el navegador/SO nunca pagine o vuelque búferes a disco. Mantener la aplicación abierta; cierre, suspensión o muerte del proceso pueden perder pendientes. No se solicita audio ni ubicación. El token vive únicamente durante la sesión.

## Contrato

GET autenticado devuelve ready; POST JPEG con ID UUID, SHA-256, fecha de captura y método. El receptor valida, almacena fuera de webroot, verifica bytes y hash, y devuelve acuse; reintento mismo ID/hash es idempotente; ID con contenido distinto devuelve 409. Se libera la memoria solo tras acuse coincidente. No hay IA, álbumes ni clasificación aún. Cuota inicial por directorio: 1 GiB y 2000 originales, configurable mediante quota_bytes y max_captures; se conserva una reserva de 64 MiB de disco. Una respuesta 507 conserva la cola RAM y bloquea capturas hasta reintento explícito. No hay borrado automático. No se promete resistencia a corte eléctrico total ni autenticación multiusuario: antes de producción real definir retención, backups, monitorización, rotación de token y permisos de lectura. No integrar en catálogo hasta verificar extremo a extremo.

## Pruebas de aceptación

1. Clave incorrecta rechazada; sin configuración 503; sin acceso público a originales.
2. Capturar tres JPEG; comprobar SHA-256 idéntico cliente/servidor y metadatos.
3. Desconectar datos después de autenticar; capturar; verificar cola y límites; reconectar y comprobar acuses.
4. Repetir POST con mismo ID/hash: un solo original. ID repetido con contenido distinto: 409. Hash inválido: 422. Contenido no JPEG: 415.
5. Verificar almacenamiento web: ningún payload de foto; no aparece en galería. Probar cierre y documentar riesgo de pérdida.
6. Instalar en Samsung desde Chrome; comprobar permisos, encuadre, captura, suspensión y regreso. Medir resolución real y latencia.
7. Confirmar que el receptor no altera las apps existentes. Usar datos sintéticos para pruebas.

Etapa 2: controles y sensores disponibles, diagnóstico y calidad. Etapa 3: velocidad, análisis individual/grupal, procesamiento remoto y local.

8. Verificar cuota por bytes y cantidad, rechazo 507 sin nuevo original, reintento idempotente con cuota llena y archivo de bloqueo global. Comprobar encabezados HTTP en cPanel y que no existe acceso directo a los originales.

## Control del navegador y aislamiento

La aplicación no habilita el campo de credencial, cámara ni envío hasta que su propio service worker (ruta y scope exactos) controle el documento. Si cambia a otro controlador, invalida la sesión, aborta la solicitud activa y conserva la cola en memoria; al recuperar el controlador se requiere reautenticación. No desregistra workers de otras apps. Esta compuerta mitiga la interferencia accidental del service worker histórico del portal, no constituye una frontera de seguridad frente a scripts del mismo origen ni garantiza el comportamiento interno del navegador. En apps.ocre.mx solo usar imágenes sintéticas en el piloto. Antes de fotos reales se requiere validar un origen dedicado y la política de almacenamiento; no cambiar DNS ni otros workers desde esta rama.

Pruebas de cliente reproducibles: desde raíz del repo, ejecutar `node --test docs/ocre-camera-tests/client.test.cjs`. Son simulaciones de JavaScript, no pruebas de hardware ni del navegador real.

## Importación múltiple — etapa 1
Selector explícito de hasta 200 JPEG (32 MiB por archivo), envío secuencial de bytes sin recomprimir ni duplicar intencionalmente en almacenamiento web; un identificador por lote y por archivo. Los formatos HEIC, PNG y WebP se rechazan en esta etapa sin borrar originales. La fecha de importación no se presenta como fecha de captura; EXIF original se conserva si el proveedor de archivos lo entrega. Se confirma cada archivo solo tras acuse íntegro y se muestran los no enviados. El usuario borra manualmente solo los confirmados desde la galería. No hay confirmación persistente en el teléfono tras cerrar ni deduplicación entre selecciones nuevas; los reintentos de la misma cola son idempotentes. El menú Compartir de Android y consulta remota quedan para etapa posterior. No usar fotos reales en el origen compartido antes de validar aislamiento.
