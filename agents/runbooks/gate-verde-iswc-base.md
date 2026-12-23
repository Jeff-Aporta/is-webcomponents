---
name: gate-verde-iswc-base
description: Dejar el gate de iswc-base en verde cuando W54 marca type/interface top-level en src/, cuando la plantilla del kit no arma la demo compartida (W-DEMO-01/02), cuando W-HERM-01 encuentra una ruta local en lo versionado y cuando el cooldown esconde un rojo.
disparadores:
  - gate en rojo
  - gate rojo
  - deno task test:all falla
  - deno task test:all rojo
  - W54 falla
  - type top-level
  - interface top-level
  - W54 no type in src
  - demo-compartida falla
  - W-DEMO-01
  - W-DEMO-02
  - la plantilla no arma la demo
  - W-HERM-01
  - hermeticidad falla
  - ruta absoluta en lo versionado
  - readonly database
  - attempt to write a readonly database
  - Permission denied os error 13
  - cooldown esconde un rojo
---

# Runbook: gate-verde-iswc-base

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
> enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar `deno task test:all` del kit `iswc-base` en **VERDE** sin saltar ni desactivar ninguna prueba.

Los tres fallos que se repiten en el kit (y en cualquier app ISWC que use sus herramientas):

1. **W54 — `type`/`interface` top-level en `src/`.** Los contratos de un módulo viven en un `*.schemas.ts`
   hermano (con Zod, como el resto del repo) y el módulo los importa con `import type`. El guardián
   (`agents/tests/governance/structure/w54-no-type-in-src.test.ts`) recorre `src/` y falla con la lista de ofensores.
2. **W-DEMO-01 / W-DEMO-02 — la demo compartida no armada.** El guardián
   (`src/vendor-distributions/shared/tools/demo-compartida.ts`) exige que la demo de la app se monte con el
   armazón del kit (`<iswc-doc-demo>` + galería compartida) y que su catálogo (`view/demo/manifest.json`)
   sea una lista `[{ tag, file }]`. La **plantilla** de `agents/skills/iswc-foundation/templates` también lo pasa.
3. **El entorno esconde los rojos.** El `localStorage` de Deno es SQLite y necesita un `DENO_DIR` escribible;
   si no lo hay, las pruebas que guardan estado fallan con «attempt to write a readonly database» o
   «Permission denied (os error 13)» **sin que sea culpa del código**. Y el cooldown (proporcional a la
   duración, factor 1440) deja en verde una prueba que hace días que no se ejecuta: si el código cambió,
   hay que **forzar** esa prueba, nunca desactivar el cooldown entero.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado. El agente detecta
> en qué equipo está y usa su columna.

| Recurso | PC (Windows) | VPS (Linux) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Caché de Deno | `%LOCALAPPDATA%\deno` | `~/.cache/deno` (si no es escribible: `DENO_DIR=/tmp/deno-dir-iswc`) |
| Base del cooldown | `<repo>/.tmp/test-cooldown.json` | el mismo |
| Guardián de W54 | `<repo>/tests/gobernanza/w54-no-type-in-src.test.ts` | el mismo |
| Guardián de la demo | `<repo>/src/vendor-distributions/shared/tools/demo-compartida.ts` | el mismo |
| Guardián de hermeticidad | `<repo>/tests/gobernanza/hermeticity.test.ts` | el mismo |
| Plantilla de las apps | `<repo>/skills/iswc-foundation/templates/` | el mismo |
| Publicación | `git push` al repo del kit | el mismo repo (el gestor publica; **no** se commitea si el encargo lo dice) |

## Reglas que no se rompen

- **Nunca `--sin-cooldown`**: desactiva el control de calidad de TODO el gate. Para repetir una prueba se
  **fuerza su entrada** (`until: -1`) en `.tmp/test-cooldown.json`, que es el método que documenta el propio
  `test-cooldown.ts` («si un test cambió y hay que probarlo ya, se pone su `until` en -1 a mano»).
