// El cuadro: una pintura al óleo colgada de un clavo en la pared del fondo. Con el
// dedo se mece, como cualquier cuadro mal nivelado.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { arc, type Pt } from './diseno';
import { BACK, type Caja } from './empaque';
import type { LuzInterior } from './luces';
import { clamp, texture } from './taller';

export async function colgarCuadro({ box, within, FORM }: Caja, { litMaterial }: LuzInterior, src: string) {
  const [NAIL_Y, ART] = FORM.art;
  const PIC_W = 1.02, PIC_Z = BACK + 0.06;
  const picture = new THREE.Group(), sway = { a: 0.05, v: 0 };
  picture.position.set(0, NAIL_Y, PIC_Z * (1 - ART)); // al encoger, sigue pegado a la pared
  picture.scale.setScalar(ART);
  box.add(picture);
  within.push(picture);
  const gold = litMaterial({ tint: '#c8963f' }), goldDark = litMaterial({ tint: '#7d5522' }), twine = litMaterial({ tint: '#d9c79c' });
  {
    const nail = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), gold);
    nail.position.set(0, NAIL_Y, PIC_Z + 0.02);
    box.add(nail);
    within.push(nail);
  }
  function hang(map: THREE.Texture, aspect: number) {
    picture.clear();
    const w = PIC_W, h = w / aspect, y = -0.24 - h / 2;
    const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w, h), litMaterial({ map, exact: true }));
    canvas.position.set(0, y, PIC_Z + 0.004);
    picture.add(canvas);
    // Marco de una pieza: el perfil de la moldura recorre las cuatro esquinas, a inglete
    const molding = (profile: Pt[], m: THREE.Material) => {
      const pos: number[] = [], nor: number[] = [];
      const at = (u: number, side: number, end: number) => [[-1, 1], [1, 1], [1, -1], [-1, -1]][(side + end) % 4].map((f, i) => f * ((i ? h : w) / 2 + u));
      for (let side = 0; side < 4; side++) {
        const [ox, oy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][side];
        for (let i = 1; i < profile.length; i++) {
          const [[u0, z0], [u1, z1]] = [profile[i - 1], profile[i]], l = Math.hypot(u1 - u0, z1 - z0);
          const n = [(-ox * (z1 - z0)) / l, (-oy * (z1 - z0)) / l, (u1 - u0) / l];
          const [a, b, c, d] = [[u0, z0, 0], [u0, z0, 1], [u1, z1, 1], [u1, z1, 0]].map(([u, z, e]) => [...at(u, side, e), z]);
          for (const p of [a, b, c, a, c, d]) { pos.push(...p); nor.push(...n); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      const o = new THREE.Mesh(toCreasedNormals(g, 0.7), m);
      o.position.set(0, y, PIC_Z);
      picture.add(o);
    };
    // De adentro hacia afuera: filete oscuro, media caña dorada y filo exterior
    const half = (u0: number, u1: number, z0: number, up: number) => arc(10, t => [u0 + ((u1 - u0) * (1 - Math.cos(t * Math.PI))) / 2, z0 + up * Math.sin(t * Math.PI)]);
    molding([[-0.004, 0], [-0.002, 0.026], [0.014, 0.032]], goldDark);
    molding([[0.014, 0.03], ...half(0.014, 0.022, 0.034, 0.005), ...half(0.022, 0.076, 0.034, 0.032)], gold);
    molding([[0.076, 0.034], ...half(0.077, 0.09, 0.03, 0.01), [0.09, -0.05]], goldDark);
    // El cordel, del clavo a las esquinas
    for (const s of [-1, 1]) {
      const from = new THREE.Vector3(0, 0, PIC_Z + 0.012), to = new THREE.Vector3(s * w * 0.36, y + h / 2 + 0.07, PIC_Z + 0.012), d = to.clone().sub(from);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, d.length(), 5), twine);
      cord.position.copy(from).addScaledVector(d, 0.5);
      cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      picture.add(cord);
    }
  }

  // El logo de Stay True, grabado en el copete del marco: oro sobre oro
  async function crest() {
    const mark = new Image();
    mark.src = '/fiestas/firma.svg';
    if (!(await mark.decode().then(() => true, () => false))) return;
    const w = 800, h = 200, lw = 610, lh = 141, c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    for (const [ink, d] of [['#5a3710', 0], ['#ffe3a0', 3]] as const) { // el filo claro queda debajo
      g.globalCompositeOperation = 'destination-over';
      const o = document.createElement('canvas');
      o.width = w;
      o.height = h;
      const q = o.getContext('2d')!;
      q.drawImage(mark, (w - lw) / 2 + d * 0.7, (h - lh) / 2 + d, lw, lh);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = ink;
      q.fillRect(0, 0, w, h);
      g.drawImage(o, 0, 0);
    }
    g.fillStyle = '#c8963f';
    g.fillRect(0, 0, w, h);
    const cw = 0.34, ch = 0.085, y = -0.195;
    const body = new THREE.Mesh(new RoundedBoxGeometry(cw + 0.02, ch + 0.02, 0.03, 3, 0.012), goldDark);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), litMaterial({ map: texture(c), exact: true }));
    body.position.set(0, y, PIC_Z + 0.062);
    face.position.set(0, y, PIC_Z + 0.0775);
    picture.add(body, face);
  }

  const map = await new THREE.TextureLoader().loadAsync(src).catch(() => null);
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    hang(map, map.image.width / map.image.height);
    await crest();
  }

  return {
    sway,
    /** El dedo pasó por (x, y) del mundo a velocidad vx. */
    rozar(x: number, y: number, vx: number) {
      if (Math.abs(x) < 0.6 * ART && y < NAIL_Y - 0.2 * ART && y > NAIL_Y - 1.1 * ART) sway.v = clamp(sway.v + vx * 22, -1.1, 1.1);
    },
    update(dt: number) {
      sway.v += (-sway.a * 26 - sway.v * 1.5) * dt;
      sway.a += sway.v * dt;
      picture.rotation.z = sway.a;
    },
  };
}
