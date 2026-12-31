# Stay True — Claude Code Context

## Project Identity

Portfolio/marketing site for **Stay True Digital Studio**, a web development agency in Cancún, Mexico. One-page design showcasing services, projects, stack, process, and contact info.

**Owner:** Kabir (kabiralberto10@gmail.com | WhatsApp +52 998 116 9584)

---

## Stack

| Layer | Tech |
|---|---|
| Framework | Astro.js v6.1.3 (static output) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4.2.2 |
| Animation | GSAP v3.15.0 + ScrollTrigger |
| Smooth scroll | Lenis v1.3.23 |
| 3D (Hero) | Three.js v0.184.0 (particle network) |
| Package manager | pnpm |
| Node.js | >=22.12.0 |

---

## Dev Commands

```bash
pnpm dev        # localhost:4321
pnpm build      # → dist/
pnpm preview    # preview dist/
```

---

## File Structure

```
src/
  pages/
    index.astro       # ENTIRE SITE — ~1,260 lines, monolithic
    fiestas/          # Christmas and 2027 cards, one file (moves to src/tarjetas/ later)
    tarjetas/         # index.astro = public page to pick a theme; [tema].astro = the card's HTML
  tarjetas/           # the themed cards' engine, one file per part (see "Themed cards")
    juegos/           # one minigame per file
  styles/
    global.css        # Tailwind import + custom theme vars + keyframes
public/
  favicon.ico
  favicon.svg
  img/logo.svg
astro.config.mjs      # Astro config (Tailwind via Vite plugin)
tsconfig.json         # extends astro/tsconfigs/strict
```

**Single file architecture for the site.** Everything lives in `index.astro`. No components, no layouts, no utilities. This is intentional — keep it that way unless explicitly asked to refactor. The themed cards are the exception.

### Themed cards (`/tarjetas/<tema>/`)

- Anyone creates one for free from `/tarjetas/`. The content travels in the link; nothing is stored here
- `src/tarjetas/temas.ts` holds everything that changes between themes: texts, packaging, paintings, melody, final figure, game. No other file has conditions per theme
- Each file does one job; open the one you need: `enlace` (link), `conteo` (Bibi), `formulario`, `mensaje`, `sonido`, `escena` (camera, states, loop), `empaque`, `adornos`, `liston`, `luces`, `cuadro`, `particulas`, `muestra` (live preview in the form), `estudio` (light and background), `taller` (shared helpers), `diseno` (colors and shapes)
- Every game is one object with the same functions: `empezar`, `tocar`, `actualizar`, `solo` (nobody touches) and `quitar` (the box closes). It cannot be lost and it advances alone
- Keep it simple: no base classes, no plugin registry, no new dependencies. Split a file when it does two jobs, not because of its length
- New theme: an entry in `temas.ts`, a file in `juegos/` (or reuse one), its paintings (`scripts/fiestas-cuadros.mjs`) and its WhatsApp preview (`node scripts/fiestas-vistas.mjs tarjetas/<tema>`). Also add it to `UsoTarjeta::TEMATICAS` and `CUADROS` in Bibi Box, and deploy Bibi Box first
- Links already sent must keep working: do not rename a theme, a painting, a color or a URL parameter, and do not change `cardId()`

---

## Design System

### Colors (CSS custom properties in global.css)

Derived from the logo kit in `brand/` (see `brand/README.md`). Tailwind v4 `@theme` tokens:

```css
--color-canvas: #0a090d        /* bg (tinta, slightly violet) */
--color-canvas-deep: #060509
--color-canvas-raised: #121018
--color-fg: #f4f1de            /* hueso */
--color-fg-muted: #9a9585      /* warm gray */
--color-accent: #10b981        /* esmeralda — CTAs */
--color-accent-bright: #34d399 /* hover */
--color-accent-deep: #05946b
--color-uva: #5a0b99           /* fills / glows only (low contrast on dark) */
--color-uva-soft: #b794f4      /* purple accent text */
--font-serif: DM Serif Display /* headings (.grad-heading applies it) */
--font-script: Yellowtail      /* one accent word: .script-accent */
```

Brand utilities in global.css: `.eyebrow` (section label with bowtie mark), `.bowtie`, `.seam-y` / `.seam-top` / `.seam-strong` (two-tone uva|esmeralda lines). No lime or neon greens.

