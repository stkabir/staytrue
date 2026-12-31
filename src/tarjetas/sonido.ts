// Sonido con WebAudio, sin archivos. Solo responde a lo que la persona toca. El
// navegador no deja sonar nada hasta que se levanta el dedo por primera vez: ver `unlock`.
import { $ } from './dom';

export const audio = (() => {
  let ctx: AudioContext | null = null;
  let dry: GainNode, wet: GainNode, noise: AudioBuffer;
  let on = true;
  let openedAt = -1e9, wokenAt = -1e9;

  function unlock() {
    wokenAt = performance.now();
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC({ latencyHint: 'interactive' });
      const sr = ctx.sampleRate;
      const master = ctx.createDynamicsCompressor();
      master.connect(ctx.destination);
      dry = ctx.createGain();
      dry.gain.value = 0.5;
      dry.connect(master);

      noise = ctx.createBuffer(1, sr, sr);
      const n = noise.getChannelData(0);
      for (let i = 0; i < sr; i++) n[i] = Math.random() * 2 - 1;

      // Reverberación: cola de ruido que se apaga y se oscurece.
      const tail = ctx.createBuffer(2, sr * 2.6, sr);
      for (let c = 0; c < 2; c++) {
        const d = tail.getChannelData(c);
        let low = 0;
        for (let i = 0; i < d.length; i++) {
          const k = 1 - i / d.length;
          low += (Math.random() * 2 - 1 - low) * (0.12 + 0.5 * k);
          d[i] = low * k ** 3;
        }
      }
      const hall = ctx.createConvolver();
      hall.buffer = tail;
      wet = ctx.createGain();
      wet.gain.value = 0.42;
      dry.connect(hall);
      hall.connect(wet).connect(master);
    }
    if (ctx.state !== 'running') {
      void ctx.resume().then(() => {
        // Jalaron el moño antes de que hubiera permiso: que al menos brille.
        if (performance.now() - openedAt < 900) shimmer();
      });
    }
  }
  // Recién despierto todavía dice "suspended", pero lo que se programe ya suena.
  const live = () => (on && ctx && (ctx.state === 'running' || performance.now() - wokenAt < 250) ? ctx : null);

  function tone(freq: number, peak: number, attack: number, release: number, when = 0, to = freq, type: OscillatorType = 'sine') {
    const c = live();
    if (!c) return;
    const t = c.currentTime + 0.004 + when;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
    g.connect(dry);
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + attack + release);
    o.connect(g);
    o.start(t);
    o.stop(t + attack + release + 0.05);
  }
  function hiss(type: BiquadFilterType, freq: number, peak: number, attack: number, release: number, when = 0, to = freq) {
    const c = live();
    if (!c) return;
    const t = c.currentTime + 0.004 + when;
    const s = c.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + attack + release);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
    s.connect(f).connect(g).connect(dry);
    s.start(t, Math.random() * 0.5);
    s.stop(t + attack + release + 0.05);
  }
  const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

  // Caja de música: el parcial 6.27 es el de una lengüeta de metal real.
  function bell(midi: number, k = 1, when = 0) {
    const f = hz(midi);
    tone(f, 0.34 * k, 0.003, 2.4, when);
    tone(f * 2, 0.07 * k, 0.003, 1.1, when);
    tone(f * 3.01, 0.04 * k, 0.002, 0.6, when);
    tone(f * 6.27, 0.045 * k, 0.001, 0.14, when);
  }
  function shimmer() {
    [88, 91, 96, 100, 103].forEach((m, i) => bell(m, 0.32 - i * 0.04, i * 0.07));
  }

  return {
    unlock,
    get on() { return on; },
    set on(v: boolean) { on = v; if (v) unlock(); },
    bell,
    bass: (midi: number, k = 1) => { tone(hz(midi), 0.2 * k, 0.05, 2.2); tone(hz(midi + 12), 0.07 * k, 0.05, 1.6); },
    tick: (k: number) => hiss('bandpass', 1500 + 1700 * k, 0.1 + 0.16 * k, 0.001, 0.03),
    knock: (k = 1) => { tone(170, 0.5 * k, 0.002, 0.13, 0, 78); hiss('bandpass', 720, 0.24 * k, 0.001, 0.05); },
    rattle: () => [0, 0.05, 0.12, 0.17].forEach((w, i) => tone([1850, 2230, 1990, 2410][i], 0.035, 0.001, 0.12, 0.03 + w)),
    open: () => {
      openedAt = performance.now();
      tone(210, 0.6, 0.002, 0.16, 0, 64);
      hiss('bandpass', 900, 0.4, 0.001, 0.07);
      hiss('bandpass', 260, 0.1, 0.5, 0.9, 0.15, 720);
      shimmer();
    },
    close: () => { tone(150, 0.6, 0.002, 0.2, 0, 60); hiss('bandpass', 620, 0.32, 0.001, 0.08); },
    /** El acorde del final; `tono` lo pasa a la tonalidad de la melodía. */
    chord: (tono = 0) => [60, 67, 72, 76, 79, 84, 88].forEach((m, i) => bell(m + tono, 0.62, i * 0.075)),
    /** Un globo: el tronido seco y el aire que se escapa. */
    pop: () => { hiss('highpass', 1700, 0.5, 0.001, 0.05); tone(340, 0.42, 0.001, 0.07, 0, 90); hiss('bandpass', 900, 0.08, 0.004, 0.16, 0.02, 400); },
    boom: (k = 1) => { tone(92, 0.4 * k, 0.004, 0.4, 0, 36); hiss('bandpass', 2600, 0.05 * k, 0.02, 0.6, 0.05, 900); },
  };
})();

/** Notas MIDI de la melodía y, por posición, las del bajo. `tono`: cuántos semitonos
    hay de do a su tonalidad, para el acorde del final. */
export type Melodia = { notas: number[]; bajo: Record<number, number>; tono: number };

/** Toca una nota por llamada y vuelve a empezar al terminar. */
export function tocador({ notas, bajo }: Melodia) {
  let at = 0;
  return {
    next(k = 1) {
      audio.bell(notas[at], k);
      if (bajo[at]) audio.bass(bajo[at], k);
      at = (at + 1) % notas.length;
    },
    rewind() { at = 0; },
  };
}

export function prepararSonido() {
  // En captura: el permiso llega antes que el sonido de ese mismo toque.
  for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, audio.unlock, { passive: true, capture: true });
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') audio.unlock(); }, { capture: true });
  $('#sound').addEventListener('click', () => {
    audio.on = !audio.on;
    $('#sound').setAttribute('aria-pressed', String(audio.on));
  });
}
