import type { ImageMetadata } from 'astro';

// ── Single source of truth for every project ───────────────────
// Used by `/` (index.astro) and `/proyectos` (proyectos.astro).
//
// `home` decides where a project shows up on the home page:
//   'featured' → shown on the home page, in the block for its `category`:
//                sitios + sistemas → pinned horizontal "cinema"
//                (needs `img` + `metric`); escritorio → interactive
//                desktop (needs `appShot` + `icon`); juegos → playable stage
//   false      → only listed on /proyectos
//
// `category` also drives the filters on /proyectos (?tipo=<category>).
//
// /proyectos shows every project that has an `img` (screenshot + name
// only). Only list work that is 100% Stay True's; no private/third-party
// systems. No `img` → not listed.
//
// Every `metric` is a verifiable fact about the build, not a claimed
// business outcome we can't back up.
//
// Adding a project: drop a 1440×900 .webp in src/assets/projects/, then
//   {
//     name: "Nombre",
//     category: 'sitios',
//     kind: "Categoría",
//     img: shot("projects/archivo.webp"),
//     url: "https://…",
//     description: "…",
//     stack: ["Astro.js"],
//     accent: "#10b981",
//     home: false,
//   },

// Las capturas viven en src/assets para que Astro genere sus tamaños; si el
// nombre está mal, el build falla en vez de publicar una imagen rota.
const shots = import.meta.glob<{ default: ImageMetadata }>('../assets/{projects,apps}/*.webp', { eager: true });
const shot = (file: string): ImageMetadata => {
  const found = shots[`../assets/${file}`];
  if (!found) throw new Error(`Falta la captura src/assets/${file}`);
  return found.default;
};

export const WHATSAPP = "https://wa.me/529981169584?text=Hola%20Stay%20True%2C%20quiero%20cotizar%20un%20proyecto";
export const EMAIL    = "hola@staytruemx.com";

// What the client is buying. Order = order of the filters on /proyectos.
export const categories = [
  { id: 'sitios',     label: "Sitios y tiendas" },
  { id: 'sistemas',   label: "Sistemas y plataformas" },
  { id: 'escritorio', label: "Apps de escritorio" },
  { id: 'juegos',     label: "Juegos" },
] as const;

export type Category = (typeof categories)[number]['id'];

export type Project = {
  name: string;
  category: Category;
  kind: string;
  year?: string;
  img?: ImageMetadata;
  url: string | null;
  store?: string; // Google Play link, shown next to the main link
  app?: string; // direct download; `url` is then the landing (or the repo)
  appShot?: ImageMetadata; // the app itself, for the desktop block on the home page
  icon?: string; // app icon, for that block's taskbar
  displayUrl?: string; // host shown in the browser-chrome bar when it differs from `url`
  description: string;
  metric?: string;
  stack: string[];
  note?: string | null;
  accent: string;
  home: 'featured' | false;
};

// Text for the link to `url`.
export const urlLabel = (p: Project) =>
  p.url?.startsWith('https://github.com/') ? "Ver en GitHub"
  : p.app ? "Ver landing"
  : "Visitar sitio";

