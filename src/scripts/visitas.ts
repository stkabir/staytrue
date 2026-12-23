// Mide las visitas del sitio y las manda a Bibi Forms. Se ven en
// forms.staytruemx.com/admin/visitas. Lo importan el inicio, /proyectos y el aviso
// de privacidad; las tarjetas de /fiestas tienen su propio conteo.
//
// Para que tus visitas no cuenten, abre staytruemx.com/?prueba una vez en cada
// navegador que uses. Con ?prueba=no vuelven a contar.
//
// Las páginas y las secciones deben existir también en app/Models/VistaSitio.php de
// Bibi Forms (repo staytrue-forms): si llega una que no conoce, rechaza el aviso.

const COUNTER = 'https://forms.staytruemx.com/sitio/uso';
const PAGES: Record<string, string> = { '': 'inicio', '/proyectos': 'proyectos', '/aviso-privacidad': 'privacidad' };
const STORE = 'st-visitas';
const OPT_OUT = 'st-no-contar';
/** Sin actividad por más de esto, ya es otra visita. */
const VISIT_GAP = 30 * 60 * 1000;
/** Lo que una sección debe quedarse en pantalla para contar como vista. */
const SEEN_AFTER = 1000;

type Saved = { person: string; visit: string; last: number };

const query = new URLSearchParams(location.search);
const page = PAGES[location.pathname.replace(/(\/index)?(\.html)?\/?$/, '')];

const randomKey = (length: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(length)), n => (n & 15).toString(16)).join('');

// Con el almacenamiento bloqueado, leer o escribir lanza un error: se mide igual,
// pero cada página cuenta como otra visita.
function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* bloqueado */ }
}

function identify(): Saved {
  let saved: Partial<Saved> = {};
  try { saved = JSON.parse(read(STORE) ?? '{}') ?? {}; } catch { /* dañado: se hace de nuevo */ }
  const person = /^[0-9a-f]{16}$/.test(saved.person ?? '') ? saved.person! : randomKey(16);
  const recent = Date.now() - (saved.last ?? 0) < VISIT_GAP && /^[0-9a-f]{12}$/.test(saved.visit ?? '');
  return { person, visit: recent ? saved.visit! : randomKey(12), last: Date.now() };
}

function device(): string {
  if (!matchMedia('(pointer: coarse)').matches) return 'computadora';
  return Math.min(screen.width, screen.height) < 600 ? 'celular' : 'tableta';
}

function source(): string {
  const tagged = query.get('utm_source') || (query.has('fbclid') && 'facebook') || (query.has('gclid') && 'google-ads');
  let from = tagged || '';
  if (!from && document.referrer) {
    try { from = new URL(document.referrer).hostname; } catch { /* sin origen */ }
    if (from === location.hostname) from = '';
  }
  return from.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9._-]/g, '').slice(0, 60);
}

const campaign = () =>
  Array.from((query.get('utm_campaign') ?? '').replace(/[\x00-\x1f\x7f<>]/g, '').trim()).slice(0, 60).join('');

/** Qué enlace es; null si se queda en el sitio. */
function classify(link: HTMLAnchorElement): Record<string, string> | null {
  if (link.protocol === 'mailto:') return { tipo: 'correo' };
  if (!link.protocol.startsWith('http') || link.hostname === location.hostname) return null;
  if (link.hostname === 'wa.me') return { tipo: 'whatsapp' };
  const valid = (text: string) => text.replace(/[^\w./~%+-]/g, '-').slice(0, 120);
  if (link.hostname === 'play.google.com')
    return { tipo: 'play', destino: valid(new URL(link.href).searchParams.get('id') || 'play.google.com') };
  if (/\.(exe|msi|dmg|apk|zip)$/i.test(link.pathname))
    return { tipo: 'descarga', destino: valid(link.pathname.split('/').pop()!) };
  return { tipo: 'proyecto', destino: valid((link.hostname.replace(/^www\./, '') + link.pathname).replace(/\/$/, '')) };
}

function measure() {
  const who = identify();
  const base: Record<string, string> = { visita: who.visit, visitante: who.person, vista: randomKey(12), pagina: page, dispositivo: device() };
  const from = source();
  const name = campaign();
  if (from) base.fuente = from;
  if (name) base.campana = name;

  function send(extra: Record<string, string> = {}) {
    write(STORE, JSON.stringify({ ...who, last: Date.now() }));
    navigator.sendBeacon(COUNTER, new URLSearchParams({ ...base, ...extra }));
  }

  // ── Tiempo con la página a la vista ────────────────────────
  let visibleSince: number | null = null;
  let visibleMs = 0;
  let reported = '';

  // ── Sección más lejana del inicio ──────────────────────────
  const sections = page === 'inicio' ? [...document.querySelectorAll<HTMLElement>('main section[id]')] : [];
  const waiting = new Map<Element, number>();
  let farthest = -1;
  // Solo cuenta la que cruza el centro de la pantalla y se queda ahí: saltar desde
  // el menú pasa por todas, pero no las muestra.
  const watcher = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    clearTimeout(waiting.get(target));
    if (isIntersecting) waiting.set(target, window.setTimeout(() => {
      if (!document.hidden) farthest = Math.max(farthest, sections.indexOf(target as HTMLElement));
    }, SEEN_AFTER));
  }), { rootMargin: '-45% 0px -45% 0px' });

  function report() {
    if (visibleSince === null) return;
    visibleMs += performance.now() - visibleSince;
    visibleSince = null;
    const progress: Record<string, string> = { segundos: String(Math.min(Math.round(visibleMs / 1000), 999999)) };
    if (farthest >= 0) progress.seccion = sections[farthest].id;
    const summary = JSON.stringify(progress);
    if (summary !== reported) send(progress);
    reported = summary;
  }

  let started = false;
  function show() {
    visibleSince ??= performance.now();
    if (started) return;
    started = true;
    send();
    sections.forEach(section => watcher.observe(section));
  }

  // Una pestaña abierta en segundo plano o precargada cuenta hasta que alguien la ve.
  if (!document.hidden) show();
  document.addEventListener('visibilitychange', () => (document.hidden ? report() : show()));
  window.addEventListener('pagehide', report);
  window.addEventListener('pageshow', () => { if (!document.hidden) show(); });

  // ── Clics en enlaces que salen del sitio ───────────────────
  function onClick(event: MouseEvent) {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
    // En el anillo de /proyectos, arrastrar o girar cancela el clic: no abrió nada.
    // Los juegos también lo cancelan, pero sí abren, dentro de la misma página.
    if (!link || (event.defaultPrevented && !link.matches('[data-game]'))) return;
    const click = classify(link);
    if (click) send(click);
  }
  document.addEventListener('click', onClick);
  document.addEventListener('auxclick', onClick);
}

if (query.has('prueba')) write(OPT_OUT, query.get('prueba') === 'no' ? null : '1');

if (
  page && location.hostname.endsWith('staytruemx.com') && !navigator.webdriver &&
  !read(OPT_OUT) && (!query.has('prueba') || query.get('prueba') === 'no')
) measure();
