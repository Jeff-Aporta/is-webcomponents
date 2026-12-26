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

# Runbook: estandar-color

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/agents/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: que ningún color del SCSS esté quemado. Todo color es una **variación de la paleta**
(`oklch(from var(--iswc-color-brand) …)`, `hsl(from …)`, `rgb(from …)`) cambiando luz, croma, tono o alpha.
Solo las semillas (`--iswc-color-<semantico>`, y la marca y el contraste de cada paleta) son literales; las
máscaras (`mask`, `mask-image`…) y las líneas `@supports` quedan fuera.

La herramienta es [`agents/scripts/colores-derivados.mjs`](../scripts/colores-derivados.mjs): audita el `src/`
de cualquier repo y, con `--fix`, convierte cada literal a `oklch(from var(--iswc-color-neutral) L C H / A)`
con el **mismo color** (no cambia nada visible). Sus guardianes:

| Repo | Guardián |
| --- | --- |
| kit | [`agents/tests/gobernanza/colores-derivados.test.ts`](../tests/gobernanza/colores-derivados.test.ts) |
| iswc-ui-kit | `agents/tests/color-estandar.test.ts` (regla `W-COLOR-05`) |
| texto por superficie | [`agents/tests/gobernanza/surface-contrast.test.ts`](../tests/gobernanza/surface-contrast.test.ts) (fórmula `bg2font`, caso delfín) |

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado.

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Repo de interfaz | `<raiz-local>\transversales\iswc-full\base\iswc-ui-kit` | `/root/work/transversales/iswc-full/base/iswc-ui-kit` |
| Herramienta | `<kit>\agents\scripts\colores-derivados.mjs` | `<kit>/agents/scripts/colores-derivados.mjs` |
| Generador de paletas | `<kit>\agents\scripts\gen-palettes.mjs` (escribe `src/styles/palettes.scss` ya derivado) | el mismo |

## Reglas que no se rompen

- **No se tocan las semillas** (`--iswc-color-success|warning|danger|info|error|neutral:`) ni `palettes.json`.
- **`palettes.scss` no se edita a mano**: se regenera con `gen-palettes.mjs` (el generador ya escribe derivado).
- **La fórmula de texto es una sola**: `bg2font($bg)` = `oklch(from $bg clamp(0, round(calc((var(--iswc-bg2font-umbral, 0.65) + c * 0.5 - l) * 1000), 1), 1) 0 0)`.
  Nadie escribe otra; los `--_tone-on` y `--iswc-chart-on-N` la usan. Su espejo JS es `bg2fontRgb` (`palette-build.ts`).
- **Un color como letra o como fondo sólido**: `color: tinta($color)` y `@include relleno($color)` (`@use 'mixins' as *`).
  Nunca `color: var(--iswc-accent)` ni un fondo de marca con letra fija: no contrastan en todas las paletas.
- Un rojo del guardián es un color quemado nuevo: se convierte, no se añade excepción.
- Si el encargo dice «no commit», no se commitea.

## To-do fijo (los pasos)

### Paso 1 — La herramienta responde

```bash
cd <kit> && deno run -A agents/scripts/colores-derivados.mjs --ayuda
```

**Verificación**: sale con código 0 y lista `--fix` y `--json`.
**Si falla**: el repo del kit no está al día → `git pull` en `<kit>`. Si sigue, PARAR y reportar.

### Paso 2 — Auditar el repo

```bash
cd <kit> && deno run -A agents/scripts/colores-derivados.mjs <repo> --json
```

**Verificación**: JSON `{raiz, convertidos, pendientes}`. Código 0 = limpio (saltar al paso 5); 1 = hay
`pendientes` (archivo:línea: literal); 2 = `<repo>` no tiene `src/`.
**Si falla con 2**: la ruta está mal; usar la raíz del repo (la carpeta que contiene `src/`).

### Paso 3 — Convertir

```bash
cd <kit> && deno run -A agents/scripts/colores-derivados.mjs <repo> --fix --json
```

**Verificación**: `convertidos` > 0 y `pendientes` vacío, código 0.
**Si falla**: lo que quede en `pendientes` no se pudo convertir solo (p. ej. `oklch(0.1 0 0)` sin `from`):
editar a mano esa línea a `oklch(from var(--iswc-color-neutral) <L> <C> <H>)` y repetir el paso 2.

### Paso 4 — Compilar el SCSS

```bash
cd <repo> && deno task build
```

**Verificación**: código 0, sin «build-scss: FAIL».
**Si falla**: «Could not resolve .tmp-scss…» → runbook [[gate-verde-build-staging|gate-verde-build-staging.md]].
Otro error de Sass en una línea convertida → deshacer esa línea (`git checkout -p <archivo>`) y PARAR y reportar.

### Paso 5 — Guardianes

```bash
cd <kit> && deno task test -- "--solo=colores:,superficies,bg2font,W23,palettes"
cd <iswc-ui-kit> && deno task test
```

**Verificación**: `rojos=0` en el kit; en iswc-ui-kit, `W-COLOR-05` en verde.
**Si falla**: `W23 … hex no valido` → la prueba no lee la forma derivada: es un bug de la prueba, PARAR y reportar.
Otro rojo → leer su mensaje; un literal nuevo se vuelve al paso 3.

## Informe (formato fijo)

```
ESTANDAR DE COLOR: <repo>
- convertidos: <n> (archivos: <n>)
- pendientes a mano: <lista o «ninguno»>
- build: <verde|rojo>
- guardianes: colores-derivados=<ok|rojo> · W-COLOR-05=<ok|rojo|n/a> · surface-contrast=<ok|rojo>
- ficheros tocados: <lista>
- commit: <sha o «sin commit»>
[[ENCARGO TERMINADO]]
```