// Array order = display order, on both pages.
export const projects: Project[] = [
  {
    name: "Zenin",
    category: 'sistemas',
    kind: "Gestión comercial · Facturación CFDI",
    year: "2026",
    img: shot("projects/zenin.webp"),
    url: "https://zenin.staytruemx.com",
    description:
      "Sistema de gestión comercial que lleva el negocio de la cotización al cobro en un solo lugar: cotizaciones que se vuelven factura con un clic, CFDI 4.0 timbrado con PAC autorizado, complementos de pago, cancelaciones, cobranza y avisos por WhatsApp. La landing es un recorrido 3D por una oficina-maqueta.",
    metric: "CFDI 4.0 con implementación acompañada",
    stack: ["Laravel", "Astro.js", "Three.js"], // TODO: confirmar
    accent: "#d9606e",
    home: 'featured',
  },
  {
    name: "Novara",
    category: 'sistemas',
    kind: "Plataforma inmobiliaria · CRM",
    year: "2026",
    img: shot("projects/novara.webp"),
    url: "https://novara.staytruemx.com",
    description:
      "Plataforma para inmobiliarias con dos piezas conectadas: sitio de catálogo con la marca de cada agencia y un CRM que recibe cada lead, lo reparte por asesor y da seguimiento por etapas hasta el cierre. Un solo inventario alimenta al sitio y al CRM.",
    metric: "Catálogo y CRM sobre un solo inventario",
    stack: ["Astro.js", "TypeScript", "Three.js"],
    accent: "#ff7a59",
    home: 'featured',
  },
  {
    name: "Notame",
    category: 'escritorio',
    kind: "App de escritorio · Windows, Mac y Linux",
    year: "2026",
    img: shot("projects/notame.webp"),
    url: "https://notame.staytruemx.com",
    app: "https://github.com/stkabir/notame-releases/releases/latest/download/Notame-setup.exe",
    appShot: shot("apps/notame.webp"),
    icon: "/img/apps/notame-icon.svg",
    description:
      "App de notas adhesivas que flotan sobre cualquier ventana. Varias notas con listas de tareas, modo libreta, modo fantasma semitransparente, anclaje a bordes, envío cifrado entre PCs y guardado automático, todo local y sin cuenta.",
    metric: "Windows 10/11, Mac y Linux",
    stack: ["Tauri", "Rust", "TypeScript"], // TODO: confirmar
    accent: "#facc15",
    home: 'featured',
  },
  {
    name: "Mezcal Tierra Mística",
    category: 'sitios',
    kind: "E-commerce artesanal",
    year: "2026",
    img: shot("projects/tierra-mistica.webp"),
    url: "https://tierramisticamezcal.com",
    description:
      "Tienda en línea para mezcal artesanal de Oaxaca. Catálogo por variedad de agave, carrito propio, cálculo de envío por código postal y contenido editorial sobre el proceso de producción.",
    metric: "Carrito y envíos a la medida",
    stack: ["Astro.js", "TypeScript", "E-commerce"],
    accent: "#10b981",
    home: 'featured',
  },
  {
    name: "Pierusa",
    category: 'sitios',
    kind: "Suministro industrial",
    year: "2026", // TODO: confirmar
    img: shot("projects/pierusa.webp"),
    url: "https://pierusa.com.mx",
    description:
      "Sitio bilingüe para importadora de equipo industrial fundada en 1987. Directorio de fabricantes por línea (bombas, válvulas, instrumentación), Line Card descargable y solicitud de cotización.",
    metric: "Bilingüe ES / EN + catálogo de marcas",
    stack: ["Astro.js", "TypeScript", "SEO"], // TODO: confirmar
    accent: "#60a5fa",
    home: 'featured',
  },
  {
    name: "ISCYTEC",
    category: 'sitios',
    kind: "Institución educativa",
    year: "2026",
    img: shot("projects/iscytec.webp"),
    url: "https://iscytec.mx",
    description:
      "Sitio para instituto de preparatoria y licenciatura en línea en Mazatlán. Oferta académica por plan de estudios, información de becas e inscripciones, y solicitud de informes directa por formulario y WhatsApp.",
    metric: "Bachillerato y licenciatura en línea",
    stack: ["Astro.js", "TypeScript", "SEO"],
    accent: "#fbbf24",
    home: 'featured',
  },
  {
    name: "Blasto",
    category: 'juegos',
    kind: "Videojuego · Web y Android",
    year: "2026", // TODO: confirmar
    img: shot("projects/blasto.webp"),
    url: "https://blasto.pro",
    store: "https://play.google.com/store/apps/details?id=pro.blasto.game&pcampaignid=web_share",
    description:
      "Arcade de naves que se juega en el navegador y ya está publicado como app en Google Play. Power-ups, personalización de nave, tienda en la web y marcador global de jugadores.",
    metric: "Publicado en Google Play · Ranking Top 100",
    stack: ["TypeScript", "Canvas", "Node.js"], // TODO: confirmar
    accent: "#22d3ee",
    home: 'featured',
  },
  {
    name: "Grupo Maxxum",
    category: 'sitios',
    kind: "Construcción y bienes raíces",
    year: "2026",
    img: shot("projects/maxxum.webp"),
    url: "https://maxxum.staytruemx.com",
    description:
      "Sitio para grupo de Querétaro con dos divisiones: Maxxum Construcciones (obra, remodelación, impermeabilización y pintura) y Maxxum Real Estate (venta, renta y desarrollos). Cotización de proyectos, propiedades, contacto por WhatsApp y Lía, asistente virtual que orienta al visitante.",
    metric: "Dos divisiones, un solo sitio",
    stack: ["Astro.js", "TypeScript", "IA"], // TODO: confirmar
    accent: "#e11d48",
    home: 'featured',
  },
  {
    name: "Brickell News",
    category: 'sitios',
    kind: "Portal editorial",
    year: "2024",
    img: shot("projects/brickell-news.webp"),
    url: "https://brickell.news",
    description:
      "Portal de noticias con gestor de contenidos propio, portadas dinámicas por sección y SEO técnico a fondo. Está hecho para publicar decenas de notas al día.",
    metric: "CMS propio + SEO técnico",
    stack: ["Laravel", "Astro.js"],
    accent: "#b794f4",
    home: false,
  },
  {
    name: "AMX Developers",
    category: 'sitios',
    kind: "Desarrollo inmobiliario",
    year: "2026",
    img: shot("projects/amx-developers.webp"),
    url: "https://amxdevelopers.com",
    description:
      "Sitio bilingüe (ES/EN) para desarrolladora inmobiliaria de lujo con proyectos en México y Miami. Portafolio de obras, galerías a pantalla completa y contacto directo por WhatsApp.",
    metric: "Bilingüe ES / EN",
    stack: ["Astro.js", "TypeScript", "SEO"],
    accent: "#34d399",
    home: false,
  },

  {
    name: "El Buscador",
    category: 'escritorio',
    kind: "App de escritorio · Windows, Mac y Linux",
    year: "2026",
    img: shot("projects/el-buscador.webp"),
    url: "https://el-buscador.staytruemx.com",
    app: "https://github.com/stkabir/el-buscador/releases/latest/download/el-buscador-amd64-installer.exe",
    appShot: shot("apps/el-buscador.webp"),
    icon: "/img/apps/el-buscador-icon.svg",
    description:
      "Analizador de disco para Windows, Mac y Linux, gratis y open source. Escanea el disco, muestra lo que más pesa en un mapa visual y explica qué se puede borrar con seguridad, con interfaz en español e inglés.",
    metric: "Open source, para Windows, Mac y Linux",
    stack: ["Go", "Wails", "Astro.js"], // TODO: confirmar
    accent: "#34d399",
    home: 'featured',
  },
  {
    name: "Veeet",
    category: 'escritorio',
    kind: "App de escritorio · Windows, Mac y Linux",
    year: "2026",
    img: shot("projects/veeet.webp"),
    url: "https://veeet.staytruemx.com",
    app: "https://github.com/stkabir/veeet/releases/latest/download/Veeet-x64.exe",
    appShot: shot("apps/veeet.webp"),
    icon: "/img/apps/veeet-icon.webp",
    description:
      "Visualizador de audio para Windows, Mac y Linux, hecho en Rust. Dibuja lo que suena en la computadora, de Spotify a YouTube, con 48 escenas, varias inspiradas en las de Windows Media Player. Abre al instante.",
    metric: "48 escenas que siguen tu música",
    stack: ["Rust", "WASAPI", "Astro.js"],
    accent: "#22d3ee",
    home: 'featured',
  },
  {
    name: "Rust'n'Roll",
    category: 'escritorio',
    kind: "App de escritorio · Windows, Mac y Linux",
    year: "2026",
    img: shot("projects/rust-n-roll.webp"),
    url: "https://rust-n-roll.staytruemx.com",
    app: "https://github.com/stkabir/rust-n-roll/releases/latest/download/rust-n-roll.exe",
    appShot: shot("apps/rust-n-roll.webp"),
    icon: "/img/apps/rust-n-roll-icon.svg",
    description:
      "Reproductor de música para Windows, Mac y Linux, con escenas de Veeet. Junta tu biblioteca local y Spotify en una misma cola, con letras sincronizadas, ecualizador de 10 bandas, editor de etiquetas y 25 temas.",
    metric: "Biblioteca local y Spotify en una cola",
    stack: ["Rust", "egui", "SQLite"],
    accent: "#fb7185",
    home: 'featured',
  },

  {
    name: "Bibi Box",
    category: 'sistemas',
    kind: "Caja de herramientas para negocios",
    year: "2026",
    img: shot("projects/bibi-box.webp"),
    url: "https://bibi.staytruemx.com",
    description:
      "Las herramientas de tu negocio en un solo panel: activas las que necesitas y, si te falta una, la construimos. Empieza con formularios y encuestas: cada negocio entra a su panel, administra sus clientes y comparte un enlace que se contesta sin crear cuenta. La landing es una caja en 3D que se abre con Bibi adentro.",
    metric: "Se contesta con un enlace, sin crear cuenta",
    stack: ["Laravel", "Filament", "Astro.js", "Three.js"],
    accent: "#f2b92e",
    home: 'featured',
  },
  {
    name: "Umbral Inmobiliaria",
    category: 'sistemas',
    kind: "Demo · Bienes raíces",
    year: "2026",
    img: shot("projects/demo-inmobiliaria.webp"),
    url: "https://demo-inmobiliaria.staytruemx.com",
    description:
      "Plataforma demo para inmobiliaria con propiedades en cinco ciudades de México. Catálogo de casas, departamentos, terrenos y desarrollos con filtros por operación, tipo y ciudad, y Lía, asistente virtual que califica al cliente, agenda visitas y pasa la conversación a WhatsApp.",
    metric: "Asistente virtual con pase a WhatsApp",
    stack: ["Astro.js", "TypeScript", "IA"], // TODO: confirmar
    accent: "#d6b98c",
    home: false,
  },
  {
    name: "Catálogo Digital",
    category: 'sitios',
    kind: "Catálogo de servicios · Abogados",
    year: "2026",
    img: shot("projects/catalogo-digital.webp"),
    url: "https://catalogo-digital.staytruemx.com",
    description:
      "Catálogo digital de servicios pensado para despachos de abogados: consultas, divorcios, testamentos, constitución de empresas y más, con perfiles del equipo, testimonios, preguntas frecuentes y solicitud de consulta por WhatsApp. El concepto se adapta a cualquier giro que venda servicios.",
    metric: "Adaptable a cualquier giro",
    stack: ["Astro.js", "TypeScript", "Tailwind CSS"], // TODO: confirmar
    accent: "#c9a45c",
    home: false,
  },
  {
    name: "Maskanieves",
    category: 'sitios',
    kind: "Marca local · Cancún",
    year: "2026",
    img: shot("projects/maskanieves.webp"),
    url: "https://maskanieves.com",
    description:
      "Sitio con identidad propia para heladería artesanal de Cancún. Catálogo de sabores por categoría, menú con precios y pedidos directos por WhatsApp para domicilio y eventos.",
    metric: "Pedidos directos por WhatsApp",
    stack: ["Astro.js", "Tailwind CSS", "TypeScript"],
    accent: "#6ee7b7",
    home: false,
  },
  {
    name: "Creditaria",
    category: 'sistemas',
    kind: "Herramienta financiera",
    img: shot("projects/cotizador-credito.webp"),
    url: "https://simulador-credito-ulises.netlify.app/cotizador/",
    displayUrl: "simulador-cotizador.com",
    description: "Simulador financiero que calcula mensualidades en tiempo real, con una interfaz pensada para que más visitantes terminen solicitando.",
    stack: ["Astro.js", "React"],
    note: null,
    accent: "#b794f4",
    home: false,
  },
  {
    name: "Stay Color",
    category: 'juegos',
    kind: "Juego web",
    img: shot("projects/stay-color.webp"),
    url: "https://color.staytruemx.com",
    description: "Juego de lógica para ordenar bloques de color por columnas: 1,000 niveles por movimientos o por tiempo, modos infinito y personalizado, y una clasificación en línea donde el servidor comprueba cada partida.",
    stack: ["TypeScript", "Node.js", "PostgreSQL"],
    note: null,
    accent: "#facc15",
    home: 'featured',
  },
  {
    name: "Incaja",
    category: 'juegos',
    kind: "Juego web",
    img: shot("projects/incaja.webp"),
    url: "https://incaja.staytruemx.com",
    description: "Juego de encajar piezas con dos modos: llenar una silueta sin dejar huecos, u ordenar una caja de objetos hasta que nada se encime. Se juega sin cuenta y tiene clasificación en línea por tiempo.",
    stack: ["TypeScript", "Node.js", "PostgreSQL"],
    note: null,
    accent: "#c99a2e",
    home: 'featured',
  },
];
