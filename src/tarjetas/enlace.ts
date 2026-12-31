// El enlace de una tarjeta: leerlo, limpiarlo y armarlo.
//
//   /tarjetas/cumple/?para=Ana&de=Luis&msg=Hola&edad=30&cuadro=globos&caja=pastel-rosa-…
//   …&crear   abre de una vez el formulario
//   …&previa  como la verá quien la reciba, sin contarla
//   …&prueba  tampoco cuenta
import { boxCode, readBox, type Box } from './diseno';
import { $, query } from './dom';
import { TEMAS } from './temas';

export const TEMA = $('#card').dataset.tema!;
export const tema = TEMAS[TEMA];
export const HOME = `/tarjetas/${TEMA}/`;
export const MSG_MAX = 600, NAME_MAX = 24;

// Cualquiera puede armar un enlace con nuestro dominio: se quitan <>,
// caracteres de control y ligas, para que no lleve a otro lado.
const LINKS = /\S*(?:https?:|www\.|\/\/|\.(?:com|net|org|mx|io|me|ly|app|xyz|info)\b)\S*/gi;
export const clean = (s: string | null, max: number) =>
  Array.from((s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(LINKS, '').replace(/\s+/g, ' ').trim())
    .slice(0, max).join('').trim();
/** El mensaje conserva sus párrafos. */
export const cleanMsg = (s: string | null) =>
  Array.from((s ?? '').split(/\r\n?|\n/).map(line => clean(line, MSG_MAX)).join('\n').replace(/\n{3,}/g, '\n\n').trim())
    .slice(0, MSG_MAX).join('').trim();
export const cleanDato = (s: string | null) => tema.dato?.clean(s ?? '') ?? '';

const FIRST = Object.keys(tema.cuadros)[0];
export const paintingSrc = (p: string) => `/tarjetas/cuadro-${p}.webp`;

export type Card = { to: string; from: string; msg: string; box: Box; painting: string; dato: string };
const painting = query.get('cuadro') ?? '';
/** La tarjeta de este enlace. `msg` solo cuenta si alguien firma: una de Stay True nunca muestra texto ajeno. */
export const data: Card = {
  to: clean(query.get('para'), 32),
  from: clean(query.get('de'), NAME_MAX),
  msg: cleanMsg(query.get('msg')) || tema.textos.mensaje,
  box: readBox(query.get('caja'), tema.caja),
  painting: Object.hasOwn(tema.cuadros, painting) ? painting : FIRST,
  dato: cleanDato(query.get(tema.dato?.param ?? '')),
};
export const isPreview = query.has('previa');

/** Los datos de una tarjeta para el enlace; lo que va como de fábrica no se escribe. */
export function cardParams(c: Card) {
  const q = new URLSearchParams({ para: c.to, de: c.from });
  if (c.msg !== tema.textos.mensaje) q.set('msg', c.msg);
  if (c.dato) q.set(tema.dato!.param, c.dato);
  if (boxCode(c.box) !== boxCode(tema.caja)) q.set('caja', boxCode(c.box));
  if (c.painting !== FIRST) q.set('cuadro', c.painting);
  return q;
}
export const cardLink = (c: Card) => `https://staytruemx.com${HOME}?${cardParams(c)}`.replace(/\.$/, '%2E'); // WhatsApp deja fuera de la liga un punto final

/** Clave de una tarjeta creada. Sale de su contenido, así que quien la crea y quien
    la abre llegan a la misma sin mandar el texto ni alargar el enlace. */
export function cardId(c: Card) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of [c.to, c.from, c.msg, boxCode(c.box), TEMA, c.painting, c.dato].join('\n')) {
    const n = ch.codePointAt(0)!;
    a = Math.imul(a ^ n, 2654435761);
    b = Math.imul(b ^ n, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `r-${[a, b].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('')}`;
}
