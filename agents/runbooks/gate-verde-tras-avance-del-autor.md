---
name: gate-verde-tras-avance-del-autor
description: Dejar el gate de iswc-base (o de una app ISWC) en verde cuando el repo AVANZÓ mientras la sesión estaba abierta (el autor commiteó), cuando el reporte de rojos que te pasaron está obsoleto, cuando un md nuevo rompe la hermeticidad por nombrar carpetas locales o cuando no está indexado, o cuando un repo hermano (plugin) hay que entregar por parche.
disparadores:
  - el gate está rojo pero el reporte es viejo
  - commits del autor durante la sesión
  - nada se commiteó pero el HEAD cambió
  - W-HERM-01 ruta absoluta
  - ruta a la carpeta local del equipo
  - W-HERM-01 ruta absoluta
  - md no está en INDICE.md
  - indice-md I1
  - indice-md I2
  - enlaces rotos en INDICE.md
  - Failed caching npm package
  - el repo hermano no es escribible
  - plugin no se puede editar
  - gate en rojo
  - gate rojo
---

# Runbook: gate-verde-tras-avance-del-autor

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
> enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar `deno task test:all` en **VERDE** sin saltar, desactivar ni poner en cuarentena
ninguna prueba, cuando **el repo avanzó durante la sesión** (el autor commiteó) y el reporte de
rojos que te dieron **ya no describe el estado real**.

> Complemento de [`gate-verde-iswc-base.md`](gate-verde-iswc-base.md) (W54, W-DEMO, hermeticidad,
> cooldown) y de [`gate-verde-fixtures-aislados.md`](gate-verde-fixtures-aislados.md) (temporales
> que se pisan, `localStorage` falso, `npm pack`). Este cubre lo que a aquellos no les pasa:
> **el repo se movió**.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado. El agente detecta
> en qué equipo está y usa su columna.

| | PC | VPS (este sandbox) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Repo hermano (plugin) | `<raiz-local>\transversales\iswc-full\base\iswc-diagrams` | `/root/work/transversales/iswc-full/base/iswc-diagrams` (**solo lectura**: se entrega por parche) |
| `DENO_DIR` | `%LOCALAPPDATA%\deno` (escribible) | `/root/.cache/deno` (**solo lectura**: usa `deno-dir.mjs`) |
| Caché de npm | `%LOCALAPPDATA%\npm-cache` (escribible) | `~/.npm` (**con ficheros root**: usa `/tmp/npm-cache-iswc`) |
| `.tmp/` del repo | `<repo>\.tmp` | `<repo>/.tmp` |

## Reglas que no se rompen

1. **El rojo se arregla, no se esconde**: nada de `--sin-cooldown`, nada de quitar pruebas.
2. **Si el repo ya lo arregló, se verifica y se sigue**: no se "re-arregla" lo que ya está verde.
3. **Lo versionado no nombra carpetas locales**: `<raiz-local>`, `%LOCALAPPDATA%`, `<repo>`.
4. **Un md nuevo se indexa**: `deno task indice` (o el guardián `indice-md` I1 se pone rojo).
5. **Un repo hermano se entrega por parche**: `git diff HEAD --binary` desde un clon limpio de su HEAD.

## To-do (los pasos)

### 1. Mirar qué hay ahora, no lo que te pasaron

```bash
cd <repo>
git log --oneline -8
node agents/runbooks/scripts/gate-verde-tras-avance-del-autor/state.mjs --repo=.
```

**Qué dice**: `commits` (qué commiteó el autor), `rojos_actuales` (los del **último reporte**),
`rojos_obsoletos` (los de un fichero de prueba que se modificó **después** del reporte → ya
arreglados), `md_sin_indexar` (rojo de `indice-md` I1) y `md_con_ruta_local` (rojo de `W-HERM-01`).

**Verificación**: `rojos_obsoletos` explica cada rojo que te habían pasado y ya no aplica.
**Si falla**: `avisos` dice por qué (falta el reporte → corre el gate primero).

