'use strict';
// Panel remoto de las series navideñas. La página no habla con la placa:
// guarda la configuración en ocre.mx y la placa la consulta cada pocos segundos.

const $ = (id) => document.getElementById(id);
const API = 'api/';
let config = null;
let estado = null;
let ahoraServidor = 0;
let temporizadorGuardar = null;

async function llamar(ruta, cuerpo) {
  const opciones = { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } };
  if (cuerpo) { opciones.method = 'POST'; opciones.body = JSON.stringify(cuerpo); }
  const r = await fetch(API + ruta, opciones);
  const datos = await r.json().catch(() => ({}));
  return { codigo: r.status, datos };
}

function mostrar(vista) {
  $('vistaClave').hidden = vista !== 'clave';
  $('vistaPanel').hidden = vista !== 'panel';
}

const pct = (v) => (v * 100).toFixed(1).replace(/\.0$/, '') + ' %';
const seg = (ms) => (ms / 1000).toFixed(1) + ' s';

function pintarValores() {
  $('minVal').textContent = pct(+$('min').value);
  $('maxVal').textContent = pct(+$('max').value);
  $('gammaVal').textContent = (+$('gamma').value).toFixed(1);
  $('durMinVal').textContent = seg(+$('durMin').value);
  $('durMaxVal').textContent = seg(+$('durMax').value);
  $('pruebaVal').textContent = pct(+$('prueba').value);
  dibujarCurva();
}

function dibujarCurva() {
  const c = $('grafica'), g = c.getContext('2d');
  const W = c.width, H = c.height, m = 12;
  const min = +$('min').value, max = +$('max').value, gamma = +$('gamma').value;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#3a2c1e'; g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const y = m + (H - 2 * m) * i / 4; g.beginPath(); g.moveTo(m, y); g.lineTo(W - m, y); g.stroke(); }
  g.strokeStyle = '#ffb45c'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 100; i++) {
    const n = i / 100;
    const b = n <= 0.0005 ? 0 : min + (max - min) * Math.pow(n, gamma);
    const x = m + (W - 2 * m) * n, y = H - m - (H - 2 * m) * b;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  g.fillStyle = '#b9a58e'; g.font = '12px system-ui';
  g.fillText('tiempo del desvanecido →', W - 170, H - 16);
  g.fillText('100 %', m + 4, m + 12);
}

function aplicarConfig(c) {
  config = c;
  $('encendido').checked = !!c.encendido;
  document.querySelectorAll('[data-canal]').forEach((el) => { el.checked = !!c.canales[+el.dataset.canal]; });
  $('min').value = c.min; $('max').value = c.max; $('gamma').value = c.gamma;
  $('durMin').value = c.durMin; $('durMax').value = c.durMax;
  pintarValores();
}

function pintarEstado() {
  const pill = $('estadoPlaca'), dl = $('datosPlaca');
  dl.textContent = '';
  if (!estado || !estado.visto) {
    pill.className = 'pill desconocido'; pill.textContent = 'Sin reporte';
    $('aviso').textContent = 'La placa aún no ha reportado. Necesita la versión 9 del firmware o más.';
    return;
  }
  const hace = Math.max(0, ahoraServidor - estado.visto);
  const enLinea = hace < 30;
  pill.className = 'pill ' + (enLinea ? 'ok' : 'mal');
  pill.textContent = enLinea ? 'En línea' : 'Sin conexión';
  const aplicada = config && estado.rev === config.rev;
  const filas = [
    ['Último reporte', hace < 60 ? `hace ${hace} s` : `hace ${Math.round(hace / 60)} min`],
    ['Firmware', 'v' + estado.version],
    ['Ajustes', aplicada ? 'aplicados' : 'pendientes de aplicar'],
    ['Señal Wi-Fi', estado.rssi + ' dBm'],
    ['Encendida desde', formatoTiempo(estado.uptime)],
    ['IP local', estado.ip || '—'],
  ];
  for (const [k, v] of filas) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    dl.append(dt, dd);
  }
  $('aviso').textContent = '';
}

function formatoTiempo(s) {
  if (!s) return '—';
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return (d ? d + ' d ' : '') + (h ? h + ' h ' : '') + m + ' min';
}

async function refrescar() {
  const r = await llamar('config.php');
  if (r.codigo === 401) { mostrar('clave'); return false; }
  if (r.codigo !== 200) { $('aviso').textContent = 'No se pudo leer el estado.'; return false; }
  ahoraServidor = r.datos.ahora; estado = r.datos.estado;
  if (!config) aplicarConfig(r.datos.config); else config.rev = r.datos.config.rev;
  pintarEstado();
  return true;
}

async function guardar(cambios) {
  const r = await llamar('config.php', cambios);
  if (r.codigo === 401) { mostrar('clave'); return; }
  if (r.codigo !== 200) { $('aviso').textContent = 'No se pudo guardar. Intenta de nuevo.'; return; }
  ahoraServidor = r.datos.ahora; estado = r.datos.estado;
  config = r.datos.config;
  pintarEstado();
}

function guardarCurvaPronto() {
  clearTimeout(temporizadorGuardar);
  temporizadorGuardar = setTimeout(() => guardar({
    min: +$('min').value, max: +$('max').value, gamma: +$('gamma').value,
    durMin: +$('durMin').value, durMax: +$('durMax').value,
  }), 400);
}

function enlazar() {
  ['min', 'max', 'gamma', 'durMin', 'durMax'].forEach((id) => $(id).addEventListener('input', () => { pintarValores(); guardarCurvaPronto(); }));
  $('prueba').addEventListener('input', pintarValores);
  $('encendido').addEventListener('change', (e) => guardar({ encendido: e.target.checked }));
  document.querySelectorAll('[data-canal]').forEach((el) => el.addEventListener('change', () => {
    guardar({ canales: [...document.querySelectorAll('[data-canal]')].map((x) => x.checked) });
  }));
  $('btnProbar').addEventListener('click', () => guardar({ pruebaDuty: +$('prueba').value, pruebaSeg: 30 }));
  $('btnTerminar').addEventListener('click', () => guardar({ pruebaDuty: -1 }));
  $('btnUsarUmbral').addEventListener('click', () => {
    $('min').value = $('prueba').value; pintarValores();
    guardar({ min: +$('min').value, pruebaDuty: -1 });
  });
  $('btnSalir').addEventListener('click', async () => { await llamar('sesion.php', { accion: 'salir' }); config = null; mostrar('clave'); });
  $('formClave').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('errorClave').textContent = '';
    const r = await llamar('sesion.php', { clave: $('clave').value });
    if (r.codigo === 200 && r.datos.ok) { $('clave').value = ''; mostrar('panel'); refrescar(); }
    else $('errorClave').textContent = 'Contraseña incorrecta.';
  });
}

async function iniciar() {
  enlazar();
  pintarValores();
  if (await refrescar()) mostrar('panel');
  setInterval(() => { if (!$('vistaPanel').hidden && !document.hidden) refrescar(); }, 5000);
}

iniciar();
