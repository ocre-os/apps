'use strict';
// Panel remoto de las series navideñas.
// La página guarda la configuración en el servidor; la placa la recibe con
// "espera abierta" (≈0.2–0.8 s). Los focos de arriba son una vista previa
// simulada del efecto, no una lectura de las series.

const $ = (id) => document.getElementById(id);
const API = 'api/';
const EFECTOS = ['Respiración', 'Ola', 'Vela', 'Destellos', 'Latido', 'Fijo'];
// Mismo orden que el firmware (v17+). Las 5 primeras existen desde la v12.
const CANCIONES = ['Jingle Bells', 'We Wish You a Merry Christmas', 'Noche de paz', 'Deck the Halls', 'Joy to the World',
  'Greensleeves', 'Canon en Re', 'Para Elisa', 'Himno de la alegría', 'Canción de cuna de Brahms',
  'El lago de los cisnes', 'Danubio azul', 'Gymnopédie n.º 1', 'Minueto en Sol', 'Jesús, alegría de los hombres'];
const listaArreglo = (txt) => CANCIONES.map((_, i) => (txt || '').charAt(i) !== '0');
const listaTexto = (arr) => arr.map((x) => (x ? '1' : '0')).join('');

function armarCanciones() {
  const cont = $('canciones');
  CANCIONES.forEach((nombre, i) => {
    const fila = document.createElement('div'); fila.className = 'cancion'; fila.dataset.fila = i;
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.dataset.sel = i; cb.hidden = true;
    cb.setAttribute('aria-label', 'Incluir ' + nombre + ' en la secuencia');
    const b = document.createElement('button'); b.type = 'button'; b.dataset.cancion = i; b.textContent = nombre; b.title = nombre;
    fila.append(cb, b); cont.append(fila);
  });
}
let pedidaCancion = null;   // { n, hasta } mientras la placa confirma
const P_MIN = 600, P_MAX = 12000;

let config = null;        // última configuración confirmada por el servidor
let estado = null;        // último reporte de la placa
let ahoraServidor = 0, ahoraLocalAlLeer = 0;
let editandoHasta = 0;    // mientras el usuario mueve algo, no se pisa la pantalla
let pendiente = {};       // cambios por enviar
let enviando = false, ultimoEnvio = 0, temporizador = null;

// ---------- Red ----------

async function llamar(ruta, cuerpo) {
  const opciones = { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } };
  if (cuerpo) { opciones.method = 'POST'; opciones.body = JSON.stringify(cuerpo); }
  try {
    const r = await fetch(API + ruta, opciones);
    return { codigo: r.status, datos: await r.json().catch(() => ({})) };
  } catch { return { codigo: 0, datos: {} }; }
}

function recibir(datos) {
  ahoraServidor = datos.ahora; ahoraLocalAlLeer = Date.now() / 1000;
  estado = datos.estado;
  config = datos.config;
  if (Date.now() > editandoHasta) pintarConfig();
  pintarEstado();
}

// Envía como máximo cada 250 ms mientras se arrastra un control, y siempre el último valor.
function cambiar(campos, inmediato = false) {
  Object.assign(pendiente, campos);
  editandoHasta = Date.now() + 1500;
  clearTimeout(temporizador);
  const espera = inmediato ? 0 : Math.max(0, 250 - (Date.now() - ultimoEnvio));
  temporizador = setTimeout(enviar, espera);
}

async function enviar() {
  if (enviando) { temporizador = setTimeout(enviar, 120); return; }
  if (!Object.keys(pendiente).length) return;
  const cuerpo = pendiente; pendiente = {};
  enviando = true; ultimoEnvio = Date.now();
  const r = await llamar('config.php', cuerpo);
  enviando = false;
  if (r.codigo === 401) return mostrar('clave');
  if (r.codigo !== 200) return avisar('No se pudo guardar. Revisa tu conexión.');
  recibir(r.datos);
}

async function refrescar() {
  const r = await llamar('config.php');
  if (r.codigo === 401) { mostrar('clave'); return false; }
  if (r.codigo !== 200) { avisar('Sin conexión con el servidor.'); return false; }
  recibir(r.datos);
  return true;
}

// ---------- Pantalla ----------

function mostrar(vista) {
  $('vistaClave').hidden = vista !== 'clave';
  $('vistaPanel').hidden = vista !== 'panel';
  $('encendido').disabled = vista !== 'panel';
}

