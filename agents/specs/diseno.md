---
title: Lineamientos de diseño ISWC (canónico)
tags: [iswc-base, specs, diseno]
aliases: [diseno, DISENO, lineamientos]
---

# Lineamientos de diseño ISWC

Versión **canónica** de las reglas visuales del ecosistema: valen para el kit (`iswc-base`), sus plugins
(`iswc-ui-kit`, `iswc-data-kit`, `iswc-docs-kit`) y **toda app** sobre el kit. Una app las enlaza desde su
`DISENO.md` (la plantilla de `create-iswc-app` ya lo trae) y solo añade lo suyo (sus tokens `--<app>-*`, que a su
vez derivan de la paleta).

Cada regla dice **qué** tiene que ser cierto para quien mira la pantalla, y qué guardián lo comprueba.

Guardianes: `agents/tests/gobernanza/color-estandar.test.ts`, `agents/tests/gobernanza/colores-derivados.test.ts`, `agents/tests/gobernanza/coherencia-paleta.test.ts` y `agents/tests/gobernanza/movimiento-reducido.test.ts`.

## 1. Color: todo sale de la paleta

- Ningún color quemado: ni `#hex`, ni `rgb()`/`hsl()`/`oklch()` con valores fijos, ni `white`/`black`.
  Excepciones: las **semillas** (`--iswc-color-<semantico>`, la marca y el contraste de cada paleta) y el color de
  una **máscara** (`mask`, `mask-image`), donde solo importa el alpha.
- Base: los tokens de la paleta activa (`--iswc-color-brand`, `--iswc-color-contrast`, `--iswc-color-danger`…,
  `--iswc-bg`, `--iswc-bg-page`, `--iswc-paper-bg`, `--iswc-border`…).
- Una variación es **color relativo o mezcla** sobre un token, nunca un valor nuevo:

  | Variación | Forma |
  | --- | --- |
  | tono | `oklch(from var(--iswc-color-brand) l c calc(h + 150))` |
  | luz / croma | `oklch(from X calc(l + 0.1) calc(c * 0.6) h)` |
  | alpha | `oklch(from X l c h / 0.25)` o `color-mix(in srgb, X 25%, transparent)` |
  | gris del tema | `oklch(from var(--iswc-color-neutral) L 0 0)` |

- Los tokens propios de una app (`--<app>-*`) solo derivan de la paleta, así siguen a las 25 paletas y a los modos.
- Guardián: `agents/scripts/colores-derivados.mjs` (kit, prueba `colores-derivados`; iswc-ui-kit `W-COLOR-05`).
  Runbook: [`estandar-color`](../runbooks/estandar-color.md).

## 2. Texto sobre fondo: contraste automático por superficie

- Nunca un color de letra fijo sobre un fondo de color. El texto sale de **`bg2font`**: blanco o negro (nunca gris)
  según la luz y el croma del fondo:
  `oklch(from $bg clamp(0, round(calc((var(--iswc-bg2font-umbral, 0.65) + c * 0.5 - l) * 1000), 1), 1) 0 0)`.
- Cada superficie es su propio contexto de letra: `data-iswc-surface="page" | "paper" | "bar" | "custom"`
  (en SCSS: `@include superficie($bg)` o `@include papel`). Dentro valen `--iswc-surface-bg`,
  `--iswc-surface-text`, `--iswc-text*`, `--iswc-brand-text` (la marca legible sobre esa superficie) y
  `--iswc-control-text`. En `custom` la app fija `--iswc-surface-bg` y el kit calcula el texto.
- Card, dialog, drawer, dropdown, tooltip, popover, carousel, details y las barras y el pie del app-shell ya son
  superficie en el kit. Un contenedor propio con fondo propio declara la suya.
- En un SVG la letra sale de la forma que tiene debajo: `legibleInk(tinta, flattenColors(fondo, ...capas))` de
  `core/color`; `contrastFontColor(fondo)` da blanco u oscuro, siempre a 4.5:1 o más.
