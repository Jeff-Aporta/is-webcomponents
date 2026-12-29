---
name: estandar-color
description: Dejar el SCSS de un repo ISWC (el kit, un plugin como iswc-ui-kit o una app) sin colores quemados (hex, rgb(), white/black): cada color pasa a ser una variación oklch(from …) de la paleta con el mismo valor, con la herramienta colores-derivados.mjs y sus guardianes. Incluye cómo comprobar que el texto sobre cada superficie sigue la fórmula bg2font (blanco o negro, nunca gris).
disparadores:
  - color quemado
  - colores quemados
  - hex en el scss
  - estandar de color
  - oklch from
  - colores derivados
  - texto gris sobre la marca
  - bg2font
  - la card sale blanca en panda
---

# Runbook: quitar los colores quemados del SCSS

Todo color es una variación de la paleta (`oklch(from var(--iswc-color-neutral) …)`). Solo son literales las semillas
(`--iswc-color-<semántico>` y la marca de cada paleta); las máscaras y las líneas `@supports` quedan fuera. La herramienta convierte
cada literal al mismo color, sin cambio visible.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `<BAUL>/transversales/iswc-full/base/iswc-ui-kit` | `/root/work/transversales/iswc-full/base/iswc-ui-kit` |

Los pasos 1, 2 y 4 se corren en la primera; `<repo>` es el que se convierte, en un worktree propio.

## Pasos

1. Ejecuta: `deno run -A agents/scripts/colores-derivados.mjs <repo> --json`
   - Verifica: código 0: está limpio, pasa al paso 4. Código 1: `pendientes` dice archivo y línea.
   - Si falla: código 2: `<repo>` no es la raíz (la carpeta que contiene `src/`).
2. Ejecuta: `deno run -A agents/scripts/colores-derivados.mjs <repo> --fix --json`
   - Verifica: `pendientes` vacío y código 0.
   - Si falla: convierte a mano lo que quede: `oklch(from var(--iswc-color-neutral) <L> <C> <H>)`.
3. Ejecuta: en `<repo>`, `deno task build`
   - Verifica: código 0.
   - Si falla: si falla una línea convertida, corrígela; si faltan hojas, `deno task build:scss`.
4. Ejecuta: `deno task test -- "--solo=colores:,superficies,bg2font,W23,palettes"`; en iswc-ui-kit, además, `deno run -A agents/scripts/gate/test-health.mjs --solo=W-COLOR`
   - Verifica: `rojos=0`.
   - Si falla: un literal nuevo vuelve al paso 2: se convierte, no se añade una excepción.
5. Ejecuta: en `<repo>`, `deno task test:all`
   - Verifica: verde y sin saltadas.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md).

## Reglas

- **No se tocan las semillas** (`--iswc-color-success|warning|danger|info|error|neutral:`) ni `palettes.json`.
- **`palettes.scss` no se edita a mano**: se regenera con `gen-palettes.mjs` (el generador ya escribe derivado).
- **La fórmula de texto es una sola**: `bg2font($bg)` = `oklch(from $bg clamp(0, round(calc((var(--iswc-bg2font-umbral, 0.65) + c * 0.5 - l) * 1000), 1), 1) 0 0)`.
  Nadie escribe otra; los `--_tone-on` y `--iswc-chart-on-N` la usan. Su espejo JS es `bg2fontRgb` (`palette-build.ts`).
- **Un color como letra o como fondo sólido**: `color: tinta($color)` y `@include relleno($color)` (`@use 'mixins' as *`).
  Nunca `color: var(--iswc-accent)` ni un fondo de marca con letra fija: no contrastan en todas las paletas.
- Un rojo del guardián es un color quemado nuevo: se convierte, no se añade excepción.

## Informe

```
RUNBOOK: estandar-color
NODO: <PC|VPS>
PASOS: <n ok>/5
RESULTADO: <OK|FALLO>
DETALLE: <repo> · <convertidos> · <a mano> · <pruebas>
```
