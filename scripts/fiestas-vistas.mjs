// Genera las vistas previas de las tarjetas: la imagen que muestra WhatsApp al
// pegar el enlace.
//
//   node scripts/fiestas-vistas.mjs                    todas
//   node scripts/fiestas-vistas.mjs pierusa maxxum     solo esas, de /fiestas/
//   node scripts/fiestas-vistas.mjs tarjetas/cumple    una temática
//
// Levanta el sitio, abre cada tarjeta con ?vista en Chrome headless y guarda
// public/fiestas/vista-<slug>.jpg o public/tarjetas/vista-<tema>.jpg (1200 × 630). Sin dependencias: Chrome se
// maneja por su protocolo de depuración. Si no está en la ruta de abajo,
// pásala en la variable CHROME.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dev } from 'astro';

const ROOT   = fileURLToPath(new URL('..', import.meta.url));
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PAGE   = join(ROOT, 'src/pages/fiestas/[...proyecto].astro');

// Los slugs salen de la propia página y las temáticas de su archivo, para no repetir la lista.
const cards = (await readFile(PAGE, 'utf8')).match(/const cards[^{]*\{([\s\S]*?)\};/)[1];
const { TEMAS } = await import('../src/tarjetas/temas.ts'); // Node lee TypeScript desde la versión 22.18
const all   = ['', ...[...cards.matchAll(/'([\w-]+)'\s*:/g)].map(m => m[1]), ...Object.keys(TEMAS).map(t => `tarjetas/${t}`)];
const asked = process.argv.slice(2);
const slugs = asked.length ? all.filter(s => asked.includes(s)) : all;
if (!slugs.length) throw new Error(`Ninguna coincide. Disponibles: ${all.filter(Boolean).join(', ')}`);

const site    = await dev({ root: ROOT, logLevel: 'error', devToolbar: { enabled: false }, server: { port: 4390 } });
const profile = await mkdtemp(join(tmpdir(), 'fiestas-'));
const chrome  = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--no-first-run', '--mute-audio', '--hide-scrollbars', '--ignore-gpu-blocklist', 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

try {
  const { port } = new URL(await new Promise((ok, fail) => {
    let out = '';
    chrome.stderr.on('data', d => { out += d; const m = out.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
    chrome.on('error', fail);
    chrome.on('exit', () => fail(new Error(`Chrome no arrancó.\n${out}`)));
  }));
  const tab  = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws   = new WebSocket(tab.webSocketDebuggerUrl);
  const wait = new Map();
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  ws.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (id) wait.get(id)?.(error ? Promise.reject(new Error(error.message)) : result);
  };
  let n = 0;
  const send = (method, params = {}) => new Promise(ok => { wait.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });

  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  for (const slug of slugs) {
    const [folder, name] = slug.startsWith('tarjetas/') ? slug.split('/') : ['fiestas', slug];
    const path = `/${folder}/${name && `${name}/`}`;
    await send('Page.navigate', { url: `http://localhost:${site.address.port}${path}?vista` });
    for (let i = 0, ready = false; !ready; i++) {
      if (i > 150) throw new Error(`${path} no terminó de dibujar`);
      await new Promise(r => setTimeout(r, 200));
      const check = `location.search === '?vista' && location.pathname === '${path}' && document.documentElement.dataset.ready === '1'`;
      ready = (await send('Runtime.evaluate', { expression: check })).result?.value;
    }
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 84 });
    const file = `vista${name && `-${name}`}.jpg`, jpg = Buffer.from(data, 'base64');
    await writeFile(join(ROOT, 'public', folder, file), jpg);
    console.log(`${`${folder}/${file}`.padEnd(36)} ${Math.round(jpg.length / 1024)} KB`);
  }
  ws.close();
} finally {
  chrome.removeAllListeners('exit');
  const closed = new Promise(r => chrome.once('exit', r));
  chrome.kill();
  await closed;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  await site.stop();
}