- Última medida de esquinas, divisor y paletas: [informe visual](../evidencias/contraste-contexto/informe-visual.md).
- Lo vigila `agents/tests/gobernanza/superficie-contexto.test.ts`: una regla que pinta `--iswc-bg`, `-soft`, `-elev` o
  `--iswc-code-bg` sin su contexto pone el gate en rojo; las excepciones van nombradas con su motivo. El contraste real lo mide
  `agents/tests/navegador/superficie-contraste.test.ts` en claro y oscuro, con y sin panda.
- Las esquinas salen de `--iswc-radius` (0.25em) y `--iswc-radius-sm` (0.125em); solo círculos y píldoras llevan la suya.
- El texto normal llega a 4.5:1 contra su fondo en las 25 paletas × 4 modos.
- Guardianes: `surface-contrast` (kit: 1600 combinaciones y el caso delfín), `coherencia-paleta`
  (runbook [`coherencia-paleta-y-modo`](../runbooks/coherencia-paleta-y-modo.md)).

## 3. Tema y Panda

- Claro y oscuro tienen que verse igual de bien: ninguno es «el de verdad».
- **Panda invierte solo el fondo de la página.** Cards, contenedores, bordes y texto siguen el tema: en
  oscuro + panda la página es clara y las cards son oscuras.
- Se comprueba siempre en: oscuro, claro, oscuro + panda, claro + panda, y con una paleta cuya marca está cerca del
  umbral (delfín).

## 4. Movimiento: `prefers-reduced-motion`

- Con reducción de movimiento activa, **ningún efecto decorativo anima**: partículas, brillos y esqueletos que
  laten, pulsos, radares, sacudidas, entradas al hacer scroll, flotar, auroras, marquesinas, zoom de fondos. Se
  apagan o quedan estáticos.
- **Nada esencial depende de una animación**: el contenido queda visible y usable sin ella (lo que entra al hacer
  scroll queda con opacidad 1; un panel que se abre aparece sin transición).
- Un indicador de estado (el giro de «cargando») puede seguir, pero lento: comunica, no decora.
- En CSS: un bloque `@media (prefers-reduced-motion: reduce)` junto a cada animación. En JS: no se crea el efecto
  (lienzo, bucle de `requestAnimationFrame`) si `matchMedia('(prefers-reduced-motion: reduce)').matches`.
- Guardián: `movimiento-reducido` (kit) y `W-MOV-01` (iswc-ui-kit).

## 5. Imágenes y carga

- Toda imagen reserva su espacio antes de cargar: `ratio` en `iswc-figure` / `iswc-theme-img` (`16/9`, `4/3`, `1`).
  Nada se encoge ni salta mientras carga; sin `ratio` el kit reserva 16/9 y luego recuerda la proporción real.
- Carruseles: el kit precarga las láminas vecinas; no se añade precarga a mano.
- Guardián: e2e `media-carga` (iswc-ui-kit).

## 6. Kit, plugins y reuso

- El kit se consume **solo por CDN**, fijado por SHA de 40. Nada de componentes propios para lo que el kit ya
  resuelve (`iswc-base/inventario.md`).
- Las paletas propias de una app se publican como **plugin** (`dist/cdn/plugin.json` + `dist/cdn/palettes/*.json`)
  para que salgan en `<iswc-palette-selector>` de cualquier app.
- Lo que se repite en otra app sube al kit (interfaz) o a DER (datos), con su `.md` y el SHA verificado.

## 7. Responsive y compartir

- Móvil desde **375 px** sin scroll horizontal.
- Metadatos Open Graph y Twitter completos, con imagen de 1200×630. Si cambia un dato visible en la imagen, se
  regenera.

## Checklist antes de entregar un cambio visual

- [ ] `colores-derivados.mjs <repo>` sale en verde (0 quemados).
- [ ] Texto legible en oscuro, claro, oscuro + panda y claro + panda, con delfín y otra paleta.
- [ ] Con `prefers-reduced-motion: reduce` nada decorativo se mueve y todo el contenido se ve.
- [ ] Las imágenes llevan `ratio`; nada salta al cargar.
- [ ] 375 px sin scroll horizontal.
- [ ] Una app: OG y Twitter con imagen 1200×630.
