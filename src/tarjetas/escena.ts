// La escena: junta las piezas y lleva el recorrido.
//
//   closed → opening → lights → juego → party → final   (y closing, para verla otra vez)
//
// Aquí viven la cámara, el puntero y el ciclo de dibujo. Cada pieza está en su archivo
// y recibe `e`, lo que todas comparten.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { count } from './conteo';
import { colgarCuadro } from './cuadro';
import { COLORS } from './diseno';
import { $, buzz, html } from './dom';
import { crearEmpaque } from './empaque';
import { data, paintingSrc, tema } from './enlace';
import { SUN, crearEstudio } from './estudio';
import { crearListon } from './liston';
import { STRING_Z, crearLuces, crearLuzInterior } from './luces';
import { mostrarMensaje } from './mensaje';
import { crearMuestra } from './muestra';
import { crearChispas, crearEstrella, crearFigura, crearPapelitos, type Chispas, type Papelitos } from './particulas';
import { audio, prepararSonido, tocador } from './sonido';
import { STEP, clamp, degToRad, pick, rand } from './taller';

type State = 'closed' | 'opening' | 'lights' | 'juego' | 'party' | 'final' | 'closing';
export type Escena = ReturnType<typeof crearBase>;

/** Lo que un juego puede usar de la escena. */
export type Piezas = {
  e: Escena;
  HW: number;                      // media caja de ancho
  chispas: Chispas;
  papelitos: Papelitos;
  melodia: { next(k?: number): void };
  estrella: { p: THREE.Vector3; k: number }; // la luz que se vuelve la figura
  cielo: number;                   // altura a la que se forma
  ganar(p: THREE.Vector3): void;   // terminó: de aquí sale la figura (en la escena final no hace nada)
};
/** Un minijuego. Se juega con un dedo, no se puede perder y avanza solo si nadie toca. */
export type Juego = {
  pista: string;                   // qué hay que hacer
  empezar(otra: boolean): void;    // `otra`: una ronda más, en la escena final
  tocar(x0: number, y0: number, x1: number, y1: number): boolean; // el camino del dedo; true si le dio a algo
  actualizar(dt: number): void;
  solo(): void;                    // un paso, cuando nadie toca
  quitar(): void;                  // se va, porque la caja se cierra
};
export type CrearJuego = (p: Piezas) => Juego;

const CIELO = 1.78;
const FOV = 30, TAN = Math.tan(degToRad(FOV / 2));

