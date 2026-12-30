---
title: 04 — Estilos SCSS
tags: [iswc-base, skills]
aliases: [estilos]
---

<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/04-estilos.md -->
# 04 — Estilos SCSS

- **Fuente canónica `.scss`**, hermana del componente; el build la compila (`.tmp-scss/`) y la incrusta en su módulo
  (`import css from 'iswc:css'` + `static override css = css`: el molde del kit crea una hoja por clase y la adopta). Ningún
  `.css` vive en `src/` ni `view/`; ningún `<style>` ni constante CSS escrita a mano en un `.ts`.
- **Colores solo con tokens del kit** `--iswc-*` (siguen al tema y la paleta): fondos `--iswc-bg`,
  `--iswc-bg-soft`, `--iswc-bg-elev`, `--iswc-surface`; texto `--iswc-text`, `--iswc-text-soft`,
  `--iswc-text-dim`; bordes `--iswc-border`, `--iswc-border-soft`; acento `--iswc-accent`,
  `--iswc-brand-text`, `--iswc-on-accent`; estado `--iswc-color-{success,warning,danger,info}`
  (+ `-strong`, `-pale`). Sin hex, `rgb()`, `white`/`black`. Un tono nuevo = `color-mix()` de tokens.
- **`_tokens.scss`** (`@use "tokens" as t;`): escala `t.esp(1..10)` y `t.radio(sm|md|lg)`.
- **`_mixins.scss`** (`@use "mixins" as m;`): patrones repetidos (`m.host-bloque`, `m.una-linea`,
  `m.rotulo($opacidad)`). Un patrón entra cuando se repite en varias hojas.
- **Anidado al máximo** bajo la raíz de cada bloque (`.x { &:hover {…} .y {…} }`).
- **`prefers-reduced-motion`**: toda hoja con `transition`/`animation` declara el bloque que las apaga.
- Personalizar el kit solo con sus tokens y los `::part()` que expone (no inventar parts).
- `app.scss` es solo light DOM (página); oculta el body hasta `data-app-ready`.

**Tipografía.** La fuente la fija la app, no el kit: el kit solo publica `--iswc-sans` (la del sistema) y `--iswc-mono`. La app define `--iswc-font-sans` en `:root` — NUNCA dentro de `[data-palette="..."]`, porque al cambiar de paleta el token caería, `font-family` quedaría inválido y la página se vería en la serif por defecto del navegador (Times New Roman). Pila recomendada: cuerpo `Inter` (la mejor para UI y texto denso), títulos `Plus Jakarta Sans` (personalidad); la cola es `var(--iswc-sans)` del kit. Todo `font-family` se escribe con red de seguridad: `var(--iswc-font-sans, <pila>)`, para que nunca pueda quedar sin resolver. La webfont se carga SIN BLOQUEAR: `preconnect` + `<link rel="preload" as="style" onload="this.rel='stylesheet'">` + `<noscript>` con la hoja normal, y la URL de Google Fonts con `display=swap` (la webfont llega después y el texto no se queda invisible).

**Paletas (25) y Panda.** `data-palette` acepta una de las 25 paletas generales
del kit (`src/styles/palettes.json`): rojos `cardenal` `rubi` `granate`;
naranjas/amarillos `citrino` `marte` `jupiter` `cobre` `ambar`; verdes `iguana`
`esmeralda` `peridoto` `jade` `menta` `olivino`; azules/cianes `delfin`
(default) `zafiro` `turquesa` `neptuno` `aguamarina` `lapislazuli`;
violetas/rosas `orquidea` `amatista` `flamenco` `tanzanita`; neutro `luna`.
Cada una tiene main (`--iswc-color-brand`), contraste (`--iswc-color-contrast`,
`--iswc-contrast-text`, `--iswc-contrast-soft`), bright (`--iswc-color-bright`),
superficies y textos tintados por su tono. `data-panda` en el mismo nodo que
`data-theme` invierte solo el fondo de la página (`--iswc-bg-page`); papeles,
componentes y textos siguen el tema. El usuario elige ambas con `<iswc-palette-selector>`
(persisten en `iswc:app-cfg` → `palette`, `panda`); `initApp({ palette, panda })`
fija los valores iniciales.

**Un color propio del componente** se escribe con `color: tinta($color)` y se usa de fondo sólido con
`@include relleno($color)`: los dos contrastan con cualquier paleta.

**Superficies: el color de letra sale del fondo.** Cada superficie calcula su texto
con `bg2font` (oklch: blanco o negro según la luminosidad de SU fondo), y los suaves y
tenues se mezclan con ese fondo. Así contrasta en dark, light y panda sin CSS de la app.
El kit lo trae de serie en el `body` (con `data-theme`: la página, `--iswc-bg-page`),
en los componentes de papel (cards, diálogos, popovers: `@include papel`) y en la
cabecera y el pie de `<iswc-app-shell>` (el pie va sobre la página). Para un bloque
propio basta un atributo (solo pone tokens y `color`; el fondo lo pinta la app con
`background: var(--iswc-surface-bg)`):

| Atributo | Fondo del que sale el texto |
|---|---|
| `data-iswc-surface="page"` | `--iswc-bg-page` (secciones o pies sobre la página) |
| `data-iswc-surface="paper"` | el papel (`@include papel`): tarjetas y paneles propios |
| `data-iswc-surface="bar"` | `--iswc-bg` del tema (barras) |
| `data-iswc-surface="custom"` | el que la app ponga en `--iswc-surface-bg` (p. ej. una foto con velo) |

Deriva `--iswc-text`, `-soft`, `-dim`, `--iswc-text-page*`, `--iswc-control-text`
(del fondo del control) y `--iswc-brand-text`. No remapees esos tokens a mano en la app.

**Estándar de color.** Ningún color va quemado (hex, `rgb()`, `white`/`black`): todo sale de la
paleta como variación `oklch(from var(--iswc-color-brand) …)` (o `hsl(from …)`, `rgb(from …)`)
cambiando luz, croma, tono o alpha. Solo las semillas (`--iswc-color-<semantico>`, la marca y el
contraste de cada paleta) son literales; las máscaras quedan fuera. El kit lo audita con
`agents/scripts/colores-derivados.mjs` (prueba `colores-derivados`); una app hace lo mismo con
sus tokens propios derivados de los del kit.
