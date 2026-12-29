---
name: inventario-tags-plugin
description: "Meter en el inventario del kit (src/manifest.ts) los tags que publica un plugin, con su fila en la skill y en el catálogo."
disparadores:
  - "meter los tags de un plugin en el manifest"
  - "inventario de tags del kit"
  - "tags publicados que no estan en el manifest"
  - "el guardian del inventario en rojo"
  - "catalogo del kit incompleto"
---

# Runbook: el inventario del kit cubre lo que publican los plugins

Los componentes de un plugin no se copian al kit: el kit solo los referencia. El registro `agents/scripts/plugins.json` dice qué plugin
publica cada tag.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `<BAUL>/transversales/iswc-full/base/<repo del plugin>` | `/root/work/transversales/iswc-full/base/<repo del plugin>` |

Los pasos se corren en un worktree propio de la primera; la segunda es la carpeta del plugin, de donde sale cada ficha.

## Pasos

1. Ejecuta: `node agents/runbooks/scripts/inventario-tags-plugin/faltan.mjs`
   - Verifica: «OK»: no falta nada. Si faltan, los lista con su plugin.
   - Si falla: código 2: `plugins.json` está mal escrito; arréglalo antes.
2. Ejecuta: lee la ficha `<tag>.json` en el repo del plugin
   - Verifica: su `category` y su `description` son de ese componente.
   - Si falla: si la descripción es de otro, corrígela en el repo del plugin.
3. Ejecuta: añade a `src/manifest.ts` una línea por tag: `{ tag, title, category, plugin: { repo, url } }`
   - Verifica: `deno task test -- --solo=manifest` sale verde.
   - Si falla: la categoría es la del kit, no la del plugin; el `repo`, el que lo publica.
4. Ejecuta: añade su fila en `agents/skills/iswc-base/SKILL.md` (bloque `catalogo:inicio`) y en `catalog.md`, en la sección de su categoría
   - Verifica: `deno task test -- --solo=skill` sale verde.
   - Si falla: la fila está en otra categoría o falta: muévela.
5. Ejecuta: `node agents/scripts/sondas/sync-skill-catalog.mjs`
   - Verifica: `git diff --stat` solo muestra tus filas.
   - Si falla: si cambió `floating.json`, devuélvelo con `git checkout -- <ruta>`: el generador le quita los eventos.
6. Ejecuta: `node agents/scripts/inventario.mjs <carpeta de los repos>`
   - Verifica: `agents/skills/iswc-base/inventario.md` trae los tags nuevos.
   - Si falla: no lo edites a mano: corrige la ficha o el registro y repite.
7. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
8. Ejecuta: confirma con `git add -- <rutas>` y publica: `git fetch origin`; si main avanzó, `git merge origin/main` y repite el paso anterior; después, `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si GitHub no responde por el proxy, PARA: el dominio lo permite el autor. Nunca rebase ni push forzado. `dist/` no se confirma: lo regenera el sistema.

## Qué no entra

Los tags de las apps (`crm-*`, `m2-*`) no van en `src/manifest.ts`: sí salen en `inventario.md`, que lo lista todo.

## Informe

```
RUNBOOK: inventario-tags-plugin
NODO: <PC|VPS>
PASOS: <n ok>/8
RESULTADO: <OK|FALLO>
DETALLE: <tags añadidos> · <fichas corregidas> · <pruebas> · <SHA>
```
