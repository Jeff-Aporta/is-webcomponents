---
name: inventario-tags-plugin
description: Runbook para meter en el INVENTARIO del kit (src/manifest.ts) los tags que publica un plugin del ecosistema, con su fila en la skill y en el catalogo, y el guardian que lo exige. A prueba de Nemotron: pasos numerados, un comando por accion, verificacion y que hacer si falla.
disparadores:
  - meter los tags de un plugin en el manifest
  - inventario de tags del kit
  - tags publicados que no estan en el manifest
  - el guardian del inventario en rojo
  - las filas de la skill no cubren el plugin
  - catalogo del kit incompleto
---

# Runbook — el inventario del kit cubre lo que publica el ecosistema

> Cuándo usar esto: cuando el encargo diga «mete en `src/manifest.ts` los tags que faltan», «el inventario
> del kit está incompleto», «el guardián del inventario sale en rojo» o cuando un plugin nuevo (una LIB)
> publica tags que la galería del kit no conoce.
>
> Ubicación: este runbook vive en el **repo del kit** (`iswc-base/runbooks/`), como permite el estándar
> (`specs/estandar-agentes.md` §5). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.

## 0. Rutas por equipo

| Qué | PC | VPS |
| --- | --- | --- |
| Kit (`iswc-base`) | `<raiz-local>\transversales\iswc-full\base\is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| REGISTRO del ecosistema | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\agents\scripts\plugins.json` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/scripts/plugins.json` |
| Inventario del kit | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\src\manifest.ts` | `/root/work/transversales/iswc-full/base/is-webcomponents/src/manifest.ts` |
| Fichas de los plugins | `<raiz-local>\transversales\iswc-full\base\iswc-ui-kit` (o `iswc-data-kit`) | `/root/work/transversales/iswc-full/base/iswc-ui-kit` (o `iswc-data-kit`) |
| Este runbook | `<raiz-local>\transversales\iswc-full\base\is-webcomponents\agents\runbooks\inventario-tags-plugin.md` | `/root/work/transversales/iswc-full/base/is-webcomponents/agents/runbooks/inventario-tags-plugin.md` |

> La columna del PC lleva `<raiz-local>`: el guardián `W-HERM-01` prohíbe nombrar una carpeta local en lo
> versionado.

## 1. Que hay que saber antes de empezar

- **Una sola implementación**: los componentes de un plugin **no** se copian al kit. Su ficha (`.json`),
  su `.md` y su `.ts` viven en el repo del plugin; el kit solo los **referencia** (una fila del
  inventario, una fila de la skill y una del catálogo). Copiar la ficha al kit es una duplicación.
- **El REGISTRO manda**: `agents/scripts/plugins.json` dice qué plugin publica cada tag (con su repo y su
  SHA). El inventario del kit es la lista de tags; el catálogo (`dist/cdn/catalogo.json`) es lo que el
  gateway enruta.
- **El prefijo no es solo `iswc-`**: los diagramas son `iswd-`, el panel `iswdt-`, los medios `iswm-`. Los
  guardianes que validan el inventario aceptan cualquier nombre de custom element.
- **La categoría es la del kit** (la que usa el nav de la galería: `actions`, `media`, `feedback`,
  `layout`, `navigation`, `forms`, `code`, `data`, `data-viz`, `diagrams`, `overlays`, `files`, `preview`,
  `helpers`), no la del plugin.
- **Las APPS del ecosistema no entran**: el CRM (`muestralo-crm`) y la app de pedidos (`muestralo-cli`)
  publican tags (`crm-*`, `m2-*`) que enruta el gateway, no el inventario del kit.
- **`agents/skills/iswc-base/inventario.md` se genera**: `node agents/scripts/inventario.mjs [carpeta de los repos]`. Lista todas las
  piezas, también las de las apps; lo regenera el vigilante al subir un pin y lo comprueba el gate.
- **Las filas de la skill y del catálogo se escriben a mano**: el generador (`sync-skill-catalog.mjs`) las
  conserva si ya están, pero no sabe el nombre del fichero dentro del plugin.

## 2. Pasos

### Paso 1 — Que tags faltan

```bash
node agents/runbooks/scripts/inventario-tags-plugin/faltan.mjs
```

**Verificación**: sale `OK` (código 0) o la lista de tags con su plugin (código 1).
**Si falla** con código 2: el REGISTRO no se puede leer (JSON roto) → se arregla el REGISTRO primero.

### Paso 2 — Leer la ficha de cada tag en el repo de su plugin

Cada tag tiene su ficha (`<tag>.json`) con su categoría y su descripción. De ahí sale el `title` que
entra en el inventario y el resumen de la fila de la skill.

```bash
node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('<repo-del-plugin>/src/js/components/<carpeta>/<tag>.json','utf8'));console.log(j.tag,j.category,j.description)"
```