- **No se salta ni se desactiva ninguna prueba.** Un rojo se arregla, no se tapa.
- Los contratos van en un `*.schemas.ts` **hermano** del módulo (con Zod, `z.infer`), y el módulo los
  importa con `import type`. Nunca `type`/`interface` top-level fuera de un `*.schemas.ts`.
- **Excepción del kit**: `src/vendor-distributions/shared/schemas.ts` es el archivo único de contratos del
  vendor (se poda por secciones al vendorizar: `// ===== @seccion <nombre> =====`). Los tipos de una
  herramienta compartida (`shared/tools/*.ts`) van ahí, **no** en un `*.schemas.ts` sibling: el guardián de
  imports de `vendor.ts` y la poda de secciones lo exigen.
- La demo de una app se arma con el **armazón del kit** (`<iswc-doc-demo>` + `preview/demo-compartida.min.mjs`).
  Nada de galería propia: una galería reimplementada en `view/demo/components/` es un rojo (W-DEMO-01).
- El navegador de las pruebas es **Edge** (`channel: 'msedge'`). Sin Edge, `agents/tests/.audit/run.ts` las marca
  como **saltadas con el motivo visible** (no es un rojo): no se toca nada para "arreglarlas".
- **Nada versionado puede nombrar una carpeta local de la máquina** (la del PC, la del VPS, la del usuario):
  el guardián `W-HERM-01` lo bans. En una tabla de rutas por equipo se usa un marcador (`<raiz-local>`) o
  una ruta **dentro** del proyecto. Ojo: el runbook que documenta esto **también** está versionado y lo obeye.
- **Las cachés del gate tienen que ser escribibles**: la de Deno (`localStorage` es SQLite) y la de npm
  (`npm pack` escribe en ella). Si no lo son, los rojos son del entorno, no del código: se prepara una
  writable con `deno-dir.mjs` y se pasa `DENO_DIR=` y `npm_config_cache=` en cada orden.
- No se edita `dist/`: se genera con `deno task build` + `deno task bundle`.
- Si el encargo dice «no commit», no se commitea.

## To-do fijo (los pasos)

### Paso 1 — Estado del repo y del gate

```bash
cd <repo-del-kit> && git status --short | head -20 && git log --oneline -3
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-iswc-base/deno-dir.mjs --repo=.
```

**Verificación**: el script dice `ok: true` y deja `deno_dir_usar` y `npm_cache_usar` (si los actuales no
sirven, da los alternos). Con lo que devuelve, **todas** las órdenes siguientes llevan
`DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar>`.
**Si falla**: `codigo: 2` → el repo no es el kit; `codigo: 1` → no hay forma de tener `localStorage`
escribible: PARA y reporta `[[ENCARGO DETENIDO: sin DENO_DIR escribible]]`.

### Paso 2 — Reproducir los rojos concretos (sin cooldown)

```bash
cd <repo-del-kit> && DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> node agents/runbooks/scripts/gate-verde-iswc-base/cooldown.mjs --repo=. --todos
cd <repo-del-kit> && DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> deno task test -- --solo=<id-del-rojo>
```

**Verificación**: la salida del test nombra el fallo exacto (id de prueba + mensaje). Con `--solo=<id>` solo
corre esa prueba; el resto del gate no se toca.
**Si falla**: si el test sale verde con `--solo` pero rojo en el gate completo → es **cooldown**: repite el
paso 2 con el id exacto hasta que el gate entero lo vea.

> **Por qué `--todos` y no solo los rojos**: una prueba **verde** cuyo cooldown sigue vivo se **salta** sin
> ejecutarse, y con ella se tapa un fallo real. Forzando todas las entradas (`until: -1`) el gate ejecuta
> cada prueba de verdad — sin `--sin-cooldown`, que el estándar prohíbe. Con `--todos-rojos` (solo los
> rojos) el gate puede salir verde **sin haber comprobado** media suite: fue exactamente lo que pasó con
> `W-HERM-01`, que llevaba en verde desde antes de tocar el runbook.

