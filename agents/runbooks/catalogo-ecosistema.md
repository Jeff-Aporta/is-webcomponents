---
name: catalogo-ecosistema
description: "Verificar y regenerar el catálogo del ecosistema, subir los pines de los plugins y revisar el vigilante que lo mantiene al día."
disparadores:
  - "catálogo del ecosistema"
  - "subir pines de los plugins"
  - "vigilante de plugins"
  - "ecosistema.json"
---

# Runbook: el catálogo del ecosistema

El catálogo (`agents/skills/iswc-base/references/ecosistema.json` y `.md`) lista los componentes de todos los repos con su SHA fijado. Lo
genera `agents/scripts/catalogo-ecosistema.ts` y lo mantiene el vigilante (`vigilante-plugins.ts`), que corre en el VPS en cada push a main
de un plugin. No se edita a mano, tampoco el bloque `catalogo-ecosistema:inicio…fin` de la skill.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

Registros, solo en el VPS: `/root/dsh-agentes-trabajo/vigilante-catalogo.log` y `/root/dsh-agentes-trabajo/gh-pull.log`.

## Pasos

1. Ejecuta: `deno task catalogo:verificar`
   - Verifica: «catálogo del ecosistema al día».
   - Si falla: `deno task catalogo:ecosistema` y repite. Si sigue rojo, PARA con la salida.
2. Ejecuta: `deno task pin-update` (cambia archivos, no publica)
   - Verifica: líneas `=` o `↑ repo: sha → sha` y «registro y catálogo al día».
   - Si falla: una línea `!` es que no pudo leer GitHub: mira `gh auth status`, repite una vez y, si sigue, PARA.
3. Ejecuta: `deno task plugins:auditar`
   - Verifica: «todas las apps con plugin.json están en el registro».
   - Si falla: la app que falte la registra el paso 2.
4. Ejecuta: `deno task build` y después `deno task test -- --solo=catalogo-ecosistema`
   - Verifica: `rojos=0`.
   - Si falla: corrige el dato en su fuente (el plugin o `agents/scripts/plugins.json`), no en el catálogo.
5. Ejecuta: en el VPS, `tail -20` de los dos registros
   - Verifica: «subido: chore(pines)…» o «al día», y «vigilante de plugins ok» tras cada push.
   - Si falla: si un commit `[vigilante-plugins]` provoca otro igual, hay un bucle: PARA.
6. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
7. Ejecuta: confirma como `chore(pines): <repo> <sha> al HEAD y catálogo del ecosistema regenerado [vigilante-plugins]` y publica con `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si main avanzó, `git merge origin/main` y repite desde el paso 1.

## Reinstalar el receptor

Solo si cambió su fuente (`despliegue/vps/dsh-gh-pull`, en `dsh-agentes`) y con el visto bueno del autor: es un servicio en marcha. Se
respalda `/usr/local/bin/dsh-gh-pull`, se instala con `install -m 755` y se comprueba con `bash -n`.

## Informe

```
RUNBOOK: catalogo-ecosistema
NODO: <PC|VPS>
PASOS: <n ok>/7
RESULTADO: <OK|FALLO>
DETALLE: <al día|regenerado> · <pines subidos> · <pruebas> · <SHA>
```
