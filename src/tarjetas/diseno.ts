// Cómo se ve un empaque: colores, texturas y contornos. Son puros datos, así que
// los usan igual la página, el formulario y la escena 3D.

// En el enlace va como caja=<forma>-<izquierda>-<derecha>-<cuña>-<textura>; sin
// textura es brillosa. El listón toma el color de la cuña, un poco más claro.
//   base laca · wall pared de adentro · vivid papel y brillo · lit chispas
//   bulb foco · text letras sobre el fondo oscuro · ink tinta de la etiqueta
export const COLORS = {
  ciruela:   { name: 'Ciruela',    base: '#5a0b99', wall: '#4a1178', vivid: '#8b45f0', lit: ['#a86ef5', '#c9a3ff'], bulb: '#bd93ff', text: '#b794f4', ink: '#3b0764' },
  esmeralda: { name: 'Esmeralda',  base: '#05946b', wall: '#06775a', vivid: '#10b981', lit: ['#10b981', '#78f0c3'], bulb: '#4be3ab', text: '#10b981', ink: '#047857' },
  hueso:     { name: 'Hueso',      base: '#e6dfc6', wall: '#8f8768', vivid: '#efe6c4', lit: ['#fff3d6', '#e9dfba'], bulb: '#fff0cf', text: '#f4f1de', ink: '#5b4a2a' },
  rojo:      { name: 'Rojo',       base: '#b0152c', wall: '#7d1024', vivid: '#f0384c', lit: ['#ff5f6b', '#ffa8a4'], bulb: '#ff7b7b', text: '#ff8a90', ink: '#9b1226' },
  rosa:      { name: 'Rosa',       base: '#dd4a90', wall: '#97305f', vivid: '#ff6fb5', lit: ['#ff8ac4', '#ffc9e4'], bulb: '#ff9fd0', text: '#ff9ccb', ink: '#a3175f' },
  dorado:    { name: 'Dorado',     base: '#c98512', wall: '#8a5a0c', vivid: '#ffb63d', lit: ['#ffb63d', '#ffe09a'], bulb: '#ffd35c', text: '#ffc65c', ink: '#8a5600' },
  noche:     { name: 'Azul noche', base: '#12409c', wall: '#0f2f73', vivid: '#3f83ff', lit: ['#5b9bff', '#a9cbff'], bulb: '#7fb0ff', text: '#8db8ff', ink: '#12357f' },
};
export type Color = keyof typeof COLORS;

export const FINISHES = { brillosa: 'Brillosa', mate: 'Mate', papel: 'Papel de regalo', terciopelo: 'Terciopelo', diamantina: 'Diamantina' };
export type Finish = keyof typeof FINISHES;

export type Pt = [number, number];
export const arc = (n: number, at: (t: number) => Pt) => Array.from({ length: n + 1 }, (_, i) => at(i / n));

// 1 unidad = 88 del símbolo de 176. `half` es la mitad derecha del contorno, de arriba
// a abajo; la izquierda es su espejo.
export type Shape = {
  half: Pt[];
  hinge: Pt;    // bisagra: altura de su centro y largo
  nail: Pt;     // de dónde cuelgan las luces a los lados
  hook: number; // altura del clavo del centro, donde queda colgada la cuña
  tail: number; // cuánto cuelga la punta de la serie
  slack: number; // qué tan floja va entre clavo y clavo
  art: Pt;      // clavo y tamaño del cuadro
  pisos?: { w: number; top: number; hondo: number }[]; // pisos con betún: ancho, altura y cuánto escurre
  velas?: number[]; // dónde va cada vela
};
export const SHAPES = {
  pastel: {
    half: [[0, 1], [0.62, 1], [0.62, 0.5], [0.88, 0.5], [0.88, -0.42], [1.14, -0.42], [1.14, -1], [0, -1]],
    hinge: [-0.71, 0.5], nail: [0.7, 0.36], hook: 0.79, tail: 1.12, slack: 1.24, art: [0.56, 1],
    pisos: [{ w: 0.62, top: 1, hondo: 0.13 }, { w: 0.88, top: 0.5, hondo: 0.05 }, { w: 1.14, top: -0.42, hondo: 0.1 }],
    velas: [-0.46, -0.23, 0, 0.23, 0.46],
  },
} satisfies Record<string, Shape>;
export type Form = keyof typeof SHAPES;

// La cuña del símbolo, que une las dos tablas
export const KEY: Pt[] = [[-0.5, 0.3636], [0, 0.1818], [0.5, 0.3636], [0.5, -0.3636], [0, -0.1818], [-0.5, -0.3636]];

// Orilla del betún escurrido de un piso, de afuera hacia el centro
const GOTAS = [0.9, 0.35, 1, 0.5, 0.75, 0.25, 0.85];
export function drip({ w, top, hondo }: { w: number; top: number; hondo: number }, out = 0): Pt[] {
  const n = Math.round(w / 0.15);
  return arc(n * 10, t => {
    const at = t * n, i = Math.min(n - 1, Math.floor(at));
    return [(w + out) * (1 - t), top - 0.055 - hondo * GOTAS[(i + n) % GOTAS.length] * Math.sin((at - i) * Math.PI) ** 0.8];
  });
}

export type Box = { form: Form; left: Color; right: Color; key: Color; finish: Finish };
export const boxCode = (b: Box) => [b.form, b.left, b.right, b.key, ...(b.finish === 'brillosa' ? [] : [b.finish])].join('-');
/** Lee el diseño del enlace. Si algo no existe, queda el de la temática. */
export function readBox(v: string | null, plain: Box): Box {
  const [form, left, right, key, finish = ''] = (v ?? '').split('-');
  const known = (c: string) => Object.hasOwn(COLORS, c);
  return form === plain.form && known(left) && known(right) && known(key)
    ? { form, left, right, key, finish: Object.hasOwn(FINISHES, finish) ? finish : 'brillosa' } as Box
    : { ...plain };
}

/** El empaque en SVG; `at` lleva las unidades al dibujo. */
export function drawBox(b: Box, at: (x: number, y: number) => string) {
  const s: Shape = SHAPES[b.form];
  const poly = (pts: Pt[], fill: string) => `<polygon points="${pts.map(([x, y]) => at(x, y)).join(' ')}" fill="${fill}" />`;
  const both = (pts: Pt[], l: string, r: string) => poly(pts.map(([x, y]) => [-x, y]), l) + poly(pts, r);
  const vela = (x: number) => poly([[x - 0.026, 1], [x - 0.026, 1.26], [x + 0.026, 1.26], [x + 0.026, 1]], '#f4f1de')
    + poly([[x, 1.4], [x + 0.026, 1.32], [x, 1.28], [x - 0.026, 1.32]], '#ffc65c');
  const icing = COLORS[b.key].base;
  return (s.velas ?? []).map(vela).join('')
    + both(s.half, COLORS[b.left].base, COLORS[b.right].base)
    + (s.pisos ?? []).map(p => both([[0, p.top], [p.w, p.top], ...drip(p)], icing, icing)).join('')
    + poly(KEY, icing);
}