### 2. Clasificar cada rojo que quede

| Rojo | Causa | Arreglo |
| --- | --- | --- |
| `Chromium distribution 'msedge' is not found` | no hay Edge en la máquina | no es un fallo: el runner lo marca saltado con motivo (S-T8.1 del kit) |
| `W-HERM-01 … ruta absoluta` | un md nombra `D:/<VPS>` o `C:/<Users>` | reescribir con `<raiz-local>` / `%LOCALAPPDATA%` (paso 3) |
| `indice-md I1 … no están en INDICE.md` | md nuevo sin indexar | `deno task indice` (paso 4) |
| `indice-md I2 … enlaces rotos en INDICE.md` | el índice GENERADO quedó viejo: el autor borró o renombró un `.md` (una pieza que se consolidó en un plugin) y el enlace del índice ya no apunta a nada | `deno task indice` (paso 4): el índice se regenera desde el árbol, no a mano |
| `ENOTEMPTY` / `ENOENT` en fixtures | temporales que se pisan | `gate-verde-fixtures-aislados` (paso 2 de ese runbook) |
| `Failed caching npm package` | el `DENO_DIR` enlaza `npm/` a la caché de solo lectura | paso 5 |
| rojo de código | fallo real | arreglar el código, **nunca** la prueba |

### 3. Un md nuevo que nombra una carpeta local

```bash
node agents/runbooks/scripts/gate-verde-tras-avance-del-autor/state.mjs --repo=.   # → md_con_ruta_local
```

En lo versionado se escribe **sin la carpeta real**: `<raiz-local>\transversales\iswc-full\base\is-webcomponents`,
`%LOCALAPPDATA%\deno`, `<repo>/.tmp`.

**Verificación**: `md_con_ruta_local: []` y `W-HERM-01` verde.
**Si falla**: mira `agents/tests/governance/repo/_hermeticity.mjs` (el regex `ABSOLUTA`) para ver qué formas
queda prohibidas (también `C:/<Users>` y `D:/<Dev>`).

### 4. Indexar los md nuevos

```bash
deno task indice
```

**Verificación**: `INDICE.md al día` y el guardián `indice-md` I1 en verde.

**Ojo con I2 (enlaces rotos)**: `INDICE.md` es **generado y gitignored** (lo regenera el build), así que
un rojo de I2 NO se arregla editando el índice a mano: significa que el índice en disco quedó viejo
(lo normal tras un avance del autor que borra o renombra un `.md`). Se regenera y se comprueba que
**no queda ningún enlace relativo roto**:

```bash
deno task indice
node -e "const fs=require('fs');const t=fs.readFileSync('INDICE.md','utf8');const r=[...t.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]).filter(d=>!/^https?:/.test(d)&&!fs.existsSync(d));console.log('rotos:',r.length,r.slice(0,10))"
```

**Si falla**: el enlace que sale en la lista es un `.md` que ya no está en el árbol → el índice se
volvió a generar mal → se mira el `git log` del autor para saber qué borró y se vuelve a correr
`deno task indice` (si persiste, es un fallo real del generador: `agents/scripts/quality/index-md.mjs`).

### 5. La caché de Deno: `npm/` no puede ser un enlace

`deno-dir.mjs` deja `npm/`, `remote/` y `gen/` **por enlace** a la caché de solo lectura: handy
para no volver a bajar cientos de MB, pero **impide cachear un paquete npm nuevo**
(`Failed caching npm package 'playwright@1.64.1'`).

```bash
ls -ld /tmp/deno-dir-iswc/npm          # si es enlace (->), no sirve para cachear
mkdir -p /tmp/deno-cache-nuevo          # un DENO_DIR de verdad (o el que ya funcione)
DENO_DIR=/tmp/deno-cache-nuevo npm_config_cache=/tmp/npm-cache-iswc deno task test:all
```

**Verificación**: el import del paquete que falla ya está cacheado (`deno eval "import('npm:<pkg>')"`).
**Si falla**: borra solo el enlace `npm/` de tu DENO_DIR y deja que Deno lo vuelva a crear.

