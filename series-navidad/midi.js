'use strict';
// Conversión de archivos MIDI (.mid) a una melodía de una sola voz para la
// bocina de la placa. Lee el archivo en el navegador, sin subirlo: solo se sube
// la melodía resultante en formato MEL1 = "MEL1" + cuántas (uint16 LE) +
// [nota MIDI uint8, duración en ms uint16 LE] por nota (nota 0 = silencio).

const Midi = (() => {
  // Familias de instrumentos General MIDI (programa / 8)
  const FAMILIAS = ['piano', 'percusión afinada', 'órgano', 'guitarra', 'bajo', 'cuerdas', 'conjunto', 'metales',
    'lengüetas', 'flautas', 'sintetizador solista', 'colchón de sintetizador', 'efectos', 'étnico', 'percusión', 'efectos'];

  function leerVLQ(d, p) {
    let v = 0, b;
    do { b = d[p.i++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80 && p.i < d.length);
    return v;
  }

  // Devuelve { pistas: [{ nombre, notas: [{ ini, fin, n, canal }] }], duracionMs }
  function leer(buffer) {
    const d = new Uint8Array(buffer);
    const txt = (a, b) => String.fromCharCode(...d.slice(a, b));
    if (txt(0, 4) !== 'MThd') throw new Error('No es un archivo MIDI.');
    const dv = new DataView(buffer);
    const nPistas = dv.getUint16(10), division = dv.getUint16(12);
    if (division & 0x8000) throw new Error('Este MIDI usa tiempo SMPTE, que no se puede convertir.');
    let p = 8 + dv.getUint32(4);
    const crudas = [], tempos = [];   // tempos: [tick, microsegundos por negra]
    for (let t = 0; t < nPistas && p + 8 <= d.length; t++) {
      if (txt(p, p + 4) !== 'MTrk') break;
      const largo = dv.getUint32(p + 4), fin = p + 8 + largo;
      const pos = { i: p + 8 };
      let tick = 0, estado = 0, nombre = '';
      const eventos = [];
      while (pos.i < fin) {
        tick += leerVLQ(d, pos);
        let b = d[pos.i];
        if (b === 0xff) {                       // meta
          const tipo = d[pos.i + 1]; pos.i += 2;
          const l = leerVLQ(d, pos);
          if (tipo === 0x51 && l === 3) tempos.push([tick, (d[pos.i] << 16) | (d[pos.i + 1] << 8) | d[pos.i + 2]]);
          if (tipo === 0x03 && !nombre) nombre = txt(pos.i, pos.i + l).replace(/[^\x20-\x7e -ÿ]/g, '').trim();
          pos.i += l;
          if (tipo === 0x2f) break;
          continue;
        }
        if (b === 0xf0 || b === 0xf7) { pos.i++; pos.i += leerVLQ(d, pos); continue; }   // sysex
        if (b & 0x80) { estado = b; pos.i++; }
        const tipo = estado & 0xf0, canal = estado & 0x0f;
        const a = d[pos.i++];
        const conDos = tipo !== 0xc0 && tipo !== 0xd0;
        const v = conDos ? d[pos.i++] : 0;
        if (tipo === 0xc0) eventos.push([tick, 2, a, canal]);   // instrumento
        else if (tipo === 0x90 && v > 0) eventos.push([tick, 1, a, canal]);
        else if (tipo === 0x80 || (tipo === 0x90 && v === 0)) eventos.push([tick, 0, a, canal]);
      }
      crudas.push({ nombre, eventos });
      p = fin;
    }
    // tiempo: ticks → ms con el mapa de tempos
    tempos.sort((x, y) => x[0] - y[0]);
    if (!tempos.length || tempos[0][0] > 0) tempos.unshift([0, 500000]);
    const aMs = (tick) => {
      let ms = 0;
      for (let i = 0; i < tempos.length; i++) {
        const t0 = tempos[i][0];
        if (t0 >= tick) break;
        const t1 = Math.min(i + 1 < tempos.length ? tempos[i + 1][0] : Infinity, tick);
        ms += (t1 - t0) * tempos[i][1] / division / 1000;
      }
      return ms;
    };
    // Una «pista» por cada pista y canal del archivo: los MIDI de formato 0
    // traen todos los instrumentos en una sola pista, separados por canal.
    let duracionMs = 0;
    const pistas = [];
    crudas.forEach((c, i) => {
      const porCanal = new Map();
      const de = (canal) => {
        if (!porCanal.has(canal)) porCanal.set(canal, { abiertas: new Map(), notas: [], programa: -1 });
        return porCanal.get(canal);
      };
      for (const [tick, tipo, n, canal] of c.eventos) {
        if (canal === 9) continue;               // canal 10: percusión
        const v = de(canal);
        if (tipo === 2) { if (v.programa < 0) v.programa = n; continue; }
        if (tipo === 1) { if (!v.abiertas.has(n)) v.abiertas.set(n, tick); }
        else if (v.abiertas.has(n)) { v.notas.push({ ini: aMs(v.abiertas.get(n)), fin: aMs(tick), n, canal }); v.abiertas.delete(n); }
      }
      for (const [canal, v] of porCanal) {
        if (!v.notas.length) continue;
        v.notas.forEach((x) => { duracionMs = Math.max(duracionMs, x.fin); });
        const instrumento = v.programa >= 0 ? FAMILIAS[v.programa >> 3] : '';
        const base = c.nombre || 'Pista ' + (i + 1);
        const nombre = porCanal.size > 1 || !c.nombre ? `${base} · canal ${canal + 1}${instrumento ? ' (' + instrumento + ')' : ''}` : base + (instrumento ? ' (' + instrumento + ')' : '');
        pistas.push({ nombre, notas: v.notas, programa: v.programa, nombreOriginal: c.nombre });
      }
    });
    return { pistas, duracionMs };
  }

  // Qué tan probable es que una pista sea la melodía: notas cortas, una a la
  // vez, en registro medio-agudo, con nombre o instrumento de solista. Las
  // pistas de acompañamiento (acordes, colchones largos, bajo) puntúan bajo.
  function puntuar(p) {
    const ns = p.notas, k = ns.length;
    if (k < 8) return -99;
    const orden = [...ns].sort((a, b) => a.ini - b.ini);
    let encimadas = 0;
    for (let i = 1; i < k; i++) if (orden[i].ini < orden[i - 1].fin - 30) encimadas++;
    const poli = encimadas / k;
    const altura = ns.reduce((t, x) => t + x.n, 0) / k;
    const durs = ns.map((x) => x.fin - x.ini).sort((a, b) => a - b);
    const mediana = durs[k >> 1];
    const fam = p.programa >= 0 ? p.programa >> 3 : -1;
    const nombre = (p.nombreOriginal || '').toLowerCase();
    let s = 0;
    s += Math.max(-1, Math.min(1.2, (altura - 55) / 15));          // registro
    s += 1.5 * (1 - Math.min(1, poli * 1.5));                        // una nota a la vez
    s += mediana < 150 ? 0.2 : mediana < 900 ? 0.6 : mediana < 1500 ? -0.3 : -1.2;   // notas cortas
    s += Math.log10(k) / 2;
    if (/melod|lead|vocal|voice|voz|canto|solo|sing|tema|main|right|derech|flute|flaut/.test(nombre)) s += 2;
    if (/bass|bajo|pad|string|cuerda|chord|acord|acomp|accomp|drum|bater|left|izquier/.test(nombre)) s -= 1.5;
    if ([8, 10, 11].includes(fam)) s += 0.8;                         // lengüetas, flautas, solistas
    if ([4, 11].includes(fam) || fam === 5 && mediana > 900) s -= 1; // bajo, colchones
    if (fam === 11) s -= 1;
    return s;
  }

  function pistaMelodia(pistas) {
    let mejor = 0, puntos = -Infinity;
    pistas.forEach((p, i) => { const s = puntuar(p); if (s > puntos) { puntos = s; mejor = i; } });
    return mejor;
  }

  // Una sola voz: en cada momento suena la nota más aguda («línea superior»).
  // Si las notas traen «peso» (fuerza, en notas detectadas de un MP3), gana la
  // más fuerte y, entre parecidas, la más aguda: así un armónico débil una
  // octava arriba no le roba el lugar a la melodía.
  function aMelodia(notas) {
    const cortes = [...new Set(notas.flatMap((x) => [x.ini, x.fin]))].sort((a, b) => a - b);
    const salida = [];
    for (let i = 0; i + 1 < cortes.length; i++) {
      const a = cortes[i], b = cortes[i + 1], dur = b - a;
      if (dur <= 0) continue;
      let alta = 0, mejor = -Infinity;
      for (const x of notas) {
        if (!(x.ini <= a && x.fin >= b)) continue;
        const v = x.peso === undefined ? x.n : x.peso + x.n * 0.004;
        if (v > mejor) { mejor = v; alta = x.n; }
      }
      const ult = salida[salida.length - 1];
      if (ult && ult.n === alta && !(alta && notas.some((x) => x.n === alta && x.ini === a))) ult.ms += dur;
      else salida.push({ n: alta, ms: dur });
    }
    // une notas muy cortas a la anterior y parte las muy largas
    const limpia = [];
    for (const x of salida) {
      const ms = Math.round(x.ms);
      if (ms < 25 && limpia.length) { limpia[limpia.length - 1].ms += ms; continue; }
      let resto = ms;
      while (resto > 0) { const tramo = Math.min(resto, 65000); limpia.push({ n: x.n, ms: tramo }); resto -= tramo; }
    }
    while (limpia.length && limpia[0].n === 0) limpia.shift();   // sin silencio al inicio
    return limpia.slice(0, 7990);
  }

  function aMel1(melodia) {
    const b = new Uint8Array(6 + melodia.length * 3);
    b.set([77, 69, 76, 49]); b[4] = melodia.length & 255; b[5] = melodia.length >> 8;
    melodia.forEach((x, i) => { b[6 + i * 3] = x.n; b[7 + i * 3] = x.ms & 255; b[8 + i * 3] = x.ms >> 8; });
    return b;
  }

  // Vista previa en el navegador (onda cuadrada, como la bocina)
  let ctx = null, osc = null;
  function escuchar(melodia, tono = 0) {
    parar();
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const g = ctx.createGain(); g.gain.value = 0.06; g.connect(ctx.destination);
    osc = ctx.createOscillator(); osc.type = 'square'; osc.connect(g);
    let t = ctx.currentTime + 0.05;
    for (const x of melodia.slice(0, 600)) {
      if (x.n) { osc.frequency.setValueAtTime(440 * Math.pow(2, (x.n + tono - 69) / 12), t); g.gain.setValueAtTime(0.06, t); }
      else g.gain.setValueAtTime(0, t);
      t += x.ms / 1000;
    }
    g.gain.setValueAtTime(0, t);
    osc.start(); osc.stop(t + 0.05);
  }
  function parar() { try { if (osc) osc.stop(); } catch {} osc = null; }

  return { leer, pistaMelodia, aMelodia, aMel1, escuchar, parar };
})();