let temporizadorAviso = null;
function avisar(texto) {
  $('aviso').textContent = texto;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => { $('aviso').textContent = ''; }, 4000);
}

const pct = (v) => (v < 0.01 ? (v * 100).toFixed(2) : (Math.round(v * 1000) / 10).toString()) + ' %';
// Umbral y prueba: control no lineal (cúbico). Abajo gradúa muy fino
// (pasos de centésimas de %), arriba avanza más rápido hasta 30 %.
const U_MAX = 0.30;
const U_MIN = 0.0007;   // umbral mínimo permitido: 0.07 %
const posAUmbral = (p) => Math.round(U_MAX * Math.pow(p / 1000, 3) * 1e5) / 1e5;          // prueba: 0–30 %
const umbralAPos = (u) => Math.round(1000 * Math.cbrt(Math.max(0, u) / U_MAX));
const posAUmbralMin = (p) => Math.round((U_MIN + (U_MAX - U_MIN) * Math.pow(p / 1000, 3)) * 1e5) / 1e5;  // umbral: 0.07–30 %
const umbralMinAPos = (u) => Math.round(1000 * Math.cbrt(Math.max(0, u - U_MIN) / (U_MAX - U_MIN)));
const velocidadAPeriodo = (v) => Math.round(P_MAX * Math.pow(P_MIN / P_MAX, v / 100));
const periodoAVelocidad = (p) => Math.round(100 * Math.log(p / P_MAX) / Math.log(P_MIN / P_MAX));

function pintarConfig() {
  if (!config) return;
  $('encendido').checked = !!config.encendido;
  document.querySelectorAll('.foco').forEach((b) => b.setAttribute('aria-pressed', String(!!config.canales[+b.dataset.canal])));
  document.querySelectorAll('[data-efecto]').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.efecto === +config.efecto)));
  $('max').value = config.max;
  $('velocidad').value = periodoAVelocidad(config.periodo);
  $('irregular').checked = !!config.irregular;
  $('min').value = umbralMinAPos(config.min);
  $('gamma').value = config.gamma;
  $('volumen').value = config.volumen ?? 60;
  $('graves').value = config.graves ?? 0;
  $('agudos').value = config.agudos ?? 0;
  $('secuencia').checked = !!config.secuencia;
  const sel = listaArreglo(config.lista);
  document.querySelectorAll('[data-sel]').forEach((cb) => { cb.checked = sel[+cb.dataset.sel]; });
  $('tono').value = config.tono ?? 0;

  pintarValores();
}

function pintarValores() {
  const ef = config ? +config.efecto : 0;
  $('maxVal').textContent = pct(+$('max').value);
  $('velocidadVal').textContent = (velocidadAPeriodo(+$('velocidad').value) / 1000).toFixed(1) + ' s';
  $('irregularVal').textContent = $('irregular').checked ? 'sí' : 'no';
  $('minVal').textContent = pct(posAUmbralMin(+$('min').value));
  $('gammaVal').textContent = (+$('gamma').value).toFixed(1);
  $('pruebaVal').textContent = pct(posAUmbral(+$('prueba').value));
  $('volumenVal').textContent = $('volumen').value + ' %';
  const db = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' dB';
  $('gravesVal').textContent = db(+$('graves').value);
  $('agudosVal').textContent = db(+$('agudos').value);
  const seq = $('secuencia').checked;
  $('secuenciaVal').textContent = seq ? 'sí' : 'no';
  ['btnSecuencia', 'btnTodas', 'btnNinguna'].forEach((id) => { $(id).hidden = !seq; });
  document.querySelectorAll('[data-sel]').forEach((cb) => {
    cb.hidden = !seq;
    cb.closest('.cancion').classList.toggle('fuera', seq && !cb.checked);
  });
  const nSel = [...document.querySelectorAll('[data-sel]')].filter((cb) => cb.checked).length;
  $('btnSecuencia').textContent = `▶ Reproducir selección (${nSel})`;
  $('btnSecuencia').disabled = nSel === 0;

  const t = +$('tono').value;
  $('tonoVal').textContent = t === 0 ? 'normal' : (t > 0 ? '+' : '−') + Math.abs(t);
  $('tono').title = 'Semitonos (12 = una octava)';
  $('ctrlVelocidad').hidden = ef === 5;
  $('ctrlIrregular').hidden = ef === 2 || ef === 3 || ef === 5;   // vela y destellos ya son irregulares
  $('resumenCalib').textContent = 'umbral ' + pct(posAUmbralMin(+$('min').value));
  dibujarCurva();
}