### 6. Un repo hermano que no es escribible (el plugin de diagramas)

En este sandbox **solo** es escribible el repo del kit: el plugin (`iswc-diagrams`) es de solo
lectura (ni siquiera el índice de git). El canal de entrega es un **parche** en el repo del kit.

```bash
git clone <repo-hermano> /tmp/verif-<nombre>     # clon limpio, escribible
cd /tmp/verif-<nombre> && git checkout <head-real>
# …cambios…
git diff HEAD --binary > <kit>/<nombre>.patch
git clone <repo-hermano> /tmp/verif-aplicar && cd /tmp/verif-aplicar && git checkout <head-real>
git apply --check <kit>/<nombre>.patch           # tiene que aplicar limpio
```

**Verificación**: `git apply --check` OK **sobre el HEAD real** del repo hermano, y el parche es
**incremental** (solo lo que falta): si el hermano ya tiene el cambio, el parche viejo no aplica y
hay que rehacerlo contra su HEAD.
**Si falla**: el hermano ya avanzó (commit del autor) → vuelve a clonar y regenera el parche.

### 7. Forzar el cooldown (nunca `--sin-cooldown`)

```bash
node agents/runbooks/scripts/gate-verde-iswc-base/cooldown.mjs --repo=. --todos
```

**Verificación**: `"forzadas": <N>` con N = total de pruebas.
**Por qué `--todos`**: si solo se fuerzan los rojos, una prueba verde con el cooldown vivo **se salta**
sin ejecutarse y tapa un fallo real.

### 8. Correr el gate completo

```bash
DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> deno task test:all
```

**Verificación**: `[pruebas] total=N ok=N rojos=0` y `saltadas=23` (las de navegador: sin Edge, se
saltan solas). Si `cooldown` > 0, el gate no certificó nada: repite desde el paso 7.

### 9. Limpiar

```bash
rm -rf /tmp/verif-* /tmp/parche-*.patch
rm -f .tmp-run-tests.ts
```

**Verificación**: `git status --short` no muestra ficheros nuevos fuera de `dist/`.

## Tabla de fallos → causa

| Fallo | Causa | Arreglo |
| --- | --- | --- |
| El rojo que te pasaron ya no sale | el autor commiteó el arreglo | paso 1 (diagnóstico) y re-correr |
| `W-HERM-01 … ruta absoluta` | md nuevo con la ruta de la máquina | paso 3 (`<raiz-local>`) |
| `indice-md I1` | md nuevo sin indexar | paso 4 (`deno task indice`) |
| `indice-md I2` (enlaces rotos en INDICE.md) | el índice GENERADO quedó viejo tras el avance del autor | paso 4 (`deno task indice`: se regenera, no se edita a mano) |
| `Failed caching npm package` | `npm/` del DENO_DIR es un enlace a solo lectura | paso 5 |
| `error: Unable to create … .git/index.lock` | el repo hermano es de solo lectura | paso 6 (parche) |
| `patch does not apply` | el hermano ya avanzó | paso 6 (parche incremental contra su HEAD) |
| `Chromium distribution 'msedge' is not found` | no hay Edge en la máquina | **no es de este runbook**: se salta sola |

## Informe (formato fijo)

```
GATE TRAS AVANCE DEL AUTOR: <repo>
- repo: <ruta>
- commits del autor desde <sha>: <n> (<asuntos>)
- rojos del reporte anterior: <n> (<ids>) · ya arreglados: <n>
- md sin indexar: <n> · md con ruta local: <n>
- deno dir: <deno_dir_usar> · npm cache: <npm_cache_usar>
- gate: typecheck <ok|rojo> · test <ok|rojo> (<n> rojos de <n>) · audit <ok|rojo>
- cooldown: <n> entradas forzadas (nunca --sin-cooldown)
- ficheros tocados: <lista>
- pendientes: <lista>
[[ENCARGO TERMINADO]]
```
