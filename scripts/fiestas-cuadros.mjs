// Pinta los cuadros que cuelgan dentro de las tarjetas y los guarda en
// public/fiestas/cuadro-<slug>.webp, o en public/tarjetas/ los de las temáticas
// (ver TARJETAS). Cada escena se dibuja con formas simples y
// luego se repinta a pinceladas, de brocha gorda a pincel fino, con relieve.
//
//   node scripts/fiestas-cuadros.mjs              todos
//   node scripts/fiestas-cuadros.mjs pierusa      solo ese
//
// Para un cliente nuevo, agrega su escena en ESCENAS con el mismo slug. Los de año
// nuevo (fuegos, brindis y uvas) se eligen en el formulario de /fiestas/2027/, y los de
// cada temática, en el suyo: su lista está en src/tarjetas/temas.ts.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public');
// Los que van en /tarjetas/; los demás son de /fiestas/
const TARJETAS = ['velitas', 'globos', 'serenata'];

// ── Esto corre dentro de Chrome ──────────────────────────────
function taller() {
  const W = 960, H = 640;
  let seed = 7;
  const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rand = (a, b) => a + R() * (b - a);
  const lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };

  // Formas
  const fondo = (g, stops, y0 = 0, y1 = H) => { const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => l.addColorStop(o, c)); g.fillStyle = l; g.fillRect(0, y0, W, y1 - y0); };
  const poli = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  const caja = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const disco = (g, c, x, y, r, ry = r) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
  const luz = (g, c, x, y, r, a = 1) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c); l.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const estrellas = (g, n, y1) => { for (let i = 0; i < n; i++) disco(g, ['#fff3d6', '#cfd8ff', '#ffe0a0'][i % 3], rand(0, W), rand(0, y1), rand(1.6, 4)); };
  const lomas = (g, c, y, amp, k, f = 0) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x * k + f) * amp + Math.sin(x * k * 2.7 + f * 2) * amp * 0.35); g.lineTo(W, H); g.fill(); };
  const pino = (g, x, y, h, c, nieve) => { for (let i = 0; i < 4; i++) { const w = h * (0.13 + i * 0.075), t = y - h + (h * i) / 4.6; poli(g, c, [x, t], [x + w, t + h * 0.36], [x - w, t + h * 0.36]); if (nieve) poli(g, nieve, [x, t], [x + w * 0.42, t + h * 0.16], [x + w * 0.1, t + h * 0.13], [x - w * 0.4, t + h * 0.17]); } };
  const cruz = (g, x, y, r, c = '#fff6dc') => { luz(g, 'rgba(255,226,150,.9)', x, y, r * 2.6, 0.9); poli(g, c, [x, y - r * 1.5], [x + r * 0.16, y - r * 0.16], [x + r, y], [x + r * 0.16, y + r * 0.16], [x, y + r * 1.5], [x - r * 0.16, y + r * 0.16], [x - r, y], [x - r * 0.16, y - r * 0.16]); };

  const ESCENAS = {
    // Agaves bajo la luna de Oaxaca
    'tierra-mistica'(g) {
      fondo(g, [[0, '#101736'], [0.45, '#3a2560'], [0.72, '#b2543a'], [1, '#e79a4a']], 0, 430);
      estrellas(g, 46, 220);
      luz(g, 'rgba(255,220,150,.8)', 690, 150, 230, 0.7);
      disco(g, '#ffe9b8', 690, 150, 66); disco(g, '#f3cf8d', 672, 138, 15); disco(g, '#f3cf8d', 708, 170, 20); disco(g, '#f3cf8d', 712, 128, 9);
      lomas(g, '#4a2a5c', 345, 42, 0.008, 1); lomas(g, '#5f2c3f', 400, 26, 0.012, 3); lomas(g, '#7a3b26', 455, 14, 0.01, 0);
      for (let f = 0; f < 5; f++) for (let i = 0; i < 9 + f; i++) { const x = (i + 0.5 * (f % 2)) * (W / (8 + f * 0.2)) - 20, y = 452 + f * 17, s = 15 + f * 6; for (let k = 0; k < 7; k++) { const a = Math.PI + (k + 0.5) / 7 * Math.PI; poli(g, k % 2 ? '#3d7a74' : '#2c5a62', [x - s * 0.13, y], [x + Math.cos(a) * s, y + Math.sin(a) * s], [x + s * 0.13, y]); } }
      const agave = (x, y, s) => { for (let v = 0; v < 2; v++) for (let k = 0; k < 13 - v * 4; k++) { const n = 13 - v * 4, a = Math.PI * 1.02 + (k / (n - 1)) * Math.PI * 0.96, l = s * (v ? 0.78 : 1) * (0.86 + 0.2 * Math.sin(k * 2.1)); const px = -Math.sin(a), py = Math.cos(a), mx = x + Math.cos(a) * l * 0.42, my = y + Math.sin(a) * l * 0.42, w = s * 0.085; poli(g, ['#2f7f78', '#3f9c8b', '#276a70'][k % 3], [x - px * w * 0.6, y - py * w * 0.6], [mx - px * w, my - py * w], [x + Math.cos(a) * l, y + Math.sin(a) * l], [mx + px * w, my + py * w], [x + px * w * 0.6, y + py * w * 0.6]); poli(g, '#9fdcc0', [mx - px * w, my - py * w], [x + Math.cos(a) * l, y + Math.sin(a) * l], [mx - px * w * 0.45, my - py * w * 0.45]); } };
      agave(250, 610, 235); agave(800, 640, 175);
    },
    // Una planta industrial al atardecer
    'pierusa'(g) {
      fondo(g, [[0, '#2b3a78'], [0.35, '#8a4a80'], [0.62, '#ee7b3f'], [0.8, '#ffc45e'], [1, '#ffdf96']], 0, 470);
      for (let i = 0; i < 16; i++) disco(g, ['#f0935a', '#a65a86', '#ffb66b', '#6a4a8c'][i % 4], rand(0, W), rand(50, 270), rand(70, 170), rand(8, 20));
      luz(g, 'rgba(255,236,170,1)', 560, 385, 260, 0.9); disco(g, '#fff6cf', 560, 385, 46);
      lomas(g, '#6c4270', 432, 20, 0.007, 2);
      const torre = (x, w, y, c, l) => { caja(g, c, x, y, w, 520 - y); caja(g, l, x + w * 0.72, y, w * 0.28, 520 - y); for (let k = y + 26; k < 500; k += 46) caja(g, '#2a1c3c', x - 7, k, w + 14, 6); };
      torre(120, 40, 120, '#3b2950', '#ff9d55'); torre(196, 26, 205, '#46305c', '#ffb066'); torre(262, 54, 165, '#33244a', '#ff9d55');
      torre(400, 30, 235, '#412c57', '#ffb066'); torre(690, 46, 140, '#33244a', '#e87f4c'); torre(766, 28, 220, '#46305c', '#ff9d55'); torre(846, 40, 180, '#3b2950', '#e87f4c');
      for (const [x, y] of [[140, 112], [712, 132]]) for (let i = 0; i < 9; i++) disco(g, ['#d99aa0', '#b77a9a', '#f0b48a'][i % 3], x + i * 20 + rand(-5, 5), y - i * 11, 14 + i * 4.5, 10 + i * 3);
      for (const [x, r] of [[350, 46], [470, 38], [620, 44]]) { disco(g, '#4b3462', x, 490, r); disco(g, '#ff9d55', x + r * 0.35, 478, r * 0.42, r * 0.6); }
      caja(g, '#2a1c3c', 0, 500, W, 30);
      for (const y of [330, 372, 440]) caja(g, '#2a1c3c', 120, y, 330, 8); caja(g, '#2a1c3c', 690, 320, 190, 8); caja(g, '#2a1c3c', 690, 400, 190, 8);
      for (let i = 0; i < 80; i++) { const x = R() < 0.55 ? rand(110, 460) : rand(680, 900), y = rand(215, 505); disco(g, i % 4 ? '#ffe08a' : '#9ff0d0', x, y, rand(3, 5.5)); }
      fondo(g, [[0, '#4a2c52'], [1, '#1d1530']], 530, H);
      for (let i = 0; i < 60; i++) { const x = 560 + rand(-1, 1) * 130, y = rand(535, 630); caja(g, i % 2 ? '#ffb45e' : '#ffe09a', x, y, rand(24, 80), 4); }
    },
    // La casa ya encendida, esperando a la familia
    'maxxum'(g) {
      fondo(g, [[0, '#131c44'], [0.55, '#4a3b7a'], [1, '#d88a6a']], 0, 440);
      estrellas(g, 34, 200); cruz(g, 170, 96, 26);
      lomas(g, '#2d2a55', 385, 22, 0.009, 1);
      for (const [x, h] of [[52, 250], [120, 190], [872, 270], [932, 200]]) pino(g, x, 470, h, '#1c4a40');
      caja(g, '#efe3cd', 250, 200, 440, 112); caja(g, '#cdbba0', 250, 298, 440, 14);
      caja(g, '#a9683c', 220, 182, 500, 22);
      caja(g, '#ffd27a', 282, 222, 170, 72); caja(g, '#ffc35c', 486, 222, 178, 72); for (const x of [366, 574]) caja(g, '#7a4a30', x, 222, 7, 72);
      caja(g, '#e4d5ba', 180, 330, 620, 140); caja(g, '#a9683c', 160, 312, 660, 22);
      caja(g, '#ffce70', 214, 350, 236, 112); caja(g, '#ffe3a0', 230, 368, 80, 94); caja(g, '#6a3a26', 480, 352, 74, 118); caja(g, '#ffc35c', 584, 350, 184, 112);
      for (const x of [292, 370, 644, 706]) caja(g, '#7a4a30', x, 350, 7, 112);
      pino(g, 412, 462, 96, '#1f6a4c'); for (let i = 0; i < 9; i++) disco(g, ['#ff6a5a', '#fff0b0', '#b794f4'][i % 3], 412 + rand(-22, 22), 392 + i * 7, 4.5);
      for (let i = 0; i <= 30; i++) disco(g, ['#ffe08a', '#7ff0c0', '#d0a8ff'][i % 3], 166 + i * 21.6, 340 + Math.sin(i * 1.05) * 7, 5);
      disco(g, '#2d7a58', 517, 390, 22); disco(g, '#6a3a26', 517, 390, 11); disco(g, '#e0483c', 517, 412, 6);
      caja(g, '#c9b591', 0, 470, W, 26);
      fondo(g, [[0, '#2a5a86'], [1, '#14244e']], 496, H);
      for (let i = 0; i < 90; i++) { const x = rand(200, 780); caja(g, ['#ffcf73', '#ffb35a', '#6fb4c8'][i % 3], x, rand(500, 626), rand(30, 100), 5); }
    },
    // El instituto al anochecer
    'iscytec'(g) {
      fondo(g, [[0, '#0e1f55'], [0.6, '#34549a'], [1, '#f0a868']], 0, 450);
      estrellas(g, 34, 210); cruz(g, 742, 92, 28);
      lomas(g, '#22386e', 400, 18, 0.008, 2);
      poli(g, '#e9dcc0', [230, 230], [480, 128], [730, 230]); poli(g, '#c7b48e', [286, 222], [480, 146], [674, 222]);
      disco(g, '#f7b51c', 480, 194, 25); disco(g, '#173a86', 480, 194, 17);
      caja(g, '#f2e7cf', 216, 230, 528, 24);
      caja(g, '#dccba6', 110, 270, 740, 190); caja(g, '#f2e7cf', 100, 254, 760, 20); caja(g, '#b98f58', 236, 254, 488, 206);
      for (const x of [140, 188, 742, 790]) for (const y of [290, 372]) { caja(g, '#ffd06a', x, y, 34, 58); caja(g, '#7a5a3a', x + 15, y, 4, 58); }
      for (const x of [300, 372, 556, 628]) caja(g, '#ffcf66', x - 6, 286, 42, 150);
      caja(g, '#fff0bb', 440, 296, 80, 164); caja(g, '#7a5a3a', 477, 296, 6, 164);
      for (let i = 0; i < 7; i++) { const x = 238 + i * 78.5; caja(g, '#fbf3df', x, 254, 20, 206); caja(g, '#cdb98f', x + 14, 254, 6, 206); }
      for (let i = 0; i < 4; i++) caja(g, i % 2 ? '#d3c39d' : '#efe2c4', 214 - i * 18, 460 + i * 13, 532 + i * 36, 13);
      for (const [x, s] of [[52, 1], [906, 1.08]]) { caja(g, '#5a3d2c', x - 8, 380, 16, 120); for (let i = 0; i < 16; i++) disco(g, ['#2f7a55', '#245f4c', '#4f9a62'][i % 3], x + rand(-52, 52) * s, 340 + rand(-74, 46), rand(20, 38)); for (let i = 0; i < 16; i++) disco(g, i % 2 ? '#ffe08a' : '#d0a8ff', x + rand(-60, 60), 340 + rand(-80, 50), 4.5); }
      fondo(g, [[0, '#3f7a56'], [1, '#17382f']], 512, H);
      poli(g, '#ead6a8', [430, 512], [530, 512], [690, H], [270, H]);
      for (const [x, y, s, c] of [[404, 560, 1, '#8a2f6a'], [448, 566, 0.94, '#f7b51c'], [580, 552, 0.9, '#1d4aa0']]) { caja(g, c, x - 12 * s, y - 34 * s, 24 * s, 42 * s); disco(g, '#5a3a2a', x, y - 46 * s, 11 * s); caja(g, '#1c2340', x - 10 * s, y + 6 * s, 8 * s, 30 * s); caja(g, '#1c2340', x + 2 * s, y + 6 * s, 8 * s, 30 * s); }
    },
    // El Cerro de la Silla, con el trazo de su logo, y la estrella del norte
    'cumbre-norte'(g) {
      fondo(g, [[0, '#0b1440'], [0.5, '#3a2f7c'], [0.8, '#c0688a'], [1, '#f5ab78']], 0, 540);
      estrellas(g, 60, 200); cruz(g, 578, 92, 38);
      poli(g, '#5a5596', [0, 470], [0, 400], [110, 372], [210, 400], [330, 470]); poli(g, '#5a5596', [640, 470], [800, 392], [890, 372], [W, 396], [W, 470]);
      const K = 3.2, X = 70, Y = 186;
      const falda = [[8, 86.6], [70.6, 24], [88.2, 17.9], [111.4, 31.7], [117, 33.5], [123, 32.1], [140.8, 23.3], [157.5, 8], [159.5, 8], [161.5, 26.2], [166, 30.3], [170.5, 26.9], [173.3, 17.5], [178.6, 17.5], [194.3, 31.7], [198.8, 29.4], [248, 82]].map(([x, y]) => [X + x * K, Y + y * K]);
      poli(g, '#27407a', [0, 520], ...falda, [W, 520]);
      g.save(); g.translate(X, Y); g.scale(K, K);
      const nieve = g.createLinearGradient(0, 8, 0, 88); nieve.addColorStop(0, '#fffdf6'); nieve.addColorStop(0.55, '#e6e9fb'); nieve.addColorStop(1, '#a9b9ea');
      g.fillStyle = nieve;
      g.fill(new Path2D('M8 86.63L70.6 24.03L88.15 17.92L111.43 31.71A12.21 12.21 0 0 0 123.12 32.12L140.82 23.27L157.47 8L159.45 8L161.54 26.16A4.58 4.58 0 0 0 170.48 26.94L173.27 17.54L178.61 17.54L194.26 31.66L198.84 29.37L248 82.05Q212.58 68.31 188.15 45.4Q194.26 59.15 203.42 74.41Q186.63 63.73 166.02 46.17Q162.96 54.56 164.49 65.25Q156.09 54.56 156.09 22.5Q148.46 51.51 102.66 71.36Q116.4 60.67 119.45 47.69Q104.18 66.78 58.38 77.47Q81.28 57.62 88.92 29.37Q58.38 69.83 8 86.63Z'));
      g.restore();
      lomas(g, '#a9b8e8', 484, 12, 0.009, 1); lomas(g, '#dfe6ff', 514, 14, 0.007, 3);
      for (const [x, y, h] of [[52, 546, 170], [122, 566, 126], [196, 536, 92], [786, 544, 112], [850, 568, 176], [926, 552, 142]]) pino(g, x, y, h, '#1d4a4c', '#e8f0ff');
      g.save(); g.translate(-62, 26);
      luz(g, 'rgba(255,190,90,.9)', 520, 520, 130, 0.8);
      caja(g, '#7a4630', 466, 490, 112, 62); poli(g, '#f4f4ff', [448, 494], [522, 436], [596, 494]); poli(g, '#5c3324', [474, 494], [522, 456], [570, 494]);
      caja(g, '#ffd77c', 484, 508, 28, 26); caja(g, '#ffd77c', 538, 504, 26, 48); caja(g, '#5c3324', 560, 444, 12, 30);
      g.restore();
      for (let i = 0; i < 26; i++) caja(g, i % 2 ? '#ffd9a0' : '#b8c6f2', rand(320, 620), rand(584, 634), rand(30, 90), 5);
    },
    // Nochebuenas: el cuadro de las tarjetas sin empresa
    'nochebuena'(g) {
      fondo(g, [[0, '#2a1450'], [0.6, '#46246e'], [1, '#6a3a5c']], 0, 470); luz(g, 'rgba(255,190,110,.9)', 470, 240, 380, 0.6);
      fondo(g, [[0, '#a3673a'], [1, '#5a3222']], 470, H);
      disco(g, '#4a281e', 500, 560, 190, 28);
      poli(g, '#0f8a66', [366, 400], [594, 400], [560, 566], [400, 566]); poli(g, '#4fd0a0', [382, 400], [430, 400], [440, 566], [410, 566]); caja(g, '#12a074', 352, 388, 256, 30); caja(g, '#f4d489', 372, 470, 210, 14);
      const hoja = (x, y, a, l, w, c) => { const X = Math.cos(a), Y = Math.sin(a); poli(g, c, [x, y], [x + X * l * 0.45 - Y * w, y + Y * l * 0.45 + X * w], [x + X * l, y + Y * l], [x + X * l * 0.45 + Y * w, y + Y * l * 0.45 - X * w]); };
      const flor = (x, y, s) => { for (let k = 0; k < 7; k++) hoja(x, y, k * 0.9 + 0.3, s * 1.18, s * 0.26, k % 2 ? '#1f6a4a' : '#2f8a5c'); for (let k = 0; k < 8; k++) { hoja(x, y, k * 0.785, s, s * 0.24, k % 2 ? '#c3202f' : '#e0333a'); hoja(x, y, k * 0.785, s * 0.9, s * 0.07, '#ff7a66'); } for (let k = 0; k < 6; k++) hoja(x, y, k * 1.047 + 0.4, s * 0.55, s * 0.17, '#f2524a'); for (let k = 0; k < 7; k++) disco(g, k % 2 ? '#ffd24a' : '#c8e06a', x + Math.cos(k) * s * 0.1, y + Math.sin(k) * s * 0.1, s * 0.06); };
      flor(340, 330, 112); flor(622, 318, 118); flor(400, 190, 98); flor(560, 172, 96); flor(480, 290, 138);
      caja(g, '#f6ecd0', 742, 372, 46, 150); caja(g, '#d9c69a', 776, 372, 12, 150); luz(g, 'rgba(255,200,100,1)', 765, 330, 170, 1); poli(g, '#ffe9a0', [765, 292], [780, 340], [765, 366], [750, 340]);
      for (const [x, y, c] of [[190, 540, '#e8892f'], [250, 560, '#f0a03c'], [216, 508, '#f5ae4a']]) { disco(g, c, x, y, 34); disco(g, '#ffd58a', x - 10, y - 12, 9); }
    },
    // ── Año nuevo: los tres que se pueden elegir en /fiestas/2027/ ──
    // Fuegos artificiales sobre el mar, con la costa encendida
    'fuegos'(g) {
      fondo(g, [[0, '#0a0f35'], [0.55, '#2a1f66'], [1, '#7a3f7c']], 0, 430);
      estrellas(g, 34, 230);
      const cohete = (x, y, r, a, b) => {
        luz(g, a, x, y, r * 1.5, 0.5);
        g.lineCap = 'round';
        for (let k = 0; k < 18; k++) {
          const t = (k / 18) * 6.283 + r, l = r * (k % 2 ? 1 : 0.84), X = x + Math.cos(t) * l, Y = y + Math.sin(t) * l + r * 0.1;
          g.strokeStyle = k % 2 ? a : b; g.lineWidth = r * 0.055;
          g.beginPath(); g.moveTo(x + Math.cos(t) * r * 0.2, y + Math.sin(t) * r * 0.2); g.quadraticCurveTo(x + Math.cos(t) * l * 0.65, y + Math.sin(t) * l * 0.65 - r * 0.05, X, Y); g.stroke();
          disco(g, '#fff6dc', X, Y, r * 0.05);
        }
        for (let k = 0; k < 10; k++) { const t = (k / 10) * 6.283 + 0.2; disco(g, b, x + Math.cos(t) * r * 0.48, y + Math.sin(t) * r * 0.48, r * 0.04); }
        disco(g, '#fffbe8', x, y, r * 0.1);
      };
      const estela = (x, y, x1, c) => { g.strokeStyle = c; g.lineWidth = 4; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x1, 420); g.quadraticCurveTo(x1, y + 130, x, y + 20); g.stroke(); g.globalAlpha = 1; };
      estela(500, 168, 520, '#ffd58a'); estela(250, 236, 290, '#ff9fc0'); estela(748, 226, 716, '#8ff0cd');
      cohete(500, 168, 150, '#ffc04a', '#ffe9a8'); cohete(250, 226, 104, '#ff5f8a', '#ffb0c8'); cohete(748, 216, 116, '#34d8a0', '#b4ffe0'); cohete(886, 88, 62, '#a878ff', '#dcc4ff'); cohete(94, 92, 58, '#6fa8ff', '#c8e0ff');
      // La zona hotelera, baja, sobre el horizonte
      let x = 330; for (const [w, h] of [[46, 34], [38, 58], [58, 42], [30, 76], [52, 50], [40, 88], [60, 46], [36, 64], [56, 38], [44, 70], [62, 44], [40, 56], [70, 30]]) { caja(g, '#1c1440', x, 432 - h, w, h); for (let i = x + 7; i < x + w - 8; i += 12) for (let j = 432 - h + 8; j < 424; j += 13) if (R() < 0.68) caja(g, R() < 0.8 ? '#ffd27a' : '#fff3d0', i, j, 6, 7); x += w + 3; }
      fondo(g, [[0, '#3a2a70'], [0.4, '#1d3a72'], [1, '#0f5a78']], 430, H);
      const brillo = (x, w, c, n) => { for (let i = 0; i < n; i++) { const y = 438 + (i / n) * 165, s = 0.35 + (y - 430) / 170; g.globalAlpha = 0.9 - (i / n) * 0.45; caja(g, c[i % c.length], x + rand(-w, w) * s - 20 * s, y, rand(26, 74) * s, 5); } g.globalAlpha = 1; };
      brillo(500, 74, ['#ffc04a', '#ffe9a8', '#ff9d4a'], 46); brillo(250, 56, ['#ff5f8a', '#ffb0c8'], 28); brillo(748, 62, ['#34d8a0', '#b4ffe0'], 32); brillo(884, 40, ['#a878ff', '#dcc4ff'], 16); brillo(100, 40, ['#6fa8ff', '#c8e0ff'], 14);
      // Arena, espuma y una palmera
      g.fillStyle = '#e9f4ee'; g.beginPath(); g.moveTo(0, 562); g.bezierCurveTo(240, 566, 420, 612, 640, 620); g.lineTo(700, H); g.lineTo(0, H); g.fill();
      g.fillStyle = '#b98a68'; g.beginPath(); g.moveTo(0, 574); g.bezierCurveTo(230, 580, 400, 622, 600, 632); g.lineTo(620, H); g.lineTo(0, H); g.fill();
      g.strokeStyle = '#2a1830'; g.lineWidth = 17; g.beginPath(); g.moveTo(58, 640); g.quadraticCurveTo(66, 480, 122, 356); g.stroke();
      for (const [a, l] of [[-2.9, 118], [-2.35, 108], [-1.75, 92], [-1.1, 104], [-0.45, 126], [0.15, 120], [2.8, 108]]) { const X = 122 + Math.cos(a) * l, Y = 356 + Math.sin(a) * l * 0.6 + 40; g.strokeStyle = '#17382f'; g.lineWidth = 15; g.beginPath(); g.moveTo(122, 356); g.quadraticCurveTo(122 + Math.cos(a) * l * 0.6, 338 + Math.sin(a) * l * 0.95, X, Y); g.stroke(); g.strokeStyle = '#2f7a55'; g.lineWidth = 6; g.beginPath(); g.moveTo(122, 353); g.quadraticCurveTo(122 + Math.cos(a) * l * 0.6, 332 + Math.sin(a) * l * 0.95, X, Y - 4); g.stroke(); }
      disco(g, '#5a3222', 114, 370, 11); disco(g, '#6f4028', 133, 372, 11);
    },
    // Dos copas que chocan a medianoche
    'brindis'(g) {
      fondo(g, [[0, '#1a1040'], [0.6, '#46246e'], [1, '#8a4a5c']], 0, 520);
      for (let i = 0; i < 26; i++) { const x = rand(0, W), y = rand(20, 440), r = rand(16, 44), c = ['rgba(255,190,90,1)', 'rgba(90,220,170,1)', 'rgba(190,140,255,1)'][i % 3]; luz(g, c, x, y, r * 1.7, 0.3); g.globalAlpha = 0.28; disco(g, c, x, y, r); g.globalAlpha = 1; }
      luz(g, 'rgba(255,205,120,1)', 480, 200, 330, 0.75);
      fondo(g, [[0, '#6a3a2c'], [1, '#33182a']], 520, H);
      for (let i = 0; i < 34; i++) { g.globalAlpha = 0.5; caja(g, i % 2 ? '#d88a4a' : '#9a5638', rand(240, 700), rand(528, 632), rand(30, 100), 5); g.globalAlpha = 1; }
      const copa = (x, y, a, f) => {
        g.save(); g.translate(x, y); g.rotate(a); g.scale(f, 1);
        const vaso = t => { g.beginPath(); g.moveTo(-58, t); g.bezierCurveTo(-64, 90, -50, 178, -8, 208); g.lineTo(8, 208); g.bezierCurveTo(50, 178, 64, 90, 58, t); g.closePath(); };
        caja(g, '#e8dcf4', -5, 204, 10, 150); caja(g, '#ffffff', -4, 204, 4, 150);
        disco(g, '#cdbce4', 0, 358, 62, 12); disco(g, '#fff6ff', 0, 354, 50, 7);
        g.globalAlpha = 0.42; g.fillStyle = '#e6d8ff'; vaso(-46); g.fill(); g.globalAlpha = 1;
        const vino = g.createLinearGradient(0, 20, 0, 208); vino.addColorStop(0, '#ffe489'); vino.addColorStop(0.5, '#f9b93a'); vino.addColorStop(1, '#d9801e');
        g.save(); vaso(-46); g.clip(); g.fillStyle = vino; g.save(); g.rotate(-a * f); g.fillRect(-140, 26, 280, 260); g.fillStyle = '#fff6cf'; g.fillRect(-140, 20, 280, 13); g.restore();
        for (let i = 0; i < 26; i++) disco(g, '#fffbe0', rand(-40, 40), rand(46, 190), rand(2.5, 5.5));
        g.globalAlpha = 0.75; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.moveTo(-43, -24); g.bezierCurveTo(-47, 80, -38, 140, -20, 176); g.stroke(); g.globalAlpha = 1; g.restore();
        g.strokeStyle = '#fbf3ff'; g.lineWidth = 5; vaso(-46); g.stroke();
        g.restore();
      };
      copa(406, 186, 0.27, 1); copa(554, 186, -0.27, 1);
      for (let i = 0; i < 15; i++) { const a = -Math.PI * (0.12 + (0.76 * i) / 14), r = rand(70, 165); disco(g, i % 3 ? '#ffd76a' : '#fff6d0', 480 + Math.cos(a) * r, 150 + Math.sin(a) * r * 0.85, rand(4, 9)); }
      cruz(g, 480, 134, 46);
      for (let i = 0; i < 70; i++) { const x = rand(20, 940), y = rand(16, 505); if (Math.abs(x - 480) < 215 && y > 105) continue; g.save(); g.translate(x, y); g.rotate(rand(0, 3)); caja(g, ['#ffd24a', '#34d8a0', '#c79bff', '#ff7d9a', '#fff3d6'][i % 5], -8, -4, 16, 8); g.restore(); }
    },
    // Las doce uvas, con el reloj a punto de dar las doce
    'uvas'(g) {
      fondo(g, [[0, '#0f3a40'], [0.65, '#14564f'], [1, '#1c4a44']], 0, 480);
      luz(g, 'rgba(255,205,120,1)', 330, 220, 350, 0.55);
      fondo(g, [[0, '#9a5c34'], [1, '#4a2620']], 480, H);
      // Reloj
      disco(g, '#0a2a2c', 336, 246, 196); disco(g, '#8a5a1c', 326, 234, 194); disco(g, '#e0a940', 326, 234, 186); disco(g, '#8a5a1c', 326, 234, 166); disco(g, '#fbf1d6', 326, 234, 158);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; g.save(); g.translate(326, 234); g.rotate(a); caja(g, k % 3 ? '#7a5a3a' : '#3b1a55', k % 3 ? -4 : -8, -146, k % 3 ? 8 : 16, k % 3 ? 22 : 34); g.restore(); }
      const mano = (a, l, w, c) => { g.save(); g.translate(326, 234); g.rotate(a); poli(g, c, [-w, 18], [-w * 0.7, -l * 0.8], [0, -l], [w * 0.7, -l * 0.8], [w, 18]); g.restore(); };
      mano(-0.03, 84, 12, '#3b1a55'); mano(-0.36, 136, 8, '#3b1a55'); disco(g, '#c3202f', 326, 234, 15); disco(g, '#ffd27a', 322, 230, 5);
      // Copa ancha con doce uvas
      disco(g, '#3a1c1a', 694, 598, 150, 20);
      caja(g, '#e2efe6', 681, 470, 16, 116); caja(g, '#ffffff', 684, 470, 5, 116); disco(g, '#c4dcd2', 689, 592, 84, 14); disco(g, '#f6fffa', 689, 587, 68, 8);
      g.globalAlpha = 0.36; g.fillStyle = '#dff6ea'; g.beginPath(); g.moveTo(548, 282); g.bezierCurveTo(548, 420, 610, 478, 689, 478); g.bezierCurveTo(768, 478, 830, 420, 830, 282); g.fill(); g.globalAlpha = 1;
      const uva = (x, y) => { disco(g, '#4f7a24', x + 2, y + 3, 34, 37); disco(g, '#8fbe3c', x, y, 32, 35); disco(g, '#b9dd62', x - 6, y - 8, 20, 22); disco(g, '#f4ffd0', x - 12, y - 15, 7, 9); };
      for (const [x, y] of [[689, 432], [634, 398], [744, 398], [689, 372], [592, 342], [786, 342], [640, 330], [738, 330], [689, 304], [606, 276], [772, 276], [660, 252]]) uva(x, y);
      g.strokeStyle = '#6a4a26'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(672, 222); g.quadraticCurveTo(684, 186, 716, 172); g.stroke();
      poli(g, '#2f8a4c', [700, 196], [742, 150], [800, 152], [790, 200], [744, 216]); poli(g, '#58b866', [706, 194], [750, 168], [794, 158], [760, 188]);
      g.strokeStyle = '#f2fff8'; g.lineWidth = 6; g.beginPath(); g.moveTo(548, 282); g.bezierCurveTo(548, 420, 610, 478, 689, 478); g.bezierCurveTo(768, 478, 830, 420, 830, 282); g.stroke();
      g.globalAlpha = 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.moveTo(566, 320); g.bezierCurveTo(572, 384, 596, 420, 624, 440); g.stroke(); g.globalAlpha = 1;
      // Serpentina y confeti sobre la mesa
      for (const [c, y, f] of [['#c79bff', 548, 0], ['#ffc24a', 584, 1.6]]) { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); for (let i = 0; i <= 60; i++) { const x = 40 + i * 7.6, Y = y + Math.sin(i * 0.42 + f) * 17; i ? g.lineTo(x, Y) : g.moveTo(x, Y); } g.stroke(); }
      for (let i = 0; i < 26; i++) disco(g, ['#ffd24a', '#ff7d9a', '#7ff0c0', '#fff3d6'][i % 4], rand(30, 930), rand(506, 630), rand(5, 8), rand(3, 5));
    },
    // ── Cumpleaños: los tres de /tarjetas/cumple/ ──
    // El pastel con las velas encendidas, a punto de pedir el deseo
    'velitas'(g) {
      fondo(g, [[0, '#2b1457'], [0.6, '#5a2468'], [1, '#8a3f62']], 0, 470);
      luz(g, 'rgba(255,190,100,1)', 480, 150, 430, 0.75);
      for (let i = 0; i < 9; i++) { const x = 40 + i * 110, y = 44 + Math.sin((i / 8) * 3.14) * 46; poli(g, ['#ff6fb5', '#ffb63d', '#34d8a0', '#8b7bff'][i % 4], [x - 36, y], [x + 36, y + 3], [x, y + 66]); }
      g.strokeStyle = '#f4e6c8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 40); g.quadraticCurveTo(480, 138, W, 40); g.stroke();
      fondo(g, [[0, '#a8603a'], [1, '#532a26']], 470, H);
      disco(g, '#431f22', 480, 578, 330, 34);
      disco(g, '#d9cdb4', 480, 566, 318, 32); disco(g, '#fbf5e4', 480, 558, 306, 28);
      const piso = (x, y, w, h, c, l, d) => {
        caja(g, c, x - w, y, w * 2, h); disco(g, c, x, y + h, w, w * 0.09); caja(g, l, x - w * 0.86, y, w * 0.3, h + 6); caja(g, d, x + w * 0.62, y, w * 0.38, h + 4);
        disco(g, '#fff4dc', x, y, w * 1.02, w * 0.14);
        const n = Math.round(w / 21); for (let i = 0; i <= n; i++) { const X = x - w + (i / n) * w * 2, L = 24 + 25 * Math.abs(Math.sin(i * 2.3)); caja(g, '#fff4dc', X - 11, y, 22, L); disco(g, '#fff4dc', X, y + L, 11, 12); disco(g, '#ffffff', X - 4, y + L - 3, 4, 6); }
      };
      piso(480, 400, 230, 136, '#e2558f', '#ff86b4', '#b8366f');
      piso(480, 268, 152, 118, '#7a38c4', '#a066e8', '#55208f');
      for (let i = 0; i < 40; i++) { const up = i % 3 === 0, w = up ? 128 : 205; caja(g, ['#ffd24a', '#34d8a0', '#6fa8ff', '#fff3d6'][i % 4], 480 + rand(-w, w), up ? rand(326, 374) : rand(462, 524), 13, 7); }
      for (let i = 0; i < 11; i++) disco(g, i % 2 ? '#d81f3a' : '#ff5f6b', 480 - 205 + i * 41, 398, 15, 14);
      for (let i = 0; i < 7; i++) {
        const x = 480 - 108 + i * 36, y = 262 + Math.abs(i - 3) * -3;
        caja(g, ['#ff7dbb', '#6fd8ff', '#ffd24a'][i % 3], x - 7, y - 84, 14, 84); for (let k = 0; k < 3; k++) caja(g, '#fffaf0', x - 7, y - 74 + k * 25, 14, 9);
        luz(g, 'rgba(255,190,80,1)', x, y - 108, 62, 0.8); poli(g, '#ff9d2e', [x, y - 142], [x + 13, y - 104], [x, y - 86], [x - 13, y - 104]); poli(g, '#fff6cf', [x, y - 126], [x + 6, y - 103], [x, y - 92], [x - 6, y - 103]);
      }
      for (const [x, y, w, h, c, l] of [[108, 456, 118, 104, '#12a07a', '#ffd24a'], [806, 470, 104, 92, '#2f6fe0', '#ff86b4']]) { caja(g, c, x, y, w, h); caja(g, 'rgba(0,0,0,.2)', x + w * 0.7, y, w * 0.3, h); caja(g, l, x + w * 0.42, y, w * 0.16, h); caja(g, l, x - 6, y - 2, w + 12, 20); disco(g, l, x + w * 0.34, y - 16, 23, 15); disco(g, l, x + w * 0.66, y - 16, 23, 15); }
      for (let i = 0; i < 44; i++) disco(g, ['#ffd24a', '#ff7dbb', '#7ff0c0', '#c79bff'][i % 4], rand(20, 940), rand(588, 634), rand(5, 9), rand(3, 5));
    },
    // Un racimo de globos sobre un pueblo de tejados
    'globos'(g) {
      fondo(g, [[0, '#3f8fd0'], [0.55, '#9fd2e6'], [1, '#ffe2ac']], 0, 470);
      for (const [x, y, s] of [[150, 120, 1], [820, 190, 1.15], [640, 70, 0.7], [70, 300, 0.7]]) for (let i = 0; i < 7; i++) disco(g, i % 3 ? '#ffffff' : '#e3eef6', x + (i - 3) * 27 * s, y + Math.sin(i * 1.7) * 11 * s, 34 * s, 22 * s);
      lomas(g, '#6fa6a0', 418, 26, 0.008, 1); lomas(g, '#4f8f68', 462, 16, 0.011, 2.4);
      for (let i = 0; i < 12; i++) {
        const x = i * 84 - 30, h = 54 + ((i * 37) % 44), y = 574 - h;
        caja(g, ['#f6d9a0', '#f2a07a', '#f7ecd2', '#8fc7c0', '#f0b9c0'][i % 5], x, y, 80, h + 40); caja(g, 'rgba(60,20,60,.16)', x + 56, y, 24, h + 40);
        poli(g, '#b4492f', [x - 7, y + 4], [x + 13, y - 25], [x + 67, y - 25], [x + 87, y + 4]); poli(g, '#d9684a', [x - 7, y + 4], [x + 13, y - 25], [x + 30, y - 25], [x + 14, y + 4]);
        caja(g, '#5a3a52', x + 14, y + 20, 16, 22); caja(g, '#ffd98a', x + 46, y + 20, 16, 22);
      }
      caja(g, '#fbf1da', 770, 356, 62, 180); caja(g, '#dcc9a4', 812, 356, 20, 180); poli(g, '#e07a4a', [760, 358], [801, 296], [842, 358]); disco(g, '#5a3a52', 798, 392, 13, 18); caja(g, '#fff6dc', 799, 268, 5, 30); caja(g, '#fff6dc', 792, 277, 19, 5);
      fondo(g, [[0, '#7a9a4a'], [1, '#3f6a3c']], 588, H);
      for (let i = 0; i < 60; i++) disco(g, ['#ff7dbb', '#ffd24a', '#fff3d6', '#c79bff'][i % 4], rand(0, W), rand(596, 636), rand(4, 8));
      const X = 440, Y = 560, all = [[330, 250, 62, '#8b45f0'], [545, 238, 64, '#1fae7e'], [385, 148, 62, '#ffb02e'], [500, 126, 60, '#ff5f9e'], [262, 176, 54, '#3f83ff'], [612, 152, 54, '#ff7a3a'], [440, 262, 70, '#e8304a'], [440, 60, 52, '#8b45f0']];
      g.strokeStyle = '#5a4a5c'; g.lineWidth = 3; for (const [x, y, r] of all) { g.beginPath(); g.moveTo(x, y + r * 1.2); g.quadraticCurveTo((x + X) / 2 + (x - X) * 0.14, 420, X, Y - 40); g.stroke(); }
      for (const [x, y, r, c] of all) { disco(g, 'rgba(40,10,60,.22)', x + 5, y + 6, r, r * 1.16); disco(g, c, x, y, r, r * 1.16); poli(g, c, [x, y + r * 1.08], [x + 11, y + r * 1.32], [x - 11, y + r * 1.32]); disco(g, 'rgba(255,255,255,.28)', x - r * 0.24, y - r * 0.3, r * 0.56, r * 0.66); disco(g, '#ffffff', x - r * 0.4, y - r * 0.52, r * 0.15, r * 0.22); }
      // Quien los sostiene
      caja(g, '#26314f', X - 16, Y + 22, 12, 46); caja(g, '#26314f', X + 4, Y + 22, 12, 46); poli(g, '#e2437f', [X - 20, Y - 22], [X + 20, Y - 22], [X + 28, Y + 32], [X - 28, Y + 32]); g.strokeStyle = '#c98a5a'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(X + 14, Y - 14); g.lineTo(X + 3, Y - 44); g.stroke(); disco(g, '#c98a5a', X - 4, Y - 38, 16); disco(g, '#35202a', X - 7, Y - 45, 17, 13);
    },
    // Guitarra y sombrero bajo el balcón: Las Mañanitas antes de que amanezca
    'serenata'(g) {
      fondo(g, [[0, '#0d1440'], [0.6, '#352a72'], [1, '#a2557a']], 0, 514);
      estrellas(g, 48, 260); luz(g, 'rgba(255,230,170,.9)', 800, 110, 200, 0.7); disco(g, '#ffefc4', 800, 110, 52); disco(g, '#f2d695', 786, 100, 12); disco(g, '#f2d695', 816, 126, 15);
      // La casa y su balcón
      caja(g, '#c4603f', 0, 60, 372, 480); caja(g, '#e08257', 0, 60, 372, 26); caja(g, '#9b4334', 340, 86, 32, 454);
      luz(g, 'rgba(255,205,110,1)', 190, 210, 230, 0.8);
      caja(g, '#7a3f2a', 106, 120, 168, 196); caja(g, '#ffd98a', 120, 134, 140, 182); caja(g, '#fff0bf', 134, 150, 48, 160); caja(g, '#7a3f2a', 186, 134, 8, 182); poli(g, '#e2437f', [120, 134], [172, 134], [138, 250], [120, 290]); poli(g, '#e2437f', [260, 134], [208, 134], [242, 250], [260, 290]);
      caja(g, '#2a1a2c', 70, 306, 240, 14); caja(g, '#2a1a2c', 70, 390, 240, 16); for (let i = 0; i < 12; i++) caja(g, '#2a1a2c', 74 + i * 20.6, 310, 7, 86);
      for (let i = 0; i < 74; i++) { const x = rand(62, 318); disco(g, ['#ff5fa8', '#e2307c', '#3f9a5c', '#ff9ccb', '#2f7a4c'][i % 5], x, 396 + rand(-14, 26) + Math.abs(x - 190) * 0.22, rand(8, 15)); }
      for (let i = 0; i <= 14; i++) { const t = i / 14, x = 372 + t * 588, y = 84 + Math.sin(t * 3.14) * 92; const c = ['#ff6fb5', '#ffc24a', '#3fd8a4', '#8b9bff'][i % 4]; caja(g, c, x - 20, y, 40, 46); poli(g, c, [x - 20, y + 45], [x + 20, y + 45], [x + 10, y + 57], [x, y + 45], [x - 10, y + 57]); disco(g, 'rgba(30,10,60,.45)', x, y + 23, 7); }
      fondo(g, [[0, '#7a4a5c'], [1, '#37203c']], 512, H); for (let i = 0; i < 58; i++) disco(g, i % 2 ? '#946074' : '#563048', rand(0, W), rand(526, 634), rand(20, 40), rand(7, 12));
      luz(g, 'rgba(255,200,120,1)', 640, 430, 270, 0.55);
      // Guitarra
      g.save(); g.translate(596, 442); g.rotate(-0.42);
      disco(g, '#3a1a1c', 8, 72, 112, 102); disco(g, '#3a1a1c', 6, -46, 84, 78);
      disco(g, '#e08a34', 0, 66, 108, 98); disco(g, '#e08a34', 0, -48, 80, 74); caja(g, '#e08a34', -66, -40, 132, 80); disco(g, '#f6b45c', -26, 46, 62, 62); disco(g, '#f6b45c', -18, -54, 44, 42);
      disco(g, '#fbe2a8', 0, -4, 43); disco(g, '#3a1a1c', 0, -4, 34);
      caja(g, '#4a2420', -15, -304, 30, 290); for (let i = 0; i < 9; i++) caja(g, '#e8d4a0', -15, -288 + i * 28, 30, 4); caja(g, '#7a3a26', -23, -368, 46, 70); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) disco(g, '#fbe9c0', s * 30, -354 + i * 21, 8, 6);
      caja(g, '#4a2420', -42, 92, 84, 15); for (let i = -2; i <= 2; i++) caja(g, '#fff6dc', i * 5.4 - 1, -300, 2.4, 396);
      g.restore();
      // Sombrero de charro
      disco(g, '#22122c', 806, 574, 150, 30); disco(g, '#5a1f7a', 804, 556, 146, 34); disco(g, '#f4c04a', 804, 552, 146, 33); disco(g, '#6f2a96', 804, 547, 136, 28);
      poli(g, '#6f2a96', [744, 548], [770, 442], [800, 424], [836, 442], [864, 548]); poli(g, '#8f47bc', [752, 546], [774, 446], [798, 428], [796, 546]); disco(g, '#6f2a96', 804, 548, 60, 13); poli(g, '#f4c04a', [746, 540], [750, 518], [858, 518], [862, 540]);
      for (let i = 0; i < 15; i++) { const a = (i / 14) * 3.14; disco(g, '#ffe9a8', 804 + Math.cos(a) * 118, 548 + Math.sin(a) * 23, 6, 4); } for (const [x, y] of [[790, 482], [812, 466], [832, 490]]) disco(g, '#ffe9a8', x, y, 7);
      // Notas que suben al balcón
      for (const [x, y, s, c] of [[440, 330, 1, '#ffe9a8'], [404, 232, 0.86, '#8ff0cd'], [470, 214, 0.74, '#ffb0d4'], [500, 296, 0.7, '#fff3d6']]) { disco(g, c, x, y, 17 * s, 13 * s); caja(g, c, x + 11 * s, y - 66 * s, 6 * s, 66 * s); poli(g, c, [x + 11 * s, y - 66 * s], [x + 42 * s, y - 44 * s], [x + 38 * s, y - 24 * s], [x + 11 * s, y - 44 * s]); }
    },
  };

  // ── Óleo ──
  function oleo(ref) {
    const src = ref.getImageData(0, 0, W, H).data, out = lienzo(), relieve = lienzo();
    out.fillStyle = '#4a3326'; out.fillRect(0, 0, W, H);
    relieve.fillStyle = '#808080'; relieve.fillRect(0, 0, W, H);
    for (const [size, tol, step] of [[34, 0, 0.55], [17, 20, 0.5], [9, 26, 0.55], [4.5, 34, 0.7]]) {
      // Referencia desenfocada al tamaño del pincel
      const soft = lienzo(); soft.filter = `blur(${size * 0.32}px)`; soft.drawImage(ref.canvas, 0, 0);
      const s = soft.getImageData(0, 0, W, H).data, now = out.getImageData(0, 0, W, H).data;
      const L = (x, y) => { const i = (Math.min(H - 1, Math.max(0, y | 0)) * W + Math.min(W - 1, Math.max(0, x | 0))) * 4; return s[i] * 0.3 + s[i + 1] * 0.59 + s[i + 2] * 0.11; };
      const pts = [];
      for (let y = 0; y < H; y += size * step) for (let x = 0; x < W; x += size * step) pts.push([x + rand(-0.5, 0.5) * size, y + rand(-0.5, 0.5) * size]);
      pts.sort(() => R() - 0.5);
      for (const [x, y] of pts) {
        const i = (Math.min(H - 1, Math.max(0, y | 0)) * W + Math.min(W - 1, Math.max(0, x | 0))) * 4;
        const d = Math.hypot(s[i] - now[i], s[i + 1] - now[i + 1], s[i + 2] - now[i + 2]);
        if (d < tol) continue;
        const e = size * 0.5, gx = L(x + e, y) - L(x - e, y), gy = L(x, y + e) - L(x, y - e);
        const flat = Math.hypot(gx, gy) < 7;
        const a = flat ? Math.sin(x * 0.006 + 1) * 0.5 + Math.cos(y * 0.009) * 0.45 + rand(-0.25, 0.25) : Math.atan2(gx, -gy) + rand(-0.12, 0.12);
        const len = size * (flat ? rand(1.5, 2.6) : rand(1, 1.9)), hairs = Math.max(3, Math.round(size / 2)), t = rand(-13, 13);
        out.save(); relieve.save();
        for (const g of [out, relieve]) { g.translate(x, y); g.rotate(a); g.lineCap = 'round'; }
        const bend = rand(-0.18, 0.18) * size;
        for (let h = 0; h < hairs; h++) {
          const o = ((h + 0.5) / hairs - 0.5) * size * 0.92, k = t + rand(-15, 15), l = len * rand(0.78, 1) / 2;
          for (const [g, c] of [[out, `rgb(${s[i] + k + 4},${s[i + 1] + k},${s[i + 2] + k - 3})`], [relieve, `rgb(${Array(3).fill(Math.round(128 + rand(-60, 60) - Math.abs(o / size) * 90)).join()})`]]) {
            g.strokeStyle = c; g.lineWidth = (size / hairs) * 1.6; g.beginPath(); g.moveTo(-l, o); g.quadraticCurveTo(0, o + bend, l, o); g.stroke();
          }
        }
        out.restore(); relieve.restore();
      }
    }
    // Luz rasante sobre el relieve de la pintura
    const im = out.getImageData(0, 0, W, H), p = im.data, r = relieve.getImageData(0, 0, W, H).data;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = (y * W + x) * 4, e = (r[i + 4 + W * 4] - r[i - 4 - W * 4]) * 0.17; for (let c = 0; c < 3; c++) p[i + c] = Math.min(255, Math.max(0, p[i + c] - e)); }
    out.putImageData(im, 0, 0);
    return out.canvas;
  }
  window.nombres = Object.keys(ESCENAS);
  window.pinta = n => { seed = 7 + n.length * 97; const g = lienzo(); ESCENAS[n](g); const c = document.createElement('canvas'); c.width = 768; c.height = 512; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(oleo(g), 0, 0, 768, 512); return c.toDataURL('image/webp', 0.8).split(',')[1]; };
}