function pintarEstado() {
  const pill = $('estadoPlaca'), dl = $('datosPlaca');
  dl.textContent = '';
  // Prueba de brillo fijo: cuenta regresiva
  const ahora = ahoraServidor + (Date.now() / 1000 - ahoraLocalAlLeer);
  const resta = config && config.pruebaDuty >= 0 ? Math.ceil(config.pruebaHasta - ahora) : 0;
  $('estadoPrueba').textContent = resta > 0 ? `Prueba activa al ${pct(config.pruebaDuty)}: quedan ${resta} s` : '';
  $('btnTerminar').hidden = !(resta > 0);

  pintarMusica(ahora);

  if (!estado || !estado.visto) {
    pill.className = 'pill desconocido'; pill.textContent = 'Sin reporte';
    $('resumenPlaca').textContent = 'sin reporte';
    return;
  }
  const hace = Math.max(0, Math.round(ahora - estado.visto));
  // Con espera abierta la placa reporta al menos cada ~20 s.
  const enLinea = hace < 45;
  const aplicada = config && estado.rev === config.rev;
  pill.className = 'pill ' + (enLinea ? 'ok' : 'mal');
  pill.textContent = (enLinea ? '● ' : '○ ') + 'v' + estado.version;
  $('resumenPlaca').textContent = enLinea ? (aplicada ? 'en línea' : 'aplicando…') : 'sin conexión';
  const filas = [
    ['Estado', enLinea ? 'En línea' : 'Sin conexión'],
    ['Último reporte', hace < 60 ? `hace ${hace} s` : `hace ${Math.round(hace / 60)} min`],
    ['Firmware', 'v' + estado.version + (estado.espera ? '' : ' (respuesta lenta: actualiza a v11)')],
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
}

// ---------- MP3 ----------
let archivosMp3 = [], limiteMp3 = 0;
const mb = (b) => (b / 1048576).toFixed(1) + ' MB';

async function cargarMp3() {
  const r = await llamar('mp3.php');
  if (r.codigo !== 200) return;
  archivosMp3 = r.datos.archivos || []; limiteMp3 = r.datos.limite || 0;
  pintarListaMp3();
}

function pintarListaMp3() {
  const ul = $('listaMp3'); ul.textContent = '';
  if (!archivosMp3.length) { const li = document.createElement('li'); li.className = 'vacia'; li.textContent = 'Todavía no hay MP3 ni MIDI. Súbelos con «＋ Subir».'; ul.append(li); return; }
  for (const a of archivosMp3) {
    const li = document.createElement('li'); li.dataset.mp3 = a.id;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tocar'; b.title = 'Reproducir ' + a.nombre;
    if (a.tipo === 'midi') { const e = document.createElement('span'); e.className = 'tipo'; e.textContent = 'MIDI'; b.append(e); }
    b.append(document.createTextNode(a.nombre));
    b.addEventListener('click', () => { pedidaCancion = null; mp3Pedido = { id: a.id, hasta: Date.now() + 8000 }; cambiar({ orden: (a.tipo === 'midi' ? 'midi' : 'mp3') + a.id }, true); pintarEstado(); });
    const t = document.createElement('small'); t.textContent = a.tipo === 'midi' ? Math.floor(a.segundos / 60) + ':' + String(a.segundos % 60).padStart(2, '0') : mb(a.bytes);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'borrar'; x.textContent = '🗑'; x.setAttribute('aria-label', 'Borrar ' + a.nombre);
    x.addEventListener('click', async () => {
      if (!confirm(`¿Borrar «${a.nombre}»? No se puede deshacer.`)) return;
      const r = await llamar('mp3.php', { borrar: a.id });
      if (r.codigo === 200) { archivosMp3 = r.datos.archivos; pintarListaMp3(); } else avisar('No se pudo borrar.');
    });
    li.append(b, t, x); ul.append(li);
  }
}

// ---------- MIDI: se convierte aquí y se sube solo la melodía ----------
let midiActual = null;   // { nombre, datos }

async function abrirMidi(archivo) {
  try {
    const datos = Midi.leer(await archivo.arrayBuffer());
    if (!datos.pistas.length) throw new Error('El MIDI no tiene notas que se puedan tocar.');
    midiActual = { nombre: archivo.name.replace(/\.midi?$/i, ''), datos };
    const sel = $('pistaMidi'); sel.textContent = '';
    const op = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); };
    const auto = Midi.pistaMelodia(datos.pistas);
    datos.pistas.forEach((p, i) => op(String(i), `${i === auto ? '★ ' : ''}${p.nombre} · ${p.notas.length} notas`));
    if (datos.pistas.length > 1) op('todas', 'Todas juntas (la nota más aguda de todas)');
    sel.value = String(auto);
    $('infoMidi').textContent = `«${midiActual.nombre}»: ${datos.pistas.length} pista(s), ${Math.round(datos.duracionMs / 1000)} s. La bocina toca una nota a la vez. La ★ marca la pista que parece la melodía; escúchala y, si no es, prueba otra antes de subirla.`;
    $('filaPista').querySelector('select').hidden = false; $('ajustesMp3').hidden = true;
    $('cajaMidi').hidden = false;
    actualizarMidi();
  } catch (e) { avisar(e.message || 'No se pudo leer el MIDI.'); }
  $('archivoMp3').value = '';
}

