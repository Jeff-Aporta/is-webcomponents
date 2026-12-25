---
name: gate-verde-fixtures-aislados
description: Dejar el gate de iswc-base (o de una app ISWC) en verde cuando las pruebas de fixture se pisan entre sí (ENOTEMPTY, ENOENT, Unexpected end of JSON input), cuando el localStorage falso no sustituye el real en Deno (fallos intermitentes de lectura) o cuando npm pack falla con EACCES en la caché.
disparadores:
  - ENOTEMPTY directory not empty
  - Unexpected end of JSON input
  - no such file or directory open
  - fixtures se pisan
  - tests en paralelo se pisan
  - dos gates a la vez
  - localStorage fake no sustituye
  - globalThis.localStorage
  - fallo intermitente entre corridas
  - 900 !== 0
  - Cannot read properties of null reading top
  - attempt to write a readonly database
  - npm error code EACCES
  - Your cache folder contains root-owned files
  - npm pack pack-destination
  - gate en rojo
  - gate rojo
---

# Runbook: gate-verde-fixtures-aislados

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
> enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar `deno task test:all` en **VERDE** sin saltar, desactivar ni poner en cuarentena ninguna
prueba, cuando los fallos son de **fixtures que se pisan entre sí** o de **almacenes que no se sustituyen**.

> Complemento de [`gate-verde-iswc-base.md`](gate-verde-iswc-base.md) (W54, W-DEMO, hermeticidad, cooldown).
> Este cubre lo que aquel no: los temporales compartidos y el `localStorage`.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> máquina y el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo versionado. El agente detecta
> en qué equipo está y usa su columna.

| | PC | VPS (este sandbox) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `DENO_DIR` | `%LOCALAPPDATA%\deno` (escribible) | `/root/.cache/deno` (**solo lectura**: usa `deno-dir.mjs`) |
| Caché de npm | `%LOCALAPPDATA%\npm-cache` (escribible) | `~/.npm` (**con ficheros root**: usa `/tmp/npm-cache-iswc`) |
| `.tmp/` del repo | `<repo>\.tmp` | `<repo>/.tmp` |

## Reglas que no se rompen

1. **Un temporal por corrida**: `mkdtempSync(join(RAIZ, '.tmp', '<algo>-'))`, nunca una ruta fija.
2. **Cada temporal se borra**: `after(() => rmSync(BASE, { recursive: true, force: true }))`.
3. **El almacen falso se sustituye de verdad**: `Object.defineProperty`, no `globalThis.localStorage = fake`.
4. **Nunca `--sin-cooldown`**: para repetir pruebas, se fuerza el `until` (`cooldown.mjs`).
5. **Nunca se salta, desactiva ni pone en cuarentena una prueba** para dejar el gate verde.

## To-do (los pasos)

### 1. Clasificar cada rojo: ¿fixture pisado, almacen o entorno?

```bash
node agents/runbooks/scripts/gate-verde-fixtures-aislados/fixtures-aislados.mjs --repo=.
node agents/runbooks/scripts/gate-verde-fixtures-aislados/almacen-falso.mjs --repo=.
```

**Verificación**: `colisiones: []` y `asignaciones: []`.
**Si falla**: ve al paso 2 (colisiones) o al paso 3 (almacen). Un rojo con `Chromium distribution 'msedge'
is not found` **no es de este runbook**: es el navegador ausente (las pruebas de navegador se saltan solas).

### 2. Aislar los fixtures que se pisan

**Síntoma**: `ENOTEMPTY: directory not empty, rm` · `ENOENT: no such file or directory` ·
`Unexpected end of JSON input` · `npm error code ENOENT` al instalar el tarball.

**Causa**: dos gates (o un gate y su reintento) en paralelo usan el **mismo** temporal fijo: uno borra
el fixture mientras el otro lo lee o lo construye.

**Arreglo** (en cada prueba que use un temporal):

```ts
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
const { test, lista, after } = coleccionPruebas({ categoria: 'how' });

mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
const BASE = mkdtempSync(join(RAIZ, '.tmp', 'nombre-'));
const APP = join(BASE, 'app');

after(() => { rmSync(BASE, { recursive: true, force: true }); });
```

Y **todo path que se derive del temporal va derivado** (nada de rutas escritas a mano):
`const APP_REL = relative(RAIZ, APP).replaceAll('\\', '/');` → úsalo en las URLs.

**Si el temporal lo consume una herramienta que resuelve rutas relativas a la raíz** (por ejemplo
`empaquetar({ raiz, destino })`, que hace `join(raiz, destino)`): pásale el destino **relativo**:

```ts
empaquetar({ raiz: RAIZ, destino: relative(RAIZ, join(PRUEBA, 'pack')).replaceAll('\\', '/') });
```

**Verificación**: la prueba pasa y el temporal desaparece (`.tmp/` no acumula `nombre-XXXX/`).

### 3. Sustituir el `localStorage` de verdad

**Síntoma**: fallos **intermitentes** entre corridas («900 !== 0», «Cannot read properties of null
(reading 'top')») en pruebas que guardan lecturas; o «attempt to write a readonly database».