### Theme
- Dark background (#0a090d)
- Two-tone accent: esmeralda + uva, hueso text, serif headings
- Glassmorphism (backdrop-blur + transparency)
- Card-based layouts + bento grid
- Responsive: mobile-first, `md:` breakpoint

---

## Animations

All animations managed via GSAP + ScrollTrigger. Key patterns:

- **Scroll progress bar** — fixed top, width tied to scroll position
- **Hero entrance** — staggered 3D emerge (rotateX / rotateY / perspective) on load
- **Hero background** — Three.js particle network with connection lines (130 particles desktop, 55 mobile), mouse parallax, scroll-linked camera depth
- **Stats counters** — animated number increment on scroll-into-view
- **Section headers** — stagger animations per section (rotateX perspective)
- **Service cards** — 3D tilt-up scrub reveal (rotateX)
- **Project cards** — horizontal drift on scroll (rotateY from left/right)
- **Why Us / Bento** — main card scale-in + blur, feature cards tilt-in with rotation
- **Stack badges** — sequential rotateY flip wave
- **Process steps** — scrubbed timeline slide-in + active glow state

**Lenis** wraps all scrolling (1.2s duration). GSAP ticker runs inside Lenis RAF.

**Accessibility:** `prefers-reduced-motion` check disables all animations.

---

## Page Sections (in order)

1. **Hero** — headline, location badge, CTA buttons (WhatsApp + portfolio), stats
2. **Servicios** — Web Dev, Mobile Apps, Desktop Apps
3. **Proyectos** — 12 real projects (see data array in index.astro)
4. **Cuadros de clientes** (`#cuadros`) — the paintings from the private `/fiestas/<slug>/` cards, hung on a wall. Links go to the client's site, never to the card
5. **Por Qué Stay True** — bento grid: 1 hardcoded main card (`#bento-main`) + 4 array items from `bentoFeatures`
6. **Stack Tecnológico** — 12 tech badges
7. **Proceso** — 4-step methodology
8. **Contacto** — CTA section (WhatsApp + Email)
9. **Footer** — nav links, contact, copyright

---

## Data (in index.astro)

All site content is defined as arrays near top of frontmatter:

| Array | Contents |
|---|---|
| `services` | 3 service definitions |
| `projects` | 12 project entries (name, url, desc, stack, active) |
| `paintings` | 5 client paintings (slug = files in `public/fiestas/`; `name` must match `projects.ts` to get a link) |
| `bentoFeatures` | 4 value propositions (rendered into bento grid alongside hardcoded main card) |
| `techStack` | 12 tech badges |
| `processSteps` | 4 process steps |

To add/edit content → find these arrays, edit inline. No CMS, no external data source.

---

## Key Conventions

- **Spanish content** — all user-facing text is Spanish (Mexican market)
- **No component splits** — don't extract to components unless asked (themed cards use `src/tarjetas/`)
- **Tailwind classes** — prefer Tailwind over custom CSS
- **GSAP for animation** — don't add CSS animations for scroll effects; use GSAP
- **No adapters** — static site, no SSR, no API routes
- **pnpm only** — don't use npm or yarn

---

## Known Architecture Notes

- `dist/` is committed to repo (built output tracked)
- All JS is inline in `<script>` tag at bottom of index.astro (~lines 887–1259)
- Only the cards use dynamic routes (`fiestas/[...proyecto].astro`, `tarjetas/[tema].astro`)
- Tailwind v4 uses `@import "tailwindcss"` syntax (not v3 `@tailwind` directives)
- GSAP ScrollTrigger registered via `gsap.registerPlugin(ScrollTrigger)`
- Three.js particle scene is inside the same `<script>`, only runs if `prefers-reduced-motion: reduce` is NOT matched
- `https://panel.bibi.staytruemx.com/sitio.js` (repo `staytrue-forms`, `resources/js/sitio.js`) measures visits, clicks, sections, speed and errors on index, proyectos, tarjetas (only the public page, not the cards) and aviso-privacidad; shown in `/admin/visitas`. The tag goes at the end of `<body>` in each page. When you add, rename or reorder a home section, or change one of those routes, update its `app/Enums/Proyecto.php` too: unknown ids are rejected. Deploy Bibi Box first. `?prueba` excludes that browser on every product site
- Mobile menu toggle + card spotlight mouse-tracking are vanilla JS in the same inline script

---

## Contact / Business Info

- Studio: Stay True Digital Studio
- Location: Cancún, México
- WhatsApp: +52 998 116 9584
- Email: kabiralberto10@gmail.com
- Claimed experience: 7+ years
- Projects delivered: 12+
