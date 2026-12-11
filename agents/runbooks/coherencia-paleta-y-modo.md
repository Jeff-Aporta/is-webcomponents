---
name: coherencia-paleta-y-modo
description: Comprobar, en Edge headless, que una app ISWC mantiene la coherencia de paleta y modo (25 paletas × dark/light = 50 combinaciones): que ninguna superficie se queda con un color fijo ajeno al tema, que el texto llega a 4.5:1, que la marca sigue a la paleta y que la app acepta data-palette y data-theme.
disparadores:
  - coherencia de paleta
  - coherencia de modo
  - paleta y modo
  - color fijo en light
  - color fijo en dark
  - el tema no cambia
  - la marca no cambia de paleta
  - contraste de la app
  - revisar las 25 paletas
  - tool de paleta
---

# Runbook: coherencia-paleta-y-modo

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/agents/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: comprobar que una app ISWC cualquiera mantiene la **coherencia de paleta y modo**: las 25 paletas del
kit × {dark, light} = 50 combinaciones, sin que ninguna superficie se quede con un color fijo ajeno al tema.

La herramienta es [`agents/scripts/coherencia-paleta.mjs`](../scripts/coherencia-paleta.mjs): abre Edge headless,
pone `data-palette` y `data-theme` en `<html>`, espera a que la app se asiente, mide las superficies (fondos,
bordes y texto, incluidos los shadow roots abiertos), y falla si algo no cuadra. Su guardián es
[`agents/tests/gobernanza/coherencia-paleta.test.ts`](../tests/gobernanza/coherencia-paleta.test.ts).

## Las cinco reglas

| Regla | Qué exige | Por qué |
|---|---|---|
| (a) coherencia de modo | una superficie NO mantiene el mismo fondo en dark y en light | un color fijo (fuera de los tokens) no acompaña al tema |
| (b) modo | ninguna superficie queda con fondo fijo oscuro (luminancia < 0.2) en light, ni con fondo fijo claro (> 0.85) en dark | un panel negro en modo claro (o blanco en oscuro) no se lee |
| (c) contraste | el texto de una superficie llega a 4.5:1 contra su fondo | WCAG AA para texto normal |
| (d) marca | `--iswc-color-brand` (reserva `--iswc-accent`) cambia al cambiar de paleta | si dos paletas dan la misma marca, la marca no sigue a la paleta |
| (e) aceptación | `<html>` conserva `data-palette` y `data-theme`, y el modo cambia de verdad el fondo | la app tiene que aceptar los atributos |

Excepción documentada: una superficie cuyo fondo es EXACTAMENTE el color de marca de la paleta activa (los botones
primarios) se salta (a) y (b): la marca sigue a la paleta, no al modo.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado.

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Herramienta | `<repo>\agents\scripts\coherencia-paleta.mjs` | el mismo repo |
| Guardián | `<repo>\agents\tests\gobernanza\coherencia-paleta.test.ts` | el mismo repo |
| Servidor local del kit | `deno task dev` → `http://localhost:8391/` | el mismo (`deno task dev`) |
| Capturas (temporal) | `<repo>\.tmp\coherencia-paleta` | `<repo>/.tmp/coherencia-paleta` |
| Paletas del kit | `<repo>\src\styles\palettes.json` (las 25, campo `value`) | el mismo repo |

## Reglas que no se rompen

- **Nunca una ventana visible**: la herramienta usa `chromium.launch({ channel: 'msedge', headless: true })`.
  Si la máquina no tiene Edge, cae al Chromium de Playwright y lo dice en el informe (nunca al Chrome del usuario).
- **Sin cuota**: la herramienta no llama a ninguna API de pago ni genera voz.
- **Las capturas van a una carpeta temporal**: por defecto `.tmp/coherencia-paleta` (ignorado por git). Si se
  quieren guardar, `--salida=<carpeta>`; y al terminar, esa carpeta se borra (lo publicado se archiva, no se
  borra trabajo ajeno).
- **No se toca la app para que verde**: un rojo es un bug de la app (o del CSS), no se tapa ni se ignora.
- El guardia se lanza por el sistema de pruebas del kit (`deno task test`), nunca con `--sin-cooldown`.
- Si el encargo dice «no commit», no se commitea.

## To-do fijo (los pasos)

### Paso 1 — La página que se va a comprobar

```bash
cd <repo-del-kit> && deno task dev
```

**Verificación**: la consola dice `ISWC en http://localhost:8391/`. Se usa esa URL, o la de la app que toque
(`--url=`).

**Si falla**: si el puerto 8391 está ocupado, `deno run -A --no-check agents/scripts/serve.mjs <otro-puerto>`.

### Paso 2 — La herramienta responde

```bash
cd <repo-del-kit> && deno run -A --no-check agents/scripts/coherencia-paleta.mjs --ayuda
```

**Verificación**: sale con código 0 y lista `--url`, `--salida`, `--paletas`, `--modos`, `--sin-capturas`,
`--json` y `--timeout`.

