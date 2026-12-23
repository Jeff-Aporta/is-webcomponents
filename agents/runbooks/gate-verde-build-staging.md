---
name: gate-verde-build-staging
description: Dejar el gate de iswc-base en verde cuando el build se cae con «Could not resolve .tmp-scss/src/<hoja>.css» (el staging de SCSS a medias), cuando «build-scss: FAIL» aparece sin motivo, o cuando las pruebas salen en rojo con «attempt to write a readonly database» (el DENO_DIR no es escribible).
disparadores:
  - Could not resolve .tmp-scss
  - build-scss FAIL
  - Could not resolve .tmp-scss/src
  - attempt to write a readonly database
  - Permission denied os error 13
  - readonly database
  - el build se cae
  - build falla
  - gate en rojo
  - gate rojo
---

# Runbook: gate-verde-build-staging

> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
> enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

Encargo: dejar el gate del kit `iswc-base` (`deno task build` + `deno task test:all`) en **VERDE** sin
saltar, desactivar ni poner en cuarentena ninguna prueba.

Los dos fallos que se repiten en este repo (y en cualquier app ISWC que use sus herramientas):

1. **El build se cae con «Could not resolve .tmp-scss/src/<hoja>.css».** El staging de SCSS
   (`.tmp-scss/src/`) es un artefacto **local** que `deno task build:scss` publica y `deno task build`
   lee. Antes se renegaba el directorio entero: entre los dos `rename` el staging **no existia**, y
   quien leia en esa ventana (otro build del mismo repo — el del gate y el del sync — o el dev server)
   reventaba. **Ya esta arreglado en el kit** (`agents/scripts/build/staging.mjs`): el staging se publica hoja a
   hoja por `rename` atomico (nunca desaparece) y el build compila la hoja que falte. Este runbook
   sirve para **verificar** el arreglo y para seguir el manual si aun asi aparece.
2. **Las pruebas salen en rojo con «attempt to write a readonly database».** El `localStorage` de
   Deno es una base SQLite dentro del `DENO_DIR`. Si esa carpeta no se puede escribir (en el VPS la
   cache del usuario es de solo lectura), las pruebas que guardan estado fallan: **es del entorno,
   no del codigo**. El runner (`agents/tests/.audit/run.ts`) ya deja un `DENO_DIR` escribible antes de
   lanzar las pruebas; este runbook lo comprueba y da el plan B (pasarlo por variable de entorno).
   Lo mismo con la **cache de npm** (`npm pack` escribe ahi: «npm error code EACCES»).
3. **Dos gates del mismo repo a la vez.** `dist/cdn/` se borra y se rehace en cada build, y las
   pruebas lo leen: si el build del uno rehace el dist mientras el otro lo lee, salen rojos
   fantasma («dist/cdn/_chunks/ vacio», «ENOENT: deps/core.json»). El **cerrojo** del repo
   (`.tmp/build.lock`) lo serializa: el build lo retiene mientras construye y el gate lo retiene
   mientras lee.

## Rutas por equipo

> Las rutas de la columna PC llevan `<raiz-local>`: la carpeta de trabajo del equipo es distinta en cada
> maquina y el guardián `W-HERM-01` prohibe nombrar una carpeta local en lo versionado. El agente detecta
> en que equipo esta y usa su columna.

| | PC (Windows) | VPS (Linux, este sandbox) |
| --- | --- | --- |
| Repo del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Staging de SCSS | `<repo>\.tmp-scss\src` | `<repo>/.tmp-scss/src` |
| `DENO_DIR` | `%LOCALAPPDATA%\deno` (escribible) | `/root/.cache/deno` (**solo lectura**) |
| `DENO_DIR` de reserva | — | `<repo>/.tmp/deno-dir` (lo prepara el runner) |
| Caché de npm | `%LOCALAPPDATA%\npm-cache` | `/tmp/npm-cache-iswc` (`npm_config_cache`) |
| Script del runbook | `agents/runbooks/scripts/gate-verde-build-staging/diagnostico.mjs` | el mismo |

## Reglas que no se rompen

- **Nunca `--sin-cooldown`**: para repetir una prueba se **fuerza** su entrada (`until: -1`) en
  `.tmp/test-cooldown.json`, que es el metodo que documenta el propio `test-cooldown.ts`.
- **No se salta, desactiva ni pone en cuarentena ninguna prueba.** Un rojo se arregla, no se tapa.
- **No se edita `dist/`**: se genera con `deno task build` + `deno task bundle`.
- **Un solo build a la vez por repo**: el staging se comparte. Si hay otro build corriendo, se espera.
- Si el encargo dice «no commit», no se commitea.

## To-do fijo (los pasos)

### Paso 1 — Estado del repo y del build

```bash
cd <repo-del-kit> && git status --short | head -20 && git log --oneline -3
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-build-staging/diagnostico.mjs --repo=.
```

