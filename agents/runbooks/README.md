---
title: runbooks — tareas aprendidas de este repo
tags: [iswc-base, runbooks]
aliases: [README, readme]
---

# runbooks — tareas aprendidas de este repo

Runbooks = encargos repetibles ya resueltos, escritos para que **cualquier modelo** los ejecute igual
(estándar de agentes, `specs/estandar-agentes.md` §5). Cada uno: pasos numerados, un script por acción,
verificación explícita, qué hacer si falla, rutas PC/VPS e informe de formato fijo.

| Runbook | Cuándo usarlo | Scripts |
| --- | --- | --- |
| [[gate-verde-build-staging|gate-verde-build-staging.md]] | El **build** se cae con «Could not resolve .tmp-scss/src/<hoja>.css» o con «build-scss: FAIL» (el staging de SCSS a medias: dos builds del mismo repo), o las pruebas salen en rojo con «attempt to write a readonly database» (el `DENO_DIR` no es escribible). | [`scripts/gate-verde-build-staging/diagnostico.mjs`](scripts/gate-verde-build-staging/diagnostico.mjs) |
| [[gate-verde-iswc-base|gate-verde-iswc-base.md]] | El gate del kit sale rojo: **W54** marca `type`/`interface` top-level en `src/`, la **demo compartida** no se arma (W-DEMO-01/02), **W-HERM-01** encuentra una ruta local en lo versionado o el **cooldown** esconde un rojo. También resuelve el `localStorage` de Deno cuando su caché no es escribible. | [`scripts/gate-verde-iswc-base/w54.mjs`](scripts/gate-verde-iswc-base/w54.mjs) · [`scripts/gate-verde-iswc-base/demo-compartida.mjs`](scripts/gate-verde-iswc-base/demo-compartida.mjs) · [`scripts/gate-verde-iswc-base/hermeticidad.mjs`](scripts/gate-verde-iswc-base/hermeticidad.mjs) · [`scripts/gate-verde-iswc-base/cooldown.mjs`](scripts/gate-verde-iswc-base/cooldown.mjs) · [`scripts/gate-verde-iswc-base/deno-dir.mjs`](scripts/gate-verde-iswc-base/deno-dir.mjs) |
| [[crear-lib-iswc|crear-lib-iswc.md]] | Crear una LIB (plugin) ISWC: `create-iswc-lib` la siembra, `migrar-a-plugin` le mueve dominios del núcleo (con `--simular` primero) y `comparar-estructura` la calibra contra la referencia. Incluye las diferencias lib vs app y los fallos por entorno (DENO_DIR, Stagehand, msedge). | — |
| [[gate-verde-fixtures-aislados|gate-verde-fixtures-aislados.md]] | El gate sale rojo porque las pruebas de **fixture se pisan entre sí** (`ENOTEMPTY: directory not empty, rm`, `ENOENT`, `Unexpected end of JSON input`, `npm error code ENOENT` al instalar el tarball), porque el **`localStorage` falso no sustituye el real** en Deno (`globalThis.localStorage = fake` lo ignora → fallos intermitentes: «900 !== 0», «Cannot read properties of null») o porque **`npm pack` falla con EACCES** en la caché. Complemento de `gate-verde-iswc-base`. | [`scripts/gate-verde-fixtures-aislados/fixtures-aislados.mjs`](scripts/gate-verde-fixtures-aislados/fixtures-aislados.mjs) · [`scripts/gate-verde-fixtures-aislados/almacen-falso.mjs`](scripts/gate-verde-fixtures-aislados/almacen-falso.mjs) |
| [[gate-verde-tras-avance-del-autor|gate-verde-tras-avance-del-autor.md]] | El gate sale rojo **y el repo avanzó durante la sesión** (el autor commiteó): el reporte que te pasaron ya no describe el estado real. Diagnostica qué rojos siguen vivos, qué md no están indexados (`indice-md` I1), qué md nombran carpetas locales (`W-HERM-01`), cómo usar un `DENO_DIR` con `npm/` de verdad y cómo entregar un repo hermano (el plugin) que es de solo lectura. | [`scripts/gate-verde-tras-avance-del-autor/estado.mjs`](scripts/gate-verde-tras-avance-del-autor/estado.mjs) |
| [[preparar-nucleo-para-plugins|preparar-nucleo-para-plugins.md]] | Preparar el núcleo para el reparto en plugins (protocolo 17, sección 2): que el núcleo deje de implortar los dominios que se van (los pide por tag con `static deps`), registrar el plugin en el registro del kit (`agents/scripts/plugins.json` → `dist/cdn/plugins.json`) y comprobar que el loader trae un tag de plugin con `L.load`. Incluye **el push sin proxy** (el proxy del entorno bloquea GitHub: «CONNECT tunnel failed, response 403») y **el gate en el checkout principal** (el trabajo solo en la rama no lo ve). | [`scripts/preparar-nucleo-para-plugins/cruces.mjs`](scripts/preparar-nucleo-para-plugins/cruces.mjs) · [`scripts/preparar-nucleo-para-plugins/registro.mjs`](scripts/preparar-nucleo-para-plugins/registro.mjs) |
| [[gate-verde-tras-el-protocolo-17|gate-verde-tras-el-protocolo-17.md]] | Dejar el gate en verde cuando el núcleo se quedó SIN los componentes de interfaz (protocolo 17): el shell `<iswc-doc-demo>` y tags como `iswc-button` o `iswc-tree-view` viven en la LIB `iswc-ui-kit` y las pruebas del kit siguen pidiendo lo que el kit ya no publica. Los seis rojos típicos (deps del shell, asset crítico del doc-demo, lote shell, galería sin `data-ready`, `toc-render` con tags de la LIB, umbral del manifest) y cómo se adaptan sin copiar nada de la LIB. | `deno task test:all` · `deno run -A --no-check agents/scripts/sondas/eventos.ts` · `node agents/scripts/sondas/sync-skill-catalog.mjs` |
| [[indices-ecosistema-iswc|indices-ecosistema-iswc.md]] | Poner al dia los **indices del ecosistema**: `INDICE.md` (componentes con su md, la skill que los cubre y su demo; libs y apps con sus md y demos) y el bloque «Los md que cubre» de cada `SKILL.md`. Todo sale de una sola fuente (`agents/scripts/ecosistema.json`). Incluye el truco de los `.md` bajo `specs/` (están en `.gitignore`: `git add -f`) y el verificador que avisa de los repos hermanos que no están en la máquina. | `deno task verificar:ecosistema` |
| [[modulo-compartido-deno-utils|modulo-compartido-deno-utils.md]] | Consumir el **módulo compartido** del repo público `Jeff-Aporta/deno-utils` (el reintento con espera creciente y `Retry-After`, la escritura atómica) en vez de una copia propia: vendorizar con el **pin por SHA**, cambiar el código, borrar la copia y dejar el pin registrado. Incluye los tipos `.d.mts` que el typecheck estricto necesita, la excepción del guardián de perfiles y el ALTA que el consumidor tiene que declarar en su `vendor.json`. | `node <repo-publico>/agents/scripts/vendorizar.mjs <repo> <sha40> <modulo>` |
| [[inventario-tags-plugin|inventario-tags-plugin.md]] | Meter en el **inventario del kit** (`src/manifest.ts`) los tags que publica un plugin del ecosistema: qué falta, la ficha de cada tag en el repo del plugin (y su descripción copiada), la fila del inventario, la fila de la skill y del catálogo, el guardián (`manifest-plugins`) y el gate. | [`scripts/inventario-tags-plugin/faltan.mjs`](scripts/inventario-tags-plugin/faltan.mjs) |

