// El empaque: materiales, contorno, puertas y cuerpo. Se levanta a partir del contorno
// que describe diseno.ts; lo que lleva encima cada uno está en adornos.ts.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ADORNOS } from './adornos';
import { COLORS, KEY, SHAPES, type Color, type Finish, type Pt, type Shape } from './diseno';
import { data } from './enlace';
import type { Escena } from './escena';
import type { LuzInterior } from './luces';
import { clamp, halo, rand } from './taller';

// ── Medidas ────────────────────────────────────────────────
// 1 unidad = 88 del símbolo de 176; las tablas miden 2 × 2.
export const T = 0.14;                  // grueso de las puertas
const WALL = 0.07;
export const BACK = -T - 0.52;          // cara del fondo
export const OPEN = 2.02;               // ángulo de las puertas abiertas
const NOTCH: Pt[] = [[0, -0.1818], [0.5, -0.3636], [0.5, 0.3636], [0, 0.1818]]; // hueco de la llave

// ── Materiales ─────────────────────────────────────────────
// Veta de madera dibujada en canvas: las tablas van a lo alto y la llave
// a lo ancho, como se corta en carpintería.
function grain(vertical: boolean) {
  const s = 512, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1100; i++) {
    const v = Math.random() < 0.55 ? 0 : 255;
    const across = Math.random() * s, along = rand(-120, s), len = rand(60, 360), bow = rand(-7, 7);
    g.strokeStyle = `rgba(${v},${v},${v},${rand(0.02, 0.1)})`;
    g.lineWidth = rand(0.5, 2.2);
    g.beginPath();
    if (vertical) { g.moveTo(across, along); g.quadraticCurveTo(across + bow, along + len / 2, across, along + len); }
    else          { g.moveTo(along, across); g.quadraticCurveTo(along + len / 2, across + bow, along + len, across); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.5, 0.5);
  t.offset.set(0.5, 0.5);
  t.anisotropy = 8;
  return t;
}
const grainV = grain(true), grainH = grain(false);
// Papel de regalo: estrellas, copos y puntos, en azulejo que se repite sin corte
function giftWrap(c: (typeof COLORS)[Color]) {
  const s = 512, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!, pale = c === COLORS.hueso, ink = pale ? '#b98a2c' : c.lit[1], soft = pale ? '#d3bf8c' : c.vivid;
  g.fillStyle = c.base;
  g.fillRect(0, 0, s, s);
  g.lineCap = 'round';
  const star = (x: number, y: number, r: number) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
    g.fill();
  };
  const flake = (x: number, y: number, r: number) => {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3, [dx, dy] = [Math.cos(a), Math.sin(a)];
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * r, y + dy * r);
      for (const t of [-0.7, 0.7]) { g.moveTo(x + dx * r * 0.58, y + dy * r * 0.58); g.lineTo(x + dx * r * 0.58 + Math.cos(a + t) * r * 0.36, y + dy * r * 0.58 + Math.sin(a + t) * r * 0.36); }
      g.stroke();
    }
  };
  g.fillStyle = g.strokeStyle = ink;
  g.lineWidth = 8;
  star(128, 128, 62); star(384, 384, 62);
  flake(384, 128, 62); flake(128, 384, 62);
  g.fillStyle = soft;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) { g.beginPath(); g.arc(i * 128, j * 128, 13, 0, 7); g.fill(); if (!i) { g.beginPath(); g.arc(s, j * 128, 13, 0, 7); g.fill(); } if (!j) { g.beginPath(); g.arc(i * 128, s, 13, 0, 7); g.fill(); } if (!i && !j) { g.beginPath(); g.arc(s, s, 13, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.5, 1.5);
  t.anisotropy = 8;
  return t;
}
// Diamantina: cada hojuela mira a otro lado y tiene otro brillo
const flakes = () => {
  const s = 256, make = (px: (d: Uint8ClampedArray, i: number, a: number, r: number) => void) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const g = cv.getContext('2d')!, d = g.createImageData(s, s);
    for (let y = 0; y < s; y += 2) for (let x = 0; x < s; x += 2) {
      const a = rand(0, 6.283), r = Math.random();
      for (const o of [0, 1, s, s + 1]) { const i = (y * s + x + o) * 4; px(d.data, i, a, r); d.data[i + 3] = 255; }
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.6, 1.6);
    return t;
  };
  return {
    normalMap: make((d, i, a, r) => { const m = 0.62 * Math.sqrt(r); d[i] = 128 + 127 * m * Math.cos(a); d[i + 1] = 128 + 127 * m * Math.sin(a); d[i + 2] = 128 + 127 * Math.sqrt(1 - m * m); }),
    map: make((d, i, _, r) => { d[i] = d[i + 1] = d[i + 2] = 120 + 135 * r; }),
  };
};
let glitz: ReturnType<typeof flakes> | undefined;
// Terciopelo: el pelo peinado para distintos lados deja manchas claras y oscuras
const nap = () => {
  const s = 512, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#9a9a9a';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 90; i++) {
    const x = rand(0, s), y = rand(0, s), r = rand(35, 110), v = i % 2 ? 255 : 0, a = rand(0.1, 0.26), turn = rand(-0.9, 0.3);
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { // sin corte al repetirse
      g.save();
      g.translate(x + dx, y + dy);
      g.rotate(turn);
      g.scale(1, 0.42);
      const d = g.createRadialGradient(0, 0, 0, 0, 0, r);
      d.addColorStop(0, `rgba(${v},${v},${v},${a})`);
      d.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = d;
      g.fillRect(-r, -r, r * 2, r * 2);
      g.restore();
    }
  }
  for (let i = 0; i < 26000; i++) { const v = Math.random() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},.1)`; g.fillRect(rand(0, s), rand(0, s), 1.5, 3); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.8, 0.8);
  t.anisotropy = 8;
  return t;
};
let plush: THREE.Texture | undefined;
// Un material por color y textura; se guardan porque la vista en vivo los alterna
const pantry = new Map<string, THREE.MeshPhysicalMaterial>();
/** La superficie de una tabla, o de la cuña. */
export function skin(id: Color, finish: Finish, wedge = false) {
  if (wedge && finish === 'papel') finish = 'mate'; // sobre el papel, el moño va liso
  const name = [id, finish, wedge].join(), c = COLORS[id], map = wedge ? grainH : grainV;
  let m = pantry.get(name);
  if (m) return m;
  m = new THREE.MeshPhysicalMaterial({ color: c.base });
  if (finish === 'brillosa') m.setValues({ roughness: 0.86, roughnessMap: map, bumpMap: map, bumpScale: 1.1, clearcoat: wedge ? 0.35 : 0.85, clearcoatRoughness: wedge ? 0.4 : 0.13 }); // la cuña, sin barnizar: no centellea cuando es chica
  if (finish === 'mate') m.setValues({ color: new THREE.Color(c.base).lerp(new THREE.Color('#f4f1de'), 0.07), roughness: 1, bumpMap: map, bumpScale: 0.5, envMapIntensity: 0.55 });
  if (finish === 'papel') m.setValues({ color: '#ffffff', map: giftWrap(c), roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  if (finish === 'terciopelo') m.setValues({ color: new THREE.Color(c.base).multiplyScalar(1.5), map: (plush ??= nap()), roughness: 1, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color(c.lit[0]), envMapIntensity: 0.8 });
  if (finish === 'diamantina') m.setValues({ ...(glitz ??= flakes()), color: new THREE.Color(c.base).lerp(new THREE.Color(c.vivid), 0.5), metalness: 0.6, roughness: 0.3, envMapIntensity: 2.2 });
  pantry.set(name, m);
  return m;
}

/** El listón: del color de la cuña, un poco más claro. */
export const silk = (id: Color) => new THREE.MeshPhysicalMaterial({ color: id === 'hueso' ? '#ecdcb9' : new THREE.Color(COLORS[id].base).lerp(new THREE.Color(COLORS[id].lit[1]), 0.3), roughness: 0.4, sheen: 0.6, sheenRoughness: 0.35, sheenColor: COLORS[id].lit[0], side: THREE.DoubleSide });

// ── Geometría ──────────────────────────────────────────────
// Recorre el contorno hacia adentro; los extremos se quedan en el eje.
function inset(pts: Pt[], by: number): Pt[] {
  const out = pts.map(([x, y], i): Pt => {
    const n = (a: Pt, b: Pt): Pt => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; };
    const a = i ? n(pts[i - 1], pts[i]) : n(pts[0], pts[1]), b = i < pts.length - 1 ? n(pts[i], pts[i + 1]) : a;
    const k = by / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
  });
  const cross = (a: Pt, b: Pt): Pt => [0, a[1] + ((b[1] - a[1]) * a[0]) / (a[0] - b[0] || 1e-6)];
  const i = out.findIndex(p => p[0] > 1e-4), j = out.findLastIndex(p => p[0] > 1e-4);
  const mid = out.slice(i, j + 1), end = (o: Pt | undefined, m: Pt): Pt => (o && o[0] < -1e-4 ? cross(o, m) : [0, o ? o[1] : m[1]]);
  return [end(out[i - 1], mid[0]), ...mid, end(out[j + 1], mid.at(-1)!)];
}
export const shape = (pts: Pt[], flip = 1) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(flip * x, y)));
export const board = (s: THREE.Shape, depth: number, bevel: number, gap: number) => {
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel - gap, bevelSegments: 4,
  }).translate(0, 0, bevel);
  return toCreasedNormals(g, 0.4); // que el canto curvo no se vea facetado
};
export const solid = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  return o;
};
export const doorGeometry = (half: Pt[], f: number) => board(shape([...half, ...NOTCH], f), T, 0.014, 0.002);
export const keyGeometry = () => board(shape(KEY), 0.2, 0.026, 0.004).translate(0, 0, -T);
/** Nudo: un cojín que abraza la cintura de la llave, con pliegues suaves. */
export function knotGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 40, 40), p = g.attributes.position;
  const soft = (s: number) => Math.sign(s) * Math.abs(s) ** 0.72;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) * Math.PI, b = p.getY(i) * Math.PI;
    const ca = Math.max(0, Math.cos(a)), cb = Math.max(0, Math.cos(b));
    const fold = 0.007 * Math.sin(a * 4.2 + Math.sin(b) * 0.9) * cb;
    p.setXYZ(i,
      0.104 * soft(Math.sin(a)) * (0.88 + 0.12 * Math.sin(b) ** 2),
      0.228 * soft(Math.sin(b)),
      -0.01 + (0.15 + fold) * ca ** 0.42 * cb ** 0.36);
  }
  g.computeVertexNormals();
  return g;
}

// ── La caja ────────────────────────────────────────────────
export type Caja = ReturnType<typeof crearEmpaque>;
export function crearEmpaque(e: Escena, { litMaterial }: LuzInterior) {
  const { scene, LEFT, RIGHT, look } = e, { left, right, key: wedge, finish } = data.box;
  const FORM: Shape = SHAPES[data.box.form], HALF = FORM.half, INNER = inset(HALF, WALL).map(([x, y]): Pt => [Math.max(0, x), y]);
  const xs = HALF.map(p => p[0]), ys = HALF.map(p => p[1]), HW = Math.max(...xs), TOP = Math.max(...ys), LOW = Math.min(...ys);
  const AXIS_T = HALF[0][1], AXIS_B = HALF.at(-1)![1]; // la unión de las puertas
  const lacL = skin(left, finish), lacR = skin(right, finish), bone = skin(wedge, finish, true), VEIN = bone.bumpScale;

  const box = new THREE.Group();
  scene.add(box);
  // La laca es lo más caro de pintar, así que va de adelante hacia atrás y lo
  // tapado no cuesta. Con las puertas cerradas, lo que hay adentro ni se dibuja.
  const within: THREE.Object3D[] = [];
  const layer = <T extends THREE.Object3D>(o: T, order: number) => { o.renderOrder = order; return o; };

  const doorL = new THREE.Group(), doorR = new THREE.Group();
  doorL.position.set(-HW, 0, -T);
  doorR.position.set(HW, 0, -T);
  doorL.add(layer(solid(doorGeometry(HALF, -1).translate(HW, 0, 0), lacL), -1));
  doorR.add(layer(solid(doorGeometry(HALF, 1).translate(-HW, 0, 0), lacR), -1));
  box.add(doorL, doorR);

  const key = layer(solid(keyGeometry(), bone), -2);
  box.add(key);

  // El cuerpo: un aro por mitad, el fondo y las bisagras
  const deep = -T - BACK + 0.05;
  for (const [f, m] of [[-1, lacL], [1, lacR]] as const) {
    box.add(layer(solid(board(shape([...HALF, ...[...INNER].reverse()], f), deep, 0.012, 0).translate(0, 0, -T - deep), m), 3));
    box.add(layer(solid(board(shape(HALF, f), 0.05, 0.012, 0).translate(0, 0, BACK - 0.055), m), 4));
    const hinge = solid(new THREE.CylinderGeometry(0.021, 0.021, FORM.hinge[1], 10), m);
    hinge.position.set(f * (HW - 0.018), FORM.hinge[0], -T);
    box.add(hinge);
  }

  // Lo que lleva encima se mueve con la pieza en la que va
  const adorno = ADORNOS[data.box.form](data.box);
  adorno.izq.position.set(HW, 0, T);
  adorno.der.position.set(-HW, 0, T);
  doorL.add(adorno.izq);
  doorR.add(adorno.der);
  box.add(adorno.cuerpo);

  {
    // Fondo y paredes de adentro, siguiendo el contorno
    const e = 0.001, LINE = inset(HALF, WALL + 0.006).map(([x, y]): Pt => [Math.max(0, x), y]), pos: number[] = [], nor: number[] = [], tint: number[] = [];
    for (const [f, hex] of [[-1, LEFT.wall], [1, RIGHT.wall]] as const) {
      const c = new THREE.Color(hex);
      const push = (x: number, y: number, z: number, n: number[]) => { pos.push(f * x, y, z); nor.push(f * n[0], n[1], n[2]); tint.push(c.r, c.g, c.b); };
      const tri = (vs: [number, number, number, number[]][]) => (f > 0 ? vs : [vs[0], vs[2], vs[1]]).forEach(v => push(...v));
      const flat = LINE.map(p => new THREE.Vector2(...p));
      for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(flat, [])) {
        const p = [a, b, d].map(i => flat[i]), up = (p[1].x - p[0].x) * (p[2].y - p[0].y) - (p[1].y - p[0].y) * (p[2].x - p[0].x) > 0;
        tri((up ? p : [p[0], p[2], p[1]]).map(v => [v.x, v.y, BACK + e, [0, 0, 1]]));
      }
      const normal = (i: number) => { const [a, b] = [LINE[i], LINE[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; };
      const blend = (i: number, j: number) => { // suave en las curvas, con filo en las esquinas
        const a = normal(i), b = j >= 0 && j < LINE.length - 1 ? normal(j) : a;
        return a[0] * b[0] + a[1] * b[1] > 0.85 ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0] : a;
      };
      for (let i = 0; i < LINE.length - 1; i++) {
        const [a, b] = [LINE[i], LINE[i + 1]], na = blend(i, i - 1), nb = blend(i, i + 1);
        tri([[a[0], a[1], BACK, na], [b[0], b[1], -T, nb], [a[0], a[1], -T, na]]);
        tri([[a[0], a[1], BACK, na], [b[0], b[1], BACK, nb], [b[0], b[1], -T, nb]]);
      }
    }
    const inside = new THREE.BufferGeometry();
    inside.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    inside.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    inside.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    inside.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3));
    const shell = new THREE.Mesh(inside, litMaterial({ colors: true }));
    shell.material.side = THREE.DoubleSide;
    box.add(layer(shell, 2));
  }

  // Luz que se cuela por la unión de las tablas mientras jalan
  const seam = new THREE.Mesh(
    new THREE.PlaneGeometry(1, (AXIS_T - AXIS_B) * 1.25),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
      uniforms: { uK: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec2 vUv; uniform float uK;
        void main(){
          float x = abs(vUv.x - .5) * 2., y = smoothstep(0., .16, vUv.y) * smoothstep(1., .84, vUv.y);
          float a = (exp(-x * x * 900.) * 1.1 + exp(-x * x * 26.) * .5 * uK) * y * uK;
          gl_FragColor = vec4(vec3(1., .80, .50) + exp(-x * x * 900.) * .3, a);
        }`,
    }),
  );
  seam.position.set(0, (AXIS_T + AXIS_B) / 2, 0.012);
  box.add(seam);
  const inner = new THREE.Mesh(new THREE.ShapeGeometry(shape([...INNER, ...INNER.map(([x, y]): Pt => [-x, y]).reverse()])), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, toneMapped: false }));
  inner.position.z = -T - 0.02;
  box.add(inner);
  const flash = halo('#ffd9a0', 6);
  flash.position.set(0, 0, 0.5);
  scene.add(flash);

  // Altura de la tapa en cada punto, para que caigan sobre cualquier forma
  const roof = (x: number) => {
    const a = Math.abs(x);
    for (let i = 1; i < HALF.length; i++) {
      const [p, q] = [HALF[i - 1], HALF[i]];
      if (q[0] > p[0] && a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]);
    }
    return -9;
  };
  const v = new THREE.Vector3();
  /** Si el punto de la pantalla cae sobre la caja; abierta ocupa más. */
  const covers = (x: number, y: number) => {
    e.worldAt(x, y, 0, v);
    return Math.abs(v.x) < HW + 0.05 + 0.7 * look.door && v.y < TOP + 0.1 && v.y > LOW - 0.1;
  };

  return {
    FORM, HW, TOP, LOW, box, key, within, adorno, roof, covers,
    /** `tension`: qué tanto han jalado el listón, de 0 a 1. */
    update(tension: number) {
      const ajar = Math.max(tension, e.SHOT ? 0.22 : 0) * 0.2;
      doorL.rotation.y = -(ajar + look.door * (OPEN - ajar));
      doorR.rotation.y = -doorL.rotation.y;
      const shutTight = ajar + look.door < 1e-4;
      within.forEach(o => { o.visible = !shutTight; });
      bone.bumpScale = VEIN * key.scale.x ** 2; // la veta se encoge junto con la llave
      adorno.mover(e.now);

      const leak = Math.max(look.leak, tension * 0.9, e.SHOT ? 0.62 : 0);
      seam.material.uniforms.uK.value = leak * (1 - look.door);
      seam.visible = leak > 0.01 && look.door < 0.9;
      inner.material.opacity = clamp(leak * 1.4, 0, 1) * (1 - look.door);
      inner.visible = inner.material.opacity > 0.01;
      flash.material.opacity = look.flash * 0.5;
      flash.visible = look.flash > 0.01;
    },
  };
}