**Verificación**: cada tag tiene categoría y descripción que NO sea la de otro componente (una descripción
copiada es un bug: la.description de `iswc-rating` estaba en la ficha de `iswc-time-range-dial`).
**Si falla**: si la descripción es la de otro componente, se corrige **en el repo del plugin** (commit y
push allá), no en el kit.

### Paso 3 — Meter las filas en el inventario del kit

En `src/manifest.ts`, una línea por tag:

```ts
{ tag: 'iswd-flowchart', title: 'Flowchart', category: 'diagrams', plugin: { repo: 'Jeff-Aporta/iswc-data-kit', url: 'https://github.com/Jeff-Aporta/iswc-data-kit' } },
```

**Verificación**: `deno task test -- --solo=manifest-plugins` sale verde.
**Si falla** con «tags publicados por las LIBs del kit que faltan en el inventario»: falta una fila (o el
`plugin.repo` no es el del plugin que lo publica).

### Paso 4 — Poner las filas en la skill y en el catálogo

- `agents/skills/iswc-base/SKILL.md` (bloque `<!-- catalogo:inicio -->`): una fila por tag en la sección de
  su categoría: `| \`<tag>\` | resumen | [carpeta/tag.md](url del repo del plugin) |`.
- `agents/skills/iswc-base/catalog.md` (sección `### <categoría>`): una fila por tag:
  `| [carpeta/tag.md](url) · plugin \`Jeff-Aporta/iswc-<lib>\` | \`<tag>\` |`.

**Verificación**: `deno task test -- --solo=skill` sale verde.
**Si falla**: el guardián `skill-manifest-cruce` exige que cada tag del inventario tenga fila en la tabla
de **su** categoría.

### Paso 5 — Regenerar el catálogo (y deshacer lo que pise)

```bash
node agents/scripts/sondas/sync-skill-catalog.mjs
git checkout -- src/components/helpers/floating.json dist/previews/helpers/floating.json
```

**Verificación**: las filas del paso 4 siguen en su sitio (`git diff` solo muestra las filas nuevas) y
`git status` no muestra `floating.json` cambiado.
**Si falla**: el generador **reescribe** `src/components/helpers/floating.json` (le quita los eventos):
es un defecto del generador; se revierte con `git checkout` y se avisa (no se arregla a mano el fichero).

### Paso 6 — El guardián del inventario

```bash
deno task test -- --solo=manifest
```

**Verificación**: verde (3 pruebas: cobertura del inventario, atribución correcta y sin tags repetidos).
**Si falla**: si el REGISTRO declara un plugin con tags que no están en el inventario, o el plugin no es
una LIB del kit (`repo` de la familia `Jeff-Aporta/iswc-*`), se mira `PENDIENTES` en el propio guardián
(la lista de plugins registrados después, con su fecha).

### Paso 7 — Gate del kit

```bash
turno-pesado bash -c "deno task build && deno task bundle && deno task test:all"
```

**Verificación**: `typecheck`, `test` y `audit` en verde. Los rojos de red (cargar-controllers,
loader-rafagas, smoke, stagehand) son del entorno sin salida a internet: no se tocan.
**Si falla** con «tag invalido» o «cargar.ts debe listar category X»: el guardián valida el nombre del tag
o la categoría; se actualizan `agents/tests/gobernanza/manifest-paths.test.ts` y
`agents/tests/.audit/engine/cargar.ts`.

### Paso 8 — Commit, rebase y push

```bash
git add src/manifest.ts agents/skills/iswc-base/SKILL.md agents/skills/iswc-base/catalog.md \
        agents/scripts/sondas/sync-skill-catalog.mjs agents/tests/gobernanza/manifest-plugins.test.ts \
        agents/tests/gobernanza/manifest-paths.test.ts agents/tests/.audit/engine/cargar.ts \
        agents/runbooks/inventario-tags-plugin.md agents/runbooks/README.md
git commit -F <archivo-de-mensaje>
git fetch origin && git rebase origin/main && git push origin HEAD:main
```

**Verificación**: `git log --oneline -n 1` muestra el commit y `git status -s` sale vacío. Sin trailer
`Co-Authored-By`.
**Si falla** el push con «CONNECT tunnel failed, response 403»: el proxy del entorno bloquea GitHub y la
red directa funciona → se pushea sin proxy (ver el paso 8 de
[[preparar-nucleo-para-plugins|preparar-nucleo-para-plugins.md]]).

## Limpieza

- Se borran los temporales (scripts de un solo uso) y nada más: no se abre ninguna ventana ni carpeta.
- El `dist/` se commitea en su propio commit (el build lo regenera).

## Informe (formato fijo)

```
- Tags metidos en el inventario (tag · categoría · plugin).
- Ficha corregida (tag · repo · descripción nueva).
- Ficheros tocados y commit (sha).
- Salida del guardián y del gate (verde/rojo con los fallos exactos).
- Lo que queda pendiente (y por qué).
```