function crearBase() {
  const SHOT = html.classList.contains('is-shot'); // captura para la vista previa
  const canvas = $<HTMLCanvasElement>('#scene'), hint = $('#hint');
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT,
    failIfMajorPerformanceCaveat: !SHOT, // sin GPU iría a 4 cuadros por segundo: mejor la versión plana
  });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const v = new THREE.Vector3(), W = canvas.clientWidth, H = canvas.clientHeight;

  return {
    canvas, renderer, SHOT,
    COARSE: matchMedia('(pointer: coarse)').matches,
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(FOV, 1, 0.1, 60),
    LEFT: COLORS[data.box.left], RIGHT: COLORS[data.box.right],
    W, H, now: 0, lastTouch: 0, state: 'closed' as State,
    cam: { d: 8, y: 0, ox: 0, oy: 0 },
    look: { door: 0, leak: 0, flash: 0, sun: 1, warm: 0, far: 0.5 },
    pose: { y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, poseV: { y: 0, z: 0, rx: 0, ry: 0, rz: 0 },
    ptr: { x: W / 2, y: H / 2, down: false, sx: 0, sy: 0, t: 0, moved: 0 },
    /** El punto del mundo que está debajo de la pantalla, a la profundidad z. */
    worldAt(x: number, y: number, z: number, out: THREE.Vector3) {
      out.set((x / this.W) * 2 - 1, 1 - (y / this.H) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
      return out.multiplyScalar((z - this.camera.position.z) / out.z).add(this.camera.position);
    },
    toScreen(p: THREE.Vector3) {
      v.copy(p).project(this.camera);
      return [(v.x * 0.5 + 0.5) * this.W, (0.5 - v.y * 0.5) * this.H];
    },
    /** Pixeles que mide una unidad a esa profundidad. */
    unit(z = 0) { return this.H / (2 * (this.cam.d - z) * TAN); },
    say(text: string) { if (text) hint.textContent = text; hint.classList.toggle('is-on', !!text); },
  };
}

export async function iniciarEscena() {
  const e = crearBase(), { scene, camera, renderer, canvas, ptr, look, cam, pose, poseV, SHOT, COARSE, LEFT, RIGHT } = e;
  const v1 = new THREE.Vector3(), v3 = new THREE.Vector3();
  prepararSonido();

  const [{ crear }] = await Promise.all([
    tema.juego(),
    Promise.race([
      Promise.all(['400 40px "DM Serif Display"', '400 40px Yellowtail'].map(f => document.fonts.load(f, 'Ñandú 2027'))),
      new Promise(r => setTimeout(r, 2500)),
    ]),
  ]);

  // ── Las piezas ───────────────────────────────────────────
  const { sun, rim, sky, bokeh } = crearEstudio(e);
  const chispas = crearChispas(e);
  const interior = crearLuzInterior(e);
  const caja = crearEmpaque(e, interior), { box, key, HW, TOP, LOW } = caja;
  const melodia = tocador(tema.melodia);
  const luces = crearLuces(e, caja, interior, chispas, melodia, startGame);
  const liston = crearListon(e, caja, open);
  const cuadro = await colgarCuadro(caja, interior, paintingSrc(data.painting));
  const papelitos = crearPapelitos(e, caja, [LEFT.vivid, RIGHT.vivid, '#f4f1de', '#ffb63d'],
    new THREE.PlaneGeometry(0.036, 0.052), new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), 280, { g: 1.7, drag: 1.9, rest: 0.03 });
  const estrella = crearEstrella(e);
  const figura = crearFigura(e, chispas, tema.figura(data.dato), CIELO);
  const juego = crear({ e, HW, chispas, papelitos, melodia, estrella, cielo: CIELO, ganar });
  const muestra = crearMuestra(e, { sun, rim });
  // Los de adentro van después de la laca, que los tapa
  caja.within.forEach(g => g.traverse(o => { if (o instanceof THREE.Mesh && !o.renderOrder && !o.material.transparent) o.renderOrder = 1; }));

  const setState = (s: State) => { e.state = s; html.dataset.state = s; };
  const playing = () => e.state === 'juego' || e.state === 'final';
  const invite = (delay: number) => gsap.delayedCall(delay, () => { if (e.state === 'closed' && liston.idle) e.say('Jala el moño'); });

  // ── Cámara: una sola toma, sin cortes ────────────────────
  // Cada encuadre mete un rectángulo del mundo en un rectángulo de pantalla.
  function textRect() {
    const all = [...$('#final').children].map(e => e.getBoundingClientRect()).filter(r => r.width);
    const left = Math.min(...all.map(r => r.left)), right = Math.max(...all.map(r => r.right));
    const top = Math.min(...all.map(r => r.top)), bottom = Math.max(...all.map(r => r.bottom));
    const above = e.W < e.H ? top - e.H * 0.1 : top;
    bokeh.uText.value.set((left + right) / e.W - 1, 1 - (above + bottom) / e.H, (right - left) / e.W, (bottom - above) / e.H);
    return { left, top };
  }
  const fit = (r: { x: number; y: number; w: number; h: number }, w: number, h: number, y: number, z: number) => {
    const px = Math.min(r.w / w, r.h / h);
    return { d: z + e.H / (2 * px * TAN), y, ox: e.W / 2 - (r.x + r.w / 2), oy: e.H / 2 - (r.y + r.h / 2) };
  };
  function framing(s: State) {
    const { W, H } = e;
    if (s === 'closed' || s === 'closing') {
      const r = $('#symbol').getBoundingClientRect();
      return fit({ x: r.left, y: r.top, w: r.width, h: r.height }, 2, 2, 0, 0);
    }
    if (s === 'juego' || s === 'party') return fit({ x: W * 0.03, y: 8, w: W * 0.94, h: H * 0.97 - 76 }, 2.75 * Math.max(1, HW), 3.55, 0.7, 0); // abajo va la pista
    if (s === 'final') {
      // En vertical el texto va abajo; en horizontal, a la derecha.
      const t = textRect();
      const r = W >= H ? { x: 4, y: H * 0.05, w: t.left - 24, h: H * 0.9 } : { x: 6, y: 12, w: W - 12, h: Math.max(120, t.top - 26) };
      return fit(r, 3.2 * Math.max(1, HW), 2.72, 0.3, 0.8); // las puntas de las puertas quedan más cerca de la cámara
    }
    // Aire a los lados: en el borde de la pantalla el teléfono hace sus propios gestos.
    return fit({ x: 0, y: 12, w: W, h: H - 92 }, HW * 2 + 0.08, TOP - LOW + 0.06, (TOP + LOW) / 2, -0.14);
  }
  const frame = (s: State, duration: number, ease = 'power3.inOut') => gsap.to(cam, { ...framing(s), duration, ease, overwrite: true });

  let dpr = SHOT ? 1 : Math.min(devicePixelRatio, 2);
  function sharpen() {
    renderer.setPixelRatio(dpr);
    chispas.resize(e.W * dpr, e.H * dpr);
    bokeh.uH.value = e.H * dpr;
  }
  function resize() {
    if ($<HTMLDialogElement>('#sheet').open) return; // el teclado encoge la pantalla
    e.W = canvas.clientWidth;
    e.H = canvas.clientHeight;
    renderer.setSize(e.W, e.H, false);
    sharpen();
    camera.aspect = e.W / e.H;
    sky.uAspect.value = e.W / e.H;
    gsap.killTweensOf(cam);
    Object.assign(cam, framing(e.state === 'opening' ? 'lights' : e.state));
  }
  addEventListener('resize', resize);
  $('#sheet').addEventListener('close', () => setTimeout(resize, 250));

  // ── Puntero ──────────────────────────────────────────────
  const tilt = { x: 0, y: 0 }, tiltShown = { x: 0, y: 0 };
  const turn = { on: false, x: 0, y: 0 }; // cuánto la giraron arrastrándola

  // Fuegos: sobre la caja estallan al frente; en el cielo, atrás de ella.
  function rocket() {
    const front = caja.covers(ptr.x, ptr.y);
    chispas.burst(e.worldAt(ptr.x, ptr.y, front ? 0.6 : -1.7, v3), front ? 0.6 : 0.9);
    audio.boom(0.8);
    buzz(12);
  }
  canvas.addEventListener('pointerdown', ev => {
    canvas.setPointerCapture(ev.pointerId);
    Object.assign(ptr, { x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, down: true, t: e.now, moved: 0 });
    e.lastTouch = e.now;
    const { x, y } = ptr;
    if (e.state === 'closed' && liston.idle) { liston.grab(); turn.on = !liston.holding && liston.hit() === 'box'; }
    else if (e.state === 'lights') luces.strum(x, y, x, y);
    else if (playing() || e.state === 'party') {
      if ((playing() && juego.tocar(x, y, x, y)) || luces.strum(x, y, x, y)) return;
      if (caja.covers(x, y)) turn.on = true; // si solo fue un toque, el fuego sale al levantar
      else if (e.state !== 'juego') rocket();
    }
  });
  canvas.addEventListener('pointerenter', ev => { ptr.x = ev.clientX; ptr.y = ev.clientY; }); // la estela no cruza desde donde salió
  canvas.addEventListener('pointermove', ev => {
    const x0 = ptr.x, y0 = ptr.y, mouse = ev.pointerType === 'mouse';
    ptr.x = ev.clientX;
    ptr.y = ev.clientY;
    ptr.moved = Math.max(ptr.moved, Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy));
    if (turn.on) {
      const k = 1.1 / e.unit(); // 1.1 radianes por unidad arrastrada
      turn.y = clamp(turn.y + (ptr.x - x0) * k, -0.8, 0.8);
      turn.x = clamp(turn.x + (ptr.y - y0) * k, -0.55, 0.55);
      e.lastTouch = e.now;
      canvas.style.cursor = 'grabbing';
      return;
    }
    tilt.x = (ptr.x / e.W) * 2 - 1;
    tilt.y = (ptr.y / e.H) * 2 - 1;
    if (mouse || ptr.down) {
      trail(x0, y0, ptr.x, ptr.y);
      if (playing() && ptr.down) juego.tocar(x0, y0, ptr.x, ptr.y);
      if (['lights', 'juego', 'party', 'final'].includes(e.state)) {
        cuadro.rozar(...luces.brush(x0, y0, ptr.x, ptr.y));
        luces.strum(x0, y0, ptr.x, ptr.y);
      }
    }
    if (!mouse) return;
    if (e.state === 'closed') canvas.style.cursor = liston.holding ? 'grabbing' : liston.hit() === 'none' ? '' : 'grab';
    else canvas.style.cursor = ['party', 'final'].includes(e.state) && caja.covers(ptr.x, ptr.y) ? 'grab' : '';
  });
  const lift = () => {
    if (!ptr.down) return;
    ptr.down = false;
    e.lastTouch = e.now;
    const quick = ptr.moved < 9 && e.now - ptr.t < 0.4;
    if (turn.on && quick && (e.state === 'final' || e.state === 'party')) rocket();
    turn.on = false;
    if (e.state === 'closed') {
      if (!liston.holding && quick && liston.hit() === 'box') hop();
      liston.release(quick);
      invite(1.4);
    }
    if (COARSE) tilt.x = tilt.y = 0;
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('contextmenu', ev => ev.preventDefault()); // mantener el dedo no abre menús

  // En Android, inclinar el teléfono también mueve la caja. En iPhone pide
  // permiso con un aviso del sistema, así que ahí no se usa.
  if (COARSE && 'DeviceOrientationEvent' in window && !('requestPermission' in DeviceOrientationEvent)) {
    let g0: number | null = null, b0 = 0;
    addEventListener('deviceorientation', ev => {
      if (ev.gamma === null || ev.beta === null || ptr.down) return;
      if (g0 === null) { g0 = ev.gamma; b0 = ev.beta; }
      tilt.x = clamp((ev.gamma - g0) / 28, -1, 1);
      tilt.y = clamp((ev.beta - b0) / 28, -1, 1);
    });
  }

  // Estela del cursor, o del dedo: polvo de luz con los dos colores de la caja. Sobre
  // ella no sale, para no estorbar lo que se toca.
  let trailLeft = 0;
  function trail(x0: number, y0: number, x1: number, y1: number) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    if (!l) return;
    const px = (2 * TAN * (camera.position.z - 0.3)) / e.H, step = Math.max(3.5, l / 50); // px entre chispas
    let at = trailLeft;
    for (; at < l; at += step) {
      const x = x0 + (dx * at) / l, y = y0 + (dy * at) / l;
      if (liston.holding || (e.state === 'closed' ? liston.hit(x, y) !== 'none' : caja.covers(x, y))) continue;
      const run = rand(20, 80) * px, color = Math.random() < 0.3 ? pick(['#fff3d6', '#ffbe5c']) : pick(x < e.W / 2 ? LEFT.lit : RIGHT.lit);
      e.worldAt(x + rand(-2.5, 2.5), y + rand(-2.5, 2.5), 0.3, v1);
      chispas.add(v1, (dx / l) * run + rand(-22, 22) * px, (-dy / l) * run + rand(-22, 22) * px, 0, color, rand(8, 18) * px, rand(0.65, 1.5), 0.2);
    }
    trailLeft = at - l;
  }
  function hop() {
    poseV.y += 1.5;
    poseV.rz += rand(1.1, 1.7) * (ptr.x < e.W / 2 ? 1 : -1);
    poseV.rx += rand(-0.8, 0.8);
    gsap.fromTo(look, { leak: 0.36 }, { leak: 0, duration: 0.5 });
    audio.knock(0.6);
    audio.rattle();
    buzz(10);
  }

  // ── El recorrido ─────────────────────────────────────────
  // La cuña sale para el lado que jalaron y queda colgada adentro, sobre el cuadro.
  function open(dir: THREE.Vector3) {
    setState('opening');
    count('caja');
    e.say('');
    audio.open();
    buzz([14, 40, 26]);
    for (let i = 0; i < 150; i++) {
      v1.set(rand(-0.04, 0.04), rand(LOW, TOP), 0.05);
      chispas.add(v1, rand(-1.7, 1.7), rand(-1.1, 1.6), rand(0.4, 3.4), pick(['#ffbe5c', '#fff3d6', '#ffd9a0']), rand(0.016, 0.042), rand(0.6, 1.4), 1.1);
    }
    poseV.rx -= 0.5;
    const ease = 'power3.inOut', SMALL = 0.27;
    gsap.timeline({ onComplete: startLights })
      .to(key.position, { x: dir.x * 0.62, y: dir.y * 0.62 + 0.25, z: 1.5, duration: 0.5, ease: 'power3.out' }, 0)
      .to(key.rotation, { x: 0.7, z: dir.x > 0 ? -0.9 : 0.9, duration: 0.5, ease: 'power3.out' }, 0)
      .to(look, { leak: 1, duration: 0.14, ease: 'none' }, 0)
      .to(look, { flash: 1, duration: 0.3, ease: 'power2.out' }, 0.1)
      .to(look, { door: 1, duration: 1.5, ease }, 0.1)
      .to(look, { leak: 0, flash: 0, duration: 1.15, ease: 'power2.out' }, 0.42)
      .to(look, { sun: 0.42, duration: 1.6, ease: 'power1.inOut' }, 0.5)
      .add(() => { frame('lights', 1.95); luces.swing(0.011); }, 0.55)
      .to(key.position, { x: 0, y: caja.FORM.hook, z: STRING_Z + 0.05, duration: 1.45, ease }, 0.62)
      .to(key.rotation, { x: 0, z: 0, duration: 1.45, ease }, 0.62)
      .to(key.scale, { x: SMALL, y: SMALL, z: SMALL, duration: 1.45, ease }, 0.62)
      .add(() => { audio.knock(0.35); luces.swing(0.004); }, 2.05);
  }
  function startLights() {
    setState('lights');
    liston.stow();
    e.lastTouch = e.now;
    luces.start();
    e.say(COARSE ? 'Pasa el dedo por las luces' : 'Pasa el cursor por las luces');
  }
  function startGame() {
    setState('juego');
    count('pinata');
    frame('juego', 1.6);
    e.lastTouch = e.now;
    gsap.to(interior.lit.uFull, { value: 1, duration: 1.3, ease: 'power2.inOut' });
    gsap.to(look, { warm: 0.9, sun: 0.8, far: 0.12, duration: 1.4 });
    juego.empezar(false);
    gsap.delayedCall(1.3, () => { if (e.state === 'juego') e.say(juego.pista); });
  }
  // La luz que soltó el juego sube al centro, junta fuerza y estalla
  function ganar(from: THREE.Vector3) {
    if (e.state !== 'juego') return;
    setState('party');
    e.say('');
    estrella.p.copy(from);
    gsap.to(estrella.p, { x: 0, y: CIELO, z: 0.12, duration: 1.1, ease: 'power2.inOut' });
    gsap.timeline({ onComplete: celebrate })
      .fromTo(estrella, { k: 2.4 }, { k: 0.85, duration: 0.8, ease: 'power3.out' })
      .to(estrella, { k: 1.9, duration: 0.45, ease: 'power2.in' });
  }
  function celebrate() {
    audio.chord(tema.melodia.tono);
    buzz([18, 60, 18, 60, 40]);
    gsap.to(estrella, { k: 0, duration: 0.55, ease: 'power2.in' });
    luces.flash();
    figura.formar(estrella.p);
    gsap.delayedCall(3.25, () => {
      figura.soltar();
      gsap.to(look, { far: 1, duration: 2 });
      audio.boom(1);
      buzz(30);
    });
    for (const [t, x, y] of [[3.55, -0.75, 1.9], [3.85, 0.8, 1.55]]) gsap.delayedCall(t, () => {
      chispas.burst(v3.set(x, y, -1.2), 0.8);
      audio.boom(0.6);
    });
    gsap.delayedCall(3.9, finish);
  }
  function finish() {
    setState('final');
    count('final');
    frame('final', 1.6);
    gsap.to(bokeh.uMask, { value: 1, duration: 1.2 });
    gsap.delayedCall(1.5, again);
    mostrarMensaje();
  }
  const again = () => { if (e.state === 'final') juego.empezar(true); };

  // Cierra la caja: las puertas se juntan y la cuña regresa a su lugar.
  function close() {
    if (e.state !== 'final') return;
    const ease = 'power3.inOut';
    gsap.killTweensOf(again);
    juego.quitar();
    gsap.to('#final > *', { opacity: 0, duration: 0.3 });
    gsap.delayedCall(0.3, () => {
      setState('closing');
      frame('closed', 2);
      gsap.to(bokeh.uMask, { value: 0, duration: 1.5 });
      gsap.to(estrella, { k: 0, duration: 0.3 });
      gsap.to(papelitos.size, { k: 0, duration: 0.45, ease: 'power2.in' });
      luces.off();
      gsap.to(interior.lit.uFull, { value: 0, duration: 0.6 });
      gsap.to(look, { warm: 0, sun: 1, far: 0.5, duration: 1.4 });
      gsap.timeline({ onComplete: ready })
        .to(key.position, { x: 0, y: 0, z: 1.3, duration: 1.1, ease }, 0.1)
        .to(key.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease }, 0.1)
        .to(look, { door: 0, duration: 1.15, ease }, 0.7)
        .to(key.position, { z: 0, duration: 0.26, ease: 'power3.in' }, 1.95)
        .add(() => { audio.close(); buzz(22); poseV.z -= 1.1; poseV.rx += 0.35; }, 2.2);
    });
  }
  function ready() {
    luces.reset();
    melodia.rewind();
    papelitos.clear();
    setState('closed');
    liston.drop();
    invite(1.2);
    e.lastTouch = e.now;
  }
  $('#again').addEventListener('click', close);
  $('#make').addEventListener('pointerdown', () => { if (e.state === 'final') hop(); });
  $('#hint').addEventListener('click', () => {
    if (e.state === 'closed') liston.autoPull();
    else if (e.state === 'lights') { luces.next(); e.lastTouch = e.now; }
    else if (e.state === 'juego') juego.solo();
  });

  // ── Ciclo de dibujo ──────────────────────────────────────
  let acc = 0, soloAt = 0;
  function render(dt: number) {
    e.now += dt;
    const { now } = e, ease = (k: number) => 1 - Math.exp(-dt * k);
    liston.pull(dt);
    const { tension } = liston;

    // Pose de la caja: resorte hacia una inclinación que sigue al puntero
    tiltShown.x += (tilt.x - tiltShown.x) * ease(5);
    tiltShown.y += (tilt.y - tiltShown.y) * ease(5);
    const shut = 1 - look.door, idle = SHOT ? 0 : 1;
    const calm = ['lights', 'opening', 'closing'].includes(e.state) ? 0.3 : 1; // quieta mientras prenden los focos
    const follow = liston.holding ? 0.2 : (0.34 + 0.16 * shut) * (0.35 + 0.65 * calm);
    const drift = idle * calm * (turn.on || liston.holding ? 0.3 : 0.6 + 0.4 * shut);
    if (!turn.on) { const back = Math.exp(-dt * 0.55); turn.x *= back; turn.y *= back; } // regresa despacio
    const goal = {
      y: Math.sin(now * 0.9) * 0.018 * idle,
      z: 0,
      // Casi nunca de frente: se mece sola, sigue al cursor y se deja girar.
      rx: SHOT ? 0.1 : clamp(tiltShown.y * follow * 0.6 + Math.sin(now * 0.47) * 0.1 * drift + turn.x, -0.62, 0.62),
      ry: SHOT ? -0.32 : clamp(tiltShown.x * follow + Math.sin(now * 0.58) * 0.3 * drift + turn.y, -0.9, 0.9),
      rz: 0,
    };
    const h = Math.min(dt, 1 / 40);
    for (const k of ['y', 'z', 'rx', 'ry', 'rz'] as const) {
      poseV[k] += ((goal[k] - pose[k]) * 90 - poseV[k] * 9) * h;
      pose[k] += poseV[k] * h;
    }
    const shake = tension ** 2 * 0.012;
    box.position.set(rand(-shake, shake), pose.y - tension * 0.05, pose.z);
    box.rotation.set(pose.rx + tension * 0.07, pose.ry, pose.rz);
    if (e.state === 'closed') liston.cede(shake);
    caja.update(tension);
    box.updateMatrixWorld(true);

    acc = Math.min(acc + dt, 0.1);
    for (; acc >= STEP; acc -= STEP) { luces.simulate(); liston.simulate(); }

    sun.intensity = SUN * look.sun;
    sky.uWarm.value = look.warm * 0.34 + look.flash * 0.3;
    bokeh.uT.value = now;
    bokeh.uOn.value = look.far;
    const soft = Math.min(dt, 0.04);
    luces.update();
    liston.update(dt);
    cuadro.update(soft);
    juego.actualizar(soft);
    papelitos.update(soft);
    estrella.update();
    chispas.update(soft, now);

    // Si nadie juega, avanza solo
    if (e.state === 'juego' && now - e.lastTouch > 6 && now - soloAt > 1.1) {
      const t = e.lastTouch;
      soloAt = now;
      juego.solo();
      e.lastTouch = t;
    }
    // Tironcito para invitar a jalar
    if (e.state === 'closed' && liston.idle && now - e.lastTouch > 4.2) { e.lastTouch = now; liston.nudge(); }

    camera.position.set(tiltShown.x * 0.16 * look.door, cam.y + (0.05 - tiltShown.y * 0.1) * look.door, cam.d);
    camera.lookAt(0, cam.y, 0);
    camera.setViewOffset(e.W, e.H, cam.ox, cam.oy, e.W, e.H);
    camera.updateMatrixWorld();
    draw();
  }
  const draw = () => renderer.render(scene, camera);

  resize();
  box.updateMatrixWorld(true);
  // Compila todos los materiales de una vez y sin congelar la página, también
  // los de piezas que salen después: así no hay tirones a medio recorrido.
  const later: THREE.Object3D[] = [];
  scene.traverse(o => { if (!o.visible) { later.push(o); o.visible = true; } });
  await renderer.compileAsync(scene, camera);
  later.forEach(o => { o.visible = false; });

  if (SHOT) {
    look.far = 0.85;
    setState('closed');
    liston.drop();
    for (let i = 0; i < 900; i++) render(1 / 60);
    html.dataset.ready = '1';
    return;
  }

  // Si el equipo no da, baja la resolución antes que los cuadros. Mide por
  // bloques y descarta el arranque, que siempre trae tirones.
  const BUDGET = 15; // ms por cuadro
  let frames = 0, spent = -1;
  const tick = (_: number, ms: number) => {
    const dt = Math.min(ms / 1000, 0.1);
    spent += dt;
    if (spent > 0) frames++;
    if (spent > 1) {
      if (frames < 44 && dpr > 1) { dpr = Math.max(1, dpr * clamp(Math.sqrt(frames / 56), 0.6, 0.85)); sharpen(); }
      frames = spent = 0;
    }
    muestra(dt, e.W, e.H, dpr);
    render(dt);
  };
  render(1 / 60);
  // Un cuadro escondido con lo de adentro: así ya está en la tarjeta de video al abrir
  caja.within.forEach(o => { o.visible = true; });
  draw();
  caja.within.forEach(o => { o.visible = false; });
  // Un celular modesto empieza ya con la resolución que aguanta, en vez de
  // trabarse primero y bajar después. Cuenta el mejor de varios cuadros.
  if (dpr > 1) {
    const gl = renderer.getContext(), dot = new Uint8Array(4);
    const time = () => { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t; };
    time();
    let best = time();
    for (let i = 0; i < 4 && best > BUDGET; i++) best = Math.min(best, time());
    if (best > BUDGET) { dpr = Math.max(1, dpr * Math.max(0.6, Math.sqrt(BUDGET / best))); sharpen(); render(1 / 60); }
  }
  setState('closed'); // aparece sobre el símbolo
  gsap.ticker.add(tick);
  gsap.delayedCall(0.55, () => { liston.drop(); e.lastTouch = e.now; });
  invite(1.7);

  if (import.meta.env.DEV) Object.assign(window, { __card: { e, caja, luces, liston, juego, interior, render, get dpr() { return dpr; } } });
}
