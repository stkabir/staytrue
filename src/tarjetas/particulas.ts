// Lo que vuela: chispas, papelitos, la estrella que sale del juego y la figura final.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { BACK, type Caja } from './empaque';
import type { Escena } from './escena';
import { FRONT, SERIF, clamp, halo, pick, rand, texture } from './taller';

export type Chispas = ReturnType<typeof crearChispas>;
export type Papelitos = ReturnType<typeof crearPapelitos>;

/** Un solo grupo de puntos para destellos, la figura y los fuegos. El shader las
    alarga según su velocidad, como en una foto de larga exposición. */
export function crearChispas({ scene, COARSE, LEFT, RIGHT }: Escena) {
  const MAX = COARSE ? 2600 : 3400, v = new THREE.Vector3();
  const SPARK = [RIGHT.lit[0], '#fff3d6', LEFT.lit[0], '#ffbe5c', RIGHT.lit[1]];
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), sa = new Float32Array(MAX * 2);
  const life = new Float32Array(MAX), fade = new Float32Array(MAX), grav = new Float32Array(MAX), size = new Float32Array(MAX), seed = new Float32Array(MAX);
  const goal = new Float32Array(MAX * 3), wait = new Float32Array(MAX), held = new Uint8Array(MAX);
  let next = 0;
  const g = new THREE.BufferGeometry();
  const attr = { position: [pos, 3], aVel: [vel, 3], aColor: [col, 3], aSA: [sa, 2] } as const;
  for (const [k, [a, n]] of Object.entries(attr)) g.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
    uniforms: { uRes: { value: new THREE.Vector2() } },
    vertexShader: `
      attribute vec3 aVel, aColor; attribute vec2 aSA; uniform vec2 uRes;
      varying vec4 vC; varying vec2 vD; varying float vK;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        vec4 a = projectionMatrix * mv;
        vec4 b = projectionMatrix * modelViewMatrix * vec4(position - aVel * .05, 1.);
        vec2 d = (a.xy / a.w - b.xy / b.w) * .5 * uRes;
        float px = max(1.5, aSA.x * uRes.y * .5 * projectionMatrix[1][1] / -mv.z), len = length(d);
        vK = 1. + min(len / px, 7.);
        vD = len > .5 ? d / len : vec2(1., 0.);
        vC = vec4(aColor, aSA.y);
        gl_PointSize = aSA.y > .003 ? px * vK : 0.;
        gl_Position = a;
      }`,
    fragmentShader: `
      varying vec4 vC; varying vec2 vD; varying float vK;
      void main(){
        vec2 p = (gl_PointCoord - .5) * vec2(2., -2.);
        float x = dot(p, vD), y = dot(p, vec2(-vD.y, vD.x)) * vK;
        // Quieta es un punto de luz; en movimiento, cabeza brillante y estela que se afina.
        float dotted = exp(-dot(p, p) * 7.) * (1. - smoothstep(.7, 1., length(p)));
        float head = x - (1. - 1. / vK), a = clamp(x * .5 + .5, 0., 1.);
        float comet = exp(-y * y * mix(26., 4.5, a)) * a * a * (1. - smoothstep(.86, 1., a)) * .8
                    + exp(-(head * head * vK * vK + y * y) * 6.);
        float k = mix(dotted, comet, smoothstep(1.15, 1.9, vK));
        if (k < .004) discard;
        gl_FragColor = vec4(mix(vC.rgb, vec3(1.), smoothstep(.55, 1.2, k) * .6) * k * 1.25, vC.a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);
  const tone = new THREE.Color();

  function add(p: THREE.Vector3, vx: number, vy: number, vz: number, color: string, s: number, f: number, gr = 1.4) {
    while (held[next]) next = (next + 1) % MAX; // las que forman la figura no se tocan
    const i = next, k = i * 3;
    next = (next + 1) % MAX;
    tone.set(color);
    pos.set([p.x, p.y, p.z], k);
    vel.set([vx, vy, vz], k);
    col.set([tone.r, tone.g, tone.b], k);
    points.visible = true;
    life[i] = 1; fade[i] = f; grav[i] = gr; size[i] = s; seed[i] = Math.random() * 7; held[i] = 0;
    return i;
  }
  return {
    points,
    add,
    aim(i: number, x: number, y: number, z: number, delay: number) { goal.set([x, y, z], i * 3); wait[i] = delay; held[i] = 1; },
    release(speed: number) {
      for (let i = 0; i < MAX; i++) if (held[i]) {
        held[i] = 0;
        const a = rand(0, 6.283), m = Math.sqrt(Math.random()) * speed;
        vel.set([Math.cos(a) * m, Math.sin(a) * m + 0.4, rand(-0.4, 0.4)], i * 3);
        fade[i] = rand(0.4, 1.1);
      }
    },
    burst(p: THREE.Vector3, k = 1) {
      const [a, b] = [pick(SPARK), pick(SPARK)], ring = Math.random() < 0.25, n = ((ring ? 84 : 150) * k) | 0, speed = rand(2.5, 3.3) * (0.6 + 0.4 * k);
      const tilt = new THREE.Euler(rand(-0.9, 0.9), rand(-0.9, 0.9), 0);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 6.283;
        if (ring) v.set(Math.cos(t), Math.sin(t), 0).applyEuler(tilt);
        else v.randomDirection().multiplyScalar(0.35 + 0.65 * Math.cbrt(Math.random()));
        add(p, v.x * speed, v.y * speed, v.z * speed, i % 3 ? a : b, rand(0.03, 0.058), rand(0.5, 0.9), 0.9);
      }
    },
    update(dt: number, time: number) {
      if (!points.visible) return;
      const slow = Math.exp(-2.1 * dt);
      let alive = false;
      for (let i = 0; i < MAX; i++) {
        const k = i * 3, s = i * 2;
        if (life[i] <= 0) { sa[s + 1] = 0; continue; }
        alive = true;
        if (held[i]) {
          wait[i] -= dt;
          if (wait[i] < 0) for (let c = k; c < k + 3; c++) vel[c] += ((goal[c] - pos[c]) * 42 - vel[c] * 11.5) * dt;
        } else {
          for (let c = k; c < k + 3; c++) vel[c] *= slow;
          vel[k + 1] -= grav[i] * dt;
          life[i] -= fade[i] * dt;
        }
        for (let c = k; c < k + 3; c++) pos[c] += vel[c] * dt;
        sa[s] = size[i] * (0.55 + 0.45 * Math.max(0, life[i]));
        sa[s + 1] = Math.min(1, Math.max(0, life[i]) * 1.6) * (0.78 + 0.22 * Math.sin(time * 9 + seed[i] * 5));
      }
      points.visible = alive; // sin chispas no hay nada que mandar a la tarjeta
      for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    },
    resize(w: number, h: number) { mat.uniforms.uRes.value.set(w, h); },
  };
}

/** Papelitos: vuelan, caen y algunos se quedan sobre la caja. */
export function crearPapelitos({ scene }: Escena, { box, roof, HW }: Caja, tintas: string[], g: THREE.BufferGeometry, m: THREE.Material, n: number, o: { g: number; drag: number; rest: number }) {
  const inv = new THREE.Matrix4(), at = new THREE.Vector3(), m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  const mesh = new THREE.InstancedMesh(g, m, n), size = { k: 1 };
  const bits = Array.from({ length: n }, () => ({ on: false, still: false, ly: 9, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }));
  const tone = new THREE.Color(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, tone.set(pick(tintas)));
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let next = 0;
  return {
    size,
    add(p: THREE.Vector3, v: THREE.Vector3) {
      const b = bits[next];
      next = (next + 1) % n;
      b.on = mesh.visible = true;
      b.still = false;
      b.ly = 9;
      b.p.copy(p);
      b.v.copy(v);
      b.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
      b.w.set(rand(-9, 9), rand(-9, 9), rand(-9, 9));
    },
    clear() { bits.forEach(b => { b.on = false; }); mesh.visible = false; size.k = 1; },
    update(dt: number) {
      if (!mesh.visible) return;
      const slow = Math.exp(-o.drag * dt);
      inv.copy(box.matrixWorld).invert();
      bits.forEach((b, i) => {
        if (b.on && !b.still) {
          b.v.multiplyScalar(slow);
          b.v.y -= o.g * dt;
          b.p.addScaledVector(b.v, dt);
          b.r.set(b.r.x + b.w.x * dt, b.r.y + b.w.y * dt, b.r.z + b.w.z * dt);
          // El choque se mide en la caja, que puede estar girada
          at.copy(b.p).applyMatrix4(inv);
          const floor = roof(at.x) + o.rest;
          if (b.ly >= floor && at.y < floor && Math.abs(at.x) < HW - 0.01 && at.z < -0.02 && at.z > BACK) {
            at.y = floor;
            const lean = (roof(at.x + 0.04) - roof(at.x - 0.04)) / 0.08; // en lo curvo, resbalan
            if (b.v.y > -0.7 && Math.abs(lean) < 0.7) { b.still = true; b.r.set(b.r.x, b.r.y, 0); b.p.copy(at); }
            else b.p.copy(at).applyMatrix4(box.matrixWorld);
            b.v.set(b.v.x * 0.55 - clamp(lean, -2, 2) * 0.35, -b.v.y * 0.36, b.v.z * 0.55);
            b.w.multiplyScalar(0.5);
            at.y = floor + 1e-4;
          }
          b.ly = at.y;
          if (b.p.y < -5) b.on = false;
        }
        m1.compose(b.p, q1.setFromEuler(b.r), s.setScalar(b.on ? size.k : 0));
        mesh.setMatrixAt(i, b.still ? m1.premultiply(box.matrixWorld) : m1);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** La luz que suelta el juego y que se vuelve la figura. */
export function crearEstrella({ scene }: Escena) {
  const star = halo('#ffd596', 1), core = halo('#fff6e2', 0.3), p = new THREE.Vector3();
  scene.add(star, core);
  return {
    p, k: 0,
    update() {
      const { k } = this;
      star.visible = core.visible = k > 0.01;
      star.position.copy(p).addScaledVector(FRONT, 0.34);
      core.position.copy(star.position).addScaledVector(FRONT, 0.02);
      star.scale.setScalar(0.7 + k * 0.75);
      core.scale.setScalar(0.12 + k * 0.24);
      star.material.opacity = Math.min(0.85, k * 0.6);
      core.material.opacity = Math.min(1, k);
    },
  };
}

/** El texto que forman las chispas en el cielo, mitad de cada color de la caja. */
export function crearFigura({ scene, COARSE, LEFT, RIGHT }: Escena, chispas: Chispas, text: string, y: number) {
  const W = 1000, H = 420, WIDE = 2.55, K = WIDE / W;
  const draw = (paint: (g: CanvasRenderingContext2D, x: number, y: number) => void) => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.font = `400 100px ${SERIF}`;
    const size = Math.min(380, (100 * (W - 60)) / g.measureText(text).width);
    g.font = `400 ${size}px ${SERIF}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    paint(g, W / 2, H / 2 + size * 0.042);
    return g;
  };
  // Resplandor detrás de las letras: solo la sombra del texto
  const back = draw((g, x, y) => {
    for (const [color, from, blur] of [[LEFT.vivid, 0, 46], [RIGHT.vivid, W / 2, 46], [LEFT.vivid, 0, 16], [RIGHT.vivid, W / 2, 16]] as const) {
      g.save();
      g.beginPath();
      g.rect(from, 0, W / 2, H);
      g.clip();
      g.shadowColor = color;
      g.shadowBlur = blur;
      g.shadowOffsetX = 2 * W;
      g.fillText(text, x - 2 * W, y);
      g.restore();
    }
  });
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE, H * K),
    new THREE.MeshBasicMaterial({ map: texture(back.canvas), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(0, y, 0.1);
  glow.visible = false;
  scene.add(glow);

  function points(n: number) {
    const a = draw((g, x, y) => g.fillText(text, x, y)).getImageData(0, 0, W, H).data, fill: number[] = [], edge: number[] = [];
    const ink = (x: number, y: number) => a[(y * W + x) * 4 + 3] > 128;
    for (let y = 4; y < H - 4; y += 2) for (let x = 4; x < W - 4; x += 2) if (ink(x, y))
      (ink(x - 4, y) && ink(x + 4, y) && ink(x, y - 4) && ink(x, y + 4) ? fill : edge).push(x, y);
    // Casi la mitad va al contorno, para que se lea nítido. Un trazo muy fino es puro contorno.
    const half = fill.length ? Math.round(n * 0.45) : n;
    return Array.from({ length: n }, (_, i) => {
      const [src, at] = i < half ? [edge, i / half] : [fill, (i - half) / (n - half)];
      const j = Math.floor(((at + Math.random() / n) % 1) * (src.length / 2)) * 2;
      return [(src[j] - W / 2 + rand(0, 2)) * K, (H / 2 - src[j + 1] - rand(0, 2)) * K];
    });
  }

  const v = new THREE.Vector3();
  return {
    /** Salen de la luz y se acomodan. */
    formar(from: THREE.Vector3) {
      glow.visible = true;
      gsap.to(glow.material, { opacity: 0.85, duration: 1, delay: 1.5, ease: 'power2.inOut' });
      const pts = points(COARSE ? 1800 : 2400).sort(() => Math.random() - 0.5);
      const jets = 26, per = Math.ceil(pts.length / jets);
      for (let j = 0; j < jets; j++) gsap.delayedCall(0.1 + j * 0.022, () => {
        for (const [px, py] of pts.slice(j * per, (j + 1) * per)) {
          const color = Math.random() < 0.34 ? pick(['#fff3d6', '#ffd9a0']) : pick(px < 0 ? LEFT.lit : RIGHT.lit);
          v.randomDirection().multiplyScalar(rand(1.2, 4.4));
          const i = chispas.add(from, v.x, v.y, v.z * 0.5, color, rand(0.017, 0.031), 0.5, 0.7);
          chispas.aim(i, px, y + py, 0.12, rand(0.1, 0.45));
        }
      });
    },
    soltar() {
      chispas.release(3.4);
      gsap.to(glow.material, { opacity: 0, duration: 0.35, onComplete() { glow.visible = false; } });
    },
  };
}
