# OCRE Apps

Portal de apps y herramientas internas de OCRE.

## Apps incluidas

- Portal general: `index.html`
- PRISMA v0.3 (prototipo de razonamiento verificable, datos locales): `prisma/index.html`
- OCRE OS Status: `os-status/index.html`
- Limpiador Mozaik KDT: `limpiador-mozaik/index.html`
- Cizalla Hidraulica Krass: `cizalla/index.html`
- Escuadra Gantry: `escuadra/index.html`

## Publicacion

Este repo se publica como sitio estatico en `apps.ocre.mx` o en la ruta temporal del hosting que apunte a `/home/ocre/public_html/apps`.

El despliegue automatico esta configurado con GitHub Actions en `.github/workflows/deploy-ftp.yml`.

Secretos requeridos en GitHub Actions:

- `FTP_SERVER`
- `FTP_USERNAME`
- `FTP_PASSWORD`

La cuenta FTP debe apuntar directamente a `/home/ocre/public_html/apps`. El workflow despliega con `server-dir: ./`.

No guardes contrasenas FTP/SFTP dentro del repositorio.

## Estructura

```text
/
|- index.html
|- limpiador-mozaik/
|  `- index.html
|- prisma/
|  `- index.html
|- cizalla/
|  |- index.html
|  |- manifest.webmanifest
|  |- service-worker.js
|  `- icons/
|- escuadra/
|  |- index.html
|  |- manifest.webmanifest
|  |- service-worker.js
|  `- icons/
|- postprocesadores/
|- docs/
`- LEEME.txt
```

## Agregar una app al portal

El portal (`index.html`) ya no lleva las tarjetas escritas a mano: `catalogo.php` recorre las carpetas de primer nivel y muestra **cada carpeta que tenga un archivo `app.json`**. Para publicar una app nueva basta con crear su carpeta con `app.json`; no hay que tocar `index.html`.

```json
{
  "nombre": "Nombre visible",
  "descripcion": "Una o dos frases de para qué sirve.",
  "seccion": "produccion",
  "orden": 10,
  "icono": "cizalla",
  "version": "v1",
  "etiquetas": ["Etiqueta 1", "Etiqueta 2"],
  "destacada": false,
  "oculta": false,
  "estado": { "tipo": "available", "texto": "Disponible" },
  "accion": { "texto": "Abrir", "href": "./", "descarga": false }
}
```

- `seccion`: uno de los `id` de `secciones.json` (`sistemas`, `produccion`, `integracion`, `investigacion`, `hogar`); si no existe, va a «Otras aplicaciones». Para una sección nueva, agrégala en `secciones.json`.
- `orden`: posición dentro de la sección (menor = primero).
- `icono`: `pulso`, `cizalla`, `escuadra`, `laser`, `sync`, `archivos`, `prisma`, `luces` o `app` (genérico). Los iconos viven en `biblioteca.js`.
- `estado.tipo`: `available` (verde), `review` (amarillo) o `pending` (gris, sin enlace).
- `accion.href`: relativo a la carpeta de la app (`./` abre su `index.html`); `descarga: true` para instaladores.
- `destacada`: ocupa todo el ancho. `oculta`: no aparece en el portal.

Requiere PHP en el hosting (ya disponible en `apps.ocre.mx`). Abrir `index.html` como archivo local no carga el catálogo.