function melodiaElegida() {
  if (midiActual.transcrito) return Midi.aMelodia(Transcriptor.filtrar(midiActual.transcrito, +$('sensMp3').value, +$('desdeMp3').value));
  const v = $('pistaMidi').value, d = midiActual.datos;
  return Midi.aMelodia(v === 'todas' ? d.pistas.flatMap((p) => p.notas) : d.pistas[+v].notas);
}

function actualizarMidi() {
  const m = melodiaElegida();
  const s = Math.round(m.reduce((t, x) => t + x.ms, 0) / 1000);
  $('notasMidi').textContent = `${m.filter((x) => x.n).length} notas · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// ---------- MP3 → melodía (se interpreta aquí; el MP3 no se sube) ----------
const NOMBRES_NOTA = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const nombreNota = (n) => NOMBRES_NOTA[n % 12] + (Math.floor(n / 12) - 1);
let transcribiendo = false;

async function transcribirMp3(archivo) {
  $('archivoTranscribir').value = '';
  if (!archivo || transcribiendo) return;
  transcribiendo = true; cerrarMidi();
  const caja = $('cajaTranscribir'), barra = $('progresoTranscribir'), info = $('infoTranscribir');
  caja.hidden = false; barra.value = 0;
  const t0 = Date.now();
  try {
    const r = await Transcriptor.convertir(archivo, (p, txt) => {
      barra.value = p;
      const s = (Date.now() - t0) / 1000, falta = p > 3 ? Math.round(s * (100 - p) / p) : null;
      info.textContent = `${txt} ${p ? p + ' %' : ''}${falta !== null && p < 100 ? ` · faltan ~${falta} s` : ''}`;
    });
    if (!r.notas.length) throw new Error('No se encontraron notas en ese audio.');
    midiActual = { nombre: archivo.name.replace(/\.[^.]+$/, '') + ' (de MP3)', transcrito: r.notas };
    $('pistaMidi').hidden = true; $('ajustesMp3').hidden = false;
    $('infoMidi').textContent = `«${midiActual.nombre}»: ${r.notas.length} notas detectadas en ${Math.round(r.duracionMs / 1000)} s. La bocina toca una sola: queda la más fuerte en cada momento. Escúchala y ajusta: más sensibilidad = más notas; «Desde» quita lo grave (bajo y acompañamiento).`;
    caja.hidden = true; $('cajaMidi').hidden = false;
    actualizarMp3Ajustes();
  } catch (e) {
    caja.hidden = true;
    avisar(e.message || 'No se pudo interpretar el audio.');
  } finally { transcribiendo = false; }
}

function actualizarMp3Ajustes() {
  $('sensMp3Val').textContent = $('sensMp3').value + ' %';
  $('desdeMp3Val').textContent = nombreNota(+$('desdeMp3').value);
  if (midiActual && midiActual.transcrito) actualizarMidi();
}

function cerrarMidi() { Midi.parar(); midiActual = null; $('cajaMidi').hidden = true; }

async function subirMidi() {
  if (!midiActual) return;
  const datos = new FormData();
  datos.append('melodia', new Blob([Midi.aMel1(melodiaElegida())], { type: 'application/octet-stream' }), 'melodia.mel');
  datos.append('nombre', midiActual.nombre);
  try {
    const r = await fetch(API + 'mp3.php', { method: 'POST', body: datos, credentials: 'same-origin' });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) { archivosMp3 = j.archivos; pintarListaMp3(); cerrarMidi(); avisar('Melodía subida.'); }
    else avisar('No se pudo subir la melodía.');
  } catch { avisar('No se pudo subir la melodía. Revisa tu conexión.'); }
}

function subirMp3(archivo) {
  if (!archivo) return;
  if (/\.midi?$/i.test(archivo.name)) { abrirMidi(archivo); return; }
  if (limiteMp3 && archivo.size > limiteMp3) { avisar(`El archivo pesa ${mb(archivo.size)}; el máximo es ${mb(limiteMp3)}.`); return; }
  const datos = new FormData(); datos.append('archivo', archivo);
  const xhr = new XMLHttpRequest();
  const barra = $('progresoMp3'); barra.hidden = false; barra.value = 0;
  xhr.upload.onprogress = (e) => { if (e.lengthComputable) barra.value = Math.round(e.loaded / e.total * 100); };
  xhr.onload = () => {
    barra.hidden = true;
    let r = {}; try { r = JSON.parse(xhr.responseText); } catch {}
    if (xhr.status === 200 && r.ok) { archivosMp3 = r.archivos; pintarListaMp3(); avisar('MP3 subido.'); }
    else avisar({ muy_grande: 'El archivo es demasiado grande.', no_es_mp3: 'Ese archivo no parece un MP3.', sin_espacio: 'Ya no hay espacio: borra algún MP3.' }[r.error] || 'No se pudo subir el MP3.');
  };
  xhr.onerror = () => { barra.hidden = true; avisar('No se pudo subir el MP3. Revisa tu conexión.'); };
  xhr.open('POST', API + 'mp3.php'); xhr.withCredentials = true; xhr.send(datos);
  $('archivoMp3').value = '';
}

let mp3Pedido = null;
function pintarMp3(ahora) {
  let id = null, txt = '';
  if (estado && estado.mp3 && ahora - estado.visto < 30) { id = estado.mp3; }
  else if (estado && estado.midi && ahora - estado.visto < 30) { id = estado.midi; }
  else if (mp3Pedido && Date.now() < mp3Pedido.hasta) id = mp3Pedido.id;
  if (id) {
    const a = archivosMp3.find((x) => x.id === id);
    txt = estado && estado.mp3 === id ? `Sonando: ${a ? a.nombre : 'MP3'} · ${estado.avance || 0} %`
      : estado && estado.midi === id ? `Sonando: ${a ? a.nombre : 'MIDI'} · quedan ${estado.resta || 0} s`
      : `Iniciando ${a ? a.nombre : ''}…`;
  }
  if (estado && estado.version < 19) txt = 'MP3 necesita el firmware v18 y MIDI el v19.';
  $('estadoMp3').textContent = txt;
  document.querySelectorAll('[data-mp3]').forEach((li) => li.classList.toggle('sonando', li.dataset.mp3 === id));
}

function pintarMusica(ahora) {
  pintarMp3(ahora);
  let n = -1, texto = '';
  if (estado && estado.cancion >= 0 && estado.cancion < CANCIONES.length && ahora < estado.visto + estado.resta + 2) {
    n = estado.cancion;
    texto = (estado.sec ? 'Secuencia · ' : '') + `Sonando: ${CANCIONES[n] || 'canción ' + (n + 1)} · quedan ${Math.max(0, Math.round(estado.visto + estado.resta - ahora))} s`;
  } else if (pedidaCancion && Date.now() < pedidaCancion.hasta) {
    n = pedidaCancion.n; texto = `Iniciando ${CANCIONES[n]}…`;
  }
  if (estado && estado.version < 12 && !texto) texto = 'La música necesita el firmware v12.';
  else if (estado && estado.version < 13 && !texto && config && config.tono) texto = 'El tono necesita el firmware v13.';
  $('estadoMusica').textContent = texto;
  document.querySelectorAll('[data-fila]').forEach((f) => f.classList.toggle('sonando', +f.dataset.fila === n));
  if (estado && estado.version < 17 && !texto) texto = 'Las canciones 6 a 15 y la secuencia necesitan el firmware v17.';
}

function formatoTiempo(s) {
  if (!s) return '—';
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return (d ? d + ' d ' : '') + (h ? h + ' h ' : '') + m + ' min';
}

function dibujarCurva() {
  const c = $('grafica'), g = c.getContext('2d');
  const W = c.width, H = c.height, m = 10;
  const min = posAUmbralMin(+$('min').value), max = +$('max').value, gamma = +$('gamma').value;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#3a2c1e'; g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const y = m + (H - 2 * m) * i / 4; g.beginPath(); g.moveTo(m, y); g.lineTo(W - m, y); g.stroke(); }
  g.strokeStyle = '#ffb45c'; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i <= 100; i++) {
    const n = i / 100;
    const b = min + (max - min) * Math.pow(n, gamma);   // igual que el firmware v10+: nunca baja de umbral
    const x = m + (W - 2 * m) * n, y = H - m - (H - 2 * m) * b;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
  g.fillStyle = '#b9a58e'; g.font = '13px system-ui';
  g.fillText('100 %', m + 4, m + 13);
  g.fillText('nivel del efecto →', W - 140, H - 14);
}

// ---------- Vista previa (misma lógica que el firmware, simulada) ----------

const TIEMPOS = [3200, 2100, 4700, 2600, 3900, 5000, 2300, 4100, 2900, 4500, 2000, 3600, 4900, 2500, 3400, 4300];
const SENO = Array.from({ length: 64 }, (_, k) => (1 - Math.cos(2 * Math.PI * k / 64)) / 2);
const LATIDO = [0, 64, 191, 255, 191, 64, 0, 48, 142, 190, 142, 48, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].map((v) => v / 255);
const VELA = [181, 159, 190, 223, 146, 149, 88, 186, 214, 147, 204, 167, 144, 151, 195, 193, 148, 170, 151, 98, 147, 212, 155, 168, 220, 220, 214, 103, 214, 190, 146, 168].map((v) => v / 255);
const BASE_DESTELLOS = 0.06;

const sim = { efecto: -1, fase: 0, ciclo: 7000, indice: 0, canales: [], ultimo: 0 };

function tabla(t, f) { f -= Math.floor(f); const x = f * t.length, i = Math.floor(x) % t.length, j = (i + 1) % t.length; return t[i] + (t[j] - t[i]) * (x - i); }
function tramoSim(c) { const p = config.periodo; if (!config.irregular) return p; c.indice = (c.indice + 1) % TIEMPOS.length; return TIEMPOS[c.indice] * p / 3500; }
const azar = (a, b) => a + Math.random() * (b - a);

function iniciarSim(ahora) {
  sim.efecto = +config.efecto; sim.fase = 0; sim.indice = 0;
  sim.canales = [0, 1, 2].map((i) => {
    const c = { inicio: ahora, indice: (i * 5) % 16, estado: i % 2 === 0 ? 1 : 0, desde: 0, hacia: 0, dur: 1000 };
    if (sim.efecto === 0) c.dur = tramoSim(c);
    if (sim.efecto === 2) { c.desde = c.hacia = VELA[(i * 11) % 32]; c.dur = 200; }
    if (sim.efecto === 3) { c.estado = 0; c.desde = c.hacia = BASE_DESTELLOS; c.dur = azar(300, 1500 + i * 700); }
    return c;
  });
  sim.ciclo = sim.efecto === 4 ? Math.max(tramoSim(sim) / 2, 400) : 2 * tramoSim(sim);
}

function nivelSim(i, ahora) {
  const c = sim.canales[i], p = config.periodo;
  let t = ahora - c.inicio;
  switch (sim.efecto) {
    case 0:
      if (t >= c.dur) { c.estado = 1 - c.estado; c.dur = tramoSim(c); c.inicio = ahora; t = 0; }
      return c.estado ? t / c.dur : 1 - t / c.dur;
    case 1: return tabla(SENO, sim.fase - i / 3);
    case 2:
      if (t >= c.dur) { c.desde = c.hacia; c.hacia = VELA[Math.floor(Math.random() * 32)]; c.dur = Math.min(Math.max(azar(p / 12, p / 4), 80), 4000); c.inicio = ahora; t = 0; }
      return c.desde + (c.hacia - c.desde) * t / c.dur;
    case 3:
      if (t >= c.dur) {
        c.inicio = ahora; t = 0;
        if (c.estado === 0) { c.estado = 1; c.dur = Math.max(p * 0.15, 120); }
        else if (c.estado === 1) { c.estado = 2; c.dur = Math.min(p, 12000); }
        else { c.estado = 0; c.dur = Math.min(azar(p / 2, p * 3), 30000); }
      }
      if (c.estado === 1) return BASE_DESTELLOS + (1 - BASE_DESTELLOS) * t / c.dur;
      if (c.estado === 2) { const x = 1 - t / c.dur; return BASE_DESTELLOS + (1 - BASE_DESTELLOS) * x * x; }
      return BASE_DESTELLOS;
    case 4: return tabla(LATIDO, sim.fase - i * 0.06);
    default: return 1;
  }
}

function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  if (!config || $('vistaPanel').hidden) return;
  const dt = sim.ultimo ? ahora - sim.ultimo : 16; sim.ultimo = ahora;
  if (sim.efecto !== +config.efecto) iniciarSim(ahora);
  if (sim.efecto === 1 || sim.efecto === 4) {
    sim.fase += dt / sim.ciclo;
    if (sim.fase >= 1) { sim.fase -= Math.floor(sim.fase); sim.ciclo = sim.efecto === 4 ? Math.max(tramoSim(sim) / 2, 400) : 2 * tramoSim(sim); }
  }
  // Brillo visible aproximado: umbral + curva, y se muestra relativo al 100 %.
  const resta = config.pruebaDuty >= 0 && config.pruebaHasta > ahoraServidor + (Date.now() / 1000 - ahoraLocalAlLeer);
  document.querySelectorAll('.foco').forEach((b) => {
    const i = +b.dataset.canal;
    let br = 0;
    if (config.canales[i]) {
      if (resta) br = config.pruebaDuty;
      else if (config.encendido) br = config.min + (config.max - config.min) * Math.pow(Math.min(Math.max(nivelSim(i, ahora), 0), 1), config.gamma);
    }
    b.querySelector('i').style.setProperty('--b', Math.sqrt(br).toFixed(3));  // raíz: se parece más a como lo ve el ojo
  });
}

// ---------- Eventos ----------

function enlazar() {
  armarCanciones();
  $('encendido').addEventListener('change', (e) => { config.encendido = e.target.checked; cambiar({ encendido: e.target.checked }, true); });
  document.querySelectorAll('.foco').forEach((b) => b.addEventListener('click', () => {
    const activo = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(activo));
    config.canales[+b.dataset.canal] = activo;
    cambiar({ canales: [...document.querySelectorAll('.foco')].map((x) => x.getAttribute('aria-pressed') === 'true') }, true);
  }));
  document.querySelectorAll('[data-efecto]').forEach((b) => b.addEventListener('click', () => {
    config.efecto = +b.dataset.efecto;
    document.querySelectorAll('[data-efecto]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    pintarValores();
    cambiar({ efecto: config.efecto }, true);
    avisar('Efecto: ' + EFECTOS[config.efecto]);
  }));
  $('max').addEventListener('input', (e) => { config.max = +e.target.value; pintarValores(); cambiar({ max: config.max }); });
  $('velocidad').addEventListener('input', (e) => { config.periodo = velocidadAPeriodo(+e.target.value); pintarValores(); cambiar({ periodo: config.periodo }); });
  $('irregular').addEventListener('change', (e) => { config.irregular = e.target.checked; pintarValores(); cambiar({ irregular: config.irregular }, true); });
  $('min').addEventListener('input', (e) => { config.min = posAUmbralMin(+e.target.value); pintarValores(); cambiar({ min: config.min }); });
  $('gamma').addEventListener('input', (e) => { config.gamma = +e.target.value; pintarValores(); cambiar({ gamma: config.gamma }); });
  $('prueba').addEventListener('input', pintarValores);
  $('btnProbar').addEventListener('click', () => cambiar({ pruebaDuty: posAUmbral(+$('prueba').value), pruebaSeg: 30 }, true));
  $('btnTerminar').addEventListener('click', () => cambiar({ pruebaDuty: -1 }, true));
  $('btnUsarUmbral').addEventListener('click', () => {
    config.min = Math.max(U_MIN, posAUmbral(+$('prueba').value)); $('min').value = umbralMinAPos(config.min); pintarValores();
    cambiar({ min: config.min, pruebaDuty: -1 }, true);
    avisar('Umbral guardado: ' + pct(config.min));
  });
  document.querySelectorAll('[data-cancion]').forEach((b) => b.addEventListener('click', () => {
    const n = +b.dataset.cancion;
    pedidaCancion = { n, hasta: Date.now() + 6000 };
    cambiar({ orden: 'tocar' + n }, true);
    pintarEstado();
  }));
  $('secuencia').addEventListener('change', (e) => { config.secuencia = e.target.checked; pintarValores(); cambiar({ secuencia: config.secuencia }, true); });
  const guardarLista = () => { const arr = [...document.querySelectorAll('[data-sel]')].sort((a, b) => a.dataset.sel - b.dataset.sel).map((cb) => cb.checked); config.lista = listaTexto(arr); pintarValores(); cambiar({ lista: config.lista }); };
  document.querySelectorAll('[data-sel]').forEach((cb) => cb.addEventListener('change', guardarLista));
  $('btnTodas').addEventListener('click', () => { document.querySelectorAll('[data-sel]').forEach((cb) => { cb.checked = true; }); guardarLista(); });
  $('btnNinguna').addEventListener('click', () => { document.querySelectorAll('[data-sel]').forEach((cb) => { cb.checked = false; }); guardarLista(); });
  $('btnSecuencia').addEventListener('click', () => {
    const primera = [...document.querySelectorAll('[data-sel]')].find((cb) => cb.checked);
    if (!primera) return;
    pedidaCancion = { n: +primera.dataset.sel, hasta: Date.now() + 6000 };
    cambiar({ orden: 'secuencia' }, true);
    pintarEstado();
  });
  $('graves').addEventListener('input', (e) => { config.graves = +e.target.value; pintarValores(); cambiar({ graves: config.graves }); });
  $('agudos').addEventListener('input', (e) => { config.agudos = +e.target.value; pintarValores(); cambiar({ agudos: config.agudos }); });
  $('archivoMp3').addEventListener('change', (e) => subirMp3(e.target.files[0]));
  $('archivoTranscribir').addEventListener('change', (e) => transcribirMp3(e.target.files[0]));
  $('sensMp3').addEventListener('input', actualizarMp3Ajustes);
  $('desdeMp3').addEventListener('input', actualizarMp3Ajustes);
  $('pistaMidi').addEventListener('change', actualizarMidi);
  $('btnEscucharMidi').addEventListener('click', () => Midi.escuchar(melodiaElegida(), config ? config.tono || 0 : 0));
  $('btnSubirMidi').addEventListener('click', subirMidi);
  $('btnCancelarMidi').addEventListener('click', cerrarMidi);
  $('btnParar').addEventListener('click', () => { pedidaCancion = null; mp3Pedido = null; if (estado) estado.mp3 = ''; if (estado) estado.cancion = -1; cambiar({ orden: 'parar' }, true); pintarEstado(); });
  $('tono').addEventListener('input', (e) => { config.tono = +e.target.value; pintarValores(); cambiar({ tono: config.tono }); });
  $('volumen').addEventListener('input', (e) => { config.volumen = +e.target.value; pintarValores(); cambiar({ volumen: config.volumen }); });
  $('btnActualizar').addEventListener('click', () => { cambiar({ orden: 'actualizar' }, true); avisar('Orden enviada: si hay versión nueva, las series parpadearán mientras se instala.'); });
  $('btnReiniciar').addEventListener('click', () => {
    if (!confirm('¿Reiniciar la placa? Las series se apagan unos segundos.')) return;
    cambiar({ orden: 'reiniciar' }, true); avisar('Orden enviada: la placa se reinicia.');
  });
  $('estadoPlaca').addEventListener('click', () => { const d = $('detallePlaca'); d.open = !d.open; if (d.open) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  $('btnSalir').addEventListener('click', async () => { await llamar('sesion.php', { accion: 'salir' }); config = null; mostrar('clave'); });
  $('formClave').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('errorClave').textContent = '';
    const r = await llamar('sesion.php', { clave: $('clave').value });
    if (r.codigo === 200 && r.datos.ok) { $('clave').value = ''; if (await refrescar()) { mostrar('panel'); cargarMp3(); } }
    else $('errorClave').textContent = r.codigo === 0 ? 'Sin conexión.' : 'Contraseña incorrecta.';
  });
}

async function iniciar() {
  enlazar();
  mostrar('ninguna');
  if (await refrescar()) { mostrar('panel'); cargarMp3(); }
  requestAnimationFrame(cuadro);
  setInterval(() => { if (!$('vistaPanel').hidden && !document.hidden) refrescar(); }, 4000);
  setInterval(() => { if (config) pintarEstado(); }, 1000);

}

iniciar();