// ── Chrome headless ──────────────────────────────────────────
const dir = await mkdtemp(join(tmpdir(), 'st-cuadros-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
  const port = await new Promise((ok, no) => {
    let log = '';
    chrome.stderr.on('data', d => { log += d; const m = log.match(/ws:\/\/[^:]+:(\d+)/); if (m) ok(m[1]); });
    chrome.on('exit', () => no(new Error(`Chrome no abrió:\n${log}`)));
  });
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(ok => { ws.onopen = ok; });
  let id = 0;
  const run = expression => new Promise((ok, no) => {
    const n = ++id;
    ws.addEventListener('message', function on(m) {
      const d = JSON.parse(m.data);
      if (d.id !== n) return;
      ws.removeEventListener('message', on);
      const e = d.error ?? d.result.exceptionDetails;
      e ? no(new Error(JSON.stringify(e).slice(0, 400))) : ok(d.result.result.value);
    });
    ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
  });
  await run(`(${taller})()`);
  const only = process.argv.slice(2);
  for (const n of await run('nombres')) {
    if (only.length && !only.includes(n)) continue;
    const img = Buffer.from(await run(`pinta(${JSON.stringify(n)})`), 'base64');
    await writeFile(join(OUT, TARJETAS.includes(n) ? 'tarjetas' : 'fiestas', `cuadro-${n}.webp`), img);
    console.log(`cuadro-${n}.webp  ${(img.length / 1024).toFixed(0)} KB`);
  }
  ws.close();
} finally {
  chrome.kill();
  await new Promise(r => setTimeout(r, 400));
  await rm(dir, { recursive: true, force: true }).catch(() => {});
}