**Causa**: `globalThis.localStorage = fakeStorage()` **no sustituye nada** en Deno ≥ 2.9: `localStorage`
es un accesor con un setter que ignora la asignación. La prueba sigue usando el `localStorage` **real**
de la máquina (un SQLite en `DENO_DIR/location_data`): el estado se comparte con otros procesos y con
otras pruebas, y el rojo sale cuando el otro proceso ya escribió.

**En el kit el aislamiento es GLOBAL** (no por archivo): la entrada de cada proceso hijo
(`agents/scripts/prueba-hijo.ts`) llama a `aislarAlmacenes()`
(`agents/tests/_shared/almacen-falso.ts`), que sustituye `localStorage` y `sessionStorage` por
almacenes **en memoria** antes de importar el archivo de pruebas. Así ninguna prueba ve lo que
escribió otra (ni otra corrida): el rojo que aparecía antes —`icon-indice (a)`: «el icono del
segundo plugin» encontraba el `iswc:icon:mdi:home` que había dejado `icon-plugin-base`— desaparece.
El guardián `agents/tests/gobernanza/almacen-aislado.test.ts` avisa si se quita el aislamiento.

```bash
node agents/runbooks/scripts/gate-verde-fixtures-aislados/almacen-falso.mjs --repo=.
```

**Verificación**: `"aislamiento_global": "agents/scripts/prueba-hijo.ts"` y `"ok": true`.

**Arreglo**:

```ts
Object.defineProperty(globalThis, 'localStorage', {
  value: fakeStorage(),
  configurable: true,
  writable: true,
});
```

**Verificación**: `deno eval "Object.defineProperty(globalThis,'localStorage',{value:new Map(),configurable:true}); localStorage.setItem('a','1'); console.log(localStorage.getItem('a'))"`
→ `1`.

### 4. Preparar las cachés escribibles (VPS)

```bash
node agents/runbooks/scripts/gate-verde-iswc-base/deno-dir.mjs --repo=.
```

**Verificación**: `deno_dir_usar` y `npm_cache_usar` no son `null`.
**Si falla**: `Permission denied (os error 13)` al crear el enlace → usa `/tmp/deno-cache` y
`/tmp/npm-cache` a mano y exporta `DENO_DIR` y `npm_config_cache` antes del gate.

### 5. Forzar el cooldown (nunca `--sin-cooldown`)

```bash
node agents/runbooks/scripts/gate-verde-iswc-base/cooldown.mjs --repo=. --todos
```

**Verificación**: `"forzadas": <N>` con N = total de pruebas.
**Por qué `--todos`**: si solo se fuerzan los rojos, una prueba verde con el cooldown vivo **se salta**
sin ejecutarse y tapa un fallo real.

### 6. Correr el gate completo

```bash
DENO_DIR=<deno_dir_usar> npm_config_cache=<npm_cache_usar> deno task test:all
```

**Verificación**: `[pruebas] total=N ok=N rojos=0` y `saltadas=23` (las de navegador: sin Edge, se
saltan solas). Si `cooldown` > 0, el gate no certificó nada: repite desde el paso 5.

### 7. Limpiar

```bash
rm -f .tmp-run-tests.ts
rm -rf .tmp/contrato-rendimiento-* .tmp/construir-app-* .tmp/npm-test-*
```

**Verificación**: `git status --short` no muestra ficheros nuevos bajo `.tmp/`.

## Tabla de fallos → causa

| Fallo | Causa | Arreglo |
| --- | --- | --- |
| `ENOTEMPTY: directory not empty, rm` | dos gates pisan el mismo temporal | paso 2 (`mkdtempSync`) |
| `ENOENT ... /view/hola/index.html` | el otro gate borró el fixture | paso 2 |
| `Unexpected end of JSON input` | el fixture se leyó a medio borrar | paso 2 |
| `npm error code ENOENT` al instalar el tarball | el otro gate borró el `.tgz` | paso 2 |
| `npm error code EACCES … _cacache/tmp` | la caché de npm no es escribible | paso 4 (`npm_config_cache`) |
| `npm pack --pack-destination "/root/…/root/work/…"` | `empaquetar` une la raíz con un destino **absoluto** | paso 2 (destino relativo) |
| `900 !== 0`, `Cannot read properties of null` | el `localStorage` real se comparte | paso 3 (`defineProperty`) |
| `attempt to write a readonly database` | `DENO_DIR` de solo lectura | paso 4 |
| `Chromium distribution 'msedge' is not found` | no hay Edge en la máquina | **no es de este runbook**: se salta solo |

## Informe (formato fijo)

```
GATE FIXTURES AISLADOS: <repo>
- repo: <ruta>
- deno dir: <deno_dir_usar> · npm cache: <npm_cache_usar>
- colisiones de temporal: <n> (ficheros: <lista>)
- almacen falso sin sustituir: <n> (ficheros: <lista>)
- gate: typecheck <ok|rojo> · test <ok|rojo> (<n> rojos de <n>) · audit <ok|rojo>
- cooldown: <n> entradas forzadas (nunca --sin-cooldown)
- ficheros tocados: <lista>
- pendientes: <lista>
[[ENCARGO TERMINADO]]
```
