---
name: modulo-compartido-deno-utils
description: "Consumir el módulo compartido Jeff-Aporta/deno-utils por CDN con el SHA fijado, sin copia propia, y subir ese SHA."
disparadores:
  - "modulo compartido"
  - "deno-utils"
  - "subir el pin"
  - "una sola implementacion"
  - "pines por sha"
  - "copia del reintento"
  - "copia de la escritura atomica"
---

# Runbook: el módulo compartido deno-utils

Lo transversal (reintentos, escritura atómica) vive una vez en el repo público `Jeff-Aporta/deno-utils` y el kit lo consume por CDN con
el SHA fijado. El kit no tiene carpeta `vendor/` ni copias.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `<clon de deno-utils>` | `/root/.dsh/repos/deno-utils` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Pasos

1. Ejecuta: `cat src/vendor-distributions/shared/deno-utils.ts`
   - Verifica: trae `DENO_UTILS_SHA`, con 40 caracteres.
   - Si falla: PARA: ese archivo es el único sitio del SHA.
2. Ejecuta: `git -C <clon de deno-utils> log --oneline -n 5 -- <módulo>/`
   - Verifica: hay un commit más nuevo y `git cat-file -e <sha40>` sale con 0.
   - Si falla: si no lo hay, no hay nada que subir: termina.
3. Ejecuta: cambia el SHA en `src/vendor-distributions/shared/deno-utils.ts`, en los `import` que lo llevan escrito y en `src/types/deno-utils.d.ts`
   - Verifica: `git grep -n "<sha viejo>" -- src` no da nada.
   - Si falla: corrige el que quede. `TS2307` es que falta la declaración de tipos.
4. Ejecuta: `deno task test -- --solo=deno-utils`
   - Verifica: verde: un solo SHA y ninguna copia.
   - Si falla: quita la copia y usa la dirección con el SHA.
5. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
6. Ejecuta: confirma con `git add -- <rutas>` y publica: `git fetch origin`; si main avanzó, `git merge origin/main` y repite el paso anterior; después, `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si GitHub no responde por el proxy, PARA: el dominio lo permite el autor. Nunca rebase ni push forzado. `dist/` no se confirma: lo regenera el sistema.

## Consumidores en Node

Node no importa direcciones `https`. `tools/vendor.ts` (del kit) y `vendor-iswc-tools.mjs` (de apps y LIBs) bajan el módulo a la carpeta
del consumidor y anotan el SHA. Si el fallo es del módulo, se arregla en `deno-utils`, nunca en la copia.

## Informe

```
RUNBOOK: modulo-compartido-deno-utils
NODO: <PC|VPS>
PASOS: <n ok>/6
RESULTADO: <OK|FALLO>
DETALLE: <SHA anterior y nuevo> · <pruebas> · <SHA del commit>
```
