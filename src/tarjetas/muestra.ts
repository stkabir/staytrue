// El empaque en vivo del formulario: cerrado y con lo que van escogiendo. Se dibuja en
// una esquina del mismo lienzo y se copia; la escena se pinta encima en ese mismo cuadro.
import { gsap } from 'gsap';
import * as THREE from 'three';
import { ADORNOS } from './adornos';
import { FINISHES, SHAPES, type Box, type Finish, type Shape } from './diseno';
import { $ } from './dom';
import { BACK, T, board, doorGeometry, keyGeometry, knotGeometry, shape, silk, skin } from './empaque';
import { tema } from './enlace';
import type { Escena } from './escena';
import { SUN } from './estudio';
import { enVivo } from './formulario';
import { clamp, degToRad } from './taller';

/** Devuelve lo que hay que llamar en cada cuadro. */
export function crearMuestra({ scene, renderer, canvas }: Escena, { sun, rim }: { sun: THREE.Light; rim: THREE.Light }) {
  const frame = $('#f-vista'), view = $<HTMLCanvasElement>('#f-live'), ctx = view.getContext('2d')!, sheet = $<HTMLDialogElement>('#sheet');
  const set = new THREE.Scene(), eye = new THREE.PerspectiveCamera(24, 1, 0.1, 40), model = new THREE.Group(), warm = new THREE.Group();
  const light = new THREE.DirectionalLight('#fff6e8', SUN), edge = new THREE.DirectionalLight('#b794f4', 0.7);
  light.position.copy(sun.position);
  edge.position.copy(rim.position);
  set.environment = scene.environment;
  set.environmentIntensity = 0.75;
  // Un destello que barre la tapa al mecerse: así se nota cuál brilla y cuál no
  const glint = new THREE.DirectionalLight('#fff6e8', 1.1);
  glint.position.set(-0.65, -0.1, 0.75);
  set.add(light, edge, glint, model, warm);

  const { half, velas }: Shape = SHAPES[tema.caja.form], ys = half.map(p => p[1]);
  const top = Math.max(...ys) + (velas ? 0.42 : 0), low = Math.min(...ys);
  const size = { w: Math.max(...half.map(p => p[0])) * 2, h: top - low, y: (top + low) / 2 };
  const side = (f: number) => [doorGeometry(half, f).translate(0, 0, -T), board(shape(half, f), -T - BACK, 0.012, 0).translate(0, 0, BACK)].map(g => new THREE.Mesh(g));
  const left = side(-1), right = side(1), wedge = new THREE.Mesh(keyGeometry()), bow = new THREE.Group(), extras = new THREE.Group();
  bow.add(new THREE.Mesh(knotGeometry()));
  for (const [x, tilt, len] of [[-0.05, -0.42, 0.44], [0.05, 0.3, 0.5]]) { // las dos puntas del listón
    const s = new THREE.Shape([[-0.045, 0], [0.045, 0], [0.062, -len], [0, -len + 0.06], [-0.062, -len]].map(([a, b]) => new THREE.Vector2(a, b)));
    const tail = new THREE.Mesh(new THREE.ShapeGeometry(s));
    tail.position.set(x * 0.6, -0.17, 0.07 + x * 0.2);
    tail.rotation.set(0.05, 0, tilt);
    bow.add(tail);
  }
  model.add(...left, ...right, wedge, bow, extras);
  const paint = (all: THREE.Object3D[], m: THREE.Material) => all.forEach(o => { (o as THREE.Mesh).material = m; });

  let ready = false, now = 0, grab = false, colors = '';
  const spin = { x: 0, y: 0 };
  enVivo.show = (b: Box) => {
    paint(left, skin(b.left, b.finish));
    paint(right, skin(b.right, b.finish));
    paint([wedge], skin(b.key, b.finish, true));
    if (colors !== [b.left, b.right, b.key].join()) {
      colors = [b.left, b.right, b.key].join();
      paint(bow.children, silk(b.key));
      extras.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      const { izq, der, cuerpo } = ADORNOS[b.form](b);
      extras.clear();
      extras.add(izq, der, cuerpo);
    }
    if (ready) { gsap.fromTo(model.scale, { x: 0.93, y: 0.93, z: 0.93 }, { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(2.4)', overwrite: true }); return; }
    if (warm.children.length || !sheet.open) return;
    // La primera vez prepara todas las texturas, para que al cambiarlas no haya tirón
    for (const f of Object.keys(FINISHES) as Finish[]) for (const w of [false, true]) warm.add(new THREE.Mesh(wedge.geometry, skin(b.left, f, w)));
    warm.visible = false;
    void renderer.compileAsync(set, eye).then(() => { ready = true; frame.classList.add('is-live'); });
  };
  view.addEventListener('pointerdown', e => { grab = true; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', e => {
    if (!grab) return;
    spin.y = clamp(spin.y + e.movementX * 0.011, -0.9, 0.9);
    spin.x = clamp(spin.x + e.movementY * 0.011, -0.5, 0.5);
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, () => { grab = false; });

  return (dt: number, W: number, H: number, dpr: number) => {
    if (!ready || !sheet.open) return;
    const w = Math.min(view.clientWidth, W), h = Math.min(view.clientHeight, H), pw = Math.floor(w * dpr), ph = Math.floor(h * dpr);
    if (!pw || !ph) return;
    if (view.width !== pw || view.height !== ph) { view.width = pw; view.height = ph; }
    now += dt;
    if (!grab) { const back = Math.exp(-dt * 0.7); spin.x *= back; spin.y *= back; }
    model.rotation.set(0.12 + Math.sin(now * 0.7) * 0.06 + spin.x, -0.36 + Math.sin(now * 0.9) * 0.3 + spin.y, 0);
    model.position.set(0, -size.y, 0.3);
    const tan = Math.tan(degToRad(eye.fov / 2));
    eye.aspect = w / h;
    eye.position.z = 0.8 + Math.max((size.h * 1.12) / (2 * tan), (size.w * 1.15) / (2 * tan * eye.aspect));
    eye.updateProjectionMatrix();
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.setScissorTest(true);
    renderer.setClearColor(0x000000, 0);
    renderer.render(set, eye);
    ctx.clearRect(0, 0, pw, ph);
    ctx.drawImage(canvas, 0, canvas.height - ph, pw, ph, 0, 0, pw, ph);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    renderer.setClearColor(0x000000, 1);
  };
}
