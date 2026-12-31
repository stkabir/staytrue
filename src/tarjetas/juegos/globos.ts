// Reventar globos. Salen de la caja, suben y dan la vuelta hasta que los revientan;
// cada uno suelta confeti y una nota. El último, dorado, trae la luz de la figura.
// En la escena final salen unos cuantos y se quedan flotando, para otra ronda.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buzz } from '../dom';
import type { Juego, Piezas } from '../escena';
import { STRING_Z } from '../luces';
import { audio } from '../sonido';
import { clamp, rand } from '../taller';

const RONDA = 12, OTRA = 5;       // cuántos salen la primera vez y en la escena final
const R = 0.24;
const TECHO = 2.85, SUELO = -1.75; // al pasar de arriba, vuelven a entrar por abajo
const DORADO = '#ffc23d';

type Globo = {
  group: THREE.Group; color: string;
  live: boolean; delay: number; size: number; // tamaño: crece al salir de la caja
  v: THREE.Vector3; lane: number; rest: number; speed: number; phase: number;
  sx: number; sy: number; r: number; // en la pantalla
};

export function crear({ e, HW, chispas, papelitos, melodia, estrella, cielo, ganar }: Piezas): Juego {
  const v = new THREE.Vector3(), at = new THREE.Vector3();
  let mode: 'suben' | 'flotan' | 'se van' = 'suben', scale = 1, wait: gsap.core.Tween | null = null;

  // Una gota invertida con su nudo, y un cordel que cuelga
  const skin = mergeGeometries([
    new THREE.LatheGeometry(Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24 - 0.5) * Math.PI, low = a < 0;
      return new THREE.Vector2(Math.max(0.0001, R * Math.cos(a) ** (low ? 1.18 : 1)), R * (low ? 1.34 : 1.1) * Math.sin(a));
    }), 28),
    new THREE.ConeGeometry(0.026, 0.038, 10).translate(0, -R * 1.34 - 0.012, 0),
  ]);
  const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0], [0.022, -0.16], [-0.02, -0.34], [0.012, -0.55]].map(([x, y]) => new THREE.Vector3(x, y - R * 1.34, 0))), 16, 0.0035, 4);
  const thread = new THREE.MeshBasicMaterial({ color: '#d8ceb4' });
  const rubber = new Map<string, THREE.Material>();
  const paint = (color: string) => {
    if (!rubber.has(color)) rubber.set(color, new THREE.MeshPhysicalMaterial(color === DORADO
      ? { color, metalness: 0.85, roughness: 0.24, emissive: '#c97a14', emissiveIntensity: 0.45, envMapIntensity: 1.8 }
      : { color, roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.12, emissive: color, emissiveIntensity: 0.16 })); // la luz atraviesa el hule
    return rubber.get(color)!;
  };
  const inflate = (color: string): Globo => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(skin, paint(color)), new THREE.Mesh(cord, thread));
    group.visible = false;
    e.scene.add(group);
    return { group, color, live: false, delay: 0, size: 0, v: new THREE.Vector3(), lane: 0, rest: 0, speed: 0, phase: rand(0, 6), sx: -999, sy: -999, r: 0 };
  };
  const tones = [e.LEFT.vivid, e.RIGHT.vivid, '#ffb63d', '#f4f1de'];
  const globos = Array.from({ length: RONDA }, (_, i) => inflate(tones[i % tones.length])), dorado = inflate(DORADO);
  const todos = [...globos, dorado];

  function launch(g: Globo, delay: number, lane: number, rest: number) {
    Object.assign(g, { live: true, delay, size: 0, lane, rest, speed: rand(0.72, 1.02) });
    g.group.position.set(clamp(lane, -0.4, 0.4) * 0.8, rand(-0.35, 0.1), STRING_Z + 0.2);
    g.v.set(0, 0.1, 1);
  }
  // Solo cuentan los que ya se inflaron y están a la vista
  const ready = (g: Globo) => g.live && g.delay <= 0 && g.size > 0.55 && g.sy > -g.r && g.sy < e.H + g.r;

  function pop(g: Globo) {
    g.live = g.group.visible = false;
    e.lastTouch = e.now;
    at.copy(g.group.position);
    const gold = g === dorado;
    for (let i = 0; i < (gold ? 90 : 17); i++) papelitos.add(v.randomDirection().multiplyScalar(R * scale * 0.8).add(at), v.clone().sub(at).multiplyScalar(rand(4, gold ? 16 : 11)));
    for (let i = 0; i < 12; i++) { v.randomDirection(); chispas.add(at, v.x * 1.6, v.y * 1.6, v.z, g.color, rand(0.018, 0.034), rand(1.4, 2.4), 1.2); }
    audio.pop();
    melodia.next(0.75);
    buzz(gold ? [30, 30, 50] : 12);
    if (gold) {
      chispas.burst(at, 0.7);
      ganar(at);
      return;
    }
    const left = globos.filter(o => o.live).length;
    if (mode === 'suben' && left === RONDA - 3) e.say('');
    if (left) return;
    if (mode === 'suben') wait = gsap.delayedCall(0.5, () => { launch(dorado, 0, 0, cielo); e.say('Falta el dorado'); });
    else {
      chispas.burst(at, 0.6);
      wait = gsap.delayedCall(2.4, () => juego.empezar(true));
    }
  }

  const juego: Juego = {
    pista: 'Revienta los globos',
    empezar(otra) {
      wait?.kill();
      mode = otra ? 'flotan' : 'suben';
      scale = otra ? 0.62 : 1;
      const n = otra ? OTRA : RONDA;
      // Carriles repartidos y en desorden, para que no salgan formados
      const lanes = Array.from({ length: n }, (_, i) => (i + 0.5) / n * 2 - 1).sort(() => Math.random() - 0.5);
      lanes.forEach((x, i) => launch(globos[i], 0.3 + i * (otra ? 0.22 : 0.38), x * HW * (otra ? 1 : 1.12), 1.36 + 0.13 * Math.cos(x * 9)));
    },
    tocar(x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
      let any = false;
      for (const g of todos) {
        if (!ready(g)) continue;
        const t = clamp(((g.sx - x0) * dx + (g.sy - y0) * dy) / l2, 0, 1);
        if (Math.hypot(x0 + dx * t - g.sx, y0 + dy * t - g.sy) < g.r) { pop(g); any = true; }
      }
      return any;
    },
    actualizar(dt) {
      for (const g of todos) {
        if (!g.live) continue;
        g.delay -= dt;
        if (g.delay > 0) continue;
        const { position: p, rotation } = g.group, sway = Math.sin(e.now * 1.3 + g.phase), size = scale * (g === dorado ? 1.35 : 1);
        g.group.visible = true;
        g.size += (1 - g.size) * (1 - Math.exp(-dt * 3.2));
        g.group.scale.setScalar(size * g.size);
        const free = mode === 'suben' && g !== dorado;
        const up = mode === 'se van' ? 3.4 : free ? g.speed : clamp((g.rest + sway * 0.04 - p.y) * 2.4, -1, 1.5);
        g.v.x += ((g.lane - p.x) * 0.9 + sway * 0.16 - g.v.x) * 2.2 * dt;
        g.v.y += (up - g.v.y) * 2.6 * dt;
        const front = (free ? 1.1 : 0.34) + 0.14 * Math.sin(g.phase); // al subir van por delante de las puertas abiertas
        g.v.z += ((front - p.z) * 2 - g.v.z) * 3.4 * dt;
        p.addScaledVector(g.v, dt);
        rotation.set(-g.v.y * 0.06, e.now * 0.3 + g.phase, clamp(-g.v.x * 0.5, -0.4, 0.4));
        if (p.y > TECHO) {
          if (mode === 'se van') { g.live = g.group.visible = false; continue; }
          p.y = SUELO;
        }
        [g.sx, g.sy] = e.toScreen(p);
        g.r = Math.max(e.COARSE ? 34 : 26, e.unit(p.z) * R * 1.2 * size);
      }
      // El dorado trae la luz por dentro
      if (dorado.live) { estrella.p.copy(dorado.group.position); estrella.k = 0.5 * dorado.size; }
    },
    solo() {
      const g = todos.filter(ready).sort((a, b) => Math.abs(a.sy - e.H * 0.4) - Math.abs(b.sy - e.H * 0.4))[0];
      if (g) pop(g);
    },
    quitar() { wait?.kill(); mode = 'se van'; },
  };
  return juego;
}
