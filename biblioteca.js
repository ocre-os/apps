'use strict';
// Biblioteca de apps: arma las secciones y tarjetas a partir de catalogo.php,
// que reúne los app.json de cada carpeta. Todo el texto se inserta como texto
// (nunca como HTML); los iconos salen de la lista fija de abajo.

const ICONOS = {
  pulso:    { clase: 'diagnostic',  svg: '<polyline points="2 13 7 13 10 6 14 18 17 12 22 12"/>' },
  cizalla:  { clase: 'fabrication', svg: '<path d="M3 6h18M3 17h18M6 8v7m12-7v7M9 12h6"/>' },
  escuadra: { clase: 'geometry',    svg: '<path d="M4 20V4l16 16H4ZM9 16h3"/>' },
  laser:    { clase: 'laser',       svg: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>' },
  sync:     { clase: 'sync',        svg: '<path d="M20 7V3l-4 4 4 4V7H9a5 5 0 0 0-5 5M4 17v4l4-4-4-4v4h7a5 5 0 0 0 5-5"/>' },
  archivos: { clase: 'files',       svg: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>' },
  prisma:   { clase: 'geometry',    svg: '<path d="M12 2l9 18H3L12 2Z"/><path d="M9 14h6M12 8v8"/>' },
  luces:    { clase: 'lights',      svg: '<path d="M2 6c4 4 8 4 10 2s6-2 10 2"/><path d="M6 9v2M12 8v2M18 9v2"/><circle cx="6" cy="14" r="2.2"/><circle cx="12" cy="13" r="2.2"/><circle cx="18" cy="14" r="2.2"/>' },
  app:      { clase: '',            svg: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6M12 9v6"/>' },
};

function el(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function tarjeta(app) {
  const pendiente = app.estado.tipo === 'pending' || !app.accion.href;
  const t = el(pendiente ? 'div' : 'a', 'app' + (app.destacada ? ' app-featured' : '') + (pendiente ? ' app-pending' : ''));
  if (!pendiente) {
    t.href = app.accion.href;
    if (app.accion.descarga) t.setAttribute('download', '');
  }
  t.setAttribute('aria-label', (pendiente ? '' : (app.accion.descarga ? 'Descargar ' : 'Abrir ')) + app.nombre + (pendiente ? ', ' + (app.estado.texto || 'pendiente') : ''));

  const cab = el('div', 'app-head');
  const ic = ICONOS[app.icono] || ICONOS.app;
  const icono = el('div', 'app-icon ' + ic.clase);
  icono.setAttribute('aria-hidden', 'true');
  icono.innerHTML = '<svg viewBox="0 0 24 24">' + ic.svg + '</svg>';   // svg de la lista fija
  cab.append(icono, el('span', 'app-version' + (app.version ? '' : ' muted'), app.version || 'Sin versión publicada'));

  const info = el('div', 'app-info');
  info.append(el('h3', '', app.nombre), el('p', '', app.descripcion));

  const meta = el('div', 'app-meta');
  app.etiquetas.forEach((x) => meta.append(el('span', '', x)));

  const pie = el('div', 'app-foot');
  const estado = el('span', 'state ' + app.estado.tipo);
  estado.append(el('i'), document.createTextNode(app.estado.texto || ({ available: 'Disponible', review: 'En revisión', pending: 'Pendiente' })[app.estado.tipo]));
  const accion = el('span', 'app-action' + (pendiente ? ' muted' : ''), app.accion.texto);
  if (!pendiente) { const f = el('span', '', app.accion.descarga ? ' ↓' : ' ↗'); f.setAttribute('aria-hidden', 'true'); accion.append(f); }
  pie.append(estado, accion);

  t.append(cab, info, meta, pie);
  return t;
}

function pintar(datos) {
  const cont = document.getElementById('catalogo');
  cont.textContent = '';
  const secciones = datos.secciones.length ? datos.secciones : [{ id: 'otras', titulo: 'Aplicaciones', etiqueta: 'APPS', sub: '' }];
  const conocidas = new Set(secciones.map((s) => s.id));
  let n = 0;
  for (const s of secciones) {
    const apps = datos.apps.filter((a) => a.seccion === s.id || (s.id === 'otras' && !conocidas.has(a.seccion)));
    if (!apps.length) continue;
    n++;
    const sec = el('section', 'catalog-section');
    const idTitulo = 'sec-' + s.id;
    sec.setAttribute('aria-labelledby', idTitulo);
    const cab = el('div', 'section-head');
    const izq = el('div');
    const h2 = el('h2', '', s.titulo); h2.id = idTitulo;
    izq.append(el('p', 'overline', String(n).padStart(2, '0') + ' · ' + s.etiqueta), h2);
    cab.append(izq, el('span', 'section-sub', s.sub || ''));
    const rejilla = el('div', 'catalog-grid');
    apps.forEach((a) => rejilla.append(tarjeta(a)));
    sec.append(cab, rejilla);
    cont.append(sec);
  }
  const apps = datos.apps;
  const pend = apps.filter((a) => a.estado.tipo === 'pending' || !a.accion.href);
  const desc = apps.filter((a) => a.accion.descarga && !pend.includes(a));
  document.getElementById('cuentaApps').textContent = apps.length;
  document.getElementById('cuentaWeb').textContent = apps.length - pend.length - desc.length;
  document.getElementById('cuentaInstaladores').textContent = desc.length;
  document.getElementById('cuentaPendientes').textContent = pend.length;
}

fetch('catalogo.php', { cache: 'no-store' })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(pintar)
  .catch(() => {
    document.getElementById('catalogo').append(el('p', 'catalogo-aviso', 'No se pudo cargar el catálogo de aplicaciones. Recarga la página en un momento.'));
  });
