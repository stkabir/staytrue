// Herramientas de la escena: azar, cuerdas, texto pintado en canvas y halos.
import * as THREE from 'three';

export const { clamp, degToRad } = THREE.MathUtils;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
export const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), FRONT = new THREE.Vector3(0, 0, 1);
export const STEP = 1 / 120, G = 9 * STEP * STEP; // paso de la simulación y gravedad por paso

/** Cuerda verlet a paso fijo, en coordenadas de mundo. */
export class Rope {
  x: Float32Array; o: Float32Array; len: number[]; im: number[];
  pins = new Map<number, THREE.Vector3>();
  constructor(public n: number, seg: number) {
    this.x = new Float32Array(n * 3);
    this.o = new Float32Array(n * 3);
    this.len = Array(n - 1).fill(seg);
    this.im = Array(n).fill(1); // masa inversa
  }
  place(i: number, x: number, y: number, z: number) {
    this.x.set([x, y, z], i * 3);
    this.o.set([x, y, z], i * 3);
  }
  push(i: number, x: number, y: number, z = 0) {
    this.o[i * 3] -= x; this.o[i * 3 + 1] -= y; this.o[i * 3 + 2] -= z;
  }
  get(i: number, v: THREE.Vector3) { return v.fromArray(this.x, i * 3); }
  step(g: number, drag: number, iterations: number, down = DOWN) {
    const { x, o, n, len, im, pins } = this, pull = [down.x * g, down.y * g, down.z * g];
    for (let k = 0; k < n * 3; k++) {
      const v = (x[k] - o[k]) * drag;
      o[k] = x[k];
      x[k] += v + pull[k % 3];
    }
    for (let it = 0; it < iterations; it++) {
      pins.forEach((p, i) => p.toArray(x, i * 3));
      for (let i = 0; i < n - 1; i++) {
        const a = i * 3, b = a + 3;
        const wa = pins.has(i) ? 0 : im[i], wb = pins.has(i + 1) ? 0 : im[i + 1];
        if (wa + wb === 0) continue;
        const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const k = (d - len[i]) / d / (wa + wb);
        x[a] += dx * k * wa; x[a + 1] += dy * k * wa; x[a + 2] += dz * k * wa;
        x[b] -= dx * k * wb; x[b + 1] -= dy * k * wb; x[b + 2] -= dz * k * wb;
      }
    }
  }
}

export const paper = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f1de';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(90,70,40,${rand(0.01, 0.05)})`;
    g.fillRect(Math.random() * w, Math.random() * h, rand(1, 9), 1);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  return { c, g };
};
export const texture = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** Reparte el texto en renglones y baja el tamaño hasta que quepa. */
export function fitText(g: CanvasRenderingContext2D, text: string, font: string, max: number, w: number, h: number, leading: number) {
  for (let size = max; ; size -= 2) {
    g.font = `400 ${size}px ${font}`;
    const lines: string[] = [];
    for (const word of text.split(' ')) {
      const last = lines.length - 1;
      if (last >= 0 && g.measureText(`${lines[last]} ${word}`).width <= w) lines[last] += ` ${word}`;
      else lines.push(word);
    }
    if (size <= 16 || (lines.length * size * leading <= h && lines.every(l => g.measureText(l).width <= w)))
      return { size, lines, step: size * leading };
  }
}
export const SCRIPT = 'Yellowtail, cursive', SERIF = '"DM Serif Display", Georgia, serif';

const softDot = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.12, 'rgba(255,255,255,.62)');
  r.addColorStop(0.3, 'rgba(255,255,255,.2)');
  r.addColorStop(0.6, 'rgba(255,255,255,.045)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
/** Halo suave: focos, destellos y velas. */
export const halo = (color: string, size: number) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softDot, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  s.scale.setScalar(size);
  return s;
};
