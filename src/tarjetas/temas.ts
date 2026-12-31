// Lo que cambia entre una temática y otra. Para agregar una:
//   1. su entrada aquí,
//   2. su juego en juegos/ (o uno que ya exista),
//   3. sus cuadros:        node scripts/fiestas-cuadros.mjs <cuadro>
//      y su vista previa:  node scripts/fiestas-vistas.mjs tarjetas/<tema>
// y darla de alta en Bibi Box: UsoTarjeta::TEMATICAS.
import type { Box } from './diseno';
import type { Melodia } from './sonido';
import type { CrearJuego } from './escena';

export type Tema = {
  nombre: string;
  descripcion: string;   // en /tarjetas/
  empaque: string;       // título de su sección en el formulario
  caja: Box;             // forma fija y colores con los que empieza
  partes: [left: string, right: string, key: string];
  cuadros: Record<string, string>; // archivo public/tarjetas/cuadro-<clave>.webp; el primero es el de siempre
  /** Un dato extra, opcional. Va en el enlace y nunca se envía a Bibi. */
  dato?: { param: string; label: string; clean: (v: string) => string };
  /** Lo que forman las partículas después del juego. */
  figura: (dato: string) => string;
  melodia: Melodia;
  juego: () => Promise<{ crear: CrearJuego }>;
  textos: {
    lead: string; body: string; // la de muestra, que firma Stay True
    mensaje: string;            // con el que empieza el formulario
    saludo: string;             // al compartirla
    formulario: string;
  };
};

export const TEMAS: Record<string, Tema> = {
  cumple: {
    nombre: 'Cumpleaños',
    descripcion: 'Un pastel que se abre, globos para reventar y Las Mañanitas.',
    empaque: 'Tu pastel',
    caja: { form: 'pastel', left: 'rosa', right: 'ciruela', key: 'hueso', finish: 'brillosa' },
    partes: ['Izquierda', 'Derecha', 'Betún'],
    cuadros: { velitas: 'Velitas', globos: 'Globos', serenata: 'Serenata' },
    dato: {
      param: 'edad',
      label: 'Cuántos cumple',
      clean: v => { const n = parseInt(v.replace(/\D/g, '').slice(0, 3), 10); return n >= 1 && n <= 120 ? String(n) : ''; },
    },
    figura: edad => edad || '¡Felicidades!',
    // "Las Mañanitas" (tradicional mexicana). Los 16 focos tocan el primer verso.
    melodia: {
      notas: [
        74, 74, 79, 79, 78, 79, 81, 78,  79, 81, 83, 79, 81, 83, 84,
        84, 84, 83, 81, 79, 78, 81, 79,  78, 79, 81, 83, 84, 81, 79,
        83, 81, 78, 78, 79, 81, 83, 79,  83, 81, 78, 78, 79, 81, 83,
        79, 79, 84, 84, 86, 84, 83, 79,  78, 79, 81, 83, 84, 81, 79,
      ],
      bajo: { 0: 43, 4: 50, 8: 43, 12: 50, 14: 48, 19: 43, 20: 50, 22: 43, 23: 50, 27: 50, 29: 43, 30: 43, 32: 50, 37: 43, 40: 50, 44: 43, 47: 48, 51: 43, 53: 50, 57: 50, 59: 43 },
      tono: -5,
    },
    juego: () => import('./juegos/globos'),
    textos: {
      lead: '¡feliz cumpleaños!',
      body: 'Que la pases rico con tu gente, que haya mucho pastel y que este año se te cumpla lo que pidas al soplar las velas.',
      mensaje: '¡Feliz cumpleaños! Que la pases increíble con tu gente y que se te cumpla lo que pidas al soplar las velas.',
      saludo: '¡Feliz cumpleaños!',
      formulario: 'Regala un cumpleaños',
    },
  },
};