### Paso 3 — Hermeticidad: nada versionado que nombre una carpeta local

```bash
cd <repo-del-kit> && DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> node agents/runbooks/scripts/gate-verde-iswc-base/hermeticidad.mjs --repo=.
```

**Verificación**: `violaciones: 0` (código 0).
**Si falla**: el guardián `W-HERM-01` bans las rutas absolutas a carpetas de trabajo de la máquina
(la carpeta del PC, la del VPS, la del usuario) en lo versionado: **nada de lo que se escribe puede
nombrarlas**. Se sustituye por un marcador (`<raiz-local>`) o por una ruta **dentro** del proyecto. Es lo
que pasó con la tabla de rutas de este runbook: nombraba la carpeta del PC y el gate salió rojo.

**Si lo que marca es un `.patch` o un `.diff`**: un parche guarda las rutas del **árbol que parchea**, que
es otro proyecto: no son dependencias de este, así que el guardián ya lo salta entero (`_hermeticity.mjs`).
Si el parche está en el índice (staged) pero no versionado, el guardián tampoco lo ve (solo mira lo
versionado). Si aun así estorba: `git rm --cached <fichero>` (sale del índice; **el fichero se queda en
disco**) y, si no debe volver, una línea en `.gitignore`. **No se borra el fichero.**

**Si lo que marca es una cita dentro de un `.md` de `.audit/`**: el diario de auditorías cita rutas de
otros proyectos y también rutas que estaban rotas (es lo que se auditing). Si la cita quedó vieja porque
el dominio se movió (p. ej. los diagramas, que estaban en `dist/cdn/diagrams/` del núcleo y ahora son el
plugin `Jeff-Aporta/iswc-data-kit`, pineado por SHA en `demos/diagramas/_plugin.js`), se corrige **el
texto** a la realidad: el guardián sigue mirándolo todo, no se lo salta.

> **Aviso**: este guardián puede quedar **tapado por el cooldown** (si su última entrada es verde y aún no
> expira, el gate lo salta sin mirarlo). Por eso el paso 2 fuerza el cooldown de los rojos **y** este paso
> se ejecuta siempre: así no se vuelve a dar por verde algo que en realidad no se comprobó.

### Paso 4 — W54: los contratos a su `*.schemas.ts`

```bash
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-iswc-base/w54.mjs --repo=.
```

**Verificación**: `ofensores: 0` (código 0). El script dice, por cada ofensor, su `destino_sugerido`.
**Si falla**: por cada ofensor:
1. Se crea/amplía el `*.schemas.ts` hermano (o la sección del `shared/schemas.ts`, si es herramienta del vendor).
2. Los contratos se declaran **con Zod** (`z.object`, `z.infer`) cuando son datos; si son solo formas de
   objeto que no se parsean, el tipo plano va igualmente en el `*.schemas.ts` (W54 exige la **ubicación**).
3. El módulo pasa a `import type { ... } from './<mismo>.schemas.js'` y borra la declaración top-level.
4. Se repite el script hasta `ofensores: 0`.

### Paso 5 — La demo compartida: W-DEMO-01 / W-DEMO-02

```bash
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-iswc-base/demo-compartida.mjs --plantilla
```

**Verificación**: `fallas: []` (código 0).
**Si falla**: por cada falla, la arreglo que trae el propio script (`como_arreglar`):
- **W-DEMO-01**: la página de la demo (`view/demo/index.html`) debe llevar el shell `<iswc-doc-demo>` y cargar
  el módulo compartido del kit. Si hay una galería propia en `view/demo/components/`, se convierte en
  **puente** (importa `preview/demo-compartida.min.mjs` y le pasa el catálogo), no en una galería reimplementada.
