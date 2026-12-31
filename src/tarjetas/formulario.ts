// El formulario: una tarjeta para alguien más.
import { count, SELF } from './conteo';
import { COLORS, FINISHES, drawBox, type Box } from './diseno';
import { $, query } from './dom';
import { HOME, MSG_MAX, NAME_MAX, cardLink, cardParams, clean, cleanDato, cleanMsg, data, isPreview, paintingSrc, tema, type Card } from './enlace';

/** El empaque 3D del formulario, cuando ya cargó: ver muestra.ts */
export const enVivo: { show?: (b: Box) => void } = {};

const sheet = $<HTMLDialogElement>('#sheet'), form = $<HTMLFormElement>('#sheet-form');
const to = $<HTMLInputElement>('#f-to'), from = $<HTMLInputElement>('#f-from'), msg = $<HTMLTextAreaElement>('#f-msg');
const dato = $<HTMLInputElement>('#f-dato') as HTMLInputElement | null; // solo si la temática pide uno
let box = { ...data.box }, painting = data.painting;

const letters = () => { $('#f-count').textContent = `${msg.value.length} de ${MSG_MAX}`; };
const radios = (name: string, now: string, options: [value: string, label: string, face: string][]) => options.map(([value, label, face]) =>
  `<label title="${label}"><input type="radio" name="caja-${name}" value="${value}" aria-label="${label}"${now === value ? ' checked' : ''} />${face}</label>`).join('');
const showBox = () => { $('#f-box').innerHTML = drawBox(box, (x, y) => `${x * 88},${-y * 88}`); enVivo.show?.(box); };

/** Lo que escribieron, ya limpio; null si falta algo. */
function read(): Card | null {
  const c = { box, painting, to: clean(to.value, NAME_MAX), from: clean(from.value, NAME_MAX), msg: cleanMsg(msg.value), dato: cleanDato(dato?.value ?? '') };
  to.setCustomValidity(c.to ? '' : 'Escribe un nombre.');
  from.setCustomValidity(c.from ? '' : 'Escribe quién la envía.');
  msg.setCustomValidity(c.msg ? '' : 'Escribe un mensaje.');
  dato?.setCustomValidity(dato.value.trim() && !c.dato ? 'Escribe solo el número, o déjalo vacío.' : '');
  return form.reportValidity() ? c : null;
}

export function abrirFormulario() {
  from.value ||= data.from || data.to;
  if (isPreview) { to.value ||= data.to; msg.value ||= data.msg; if (dato) dato.value ||= data.dato; }
  msg.value ||= tema.textos.mensaje;
  letters();
  sheet.showModal();
  sheet.scrollTop = 0;
  showBox();
  // En el celular no se abre el teclado de golpe: taparía la caja.
  if (matchMedia('(pointer: coarse)').matches) $('#sheet-title').focus();
  else (from.value ? to : from).focus();
}

function preview() {
  const c = read();
  if (!c) return;
  // Se abre como la verá quien la reciba; al final, "Editar o enviar" regresa aquí.
  const q = cardParams(c);
  q.set('previa', '1');
  q.set('origen', SELF);
  if (query.has('prueba')) q.set('prueba', '');
  location.href = `${HOME}?${q}`;
}

function create() {
  const c = read();
  if (!c) return;
  const href = cardLink(c);
  // Instagram no tiene enlace para compartir en la web: ahí solo se copia el link
  $<HTMLAnchorElement>('#s-wa').href = `https://wa.me/?text=${encodeURIComponent(`${c.to}, esto es para ti. ${tema.textos.saludo} ${href}`)}`;
  $<HTMLAnchorElement>('#s-fb').href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(href)}`;
  $('#s-copy').dataset.link = href;
  $('#s-ok').textContent = '';
  $('#f-make').hidden = true;
  $('#f-share').hidden = false;
  count('nueva', c);
}

async function copy() {
  const link = $('#s-copy').dataset.link!;
  let ok = false;
  try { await navigator.clipboard.writeText(link); ok = true; } catch {
    const t = document.createElement('textarea');
    t.value = link;
    sheet.append(t); // fuera de la ventana abierta no se puede seleccionar
    t.select();
    ok = document.execCommand('copy');
    t.remove();
  }
  $('#s-ok').textContent = ok ? 'Link copiado.' : `Cópialo de aquí: ${link}`;
}

export function prepararFormulario() {
  $('#f-colores').innerHTML = (['left', 'right', 'key'] as const).map((part, i) =>
    `<div role="radiogroup" aria-label="${tema.partes[i]}" class="flex items-center"><span class="w-[68px] flex-none text-[14px] text-fg/75">${tema.partes[i]}</span>${
      radios(part, box[part], Object.entries(COLORS).map(([id, c]) => [id, c.name, `<i style="background:${c.base}"></i>`]))}</div>`).join('');
  $('#f-textura').innerHTML = radios('finish', box.finish, Object.entries(FINISHES).map(([id, label]) => [id, label, `<span>${label}</span>`]));
  $('#f-cuadro > div').innerHTML = radios('cuadro', painting, Object.entries(tema.cuadros).map(([id, label]) =>
    [id, label, `<img src="${paintingSrc(id)}" alt="" width="768" height="512" loading="lazy" />${label}`]));

  $('#f-caja').addEventListener('change', e => {
    const { name, value } = e.target as HTMLInputElement;
    box = { ...box, [name.replace('caja-', '')]: value };
    showBox();
  });
  $('#f-cuadro').addEventListener('change', e => { painting = (e.target as HTMLInputElement).value; });
  for (const f of [to, from, msg, dato]) f?.addEventListener('input', () => { f.setCustomValidity(''); letters(); });
  // Si cambian algo después de crear el enlace, hay que volver a crearlo
  form.addEventListener('input', () => { $('#f-make').hidden = false; $('#f-share').hidden = true; });
  form.addEventListener('submit', e => { e.preventDefault(); create(); });
  $('#f-preview').addEventListener('click', preview);
  $('#f-close').addEventListener('click', () => sheet.close());
  $('#s-copy').addEventListener('click', () => void copy());
  $('#make').addEventListener('click', abrirFormulario);
}
