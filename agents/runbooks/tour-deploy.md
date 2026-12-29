---
name: tour-deploy
description: "El tour que se corre antes y despues de cada push a main: que comprueba (bundles criticos, catalogo de demos y consola del navegador), que se hace cuando sale en rojo y los antipatrones que lo rompen."
disparadores:
  - tour pre-push
  - tour post-push
  - prepush
  - postpush
  - 404 en github pages
  - el push da 404
---

# Runbook: el recorrido de antes y después de publicar el kit

`agents/scripts/tour-deploy.mjs` pide cada archivo crítico y cada demo, y falla si alguno da 404: antes de publicar, contra un servidor
local; después, contra GitHub Pages.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Pasos

1. Ejecuta: `deno task build` y `deno task bundle`
   - Verifica: los dos con código 0.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md).
2. Ejecuta: en otra terminal, `deno run -A --no-check agents/scripts/serve.mjs 8491`; después, `deno task prepush`
   - Verifica: todas las líneas de resumen en verde y código 0.
   - Si falla: no publiques: con `fetch failed` en todo, el servidor no está levantado en el puerto 8491. Con un 404, búscalo en «Fallos frecuentes».
3. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
4. Ejecuta: confirma con `git add -- <rutas>` y publica: `git fetch origin`; si main avanzó, `git merge origin/main` y repite el paso anterior; después, `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si GitHub no responde por el proxy, PARA: el dominio lo permite el autor. Nunca rebase ni push forzado. `dist/` no se confirma: lo regenera el sistema.
5. Ejecuta: espera dos minutos y corre `deno task postpush`
   - Verifica: todo en verde y código 0.
   - Si falla: la caché de Pages tarda hasta tres minutos: repite una vez. Si sigue, arregla el archivo que falta.

## Fallos frecuentes

| Da 404 | Causa | Arreglo |
| --- | --- | --- |
| `dist/scripts/<x>.min.js` | no se empaquetó | `deno task bundle` |
| `dist/pages/<x>.min.js` | página nueva | añádela en `bundle-scripts.mjs` y en `CRITICAL_PATHS` del recorrido |
| `dist/previews/<cat>/<tag>…` | la demo no se empaquetó | mira qué dice `deno task bundle` de ella |
| `dist/cdn/skills/…/PROMPT.md` | la skill no se copió | `deno task build` |

Las demos se piden de una en una: en paralelo, GitHub Pages limita las peticiones.

## Informe

```
RUNBOOK: tour-deploy
NODO: <PC|VPS>
PASOS: <n ok>/5
RESULTADO: <OK|FALLO>
DETALLE: <archivos comprobados> · <404> · <SHA>
```
