// Cuántas veces se usa cada tarjeta. Avisa a Bibi Box qué tarjeta y qué paso, una vez
// por visita. De las creadas manda también el "De", nunca el "Para", el mensaje ni el
// dato extra. Se ve en panel.bibi.staytruemx.com/admin/tarjetas-tematicas. No cuenta en
// local, en la vista previa ni con ?prueba en el enlace.
import { boxCode } from './diseno';
import { query } from './dom';
import { TEMA, cardId, data, isPreview, type Card } from './enlace';

const COUNTER = 'https://panel.bibi.staytruemx.com/tarjetas/uso';
// 'pinata' es el paso del juego: se llama así desde las tarjetas de Navidad.
export type Step = 'visita' | 'caja' | 'pinata' | 'final' | 'nueva';

const counted = new Set<string>();
// Clave al azar de esta visita, para saber en qué parte se quedó. No se guarda en
// el navegador: si alguien regresa, es otra visita.
const VISIT = Array.from({ length: 12 }, () => ((Math.random() * 16) | 0).toString(16)).join('');
/** Desde qué tarjeta se crea una nueva. */
export const SELF = isPreview ? query.get('origen') || TEMA : data.from ? cardId(data) : TEMA;

export function count(step: Step, made?: Card) {
  const card = made ?? (data.from ? data : null);
  const extra: Record<string, string> = card ? { diseno: boxCode(card.box), de: card.from, cuadro: card.painting } : {};
  if (made) extra.creada = cardId(made);
  const once = step + (extra.creada ?? '');
  if (!location.hostname.endsWith('staytruemx.com') || counted.has(once) || query.has('prueba') || query.has('vista') || (isPreview && step !== 'nueva')) return;
  counted.add(once);
  if (!isPreview) extra.clave = VISIT;
  navigator.sendBeacon(COUNTER, new URLSearchParams({ tarjeta: SELF, paso: step, edicion: TEMA, ...extra }));
}
