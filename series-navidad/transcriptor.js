'use strict';
// MP3 → melodía. Detecta las notas del audio en el navegador con Basic Pitch
// (Spotify, licencia Apache-2.0, en transcriptor/) y deja la lista de notas
// lista para elegir la melodía con Midi.aMelodia. El MP3 no se sube.

const Transcriptor = (() => {
  const BASE = 'transcriptor/';
  let carga = null;

  function cargar() {
    if (window.BP) return Promise.resolve();
    if (!carga) carga = new Promise((ok, mal) => {
      const s = document.createElement('script');
      s.src = BASE + 'basic-pitch.js?v=1';
      s.onload = ok; s.onerror = () => { carga = null; mal(new Error('No se pudo cargar el intérprete.')); };
      document.head.append(s);
    });
    return carga;
  }

  // Basic Pitch necesita audio mono a 22 050 Hz.
  async function audioMono(archivo) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    let buf;
    try { buf = await ctx.decodeAudioData(await archivo.arrayBuffer()); }
    catch { throw new Error('No se pudo leer el audio de ese archivo.'); }
    finally { ctx.close && ctx.close(); }
    const SR = 22050, largo = Math.ceil(buf.duration * SR);
    const off = new OfflineAudioContext(1, largo, SR);
    const f = off.createBufferSource(); f.buffer = buf; f.connect(off.destination); f.start();
    return off.startRendering();
  }

  // Devuelve { notas: [{ ini, fin, n, peso }], duracionMs }
  async function convertir(archivo, alAvanzar = () => {}) {
    alAvanzar(0, 'Cargando el intérprete…');
    await cargar();
    alAvanzar(0, 'Leyendo el audio…');
    const audio = await audioMono(archivo);
    if (audio.duration > 600) throw new Error('El audio dura más de 10 minutos; recórtalo primero.');
    await BP.tf.ready();
    const modelo = new BP.BasicPitch(BASE + 'model.json');
    const frames = [], onsets = [], contornos = [];
    await modelo.evaluateModel(audio, (f, o, c) => { frames.push(...f); onsets.push(...o); contornos.push(...c); },
      (p) => alAvanzar(Math.round(p * 100), 'Escuchando las notas…'));
    alAvanzar(100, 'Acomodando las notas…');
    // umbrales bajos aquí; la sensibilidad del panel filtra después
    const eventos = BP.noteFramesToTime(BP.addPitchBendsToNoteEvents(contornos, BP.outputToNotesPoly(frames, onsets, 0.4, 0.25, 11)));
    const notas = eventos.map((e) => ({ ini: e.startTimeSeconds * 1000, fin: (e.startTimeSeconds + e.durationSeconds) * 1000, n: e.pitchMidi, peso: e.amplitude }));
    return { notas, duracionMs: audio.duration * 1000 };
  }

  // sensibilidad 0..100 (más = más notas); desde = nota más grave de la melodía
  function filtrar(notas, sensibilidad, desde) {
    const umbral = 0.75 - sensibilidad / 100 * 0.45;   // 0.75 … 0.30 de fuerza
    return notas.filter((x) => x.peso >= umbral && x.n >= desde && x.fin - x.ini >= 60);
  }

  return { convertir, filtrar };
})();
