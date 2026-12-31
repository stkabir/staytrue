// La serie de focos: el cable, los 16 focos, cómo se encienden y cómo iluminan
// lo de adentro.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { buzz } from './dom';
import { BACK, type Caja } from './empaque';
import type { Escena } from './escena';
import type { Chispas } from './particulas';
import { DOWN, FRONT, G, Rope, UP, clamp, halo, pick, rand } from './taller';

export const STRING_Z = BACK + 0.27;
// Un solo cable: punta izquierda, dos guirnaldas que cuelgan de la llave
// y punta derecha. 51 nodos, 16 focos.
const NODES = 51;

export type LuzInterior = ReturnType<typeof crearLuzInterior>;
export function crearLuzInterior({ LEFT, RIGHT }: Escena) {
  const WARM = '#ffc27a', GREEN = RIGHT.bulb, LILAC = LEFT.bulb;
  const BULBS = [
    [0, LILAC], [3, WARM], [6, GREEN], [9, WARM], [12, LILAC], [16, WARM], [19, GREEN], [22, WARM],
    [28, WARM], [31, LILAC], [34, WARM], [38, GREEN], [41, WARM], [44, LILAC], [47, WARM], [50, GREEN],
  ] as [number, string][];
  const N = BULBS.length;

  // Lo de adentro se ilumina solo con los focos, en un shader propio: 16 luces
  // reales con materiales físicos no corren en un celular de gama media.
  const lit = {
    uF: { value: BULBS.map(() => new THREE.Vector4()) },   // posición + intensidad
    uC: { value: BULBS.map(([, c]) => new THREE.Color(c).lerp(new THREE.Color('#fff3e2'), 0.42)) },
    uFull: { value: 0 },
    uAmb: { value: 0.045 },
  };
  const litMaterial = (o: { map?: THREE.Texture; tint?: string; exact?: boolean; colors?: boolean }) => new THREE.ShaderMaterial({
    uniforms: { ...lit, uMap: { value: o.map ?? null }, uTint: { value: new THREE.Color(o.tint ?? '#ffffff') } },
    defines: { COUNT: N, ...(o.map && { HAS_MAP: 1 }), ...(o.exact && { EXACT: 1 }), ...(o.colors && { HAS_COLORS: 1 }) },
    toneMapped: !o.exact,
    vertexShader: `
      varying vec3 vP, vN, vC; varying vec2 vUv;
      #ifdef HAS_COLORS
        attribute vec3 aTint;
      #endif
      void main(){
        vUv = uv; vC = vec3(1.);
        #ifdef HAS_COLORS
          vC = aTint;
        #endif
        vec4 w = modelMatrix * vec4(position, 1.);
        vP = w.xyz; vN = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      varying vec3 vP, vN, vC; varying vec2 vUv;
      uniform vec4 uF[COUNT]; uniform vec3 uC[COUNT];
      uniform float uFull, uAmb; uniform vec3 uTint; uniform sampler2D uMap;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vP), base = uTint * vC;
        #ifdef HAS_MAP
          base *= texture2D(uMap, vUv).rgb;
        #endif
        vec3 dif = vec3(uAmb), spec = vec3(0.);
        for (int i = 0; i < COUNT; i++) {
          if (uF[i].w < .002) continue; // apagado
          vec3 l = uF[i].xyz - vP;
          float r2 = dot(l, l);
          l *= inversesqrt(r2);
          vec3 a = uC[i] * uF[i].w / (1. + r2 * 9.);
          dif += a * (.35 + .65 * max(dot(n, l), 0.));
          spec += a * pow(max(dot(n, normalize(l + v)), 0.), 70.);
        }
        #ifdef EXACT
          // El cuadro: los focos lo descubren y al final queda con sus colores reales.
          vec3 c = mix(base * min(dif, vec3(1.12)), base, uFull) + spec * .05;
        #else
          vec3 c = base * dif * (1. + uFull * .25) + spec * .1;
        #endif
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  return { BULBS, lit, litMaterial };
}

export function crearLuces(e: Escena, { box, FORM }: Caja, { BULBS, lit }: LuzInterior, chispas: Chispas, melodia: { next(k?: number): void }, alTerminar: () => void) {
  const { scene, look } = e, N = BULBS.length;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), floorward = new THREE.Vector3();

  // El cable y sus tres clavos
  const NODES = 51, MID = (NODES - 1) / 2, TAIL_N = MID - 11; // TAIL_N: nodos que cuelgan de cada clavo
  const string = new Rope(NODES, 0.1);
  const [NX, NY] = FORM.nail, SWAG = Math.hypot(NX, NY - FORM.hook) * FORM.slack;
  string.len = string.len.map((_, i) => (i < TAIL_N || i >= NODES - 1 - TAIL_N ? FORM.tail / TAIL_N : SWAG / 11));
  const NAILS: [number, THREE.Vector3][] = [
    [TAIL_N, new THREE.Vector3(-NX, NY, STRING_Z)],
    [MID, new THREE.Vector3(0, FORM.hook, STRING_Z)],
    [NODES - 1 - TAIL_N, new THREE.Vector3(NX, NY, STRING_Z)],
  ];
  for (let i = 0; i < NODES; i++) {
    const side = i <= MID ? -1 : 1, k = (i <= MID ? i : NODES - 1 - i) - TAIL_N, t = k / 11;
    if (k <= 0) string.place(i, side * NX, NY + (k * FORM.tail) / TAIL_N, STRING_Z);
    else string.place(i, side * NX * (1 - t), NY + (FORM.hook - NY) * t - Math.sin(t * Math.PI) * 0.36 * NX, STRING_Z);
  }

  const wire = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.0075, 0.0075, 1, 5, 1, true),
    new THREE.MeshStandardMaterial({ color: '#1d3a2d', roughness: 0.6 }),
    NODES - 1,
  );
  wire.frustumCulled = false;
  scene.add(wire);

  const glassGeo = new THREE.LatheGeometry(
    [[0.0001, -0.142], [0.012, -0.132], [0.026, -0.108], [0.037, -0.08], [0.04, -0.058], [0.034, -0.036], [0.022, -0.02], [0.018, -0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  const capGeo = new THREE.CylinderGeometry(0.021, 0.024, 0.042, 12).translate(0, -0.004, 0);
  const capMat = new THREE.MeshStandardMaterial({ color: '#23483a', roughness: 0.5 });
  const bulbs = BULBS.map(([node, color]) => {
    const group = new THREE.Group();
    const glass = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(0.34), roughness: 0.12, clearcoat: 1, emissive: color, emissiveIntensity: 0 });
    group.add(new THREE.Mesh(glassGeo, glass), new THREE.Mesh(capGeo, capMat));
    scene.add(group);
    const tip = string.get(node, new THREE.Vector3()).add(new THREE.Vector3(0, -0.12, 0));
    const hot = `#${new THREE.Color(color).lerp(new THREE.Color('#fff6e6'), 0.55).getHexString()}`;
    const glow = halo(color, 0.72), core = halo(hot, 0.15);
    scene.add(glow, core);
    return { node, color, group, glass, halo: glow, core, tip, tipOld: tip.clone(), on: 0, asked: false, rang: 0, sx: -999, sy: -999, world: new THREE.Vector3() };
  });
  const doorGlow = [-0.5, 0.5].map(x => {
    const p = new THREE.PointLight('#ffd7a6', 0, 3.4, 1.6);
    p.position.set(x, 0.12, STRING_Z + 0.5);
    box.add(p);
    return p;
  });

  let litCount = 0, lastLit = 0;
  const queue: number[] = [];
  const ask = (i: number) => { if (!bulbs[i].asked) { bulbs[i].asked = true; queue.push(i); } };

  // Toca todos los focos que quedaron en el camino del dedo
  function strum(x0: number, y0: number, x1: number, y1: number) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1;
    const reach = clamp(e.unit(STRING_Z) * 0.17, 22, 42);
    let any = false;
    bulbs.forEach((b, i) => {
      const t = clamp(((b.sx - x0) * dx + (b.sy - y0) * dy) / l2, 0, 1);
      const near = Math.hypot(x0 + dx * t - b.sx, y0 + dy * t - b.sy) < reach;
      if (near && !b.asked) { if (e.state === 'lights') { ask(i); any = true; } }
      else if (near && b.on > 0.5 && e.now - b.rang > 0.45) {
        b.rang = e.now;
        any = true;
        // Con todo prendido, la serie es un instrumento: la canción sigue.
        if (e.state !== 'lights') { melodia.next(0.7); flare(b); }
      }
    });
    if (any) e.lastTouch = e.now;
    return any;
  }

  /** El dedo empuja el cable. Devuelve por dónde pasó y qué tan rápido, para el cuadro. */
  function brush(x0: number, y0: number, x1: number, y1: number) {
    e.worldAt(x1, y1, STRING_Z, v2);
    const k = 1 / e.unit(STRING_Z), vx = clamp((x1 - x0) * k, -0.12, 0.12) * 0.05, vy = clamp((y0 - y1) * k, -0.12, 0.12) * 0.05;
    for (let i = 0; i < string.n; i++) {
      const d = string.get(i, v1).setZ(v2.z).distanceTo(v2);
      if (d < 0.2) string.push(i, vx * (1 - d / 0.2), vy * (1 - d / 0.2), (1 - d / 0.2) * 0.0012);
    }
    return [v2.x, v2.y, vx] as const;
  }
  type Bulb = (typeof bulbs)[number];
  function scatter(b: Bulb) {
    for (let i = 0; i < 9; i++) chispas.add(b.tip, rand(-0.6, 0.6), rand(-0.4, 0.8), rand(0, 0.6), pick([b.color, '#fff3d6']), rand(0.012, 0.028), rand(1.1, 2), 1.2);
  }
  function flare(b: Bulb) {
    gsap.fromTo(b, { on: 1.7 }, { on: 1, duration: 0.7, ease: 'power2.out', overwrite: true });
    scatter(b);
  }
  function light(i: number) {
    const b = bulbs[i];
    b.rang = lastLit = e.now;
    litCount++;
    gsap.timeline()
      .to(b, { on: 1.9, duration: 0.09, ease: 'power2.out' })
      .to(b, { on: 1, duration: 0.75, ease: 'power2.out' });
    scatter(b);
    string.push(b.node, rand(-0.004, 0.004), 0.003);
    gsap.to(look, { warm: 0.55 * (litCount / N), duration: 0.8, overwrite: 'auto' });
    melodia.next();
    buzz(9);
    if (litCount === N) gsap.delayedCall(0.75, alTerminar);
    else if (litCount === 4) e.say('');
  }
  // Empujón a toda la serie: el aire de las puertas, un golpe
  function swing(k: number) {
    for (let i = 0; i < string.n; i++) string.push(i, rand(-k, k), rand(-k, k) * 0.4, rand(0, k));
  }

  return {
    strum, brush, swing,
    /** Enciende el siguiente que falte. */
    next() { const i = bulbs.findIndex(b => !b.asked); if (i >= 0) ask(i); },
    start() { ask(7); }, // la primera prende sola, para enseñar cómo va
    flash() { bulbs.forEach((b, i) => gsap.fromTo(b, { on: 1.8 }, { on: 1, duration: 1, delay: i * 0.03, overwrite: true })); },
    off() { bulbs.forEach((b, i) => gsap.to(b, { on: 0, duration: 0.25, delay: (i % 7) * 0.05, overwrite: true })); },
    reset() { bulbs.forEach(b => { b.asked = false; b.on = 0; }); queue.length = litCount = 0; },
    simulate() {
      for (const [i, p] of NAILS) string.pins.set(i, box.localToWorld((string.pins.get(i) ?? new THREE.Vector3()).copy(p)));
      floorward.copy(DOWN).applyQuaternion(box.quaternion); // al girar la caja, los focos no cruzan las paredes
      string.step(G, 0.992, 7, floorward);
      for (const b of bulbs) {
        // Cada foco es un péndulo que cuelga de su nodo
        string.get(b.node, v1);
        v2.copy(b.tip).sub(b.tipOld).multiplyScalar(0.985);
        b.tipOld.copy(b.tip);
        b.tip.add(v2);
        b.tip.addScaledVector(floorward, G * 1.6);
        v2.copy(b.tip).sub(v1).setLength(0.1);
        b.tip.copy(v1).add(v2);
      }
    },
    update() {
      // Focos y cable
      let glow = 0;
      bulbs.forEach((b, i) => {
        string.get(b.node, v1);
        b.group.visible = look.door > 0.01;
        b.group.position.copy(v1);
        b.group.quaternion.setFromUnitVectors(DOWN, v2.copy(b.tip).sub(v1).normalize());
        b.world.copy(v1).addScaledVector(v2, 0.07);
        // Mientras nadie toca, los apagados parpadean para llamar la atención
        const call = e.state === 'lights' && !b.asked && e.now - e.lastTouch > 2.4 ? 0.1 * Math.max(0, Math.sin(e.now * 3.2 - i * 0.55)) : 0;
        const on = Math.max(b.on, call);
        b.glass.emissiveIntensity = on * 1.25;
        b.glass.clearcoat = Math.max(0.1, 1 - on); // el barniz le comía la luz al contorno
        // Los brillos van delante del vidrio; si lo cruzan, se marca el corte.
        b.halo.position.copy(b.world).addScaledVector(FRONT, 0.046);
        b.core.position.copy(b.world).addScaledVector(FRONT, 0.05);
        b.halo.material.opacity = Math.min(1, on * 0.36);
        b.core.material.opacity = Math.min(1, on * 0.55);
        b.halo.scale.setScalar(0.66 + on * 0.18);
        b.halo.visible = b.core.visible = on > 0.005;
        lit.uF.value[i].set(b.world.x, b.world.y, b.world.z, on * 1.05);
        glow += b.on;
        v3.copy(b.world).project(e.camera);
        b.sx = (v3.x * 0.5 + 0.5) * e.W;
        b.sy = (0.5 - v3.y * 0.5) * e.H;
      });
      doorGlow.forEach(p => { p.intensity = (glow / N) * 1.9; });
      for (let i = 0; i < NODES - 1; i++) {
        string.get(i, v1);
        string.get(i + 1, v2);
        v3.copy(v2).sub(v1);
        const l = v3.length() || 1e-6;
        q1.setFromUnitVectors(UP, v3.divideScalar(l));
        wire.setMatrixAt(i, m1.compose(v1.add(v2).multiplyScalar(0.5), q1, v3.set(1, l * 1.04, 1)));
      }
      wire.visible = look.door > 0.01;
      wire.instanceMatrix.needsUpdate = true;

      // Focos pendientes: uno a uno, para que se oiga la melodía
      if (queue.length && e.now - lastLit > 0.16) light(queue.shift()!);
      // Si dejan de tocar, se van prendiendo solos
      if (e.state === 'lights' && e.now - e.lastTouch > 8 && e.now - lastLit > 0.5) this.next();
    },
  };
}