**Si falla**: sale con código 2 y el motivo (falta `--url`, opciones inválidas o el navegador no se puede
lanzar). Con un `--url=` vacío el código es 2 sin tocar la red.

### Paso 3 — Humo: una paleta y los dos modos

```bash
cd <repo-del-kit> && deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=http://localhost:8391/ --paletas=delfin --modos=dark,light --salida=.tmp/coherencia-paleta
```

**Verificación**: el resumen dice `combinaciones comprobadas: 2` y un `VEREDICTO` (verde o rojo).

**Si falla**: si el veredicto es rojo en el humo, se mira el informe (paso 5) antes de la corrida completa: casi
siempre es una superficie con color fijo.

### Paso 4 — La corrida completa (25 paletas × 2 modos)

```bash
cd <repo-del-kit> && deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=http://localhost:8391/ --salida=.tmp/coherencia-paleta
```

**Verificación**: `combinaciones comprobadas: 50` y el `VEREDICTO`. Con `--json` la misma información en JSON:

```bash
cd <repo-del-kit> && deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=http://localhost:8391/ --json > .tmp/coherencia-paleta.json
```

**Si falla**: sale con código 1 (hay fallos) o 2 (uso inválido / el navegador no arranca). Con código 1 se pasa al
paso 5.

### Paso 5 — Los fallos, uno a uno

Cada línea del informe trae `selector`, `color`, `paleta`, `modo` y el motivo:

```
  [b] .panel__cuerpo · color rgb(43, 43, 43) · paleta delfin · modo light · fondo fijo oscuro (luminancia 0.023 < 0.2) en modo claro
```

| Regla | Qué hacer en la app |
|---|---|
| (a) | el selector pinta un color fuera de los tokens: se cambia por `var(--iswc-bg-elev)`, `var(--iswc-bg-soft)`, `var(--iswc-control-bg)`… (los de superficie: `--iswc-bg`, `--iswc-bg-soft`, `--iswc-bg-elev`, `--iswc-border`, `--iswc-control-bg`, `--iswc-text`, `--iswc-text-soft`, `--iswc-text-dim`) |
| (b) | el mismo caso que (a), pero visto desde el modo: en claro no puede quedar un fondo oscuro, ni en oscuro uno claro |
| (c) | el texto de la superficie no llega a 4.5:1: se usa `--iswc-text` / `--iswc-text-soft` / `--iswc-text-dim` según el peso del texto |
| (d) | la marca no cambia con la paleta: el CSS de la app no trae el juego de paletas (`palettes.min.css`) o define `--iswc-color-brand` a mano |
| (e) | la app quita `data-palette`/`data-theme` de `<html>`, o no reacciona al modo (el fondo no cambia): el arranque tiene que dejar los atributos y el CSS tiene que leerlos |

### Paso 6 — Las capturas

Por cada combinación con fallo hay una captura: `.tmp/coherencia-paleta/fallo-<paleta>-<modo>.png`. Si no hay
fallos, se guardan dos capturas de ejemplo (`ejemplo-<paleta>-<modo>.png`).

**Verificación**: la carpeta existe y el informe dice cuántas hay.

**Si falla**: si no hay capturas, es que no hubo fallos (o que se pasó `--sin-capturas`).

### Paso 7 — El guardián (la parte que no depende de la máquina)

```bash
cd <repo-del-kit> && deno task test -- --solo=coherencia-paleta
```

**Verificación**: verde (la lógica pura y el código de salida de la CLI). Esta prueba NO lanza Edge.

**Si falla**: si sale rojo por la lógica, es un fallo de la herramienta; si sale rojo porque falta Edge en la
máquina, es del entorno (el runner lo marca como saltado con el motivo).

### Paso 8 — Limpieza

```bash
cd <repo-del-kit> && rm -rf .tmp/coherencia-paleta
```

**Verificación**: la carpeta ya no está. Solo se borra lo que creó esta corrida; nada más.

## Otros rojos que NO son del código (no se persiguen)

| Síntoma | Qué es | Qué hacer |
| --- | --- | --- |
| `Chromium distribution 'msedge' is not found` | esta máquina no tiene Edge | la herramienta cae al Chromium de Playwright y lo dice en el informe; si tampoco lo hay, sale con código 2 |
| `no se encuentra el paquete "playwright"` | falta la dependencia | con Deno la trae el import map del kit; con Node, `npm i playwright` |
| `no se encuentra la lista de paletas del kit` | el repo no tiene `src/styles/paletas.json` (la herramienta está fuera del kit) | `--paletas=a,b,c` con las paletas que use la app |

## Informe (formato fijo)

```
COHERENCIA DE PALETA Y MODO: <url>
- repo: <ruta>
- navegador: Edge headless (msedge) | Chromium de Playwright (sin Edge en esta máquina)
- paletas: <n> · modos: <n> · combinaciones: <n>
- fallos por regla: a=<n> · b=<n> · c=<n> · d=<n> · e=<n>
- veredicto: <verde|rojo>
- capturas: <n> en <carpeta>
- ficheros tocados: <lista>
- pendientes: <lista>
[[ENCARGO TERMINADO]]
```
