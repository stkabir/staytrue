// El mensaje del final: quién lo manda, a quién y que siempre quepa en la pantalla.
import { gsap } from 'gsap';
import { COLORS, boxCode, drawBox } from './diseno';
import { $, html } from './dom';
import { data, isPreview, paintingSrc, tema } from './enlace';

const SHORT = 160; // letras que caben como título; de ahí en adelante va en letra de carta
const words = $('#body');

export function escribirMensaje() {
  if (boxCode(data.box) !== boxCode(tema.caja)) $('#symbol').innerHTML = drawBox(data.box, (x, y) => `${88 + x * 88},${88 - y * 88}`);
  html.classList.remove('is-custom');
  html.style.setProperty('--izq', COLORS[data.box.left].text);
  html.style.setProperty('--der', COLORS[data.box.right].text);
  $<HTMLImageElement>('#flat img').src = paintingSrc(data.painting);

  const { to, from, msg } = data, lead = $('#lead');
  $('#to').textContent = `${to},`;
  $('#to').hidden = !to;
  if (to && !from) lead.textContent = tema.textos.lead; // después del nombre va en minúscula
  if (from) {
    const long = msg.length > SHORT;
    lead.textContent = msg;
    lead.classList.toggle('is-long', msg.length > 70);
    lead.hidden = long;
    words.hidden = !long;
    words.style.whiteSpace = 'pre-line';
    words.textContent = long ? msg : '';
    $('#from span').textContent = 'De parte de';
    $('#from b').textContent = from;
  }
  if (isPreview) $('#make span').textContent = 'Editar o enviar';

  fitPanel();
  void document.fonts.ready.then(fitPanel);
  addEventListener('resize', fitPanel); // antes que el de la escena, que encuadra con esta medida

  words.addEventListener('scroll', readable, { passive: true });
  // Quien no desliza, lo toca: avanza una ventana y repite el último renglón.
  words.addEventListener('click', () => words.scrollBy({ top: words.clientHeight * 0.72, behavior: 'smooth' }));
  for (const t of ['pointerdown', 'wheel', 'keydown']) words.addEventListener(t, () => gsap.killTweensOf(words, 'scrollTop'), { passive: true });

  // Los enlaces responden desde que baja el dedo, no hasta que se levanta.
  for (const el of [$('#make'), $('#again')]) {
    let off = 0;
    el.addEventListener('pointerdown', () => {
      clearTimeout(off);
      el.classList.remove('is-live');
      void el.offsetWidth; // reinicia la animación si tocan dos veces
      el.classList.add('is-live');
      off = window.setTimeout(() => el.classList.remove('is-live'), 750);
    });
  }
}

/** Aparece en la escena final. */
export function mostrarMensaje() {
  words.scrollTop = 0;
  if (words.classList.contains('is-long')) // se asoma una vez, para que se note que se desliza
    gsap.to(words, { scrollTop: 20, duration: 0.55, delay: 2.4, ease: 'power2.inOut', yoyo: true, repeat: 1 });
  if (document.activeElement === $('#hint')) $('h1').focus(); // quien viene con teclado sigue en el mensaje
  gsap.fromTo('#final > *:not([hidden])', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.09, delay: 0.55, ease: 'power3.out', clearProps: 'transform' });
}

// Los nombres van en un renglón y, sobre la caja, el bloque deja ver el regalo.
function fitPanel() {
  const panel = $('#final'), css = getComputedStyle(panel);
  const wide = panel.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const tall = !html.classList.contains('is-3d') ? Infinity : innerWidth >= innerHeight ? innerHeight - 24 : innerHeight * 0.68;
  const names = [$('#to'), $('#from b')];
  for (let k = 1; k > 0.55; k -= 0.05) {
    panel.style.setProperty('--k', k.toFixed(2));
    for (const e of names) { // un nombre largo se encoge solo, sin llevarse el mensaje
      e.style.setProperty('--n', '1');
      if (e.offsetWidth > wide) e.style.setProperty('--n', (Math.floor((99 * wide) / e.offsetWidth) / 100).toString());
    }
    const rows = [...panel.children].map(e => e.getBoundingClientRect()).filter(r => r.height);
    const height = Math.max(...rows.map(r => r.bottom)) - Math.min(...rows.map(r => r.top));
    if (height <= tall) break;
  }
  readable();
}

// La ventana del mensaje en el celular: se desvanece del lado donde hay más texto.
function readable() {
  const rest = words.scrollHeight - words.clientHeight, long = rest > 4;
  words.classList.toggle('is-long', long);
  if (long) {
    words.tabIndex = 0;
    words.setAttribute('role', 'region');
    words.setAttribute('aria-label', 'Mensaje');
  } else ['tabindex', 'role', 'aria-label'].forEach(a => words.removeAttribute(a));
  words.classList.toggle('is-moved', words.scrollTop > 24);
  words.style.setProperty('--up', `${Math.min(26, Math.max(0, words.scrollTop))}px`);
  words.style.setProperty('--down', `${Math.min(26, Math.max(0, rest - words.scrollTop))}px`);
}