| [[coherencia-paleta-y-modo|coherencia-paleta-y-modo.md]] | Comprobar que una app ISWC (o el panel 4399) mantiene la **coherencia de paleta y modo**: recorrer las 25 paletas × (dark, light) en Edge headless y detectar las superficies que quedan con un color fijo ajeno al tema, el texto con menos de 4.5:1 de contraste y la marca que no sigue a la paleta. Deja el informe (selector, color, paleta y modo de cada fallo) y las capturas. | `deno task coherencia --url=<url>` |
## Reglas de todos los runbooks

- Un script por acción, con salida JSON y códigos `0 ok / 1 error / 2 datos inválidos`.
- Cada paso dice cómo se **verifica** y **qué hacer si falla**.
- Rutas por equipo (PC / VPS) en una tabla.
- Informe final con formato fijo y la última línea `[[ENCARGO TERMINADO]]`.
- Limpieza al terminar: los temporales se borran; nunca se abren ventanas, el explorador ni carpetas.

## Nota sobre la ubicación

Este runbook vive en el repo del kit (`iswc-base/runbooks/`), como permite el estándar
(`specs/estandar-agentes.md` §5: "si el proceso es de un repo de app, en `<repo>/runbooks/` y el perfil lo
enlaza"). El perfil `dsh-iswc` lo enlaza desde `perfiles/dsh-iswc/runbooks/`.