- **W-DEMO-02**: `view/demo/manifest.json` debe existir y ser una lista `[{ tag, file }]`.
- **W-DEMO-03**: todo componente registrado (`src/js/kit-tags.ts`) tiene su línea en el catálogo.
- **W-DEMO-04**: cada entrada apunta a una definición `iswc-preview/v1` con al menos un bloque `"demo"`.

### Paso 6 — Gate completo (con el DENO_DIR del paso 1)

```bash
cd <repo-del-kit> && DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> deno task test:all
```

**Verificación**: `typecheck: PASS` · `[pruebas] total=N ok=N rojos=0` · el audit sale con 0 · **código de salida 0**.
Las pruebas de navegador pueden salir como **saltadas con motivo** (no hay Edge en el VPS): eso no es rojo.
**Si falla**: se vuelve al paso 2 con el id exacto que sale rojo. Si el rojo es de navegador (Edge), NO se
toca el código: se reporta como limitación del entorno.

### Paso 7 — Limpieza

```bash
cd <repo-del-kit> && git status --short --ignored | grep "^!!"
```

**Verificación**: solo queda material ignorado por el repo (`.tmp/`, `.tmp-scss/`, `node_modules/`).
Los worktrees temporales (`git worktree list`), los scripts de sondeo y los temporales de `/tmp` se borran.
**Nunca** se abren ventanas, el explorador ni carpetas reales al probar.

## Otros rojos que NO son del código (no se persiguen)

| Síntoma | Qué es | Qué hacer |
| --- | --- | --- |
| `Chromium distribution 'msedge' is not found` | esta máquina no tiene Edge | el runner las marca **saltadas** con motivo (`22 prueba(s) de navegador saltadas`): no es rojo. Se reporta como limitación del entorno |
| `Stagehand initialization timed out after 60000ms` | Stagehand necesita la API del LLM (red) | sin red no hay Stagehand: se comprueba en `origin/main` puro (control) y, si también falla allí, es del entorno |
| `attempt to write a readonly database` / `Permission denied (os error 13)` | la BD de Deno KV (`localStorage`) no puede escribirse en `~/.cache/deno/location_data` | `DENO_DIR` escribible (paso 1). Desde 2026-12-01 el **runner lo resuelve solo** (`agents/tests/.audit/run.ts` deja un `DENO_DIR` escribible antes de lanzar las pruebas), pero las órdenes que se ejecutan FUERA del runner (`npm pack`, un `deno eval`) siguen necesitando el del paso 1 |
| `Could not resolve .tmp-scss/src/<hoja>.css` al compilar | el staging de SCSS se borraba y se recompilaba en cada build: dos builds a la vez (o un `.scss` roto) lo dejaban a medias | **arreglado en el kit (2026-12-01)**: el staging se publica hoja a hoja por `rename` atómico (nunca desaparece) y el build compila la hoja que falte (`agents/scripts/build/staging.mjs`; guardián `staging-build`). Si aun así sale, es que hay otro build **tocando** el staging: se espera a que termine y se repite |
| `ENOTEMPTY: directory not empty, rm` en una prueba | la prueba borra un temporal que otro proceso (o el rerun del cooldown) tiene abierto | se borra el temporal y se repite la prueba |

## Informe (formato fijo)

```
GATE ISWC-BASE: <repo>
- repo: <ruta>
- deno dir: <deno_dir_usar> · npm cache: <npm_cache_usar>
- W54: <n> ofensores
- hermeticidad: <n> violaciones
- demo compartida: <verde|rojo> (<n> fallas)
- gate: typecheck <ok|rojo> · test <ok|rojo> (<n> rojos de <n>) · audit <ok|rojo>
- cooldown: <n> entradas forzadas (nunca --sin-cooldown)
- ficheros tocados: <lista>
- pendientes: <lista>
[[ENCARGO TERMINADO]]
```
