---
name: gate-verde-iswc-base
description: "Dejar en verde el gate del kit (deno task test:all): clasificar cada rojo por su mensaje, arreglar su causa y no tapar nada."
disparadores:
  - "gate en rojo"
  - "gate rojo"
  - "deno task test:all falla"
  - "build-scss FAIL"
  - "Could not resolve .tmp-scss"
  - "W54"
  - "type top-level"
  - "W-DEMO-01"
  - "W-HERM-01"
  - "ruta absoluta en lo versionado"
  - "attempt to write a readonly database"
  - "Permission denied os error 13"
  - "npm error code EACCES"
  - "ENOTEMPTY directory not empty"
  - "Unexpected end of JSON input"
  - "localStorage fake no sustituye"
  - "indice-md"
  - "el repo avanzó durante el encargo"
  - "la prueba pide un componente que ya no es del kit"
---

# Runbook: dejar en verde el gate del kit

El rojo se arregla en su causa. No se salta, se aísla ni se afloja ninguna prueba, y no se apaga su enfriamiento.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Pasos

1. Ejecuta: `git fetch origin` y `git log --oneline HEAD..origin/main`
   - Verifica: no sale nada: trabajas sobre lo último.
   - Si falla: `git merge origin/main`: puede que el rojo ya esté arreglado.
2. Ejecuta: `node agents/runbooks/scripts/gate-verde-build-staging/diagnostico.mjs --repo=.`
   - Verifica: `"ok": true`.
   - Si falla: haz lo que diga `accion`: `deno task build:scss` si faltan hojas, o esperar si hay otra compilación en marcha.
3. Ejecuta: `deno task build`
   - Verifica: código 0.
   - Si falla: busca el mensaje en «Rojos y su arreglo».
4. Ejecuta: `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: anota el nombre exacto de cada prueba roja y sigue en el paso 5.
5. Ejecuta: busca el mensaje en «Rojos y su arreglo», corrige la causa y corre `deno task test -- --solo=<nombre>`
   - Verifica: la prueba sale verde y no como `cooldown`. Una prueba roja no tiene enfriamiento: vuelve a correr siempre.
   - Si falla: si sale como `cooldown`, ya pasó en verde hace poco: se respeta y volverá a correr cuando venza. Para lo que acabas de cambiar, suelta SOLO el archivo que cubre tu cambio (toca su contenido: su huella deja de valer y la prueba corre sola). Si ya fallaba en main, mira la sección de abajo.
6. Ejecuta: repite el paso 4
   - Verifica: todo en verde.
   - Si falla: vuelve al paso 5 con el rojo que quede. Tras dos vueltas con el mismo, PARA e informa.

## Rojos y su arreglo

| Mensaje | Causa | Arreglo |
| --- | --- | --- |
| `Could not resolve .tmp-scss/src/<hoja>.css` | falta compilar las hojas | `deno task build:scss`; si falla, el error nombra el `.scss` roto |
| `dist/cdn/_chunks/ vacío`, `ENOENT … deps/core.json` | otra compilación rehace `dist/` a la vez | espera a que acabe; una sola por carpeta |
| `W54` | un `type` o `interface` fuera de `*.schemas.ts` | `node agents/runbooks/scripts/gate-verde-iswc-base/w54.mjs --repo=.` dice a qué archivo va; el módulo lo trae con `import type`. Los de `shared/tools/` van en `shared/schemas.ts` |
| `W-HERM-01` | un archivo versionado nombra una carpeta local | `node agents/runbooks/scripts/gate-verde-iswc-base/hermeticidad.mjs --repo=.` (tarda un minuto) lo lista; escribe `<BAUL>` o una ruta del proyecto |
| `W-DEMO-01` a `W-DEMO-04` | la demo no usa el armazón del kit o falta un tag en su catálogo | `node agents/runbooks/scripts/gate-verde-iswc-base/demo-compartida.mjs --plantilla` trae `como_arreglar` |
| `indice-md` I1 o I2 | un `.md` nuevo sin indexar, o uno borrado | `deno task indice`; `INDICE.md` no se edita a mano |
| `ENOTEMPTY`, `ENOENT` o `Unexpected end of JSON input` en una prueba | dos corridas usan el mismo temporal | `mkdtempSync` dentro de `.tmp/` y borrarlo en `after`; los detecta `node agents/runbooks/scripts/gate-verde-fixtures-aislados/fixtures-aislados.mjs --repo=.` |
| Valores de otra prueba en `localStorage` | `globalThis.localStorage = …` no sustituye nada en Deno | `Object.defineProperty`; lo detecta `node agents/runbooks/scripts/gate-verde-fixtures-aislados/almacen-falso.mjs --repo=.` |
| `attempt to write a readonly database`, `EACCES` de npm | la caché no se puede escribir | `node agents/runbooks/scripts/gate-verde-iswc-base/deno-dir.mjs --repo=.` da una que sí: pásala en `DENO_DIR` y `npm_config_cache` |
| `Failed caching npm package` | en ese `DENO_DIR`, `npm/` es un enlace a otra caché | borra solo ese enlace |
| La prueba pide un componente que ya no es del kit | los de interfaz viven en `iswc-ui-kit` | adapta la prueba a lo que el kit publica; no vuelvas a publicar una copia |
| `Chromium distribution 'msedge' is not found` | la máquina no tiene Edge | PARA: una prueba saltada no es un verde; corre el gate donde haya Edge |
| `unsuccessful tunnel`, `CONNECT tunnel failed` | el proxy no permite el dominio | PARA e informa: no se esquiva |

## Saber si un rojo ya estaba en main

1) Abre un worktree limpio de `origin/main` en otra carpeta. 2) Corre allí la MISMA prueba (`--solo=<id>`). 3) Roja en los dos: ya
estaba; anótalo en el informe y no publiques hasta que quede verde. Verde solo en main: el fallo es tuyo. 4) Borra ese worktree con
`git worktree remove`. No uses `git stash`: se comparte entre worktrees y puedes mezclar el trabajo de otro.

## Informe

```
RUNBOOK: gate-verde-iswc-base
NODO: <PC|VPS>
PASOS: <n ok>/6
RESULTADO: <OK|FALLO>
DETALLE: <rojos al empezar> · <causa y arreglo de cada uno> · <total/ok/rojos/saltadas>
```
