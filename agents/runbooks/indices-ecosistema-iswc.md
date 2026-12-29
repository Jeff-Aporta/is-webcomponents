---
name: indices-ecosistema-iswc
description: "Poner al día los índices del kit: INDICE.md, el bloque «Los md que cubre» de cada SKILL.md y el de agents/skills/README.md, desde agents/scripts/ecosistema.json."
disparadores:
  - "actualizar el indice del kit"
  - "indice de componentes del kit"
  - "mapa del ecosistema ISWC"
  - "que skill cubre cada componente"
  - "referenciar los md desde las skills"
---

# Runbook: los índices del ecosistema

Todo sale de una sola fuente, `agents/scripts/ecosistema.json`. `INDICE.md` y los bloques de las skills se generan: no se editan a mano.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Pasos

1. Ejecuta: edita `agents/scripts/ecosistema.json`: `skills.<skill>.md`, `mdExternos`, `skillsPorCategoria`, `skillsPorComponente`, `libs[]` o `apps[]`
   - Verifica: `node -e "JSON.parse(require('fs').readFileSync('agents/scripts/ecosistema.json','utf8'))"` no da error.
   - Si falla: corrige la coma o la comilla que señale.
2. Ejecuta: `git add -- <los .md nuevos>` (con `-f` si están ignorados a propósito y deben ir)
   - Verifica: `git ls-files "*.md"` los lista.
   - Si falla: sin eso, el índice no los ve.
3. Ejecuta: `deno task indice` y `deno task skills:ecosistema`, dos veces
   - Verifica: la segunda vez dicen «INDICE.md al día» y «bloques escritos: 0».
   - Si falla: si falta una sección, falta en `ecosistema.json`.
4. Ejecuta: `deno task verificar:ecosistema`
   - Verifica: «verificar-ecosistema: OK».
   - Si falla: V1 o V2: la ruta no existe, corrígela en el mapa. V3: repite el paso 3. «checkout no encontrado» es un aviso; la raíz se indica con `RAIZ_ESTUDIO`.
5. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
6. Ejecuta: confirma con `git add -- <rutas>` y publica: `git fetch origin`; si main avanzó, `git merge origin/main` y repite el paso anterior; después, `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si GitHub no responde por el proxy, PARA: el dominio lo permite el autor. Nunca rebase ni push forzado. `dist/` no se confirma: lo regenera el sistema.

## Reglas

- Los enlaces dentro del kit son relativos; los de otro repo, direcciones completas.
- Nada versionado nombra una carpeta local (`W-HERM-01`).
- La marca, en prosa, se escribe `ISWC`; en minúscula solo dentro de un identificador.

## Informe

```
RUNBOOK: indices-ecosistema-iswc
NODO: <PC|VPS>
PASOS: <n ok>/6
RESULTADO: <OK|FALLO>
DETALLE: <componentes> · <skills tocadas> · <verificador> · <SHA>
```
