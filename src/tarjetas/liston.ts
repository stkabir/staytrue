// El listón que cierra la caja y su etiqueta: cómo cuelgan y cómo se jalan.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { buzz } from './dom';
import { type Color } from './diseno';
import { knotGeometry, silk, solid, type Caja } from './empaque';
import { data } from './enlace';
import type { Escena } from './escena';
import { audio } from './sonido';
import { FRONT, G, Rope, SCRIPT, SERIF, clamp, fitText, paper, rand, texture } from './taller';

/** `alSoltarse` recibe hacia dónde lo jalaron. */
export function crearListon(e: Escena, { box, key, HW, TOP, LOW }: Caja, alSoltarse: (dir: THREE.Vector3) => void) {
  const { scene, ptr, look, LEFT, RIGHT } = e;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), m1 = new THREE.Matrix4();
  const pull = { on: '' as '' | 'tag' | 'key', off: new THREE.Vector3(), at: new THREE.Vector3(), from: new THREE.Vector3(), step: 0 };
  let tension = 0, shown = 0, ropesOn = false, taps = 0;

  const TAG_W = 1.18, TAG_H = 0.6, TAIL = 0.5;
  const KNOT_Y = -0.17; // los listones salen por debajo del nudo
  const ribbonA = new Rope(10, TAIL / 8);   // 0-8 listón, 9 = parte baja de la etiqueta
  ribbonA.len[8] = TAG_H * 0.8;
  ribbonA.im[8] = 0.35;
  ribbonA.im[9] = 0.3;
  const ribbonB = new Rope(8, 0.062);
  const rootA = new THREE.Vector3(), rootB = new THREE.Vector3(), tagFace = new THREE.Vector3(0, 0, 1);

  function ribbonMesh(nodes: number, width: number, twist: number) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(nodes * 9), nor = new Float32Array(nodes * 9), idx: number[] = [];
    for (let i = 0; i < nodes - 1; i++) for (const a of [0, 1]) {
      const p = i * 3 + a;
      idx.push(p, p + 3, p + 1, p + 1, p + 3, p + 4);
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    const mesh = solid(g, satin);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const tan = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), p = new THREE.Vector3();
    return {
      mesh,
      update(r: Rope, time: number) {
        for (let i = 0; i < nodes; i++) {
          r.get(Math.min(i + 1, nodes - 1), tan).sub(r.get(Math.max(i - 1, 0), v1)).normalize();
          side.crossVectors(FRONT, tan).normalize();
          up.crossVectors(tan, side);
          const a = twist * Math.sin(i * 0.8 + time * 0.9) * (i / nodes);
          side.multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
          up.crossVectors(tan, side);
          const w = width * (0.62 + 0.38 * Math.min(1, i / 2.5)) / 2;
          r.get(i, p);
          // Punta en V: el centro del último renglón se recorta hacia arriba.
          const cut = twist > 0.5 && i === nodes - 1 ? 0.055 : 0;
          for (const [k, s] of [[0, -1], [1, 0], [2, 1]]) {
            const o = (i * 3 + k) * 3;
            v1.copy(p).addScaledVector(side, s * w).addScaledVector(up, s === 0 ? 0.006 : 0);
            if (s === 0) v1.addScaledVector(tan, -cut);
            v1.toArray(pos, o);
            v1.copy(up).addScaledVector(side, s * 0.35).normalize().toArray(nor, o);
          }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      },
    };
  }
  const satin = silk(data.box.key);
  const knot = solid(knotGeometry(), satin);
  knot.visible = false;
  key.add(knot);
  const tailA = ribbonMesh(9, 0.11, 0.35), tailB = ribbonMesh(8, 0.125, 0.9);

  const tag = (() => {
    const s = new THREE.Shape(), w = TAG_W / 2, h = TAG_H, c = 0.15;
    ([[-w, -h], [w, -h], [w, -c], [w - c, 0], [-w + c, 0], [-w, -c]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    s.holes.push(new THREE.Path().absarc(0, -0.065, 0.03, 0, Math.PI * 2, true));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelThickness: 0.004, bevelSize: 0.004, bevelOffset: -0.004, bevelSegments: 2, curveSegments: 20 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / TAG_W + 0.5, 1 + p.getY(i) / h);
    const m = solid(g, new THREE.MeshStandardMaterial({ roughness: 0.82 }));
    const o = new THREE.Group();
    m.position.y = 0.065; // cuelga del ojal
    o.add(m);
    scene.add(o);
    return Object.assign(o, { mat: m.material as THREE.MeshStandardMaterial });
  })();

  {
    const w = 1180, h = 600, { c, g } = paper(w, h), to = data.to || 'ti';
    const fit = (s: string) => fitText(g, s, SCRIPT, 260, w - 150, 330, 0.92);
    let t = fit(to);
    const two = t.lines.length > 1;
    if (two) t = fit(to.split(/ (?=y )/).map(n => n.replace(/ /g, '\u00a0')).join(' ')); // dos personas, un renglón cada una
    // Línea fina que sigue el contorno: esquinas cortadas y vuelta por abajo del ojal
    const d = 26, cut = d + 150 - d * 0.586, r = 43, a = Math.asin((65 - d) / r);
    g.beginPath();
    g.arc(w / 2, 65, r, Math.PI + a, -a, true);
    for (const [x, y] of [[w - cut, d], [w - d, cut], [w - d, h - d], [d, h - d], [d, cut], [cut, d]]) g.lineTo(x, y);
    g.closePath();
    g.strokeStyle = LEFT.ink;
    g.globalAlpha = 0.6;
    g.lineWidth = 4;
    g.stroke();
    g.globalAlpha = 1;
    g.fillStyle = LEFT.ink;
    g.font = `400 ${two ? 76 : 92}px ${SERIF}`;
    g.fillText('Para', w / 2, two ? 154 : 186);
    g.fillStyle = RIGHT.ink;
    g.font = `400 ${t.size}px ${SCRIPT}`;
    t.lines.forEach((l, i) => g.fillText(l, w / 2, (two ? 400 : 384) + (i - (t.lines.length - 1) / 2) * t.step));
    tag.mat.map = texture(c);
    tag.mat.needsUpdate = true;
  }

  function hit(x = ptr.x, y = ptr.y): 'tag' | 'key' | 'box' | 'none' {
    e.worldAt(x, y, 0.12, v3);
    ribbonA.get(8, v1);
    if (Math.abs(v3.x - v1.x) < TAG_W / 2 + 0.08 && v3.y < v1.y + 0.16 && v3.y > v1.y - TAG_H - 0.12) return 'tag';
    for (let i = 0; i < 8; i++) if (ribbonA.get(i, v1).distanceTo(v3) < 0.17) return 'tag';
    if (Math.abs(v3.x) < 0.58 && Math.abs(v3.y) < 0.44) return 'key';
    return Math.abs(v3.x) < HW + 0.05 && v3.y < TOP + 0.05 && v3.y > LOW - 0.05 ? 'box' : 'none';
  }

  function grab() {
    const h = hit();
    if (h !== 'tag' && h !== 'key') return;
    pull.on = h;
    pull.step = 0;
    e.worldAt(ptr.x, ptr.y, 0.3, pull.from);
    if (h === 'tag') pull.off.copy(ribbonA.get(8, v1)).sub(pull.from);
    e.say('');
  }

  const REACH = 0.6; // cuánto hay que estirar, en unidades de mundo
  function updatePull() {
    if (e.state !== 'closed') return;
    let t = 0;
    if (pull.on) {
      e.worldAt(ptr.x, ptr.y, 0.3, v3);
      if (pull.on === 'tag') {
        pull.at.copy(v3).add(pull.off);
        pull.at.z = 0.3;
        ribbonA.pins.set(8, pull.at);
        t = (Math.hypot(pull.at.x, pull.at.y - KNOT_Y) - TAIL * 1.02) / REACH;
      } else {
        pull.at.copy(v3).sub(pull.from);
        t = pull.at.length() / (REACH * 1.15);
      }
    } else if (auto.on) t = auto.k;
    tension = clamp(t, 0, 1);
    const step = Math.floor(tension * 7);
    if (step > pull.step) { audio.tick(tension); buzz(5 + step); }
    pull.step = step;
    if (tension >= 1) soltar();
  }
  // Suelta la etiqueta sin dispararla: primero regresa a donde alcanza el
  // listón y ahí queda libre. De golpe, saldría con toda la fuerza del jalón.
  function letGo() {
    const held = ribbonA.pins.get(8);
    if (!held) return;
    const p = held.clone(), rest = p.clone().sub(rootA).clampLength(0, TAIL).add(rootA);
    ribbonA.pins.set(8, p);
    gsap.to(p, {
      x: rest.x, y: rest.y, z: rest.z, duration: 0.05 + p.distanceTo(rest) * 0.32, ease: 'power1.in',
      onComplete() { if (ribbonA.pins.get(8) === p) ribbonA.pins.delete(8); },
    });
  }
  // La etiqueta se jala un poco sola y se suelta: enseña el gesto sin explicarlo.
  function nudge() {
    const p = ribbonA.get(8, new THREE.Vector3());
    ribbonA.pins.set(8, p);
    gsap.fromTo(look, { leak: 0 }, { leak: 0.42, duration: 0.55, ease: 'power2.in' });
    gsap.to(p, {
      y: p.y - 0.13, duration: 0.55, ease: 'power2.inOut',
      onComplete() {
        if (e.state !== 'closed') return;
        gsap.to(look, { leak: 0, duration: 0.3 });
        if (ribbonA.pins.get(8) !== p) return; // ya lo agarraron
        letGo();
        e.poseV.y += 0.5;
      },
    });
  }
  const auto = { on: false, k: 0 };
  function autoPull() {
    if (e.state !== 'closed' || auto.on) return;
    e.say('');
    auto.on = true;
    const p = ribbonA.get(8, new THREE.Vector3());
    ribbonA.pins.set(8, p);
    gsap.to(p, { y: KNOT_Y - TAIL * 1.02 - REACH, x: 0, z: 0.3, duration: 0.75, ease: 'power2.in' });
    gsap.fromTo(auto, { k: 0 }, { k: 1, duration: 0.75, ease: 'power2.in' });
  }

  function soltar() {
    const dir = ribbonA.get(8, v2).clone().setZ(0);
    dir.y -= KNOT_Y;
    if (pull.on === 'key') dir.copy(pull.at).setZ(0);
    dir.normalize();
    pull.on = '';
    auto.on = false;
    ribbonA.pins.clear();
    ribbonB.pins.clear();
    ribbonA.push(0, dir.x * 0.02, dir.y * 0.02, 0.02);
    ribbonB.push(0, dir.x * 0.012 - 0.006, dir.y * 0.012, 0.02);
    alSoltarse(dir);
  }

  // El listón cae desde arriba y se mece hasta quedar colgado
  function dropRibbons() {
    knot.visible = true;
    if (!e.SHOT) gsap.fromTo(knot.scale, { x: 1.5, y: 0.2 }, { x: 1, y: 1, duration: 0.45, ease: 'back.out(2.2)' });
    key.localToWorld(rootA.set(0.03, KNOT_Y, 0.07));
    for (let i = 0; i < 9; i++) ribbonA.place(i, rootA.x + (i % 2) * 0.05, rootA.y - i * 0.02, 0.12 + i * 0.02);
    ribbonA.place(9, 0.16, -0.68, 0.34);
    for (let i = 0; i < 8; i++) ribbonB.place(i, rootA.x - 0.02 * i, rootA.y - i * 0.02, 0.12 + i * 0.015);
    ribbonA.pins.clear();
    ribbonA.pins.set(0, rootA);
    ribbonB.pins.clear();
    ribbonB.pins.set(0, rootB);
    ropesOn = true;
  }

  return {
    hit, grab, autoPull,
    drop: dropRibbons,
    get holding() { return !!pull.on; },
    get idle() { return ropesOn && !pull.on && !auto.on; },
    get tension() { return shown; },
    nudge,
    /** Levantaron el dedo. Con dos toques también se abre. */
    release(quick: boolean) {
      if (pull.on === 'tag') letGo();
      if (pull.on && quick && ++taps >= 2) autoPull();
      else if (pull.on && quick) gsap.fromTo(look, { leak: 0 }, { leak: 0.5, duration: 0.16, yoyo: true, repeat: 1 });
      pull.on = '';
    },
    /** Ya cayó: deja de simularse. */
    stow() { ropesOn = false; taps = 0; },
    pull(dt: number) {
      updatePull();
      shown += (tension - shown) * (1 - Math.exp(-dt * (tension > shown ? 30 : 9)));
      if (e.state !== 'closed') tension = shown = 0;
    },
    /** La llave cede hacia el dedo antes de soltarse. */
    cede(shake: number) {
      ribbonA.get(8, v1).y -= KNOT_Y;
      if (pull.on === 'key') v1.copy(pull.at);
      const l = Math.hypot(v1.x, v1.y) || 1;
      key.position.set((v1.x / l) * shown * 0.07 + rand(-shake, shake), (v1.y / l) * shown * 0.07 + rand(-shake, shake), shown * 0.16);
      key.rotation.set(0, 0, rand(-shake, shake) * 1.5);
    },
    simulate() {
      if (!ropesOn && e.state !== 'opening') return;
      key.localToWorld(rootA.set(0.03, KNOT_Y, 0.07));
      key.localToWorld(rootB.set(-0.045, KNOT_Y + 0.01, 0.1));
      ribbonA.step(G, pull.on ? 0.985 : 0.979, 14);
      ribbonB.step(G * 0.8, 0.984, 8);
      if (e.state === 'closed') {
        for (let i = 1; i < 8; i++) ribbonB.push(i, -0.00019, 0, 0.00002); // se abre hacia la izquierda
        // No atraviesan la tapa
        v2.set(0, 0, 1).applyQuaternion(box.quaternion);
        for (const r of [ribbonA, ribbonB]) for (let i = 1; i < r.n; i++) {
          r.get(i, v1);
          if (v1.y < -1.02 + box.position.y) continue;
          const over = 0.075 - v1.sub(box.position).dot(v2);
          if (over > 0) for (let c = 0; c < 3; c++) { r.x[i * 3 + c] += v2.getComponent(c) * over; r.o[i * 3 + c] += v2.getComponent(c) * over * 0.5; }
        }
      }
    },
    update(dt: number) {
      const ease = (k: number) => 1 - Math.exp(-dt * k);
      const ropes = ropesOn || e.state === 'opening';
      tailA.mesh.visible = tailB.mesh.visible = tag.visible = ropes;
      if (ropes) {
        tailA.update(ribbonA, e.now);
        tailB.update(ribbonB, e.now);
        ribbonA.get(8, tag.position);
        const up = v1.copy(tag.position).sub(ribbonA.get(9, v2)).normalize();
        // Cerrada, la etiqueta se recarga en la tapa; suelta, mira a la cámara.
        v3.copy(FRONT);
        if (e.state === 'closed') v3.applyQuaternion(box.quaternion);
        tagFace.lerp(v3, e.SHOT ? 1 : ease(10)).normalize();
        const right = v2.crossVectors(up, tagFace).normalize();
        tag.quaternion.setFromRotationMatrix(m1.makeBasis(right, up, v3.crossVectors(right, up)));
        tag.position.addScaledVector(v3, 0.012);
      }
    },
  };
}
