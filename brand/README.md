# Stay True: guía de uso del logo

## La idea

El símbolo es una **llave de mariposa**: dos tablas unidas por una cuña en forma de moño. En carpintería, esa cuña es lo que mantiene unidas dos piezas aunque la madera trabaje con el tiempo. Es lo que hacemos: unir tecnologías, clientes y usuarios en algo que aguante.

El nombre se escribe con dos voces:

- **Stay**, en una serif firme (DM Serif Display), representa la estructura y la palabra que se cumple.
- **True**, en una cursiva tipo firma (Yellowtail), representa lo personal: ser fieles a nosotros mismos.

## Versiones

| Versión | Archivo | Cuándo usarla |
|---|---|---|
| Horizontal (principal) | `svg/staytrue-horizontal-light.svg` / `-dark.svg` | Sitio, facturas, cotizaciones, correos y la mayoría de los casos |
| Apilada | `svg/staytrue-stacked-light.svg` / `-dark.svg` | Redes, portadas y formatos cuadrados |
| Símbolo | `svg/staytrue-symbol.svg` (claro) / `staytrue-symbol-dark.svg` | Avatar, favicon, ícono de app, sello y espacios pequeños |
| Solo texto | `svg/staytrue-wordmark-light.svg` / `-dark.svg` | Cuando el símbolo ya aparece cerca |
| Una tinta | `svg/staytrue-*-mono-black.svg` / `-white.svg` / `-esmeralda.svg` | Impresión a una tinta, sellos, grabado y fax |
| Variante Canvas + lima | `svg/staytrue-alt-canvas-lima-*.svg` | Piezas secundarias o campañas. No reemplaza a la principal |

En los archivos, **light** es la versión para fondos claros y **dark** la versión para fondos oscuros, como el del sitio (`#030704`).

## Qué archivo usar

| Uso | Archivo |
|---|---|
| Factura / CFDI (PDF) | `svg/staytrue-horizontal-light.svg`, o `png/staytrue-horizontal-light-1200.png` si el sistema solo acepta PNG |
| Cotizaciones | Ya está integrado en `.cotizaciones/plantilla/plantilla.html` |
| Firma de correo | `png/email-signature@2x.png`, insertado a **300 px de ancho**. Gmail y Outlook no muestran SVG |
| Sitio web | `public/img/logo.svg` (horizontal oscuro), con favicons en `public/` |
| Foto de perfil en redes (IG, FB, LinkedIn, X, WhatsApp) | `png/staytrue-avatar-1080.png`, o `-400.png` para tamaños pequeños. Símbolo con wordmark sobre fondo oscuro, dentro del área segura circular. Fuente editable: `avatar/avatar.html` |
| Redes / otros formatos | `png/staytrue-symbol-1024.png` o `png/staytrue-stacked-*-1200.png` |
| Impresión grande | Los SVG. Escalan sin perder calidad |

## Colores

### Principal: Uva · Esmeralda + hueso

| Color | HEX | RGB | CMYK aprox. | Uso |
|---|---|---|---|---|
| Uva | `#3b0764` | 59 7 100 | 41 93 0 61 | Tabla izquierda |
| Esmeralda | `#047857` | 4 120 87 | 97 0 27 53 | Tabla derecha y texto "Stay True" sobre claro |
| Hueso | `#f4f1de` | 244 241 222 | 0 1 9 4 | Llave |

Sobre fondo oscuro, los colores suben de tono para que no se pierdan:

| Color | HEX | RGB | CMYK aprox. |
|---|---|---|---|
| Uva (oscuro) | `#5a0b99` | 90 11 153 | 41 93 0 40 |
| Esmeralda (oscuro) | `#05946b` | 5 148 107 | 97 0 28 42 |
| Verde del texto | `#10b981` | 16 185 129 | 91 0 30 27 |

### Variante: Canvas + lima

| Color | HEX | RGB | CMYK aprox. |
|---|---|---|---|
| Canvas | `#0a1f12` | 10 31 18 | 68 0 42 88 |
| Bosque | `#15803d` | 21 128 61 | 84 0 52 50 |
| Lima | `#84cc16` | 132 204 22 | 35 0 89 20 |

Los valores CMYK son una conversión directa. Para imprimir en offset, pide prueba de color: el uva y el esmeralda pueden salir más apagados en papel.

## Espacio y tamaños

- **Área de respeto:** deja alrededor del logo un margen libre igual a la altura de la llave, el moño del centro. Ningún texto ni borde debe entrar en ese espacio.
- **Tamaños mínimos:**
  - Horizontal: 24 px de alto en pantalla o 8 mm en impresión. Se recomienda 32 px o más.
  - Símbolo: 16 px.
  - Por debajo de esos tamaños, la cursiva de "True" pierde detalle. Usa solo el símbolo.

## No hacer

- Cambiar las fuentes, separar "Stay" de "True" o escribirlo en mayúsculas.
- Cambiar los colores de las tablas, o usar la llave en otro color que no sea hueso. La variante Canvas + lima es la única excepción.
- Estirar, inclinar o rotar el logo, o añadirle sombras, brillos, contornos o degradados.
- Poner la versión clara sobre fondo oscuro, o al revés.
- Poner el logo sobre fotos sin un área lisa detrás.

## Fuentes

El texto del logo ya está convertido a trazos, así que no hace falta tener las fuentes instaladas. Si necesitas componer textos que acompañen al logo:

- **DM Serif Display**: licencia SIL Open Font License.
- **Yellowtail**: licencia Apache 2.0.

Las dos son de Google Fonts, gratuitas y permitidas para uso comercial y en logotipos.