**Verificacion**: el script dice `ok: true` (codigo 0): el staging tiene las hojas del core, hay un
`DENO_DIR` escribible y no hay ningun build corriendo.
**Si falla**: mira el campo `accion`:
- `el staging no tiene core/…` → **Paso 2**.
- `no hay DENO_DIR escribible` → **Paso 3**.
- `hay N build(s) corriendo` → espera a que acaben y repite el diagnostico.

### Paso 2 — El staging esta a medias

```bash
cd <repo-del-kit> && deno task build:scss
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-build-staging/diagnostico.mjs --repo=.
```

**Verificacion**: `build:scss` sale con codigo 0 y el staging vuelve a tener `core/scrollbars.css` y
`core/host-base.css`.
**Si falla**:
- Si `build:scss` dice «FAIL — N de M fallaron», el problema es un `.scss` roto: mira la hoja que
  nombra el error y arregla **el SCSS** (el guardian `css:equivalente` mide el cambio).
- Si `build:scss` se queda a medias o el staging sigue sin las hojas, hay **otro build** corriendo
  (comprueba con `ps -eo pid,args | grep build`): espera y repite.
- Con el kit actual esto ya no deberia pasar: la publicacion es hoja a hoja (`agents/scripts/build/staging.mjs`) y
  el build compila lo que falte. Si vuelve a pasar, es un bug del repo: se arregla y se anota en
  `agents/specs/lessons.md`.

### Paso 3 — El DENO_DIR no es escribible

```bash
cd <repo-del-kit> && node agents/runbooks/scripts/gate-verde-iswc-base/deno-dir.mjs --repo=.
```

**Verificacion**: el script dice `ok: true` y deja `deno_dir_usar` y `npm_cache_usar`.
**Si falla**: `codigo: 1` → no hay forma de tener `localStorage` escribible: PARA y reporta
`[[ENCARGO DETENIDO: sin DENO_DIR escribible]]`.
**Nota**: desde 2026-12-01 el **runner del gate se encarga solo** (`agents/tests/.audit/run.ts` deja un
`DENO_DIR` escribible antes de lanzar las pruebas). El paso 3 hace falta para las ordenes que se
ejecutan **fuera** del runner (`npm pack`, un `deno eval`, el propio `deno task build` si toca la
cache).

### Paso 4 — El gate completo

```bash
cd <repo-del-kit> && deno task build && deno task bundle
cd <repo-del-kit> && deno task test:all
```

**Verificacion**: `typecheck: PASS` · `[pruebas] total=N ok=N rojos=0` · el audit sale con 0 · **codigo
de salida 0**. Las pruebas de navegador pueden salir como **saltadas con motivo** (no hay Edge en el
VPS): eso no es rojo.
**Si falla**: vuelve al **Paso 1** con el id exacto que sale rojo.

### Paso 5 — Limpieza

```bash
cd <repo-del-kit> && git status --short --ignored | grep "^!!"
```

**Verificacion**: solo queda material ignorado por el repo (`.tmp/`, `.tmp-scss/`, `node_modules/`).
Los temporales de `/tmp` que creo este runbook se borran.
**Nunca** se abren ventanas, el explorador ni carpetas reales al probar.

## Otros rojos que NO son del codigo (no se persiguen)

| Sintoma | Que es | Que hacer |
| --- | --- | --- |
| `Chromium distribution 'msedge' is not found` | esta maquina no tiene Edge | el runner las marca **saltadas con motivo**: no es rojo |
| `attempt to write a readonly database` / `Permission denied (os error 13)` | la BD de Deno KV (`localStorage`) no se puede escribir | `DENO_DIR` escribible (pasos 1 y 3). El runner del gate lo resuelve solo |
| `npm error code EACCES` / `Your cache folder contains root-owned files` | la caché de npm (`~/.npm`) no se puede escribir: `npm pack` escribe ahi | el runner deja una caché escribible (`.tmp/npm-cache`); fuera del runner, `npm_config_cache=` |
| `dist/cdn/_chunks/ vacío` o `ENOENT: dist/cdn/deps/core.json` | **otro build** (el del gestor) rehizo `dist/cdn/` mientras este gate lo leia | el cerrojo del repo (`.tmp/build.lock`) lo serializa: build y gate se esperan. Si aun asi sale, hay un build que no toma el cerrojo: se espera a que termine y se repite |
| `Could not resolve .tmp-scss/src/<hoja>.css` | el staging esta a medias (otro build) | paso 2; con el kit actual ya no deberia pasar |

## Informe (formato fijo)

```
GATE ISWC-BASE (build/staging): <repo>
- repo: <ruta>
- staging: <completo|a medias> (faltan: <hojas>)
- deno dir: <deno_dir> (escribible: <si|no>)
- builds corriendo: <n>
- build: <verde|rojo> · test:all: <verde|rojo> (rojos: <n>)
- causa de cada rojo: <causa> · que se hizo: <accion>
[[ENCARGO TERMINADO]]
```
