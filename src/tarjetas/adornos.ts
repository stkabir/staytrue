// Lo que cada empaque lleva encima de la caja: una función por forma.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COLORS, SHAPES, drip, type Box, type Form, type Pt } from './diseno';
import { BACK, T, board, shape, solid } from './empaque';
import { halo } from './taller';

export type Adorno = {
  izq: THREE.Group; der: THREE.Group; // van en las puertas, y se abren con ellas
  cuerpo: THREE.Group;
  mover(now: number): void;
};

export const ADORNOS: Record<Form, (b: Box) => Adorno> = {
  // Betún escurrido, chispitas de dulce y velas encendidas
  pastel(b) {
    const { pisos, velas } = SHAPES.pastel, OUT = 0.024; // cuánto sobresale el betún
    const izq = new THREE.Group(), der = new THREE.Group(), cuerpo = new THREE.Group();
    const base = new THREE.Color(COLORS[b.key].base);
    const icing = new THREE.MeshPhysicalMaterial({ color: base, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const candy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 });
    const tones = [COLORS[b.left].vivid, COLORS[b.right].vivid, '#ffb63d', '#3f83ff', '#f0384c'].map(c => new THREE.Color(c));

    for (const [f, door] of [[-1, izq], [1, der]] as const) {
      const dots: THREE.BufferGeometry[] = [];
      pisos.forEach((p, i) => {
        // Al frente, una banda completa; en el cuerpo, solo la orilla que se ve
        door.add(solid(board(shape([[0, p.top + OUT], [p.w + OUT, p.top + OUT], ...drip(p, OUT)], f), T + 0.028, 0.012, 0).translate(0, 0, -T + 0.004), icing));
        const from = i ? pisos[i - 1].w : 0, low = p.top - 0.055 - p.hondo * 0.5;
        const rim: Pt[] = [[from, p.top + OUT], [p.w + OUT, p.top + OUT], [p.w + OUT, low], [p.w - 0.012, low], [p.w - 0.012, p.top - 0.012], [from, p.top - 0.012]];
        cuerpo.add(solid(board(shape(rim, f), -T - BACK + 0.05, 0.01, 0).translate(0, 0, BACK - 0.052), icing));

        const n = Math.round(p.w * 13);
        for (let k = 0; k < n; k++) {
          const g = new THREE.CapsuleGeometry(0.0085, 0.026, 2, 6).rotateZ(k * 2.4 + i);
          g.translate(f * (0.05 + ((k + 0.5) / n) * (p.w - 0.08)), p.top - 0.012 - 0.036 * ((k * 0.618) % 1), 0.032);
          const c = tones[(k + i) % tones.length], count = g.attributes.position.count;
          g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
          dots.push(g);
        }
      });
      door.add(new THREE.Mesh(mergeGeometries(dots), candy));
    }

    const wax = [COLORS[b.left], COLORS[b.right]].map(c => new THREE.MeshStandardMaterial({ map: stripes(c.vivid), roughness: 0.5 }));
    const stick = new THREE.CylinderGeometry(0.026, 0.026, 0.27, 14).translate(0, 0.135, 0);
    const drop = new THREE.LatheGeometry([[0.0001, -0.035], [0.017, -0.02], [0.022, 0.002], [0.016, 0.03], [0.006, 0.058], [0.0001, 0.075]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
    const fire = new THREE.MeshBasicMaterial({ color: '#ffd987', toneMapped: false });
    const flames = velas.map((x, i) => {
      const candle = solid(stick, wax[i % 2]), flame = new THREE.Mesh(drop, fire), glow = halo('#ffb04a', 0.42);
      candle.position.set(x, 1 + OUT - 0.01, (BACK - T) / 2 + (i % 2 ? -0.09 : 0.07));
      flame.position.set(x, candle.position.y + 0.32, candle.position.z);
      glow.position.copy(flame.position).setZ(flame.position.z + 0.04);
      cuerpo.add(candle, flame, glow);
      return { flame, glow };
    });

    return {
      izq, der, cuerpo,
      mover(now) {
        flames.forEach(({ flame, glow }, i) => {
          const k = 1 + 0.12 * Math.sin(now * 11 + i * 2.1) + 0.07 * Math.sin(now * 23 + i * 5);
          flame.scale.set(1, k, 1);
          flame.rotation.z = 0.09 * Math.sin(now * 3.1 + i * 1.7);
          glow.material.opacity = 0.42 * k;
        });
      },
    };
  },
};

// Vela de cumpleaños: franjas en espiral sobre cera blanca
function stripes(color: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fbf6e6';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = color;
  g.lineWidth = 20;
  for (const x of [-64, 0, 64]) { g.beginPath(); g.moveTo(x - 16, 80); g.lineTo(x + 80, -16); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 2);
  return t;
}
