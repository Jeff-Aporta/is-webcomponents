---
title: Pruebas borradas — el inventario y su guardián
Estado: vigente
Autor: Jeff Aporta
tags: [iswc-base, runbooks, pruebas]
aliases: [pruebas-borradas]
---

# Pruebas borradas — el inventario y su guardián

> Generado por `agents/scripts/inventario-pruebas-borradas.mjs`. **No se edita a mano:**
> el guardián `agents/tests/gobernanza/pruebas-borradas.test.ts` lo compara con el
> historial y sale en ROJO si el documento y el repo dejan de cuadrar.

## 1. Qué es esto

Borrar una prueba sin decir a dónde fue es perder cobertura en silencio. Este documento es
el inventario de TODO lo que el repo borró: cada fichero de prueba que desapareció, en qué
commit y con cuántas líneas, y si su equivalente vive hoy en el kit o en la LIB.

- **Qué se borró**: 631 ficheros de prueba, 87715 líneas, en 22 commits.
- **Migrado**: 64 (hay un fichero vivo con el mismo nombre de base).
- **NO_MIGRADO**: 567 (no hay equivalente: la cobertura se perdió con el fichero).

## 2. El caso grande: `b61a072` y su hijo `3226cd01`

El commit `b61a072` ("los dominios de interfaz salen del núcleo a la LIB `iswc-ui-kit`",
2026-12-05) borró **336 ficheros de prueba** (268 `*.test.mjs`/`*.test.ts` + 67 `harness.mjs`
+ 1 `run.mjs`), **49735 líneas**, más **6 ayudantes compartidos** de `tests/_shared/`
(1034 líneas; el séptimo, `alias.ts`, se movió, no se borró).
Su hijo `3226cd01` borró además **1 fichero de prueba** (143 líneas).
Entre los dos se llevaron las pruebas de navegador del núcleo:

- `tests/navegador/scrollspy-restore.test.ts` (-461 líneas)
- `tests/navegador/velo-modal.test.ts` (-21 líneas)
- `tests/navegador/slots-pg-contract.test.ts` (-143 líneas, lo borró `3226cd01`)
- y **todas** las pruebas de `demos/**/_testing/**` (los `*.test.mjs` y los `*.stagehand.test.mjs` de cada demo).

**Por qué no se repusieron aquí**: los componentes que esas pruebas probaban ya no viven en
este repo. Salieron a la LIB `iswc-ui-kit` (protocolo 17): el núcleo publica los tags de
interfación por el loader de plugins, no por su propio `src/`. Reponer las pruebas aquí
no compila: no hay nada que probar.

**Y por qué no se migraron allí**: la LIB `iswc-ui-kit` sí tiene hoy su propio árbol de
pruebas (`agents/tests/`, 115 ficheros en el SHA `a3533caef1000bfdb74577fcf662ca2bd270895a`),
pero **no hay equivalencia 1:1** con las borradas: el inventario de este documento lo dice
fichero a fichero. Lo que falta en la LIB son las pruebas de navegador que el núcleo se
dejó al migrar (`scrollspy-restore`, `velo-modal`, `slots-pg-contract` y las de cada demo).

**Lo que queda pendiente (en la LIB, no aquí)**:

1. Portar a la LIB las pruebas de navegador borradas (`scrollspy-restore`, `velo-modal`,
   `slots-pg-contract`) como pruebas e2e de la LIB.
2. Cubrir con pruebas las demos que la LIB publica y cuyos contratos hoy no tienen prueba propia.
3. Al mover un dominio del núcleo a una LIB, el commit que lo mueve deja la lista de las
   pruebas que se van y su destino (esta tabla es esa lista).

## 3. La LIB de destino

- Repositorio: `https://github.com/Jeff-Aporta/iswc-ui-kit` (rama `main`).
- SHA pineado en el repo: `a3533caef1000bfdb74577fcf662ca2bd270895a`.
- Manifiesto con su árbol de pruebas: `agents/scripts/inventario-pruebas-borradas.lib.json` (115 ficheros).

Se refresca con el checkout local de la LIB:

```bash
node agents/scripts/inventario-pruebas-borradas.mjs --refrescar-lib --lib=<ruta del checkout de la LIB>
node agents/scripts/inventario-pruebas-borradas.mjs --escribir
```

## 4. Resumen por commit

| Commit | Fecha | Ficheros | Líneas | Migrados | NO_MIGRADOS | Asunto |
|---|---|---|---|---|---|---|
| `9d02103f` | 2026-09-01 | 1 | 39 | 0 | 1 | chore(repo): layout CDN, AGENTS único y limpieza del árbol |
| `7653a848` | 2026-09-02 | 1 | 124 | 0 | 1 | refactor(is-code): eliminar CodeMirror de src/scripts/docs — motor nativo con marks |
| `89cfa54c` | 2026-09-07 | 89 | 9425 | 52 | 37 | chore: limpiar working tree residual |
| `de98235d` | 2026-09-07 | 2 | 211 | 1 | 1 | fix: actualizar guardianes y specs desactualizados (0 errores en suite + tsc) |
| `5e8b531a` | 2026-09-18 | 7 | 863 | 0 | 7 | feat(lab): demos + tests para 14 categorías (556 archivos, 193 webcomponents) |
| `5f3d976e` | 2026-10-13 | 1 | 28 | 0 | 1 | chore(tests): remove obsolete test for standard queue functionality |
| `5790f026` | 2026-10-20 | 2 | 205 | 0 | 2 | iswc-base hermético: fixture ISS propio, labs sin rutas externas y test W-HERM-01 |
| `7b420f48` | 2026-11-05 | 2 | 62 | 0 | 2 | refactor(depuracion): imports en desuso, exports sin consumidor y archivos muertos fuera; guardián sin-codigo-muerto |
| `eb3c2859` | 2026-11-05 | 1 | 68 | 0 | 1 | chore(scripts): Edge en labs:render, smoke-runtime y todo lanzamiento; builds legacy borrados |
| `f54190a9` | 2026-11-27 | 54 | 7296 | 2 | 52 | Trabajo pendiente al dia (push general pedido por el autor) |
| `ab66af5e` | 2026-11-30 | 1 | 182 | 0 | 1 | iswc-foundation: protocolo 17 para separar componentes del nucleo en repos-plugin (graficos, datos, medios), paso a paso para agentes de razonamiento bajo |
| `4ae462a7` | 2026-12-01 | 2 | 215 | 0 | 2 | dsh-agentes(vps1): iswc-base-verde |
| `279f4383` | 2026-12-02 | 58 | 10048 | 0 | 58 | fix(ecosistema): los demos de los dominios que salen los carga su plugin |
| `31a4b2ee` | 2026-12-02 | 16 | 989 | 0 | 16 | test(kit): los guardianes saben que los graficos viven en su LIB |
| `cf0525d6` | 2026-12-02 | 16 | 3750 | 0 | 16 | feat(ecosistema): el dominio data sale del nucleo a la LIB iswc-datos (protocolo 17, fila 2) |
| `b7fbc9cd` | 2026-12-03 | 15 | 2399 | 0 | 15 | feat(ecosistema): el dominio de medios sale del nucleo a la LIB iswc-medios (protocolo 17, fila 3) |
| `3226cd01` | 2026-12-05 | 1 | 143 | 0 | 1 | fix(build): el shell doc y el chrome del kit vuelven al nucleo tras la migracion |
| `b61a072a` | 2026-12-05 | 342 | 50769 | 9 | 333 | refactor(migracion): los dominios de interfaz salen del nucleo a la LIB iswc-ui |
| `f146e2d1` | 2026-12-10 | 1 | 60 | 0 | 1 | chore: elimina labs/ (render-labs, plantilla labs, check-svg); íconos solo de src; guardianes sin labs |
| `5297f587` | 2026-12-12 | 3 | 256 | 0 | 3 | feat(format): los formateadores del nucleo son una sola pieza |
| `708a0e4e` | 2026-12-12 | 15 | 483 | 0 | 15 | refactor(schemas): las carpetas schemas/ se funden en un solo schemas.ts |
| `81d71eb3` | 2026-12-12 | 1 | 100 | 0 | 1 | consolidar(editor): el editor de documentos es una pieza (el nucleo suelta el suyo) |

## 5. El inventario fichero a fichero

| # | Fichero borrado | Commit | Fecha | Líneas | Estado | Equivalente |
|---|---|---|---|---|---|---|
| 1 | `tests/format-bytes-autofit.test.mjs` | `9d02103f` | 2026-09-01 | 39 | NO_MIGRADO | — |
| 2 | `tests/codemirror-theme.test.ts` | `7653a848` | 2026-09-02 | 124 | NO_MIGRADO | — |
| 3 | `tests/_jsdom-shim.ts` | `89cfa54c` | 2026-09-07 | 19 | NO_MIGRADO | — |
| 4 | `tests/antd-coverage.test.ts` | `89cfa54c` | 2026-09-07 | 196 | MIGRADO | `agents/tests/componentes/antd-coverage.test.ts` (kit) |
| 5 | `tests/assets-copia-unica.test.ts` | `89cfa54c` | 2026-09-07 | 85 | MIGRADO | `agents/tests/gobernanza/assets-copia-unica.test.ts` (kit) |
| 6 | `tests/attr-enums.test.ts` | `89cfa54c` | 2026-09-07 | 186 | MIGRADO | `agents/tests/componentes/attr-enums.test.ts` (kit) |
| 7 | `tests/attr-observed.test.ts` | `89cfa54c` | 2026-09-07 | 124 | MIGRADO | `agents/tests/componentes/attr-observed.test.ts` (kit) |
| 8 | `tests/brand-casing.test.ts` | `89cfa54c` | 2026-09-07 | 90 | MIGRADO | `agents/tests/gobernanza/brand-casing.test.ts` (kit) |
| 9 | `tests/browser-native-apis.test.ts` | `89cfa54c` | 2026-09-07 | 44 | MIGRADO | `agents/tests/componentes/browser-native-apis.test.ts` (kit) |
| 10 | `tests/button-color-appearance.test.ts` | `89cfa54c` | 2026-09-07 | 107 | NO_MIGRADO | — |
| 11 | `tests/button-events.test.ts` | `89cfa54c` | 2026-09-07 | 56 | NO_MIGRADO | — |
| 12 | `tests/cdn-folders.test.ts` | `89cfa54c` | 2026-09-07 | 164 | MIGRADO | `agents/tests/gobernanza/cdn-folders.test.ts` (kit) |
| 13 | `tests/cdn-icons.test.ts` | `89cfa54c` | 2026-09-07 | 139 | MIGRADO | `agents/tests/gobernanza/cdn-icons.test.ts` (kit) |
| 14 | `tests/cdn-loader.test.ts` | `89cfa54c` | 2026-09-07 | 92 | MIGRADO | `agents/tests/gobernanza/cdn-loader.test.ts` (kit) |
| 15 | `tests/cdn-mirrors.test.ts` | `89cfa54c` | 2026-09-07 | 52 | MIGRADO | `agents/tests/gobernanza/cdn-mirrors.test.ts` (kit) |
| 16 | `tests/cdn-snippet-match.test.ts` | `89cfa54c` | 2026-09-07 | 88 | MIGRADO | `agents/tests/gobernanza/cdn-snippet-match.test.ts` (kit) |
| 17 | `tests/code-diff-lang.test.ts` | `89cfa54c` | 2026-09-07 | 126 | NO_MIGRADO | — |
| 18 | `tests/code-highlight.test.ts` | `89cfa54c` | 2026-09-07 | 108 | MIGRADO | `agents/tests/componentes/code-highlight.test.ts` (kit) |
| 19 | `tests/code-infer-lang.test.ts` | `89cfa54c` | 2026-09-07 | 47 | MIGRADO | `agents/tests/componentes/code-infer-lang.test.ts` (kit) |
| 20 | `tests/code-theme-native.test.ts` | `89cfa54c` | 2026-09-07 | 90 | NO_MIGRADO | — |
| 21 | `tests/component-audit.test.ts` | `89cfa54c` | 2026-09-07 | 49 | MIGRADO | `agents/tests/gobernanza/component-audit.test.ts` (kit) |
| 22 | `tests/component-diagram-ifaces.test.ts` | `89cfa54c` | 2026-09-07 | 355 | NO_MIGRADO | — |
| 23 | `tests/component-sources.test.ts` | `89cfa54c` | 2026-09-07 | 34 | MIGRADO | `agents/tests/gobernanza/component-sources.test.ts` (kit) |
| 24 | `tests/context-menu-scroll.test.ts` | `89cfa54c` | 2026-09-07 | 78 | NO_MIGRADO | — |
| 25 | `tests/css-imports.test.ts` | `89cfa54c` | 2026-09-07 | 74 | MIGRADO | `agents/tests/componentes/css-imports.test.ts` (kit) |
| 26 | `tests/data-grid-toolbar.test.ts` | `89cfa54c` | 2026-09-07 | 41 | NO_MIGRADO | — |
| 27 | `tests/default-brand.test.ts` | `89cfa54c` | 2026-09-07 | 78 | MIGRADO | `agents/tests/gobernanza/default-brand.test.ts` (kit) |
| 28 | `tests/demo-equiv.test.ts` | `89cfa54c` | 2026-09-07 | 73 | MIGRADO | `agents/tests/componentes/demo-equiv.test.ts` (kit) |
| 29 | `tests/deps-snippet.test.ts` | `89cfa54c` | 2026-09-07 | 119 | NO_MIGRADO | — |
| 30 | `tests/diagram-edge-actors.test.ts` | `89cfa54c` | 2026-09-07 | 103 | NO_MIGRADO | — |
| 31 | `tests/diagram-text-wrap.test.ts` | `89cfa54c` | 2026-09-07 | 166 | NO_MIGRADO | — |
| 32 | `tests/diagram-wrap-integration.test.ts` | `89cfa54c` | 2026-09-07 | 183 | NO_MIGRADO | — |
| 33 | `tests/dialog-backdrop-variant.test.ts` | `89cfa54c` | 2026-09-07 | 28 | NO_MIGRADO | — |
| 34 | `tests/dist-cdn-layout.test.ts` | `89cfa54c` | 2026-09-07 | 54 | MIGRADO | `agents/tests/gobernanza/dist-cdn-layout.test.ts` (kit) |
| 35 | `tests/em-scale-font-inherit.test.ts` | `89cfa54c` | 2026-09-07 | 136 | NO_MIGRADO | — |
| 36 | `tests/er-clusters.test.ts` | `89cfa54c` | 2026-09-07 | 131 | NO_MIGRADO | — |
| 37 | `tests/format-bytes-autofit.test.ts` | `89cfa54c` | 2026-09-07 | 23 | NO_MIGRADO | — |
| 38 | `tests/gallery-boot.test.ts` | `89cfa54c` | 2026-09-07 | 114 | NO_MIGRADO | — |
| 39 | `tests/gallery-sources-meta.test.ts` | `89cfa54c` | 2026-09-07 | 147 | NO_MIGRADO | — |
| 40 | `tests/gradient-text.test.ts` | `89cfa54c` | 2026-09-07 | 129 | MIGRADO | `agents/tests/componentes/gradient-text.test.ts` (kit) |
| 41 | `tests/helpers-homogeneity.test.ts` | `89cfa54c` | 2026-09-07 | 72 | MIGRADO | `agents/tests/gobernanza/helpers-homogeneity.test.ts` (kit) |
| 42 | `tests/home-invariants.test.ts` | `89cfa54c` | 2026-09-07 | 343 | MIGRADO | `agents/tests/gobernanza/home-invariants.test.ts` (kit) |
| 43 | `tests/icon-currentcolor.test.ts` | `89cfa54c` | 2026-09-07 | 88 | MIGRADO | `agents/tests/componentes/icon-currentcolor.test.ts` (kit) |
| 44 | `tests/icon-explorer.test.ts` | `89cfa54c` | 2026-09-07 | 206 | MIGRADO | `agents/tests/componentes/icon-explorer.test.ts` (kit) |
| 45 | `tests/icon-prefetch.test.ts` | `89cfa54c` | 2026-09-07 | 48 | MIGRADO | `agents/tests/componentes/icon-prefetch.test.ts` (kit) |
| 46 | `tests/icon-references.test.ts` | `89cfa54c` | 2026-09-07 | 129 | MIGRADO | `agents/tests/componentes/icon-references.test.ts` (kit) |
| 47 | `tests/icon-render.test.ts` | `89cfa54c` | 2026-09-07 | 142 | MIGRADO | `agents/tests/componentes/icon-render.test.ts` (kit) |
| 48 | `tests/icon-viewbox.test.ts` | `89cfa54c` | 2026-09-07 | 93 | MIGRADO | `agents/tests/componentes/icon-viewbox.test.ts` (kit) |
| 49 | `tests/is-button-playground.test.ts` | `89cfa54c` | 2026-09-07 | 41 | NO_MIGRADO | — |
| 50 | `tests/isp-color.test.ts` | `89cfa54c` | 2026-09-07 | 31 | NO_MIGRADO | — |
| 51 | `tests/layout-geometry-scroll.test.ts` | `89cfa54c` | 2026-09-07 | 51 | NO_MIGRADO | — |
| 52 | `tests/llm-contract.test.ts` | `89cfa54c` | 2026-09-07 | 142 | MIGRADO | `agents/tests/gobernanza/llm-contract.test.ts` (kit) |
| 53 | `tests/llm-links.test.ts` | `89cfa54c` | 2026-09-07 | 104 | MIGRADO | `agents/tests/gobernanza/llm-links.test.ts` (kit) |
| 54 | `tests/load-plan.test.ts` | `89cfa54c` | 2026-09-07 | 60 | MIGRADO | `agents/tests/componentes/load-plan.test.ts` (kit) |
| 55 | `tests/main-scroll.test.ts` | `89cfa54c` | 2026-09-07 | 178 | NO_MIGRADO | — |
| 56 | `tests/manifest-paths.test.ts` | `89cfa54c` | 2026-09-07 | 137 | MIGRADO | `agents/tests/gobernanza/manifest-paths.test.ts` (kit) |
| 57 | `tests/nav-home-item.test.ts` | `89cfa54c` | 2026-09-07 | 141 | MIGRADO | `agents/tests/gobernanza/nav-home-item.test.ts` (kit) |
| 58 | `tests/no-iconify.test.ts` | `89cfa54c` | 2026-09-07 | 122 | MIGRADO | `agents/tests/componentes/no-iconify.test.ts` (kit) |
| 59 | `tests/palette-and-snippet-contract.test.ts` | `89cfa54c` | 2026-09-07 | 161 | MIGRADO | `agents/tests/componentes/palette-and-snippet-contract.test.ts` (kit) |
| 60 | `tests/palette-dropdown.test.ts` | `89cfa54c` | 2026-09-07 | 119 | NO_MIGRADO | — |
| 61 | `tests/prefs-contract.test.ts` | `89cfa54c` | 2026-09-07 | 164 | MIGRADO | `agents/tests/componentes/prefs-contract.test.ts` (kit) |
| 62 | `tests/preview-blocks.test.ts` | `89cfa54c` | 2026-09-07 | 124 | MIGRADO | `agents/tests/gobernanza/preview-blocks.test.ts` (kit) |
| 63 | `tests/preview-controller.test.ts` | `89cfa54c` | 2026-09-07 | 102 | NO_MIGRADO | — |
| 64 | `tests/preview-json-contract.test.ts` | `89cfa54c` | 2026-09-07 | 89 | MIGRADO | `agents/tests/gobernanza/preview-json-contract.test.ts` (kit) |
| 65 | `tests/preview-paths.test.ts` | `89cfa54c` | 2026-09-07 | 54 | MIGRADO | `agents/tests/gobernanza/preview-paths.test.ts` (kit) |
| 66 | `tests/preview-ready-hooks.test.ts` | `89cfa54c` | 2026-09-07 | 81 | NO_MIGRADO | — |
| 67 | `tests/responsive-shell.test.ts` | `89cfa54c` | 2026-09-07 | 146 | NO_MIGRADO | — |
| 68 | `tests/robots-sitemap.test.ts` | `89cfa54c` | 2026-09-07 | 36 | MIGRADO | `agents/tests/gobernanza/robots-sitemap.test.ts` (kit) |
| 69 | `tests/run-all.ts` | `89cfa54c` | 2026-09-07 | 69 | NO_MIGRADO | — |
| 70 | `tests/sequence-legend-grid.test.ts` | `89cfa54c` | 2026-09-07 | 76 | NO_MIGRADO | — |
| 71 | `tests/sequence-self-loop.test.ts` | `89cfa54c` | 2026-09-07 | 87 | NO_MIGRADO | — |
| 72 | `tests/shadow-css-scope.test.ts` | `89cfa54c` | 2026-09-07 | 131 | MIGRADO | `agents/tests/componentes/shadow-css-scope.test.ts` (kit) |
| 73 | `tests/sibling-css-href.test.ts` | `89cfa54c` | 2026-09-07 | 81 | MIGRADO | `agents/tests/componentes/sibling-css-href.test.ts` (kit) |
| 74 | `tests/sidebar-brand.test.ts` | `89cfa54c` | 2026-09-07 | 67 | MIGRADO | `agents/tests/gobernanza/sidebar-brand.test.ts` (kit) |
| 75 | `tests/skills-cdn.test.ts` | `89cfa54c` | 2026-09-07 | 46 | MIGRADO | `agents/tests/gobernanza/skills-cdn.test.ts` (kit) |
| 76 | `tests/smoke-runtime.html` | `89cfa54c` | 2026-09-07 | 68 | NO_MIGRADO | — |
| 77 | `tests/smoke-runtime.test.ts` | `89cfa54c` | 2026-09-07 | 98 | MIGRADO | `agents/tests/gobernanza/smoke-runtime.test.ts` (kit) |
| 78 | `tests/soft-format.test.ts` | `89cfa54c` | 2026-09-07 | 96 | MIGRADO | `agents/tests/componentes/soft-format.test.ts` (kit) |
| 79 | `tests/specs-sdd.test.ts` | `89cfa54c` | 2026-09-07 | 105 | MIGRADO | `agents/tests/gobernanza/specs-sdd.test.ts` (kit) |
| 80 | `tests/src-layout.test.ts` | `89cfa54c` | 2026-09-07 | 92 | MIGRADO | `agents/tests/gobernanza/src-layout.test.ts` (kit) |
| 81 | `tests/tag-info.test.ts` | `89cfa54c` | 2026-09-07 | 140 | NO_MIGRADO | — |
| 82 | `tests/theme-contract.test.ts` | `89cfa54c` | 2026-09-07 | 114 | MIGRADO | `agents/tests/gobernanza/theme-contract.test.ts` (kit) |
| 83 | `tests/theme-toggle-icon.test.ts` | `89cfa54c` | 2026-09-07 | 161 | NO_MIGRADO | — |
| 84 | `tests/toast-promise.test.ts` | `89cfa54c` | 2026-09-07 | 105 | NO_MIGRADO | — |
| 85 | `tests/token-vocabulary.test.ts` | `89cfa54c` | 2026-09-07 | 88 | MIGRADO | `agents/tests/componentes/token-vocabulary.test.ts` (kit) |
| 86 | `tests/url-nav.test.ts` | `89cfa54c` | 2026-09-07 | 92 | NO_MIGRADO | — |
| 87 | `tests/ux-gallery-invariants.test.ts` | `89cfa54c` | 2026-09-07 | 108 | MIGRADO | `agents/tests/gobernanza/ux-gallery-invariants.test.ts` (kit) |
| 88 | `tests/viewer-opt-in.test.ts` | `89cfa54c` | 2026-09-07 | 94 | MIGRADO | `agents/tests/componentes/viewer-opt-in.test.ts` (kit) |
| 89 | `tests/visual-check-icon-button.html` | `89cfa54c` | 2026-09-07 | 150 | NO_MIGRADO | — |
| 90 | `tests/visual-copy-button.html` | `89cfa54c` | 2026-09-07 | 116 | NO_MIGRADO | — |
| 91 | `tests/visual-fab.html` | `89cfa54c` | 2026-09-07 | 109 | NO_MIGRADO | — |
| 92 | `src/utils/health/domain/button-events.test.mjs` | `de98235d` | 2026-09-07 | 54 | NO_MIGRADO | — |
| 93 | `src/utils/health/domain/prefs-contract.test.mjs` | `de98235d` | 2026-09-07 | 157 | MIGRADO | `agents/tests/componentes/prefs-contract.test.ts` (kit) |
| 94 | `demos/diagramas/ER/_testing/.artifacts/er-editor-smoke-2026-09-17T14-42-45-263Z.png` | `5e8b531a` | 2026-09-18 | 131 | NO_MIGRADO | — |
| 95 | `demos/diagramas/ER/_testing/.artifacts/er-editor-smoke-2026-09-17T14-44-30-446Z.png` | `5e8b531a` | 2026-09-18 | 152 | NO_MIGRADO | — |
| 96 | `demos/diagramas/ER/_testing/.artifacts/er-editor-smoke-2026-09-17T15-42-29-453Z.png` | `5e8b531a` | 2026-09-18 | 146 | NO_MIGRADO | — |
| 97 | `demos/diagramas/ER/_testing/.artifacts/er-static-smoke-2026-09-17T14-42-53-478Z.png` | `5e8b531a` | 2026-09-18 | 98 | NO_MIGRADO | — |
| 98 | `demos/diagramas/ER/_testing/.artifacts/er-static-smoke-2026-09-17T14-44-38-379Z.png` | `5e8b531a` | 2026-09-18 | 108 | NO_MIGRADO | — |
| 99 | `demos/diagramas/ER/_testing/.artifacts/er-static-smoke-2026-09-17T15-42-38-032Z.png` | `5e8b531a` | 2026-09-18 | 120 | NO_MIGRADO | — |
| 100 | `demos/diagramas/ER/_testing/.artifacts/fail-route-mix-straight-orthogonal-h-orthogonal-v-producen-paths-distintos-2026-09-17T14-42-55-083Z.png` | `5e8b531a` | 2026-09-18 | 108 | NO_MIGRADO | — |
| 101 | `src/utils/health/meta/test-queue.test.ts` | `5f3d976e` | 2026-10-13 | 28 | NO_MIGRADO | — |
| 102 | `tests/_shared/iss-fixture.ts` | `5790f026` | 2026-10-20 | 46 | NO_MIGRADO | — |
| 103 | `tests/diagramas/sequence-parity.test.ts` | `5790f026` | 2026-10-20 | 159 | NO_MIGRADO | — |
| 104 | `tests/_shared/jsdom-shim.ts` | `7b420f48` | 2026-11-05 | 19 | NO_MIGRADO | — |
| 105 | `tests/.audit/motor/types.ts` | `7b420f48` | 2026-11-05 | 43 | NO_MIGRADO | — |
| 106 | `tests/_shared/html/smoke-runtime.html` | `eb3c2859` | 2026-11-05 | 68 | NO_MIGRADO | — |
| 107 | `demos/diagramas/component-pack/_testing/component-pack.stagehand.test.mjs` | `f54190a9` | 2026-11-27 | 84 | NO_MIGRADO | — |
| 108 | `demos/diagramas/component-pack/_testing/component-pack.test.mjs` | `f54190a9` | 2026-11-27 | 182 | NO_MIGRADO | — |
| 109 | `tests/diagramas/class-miembros.test.ts` | `f54190a9` | 2026-11-27 | 75 | NO_MIGRADO | — |
| 110 | `tests/diagramas/class-state.test.ts` | `f54190a9` | 2026-11-27 | 128 | NO_MIGRADO | — |
| 111 | `tests/diagramas/component-diagram-ifaces.test.ts` | `f54190a9` | 2026-11-27 | 395 | NO_MIGRADO | — |
| 112 | `tests/diagramas/component-ensamble-apilado.test.ts` | `f54190a9` | 2026-11-27 | 42 | NO_MIGRADO | — |
| 113 | `tests/diagramas/diagram-astar.test.ts` | `f54190a9` | 2026-11-27 | 123 | NO_MIGRADO | — |
| 114 | `tests/diagramas/diagram-edge-actors.test.ts` | `f54190a9` | 2026-11-27 | 108 | NO_MIGRADO | — |
| 115 | `tests/diagramas/diagram-embed-escala.test.ts` | `f54190a9` | 2026-11-27 | 33 | NO_MIGRADO | — |
| 116 | `tests/diagramas/diagram-png-sin-pulsos.test.ts` | `f54190a9` | 2026-11-27 | 89 | NO_MIGRADO | — |
| 117 | `tests/diagramas/diagram-studio.test.ts` | `f54190a9` | 2026-11-27 | 37 | NO_MIGRADO | — |
| 118 | `tests/diagramas/diagram-styles-layout.test.ts` | `f54190a9` | 2026-11-27 | 375 | NO_MIGRADO | — |
| 119 | `tests/diagramas/diagram-text-wrap.test.ts` | `f54190a9` | 2026-11-27 | 197 | NO_MIGRADO | — |
| 120 | `tests/diagramas/diagram-wrap-integration.test.ts` | `f54190a9` | 2026-11-27 | 175 | NO_MIGRADO | — |
| 121 | `tests/diagramas/er-block.test.ts` | `f54190a9` | 2026-11-27 | 170 | NO_MIGRADO | — |
| 122 | `tests/diagramas/er-clusters.test.ts` | `f54190a9` | 2026-11-27 | 143 | NO_MIGRADO | — |
| 123 | `tests/diagramas/er-features.test.ts` | `f54190a9` | 2026-11-27 | 346 | NO_MIGRADO | — |
| 124 | `tests/diagramas/flow-anim-sentido.test.ts` | `f54190a9` | 2026-11-27 | 60 | NO_MIGRADO | — |
| 125 | `tests/diagramas/flowchart-colores.test.ts` | `f54190a9` | 2026-11-27 | 52 | NO_MIGRADO | — |
| 126 | `tests/diagramas/flowchart-conectores.test.ts` | `f54190a9` | 2026-11-27 | 176 | NO_MIGRADO | — |
| 127 | `tests/diagramas/flowchart-costos-grupo.test.ts` | `f54190a9` | 2026-11-27 | 144 | NO_MIGRADO | — |
| 128 | `tests/diagramas/flowchart-indices.test.ts` | `f54190a9` | 2026-11-27 | 141 | NO_MIGRADO | — |
| 129 | `tests/diagramas/flowchart-iswc.test.ts` | `f54190a9` | 2026-11-27 | 219 | NO_MIGRADO | — |
| 130 | `tests/diagramas/flowchart-lanes.test.ts` | `f54190a9` | 2026-11-27 | 722 | NO_MIGRADO | — |
| 131 | `tests/diagramas/flowchart-puertos-sockets.test.ts` | `f54190a9` | 2026-11-27 | 94 | NO_MIGRADO | — |
| 132 | `tests/diagramas/flowchart-sockets-consumo.test.ts` | `f54190a9` | 2026-11-27 | 57 | NO_MIGRADO | — |
| 133 | `tests/diagramas/flowchart-spec.test.ts` | `f54190a9` | 2026-11-27 | 100 | NO_MIGRADO | — |
| 134 | `tests/diagramas/flowchart-vars.test.ts` | `f54190a9` | 2026-11-27 | 54 | NO_MIGRADO | — |
| 135 | `tests/diagramas/lane-layout.test.ts` | `f54190a9` | 2026-11-27 | 154 | NO_MIGRADO | — |
| 136 | `tests/diagramas/mindmap.test.ts` | `f54190a9` | 2026-11-27 | 92 | MIGRADO | `demos/diagramas/mindmap/_testing/mindmap.test.mjs` (kit) |
| 137 | `tests/diagramas/node-link-layout.test.ts` | `f54190a9` | 2026-11-27 | 182 | NO_MIGRADO | — |
| 138 | `tests/diagramas/render-legibilidad.test.ts` | `f54190a9` | 2026-11-27 | 192 | NO_MIGRADO | — |
| 139 | `tests/diagramas/render-lote.test.ts` | `f54190a9` | 2026-11-27 | 184 | NO_MIGRADO | — |
| 140 | `tests/diagramas/render-png-tope.test.ts` | `f54190a9` | 2026-11-27 | 109 | NO_MIGRADO | — |
| 141 | `tests/diagramas/rieles-curvos.test.ts` | `f54190a9` | 2026-11-27 | 44 | NO_MIGRADO | — |
| 142 | `tests/diagramas/router-costos-aditivos.test.ts` | `f54190a9` | 2026-11-27 | 90 | NO_MIGRADO | — |
| 143 | `tests/diagramas/sankey-quadrant-venn.test.ts` | `f54190a9` | 2026-11-27 | 139 | NO_MIGRADO | — |
| 144 | `tests/diagramas/sequence-legend-grid.test.ts` | `f54190a9` | 2026-11-27 | 84 | NO_MIGRADO | — |
| 145 | `tests/diagramas/sequence-pestanas.test.ts` | `f54190a9` | 2026-11-27 | 70 | NO_MIGRADO | — |
| 146 | `tests/diagramas/sequence-self-loop.test.ts` | `f54190a9` | 2026-11-27 | 95 | NO_MIGRADO | — |
| 147 | `tests/diagramas/sequence-vocab.test.ts` | `f54190a9` | 2026-11-27 | 210 | NO_MIGRADO | — |
| 148 | `tests/diagramas/solapes-y-abrazo.test.ts` | `f54190a9` | 2026-11-27 | 67 | NO_MIGRADO | — |
| 149 | `tests/diagramas/theme-iswc.test.ts` | `f54190a9` | 2026-11-27 | 70 | NO_MIGRADO | — |
| 150 | `tests/diagramas/timeline.test.ts` | `f54190a9` | 2026-11-27 | 91 | MIGRADO | `demos/diagramas/timeline/_testing/timeline.test.mjs` (kit) |
| 151 | `tests/diagramas/tree-layout.test.ts` | `f54190a9` | 2026-11-27 | 157 | NO_MIGRADO | — |
| 152 | `tests/diagramas/usecase-swimlane-journey.test.ts` | `f54190a9` | 2026-11-27 | 153 | NO_MIGRADO | — |
| 153 | `tests/diagramas/vector-flow.test.ts` | `f54190a9` | 2026-11-27 | 74 | NO_MIGRADO | — |
| 154 | `tests/diagramas/vector-grupos-crud.test.ts` | `f54190a9` | 2026-11-27 | 83 | NO_MIGRADO | — |
| 155 | `tests/exhaustivo/diagrams-class-diagram.test.ts` | `f54190a9` | 2026-11-27 | 65 | NO_MIGRADO | — |
| 156 | `tests/exhaustivo/diagrams-er-diagram.test.ts` | `f54190a9` | 2026-11-27 | 65 | NO_MIGRADO | — |
| 157 | `tests/exhaustivo/diagrams-flowchart.test.ts` | `f54190a9` | 2026-11-27 | 93 | NO_MIGRADO | — |
| 158 | `tests/exhaustivo/diagrams-sequence-diagram.test.ts` | `f54190a9` | 2026-11-27 | 70 | NO_MIGRADO | — |
| 159 | `tests/exhaustivo/diagrams-state-diagram.test.ts` | `f54190a9` | 2026-11-27 | 65 | NO_MIGRADO | — |
| 160 | `tests/gobernanza/contrato-anatomia.test.ts` | `f54190a9` | 2026-11-27 | 77 | NO_MIGRADO | — |
| 161 | `tests/navegador/diagram-astar-rules.test.ts` | `ab66af5e` | 2026-11-30 | 182 | NO_MIGRADO | — |
| 162 | `tests/_shared/png.ts` | `4ae462a7` | 2026-12-01 | 79 | NO_MIGRADO | — |
| 163 | `tests/_shared/rutas-reales.ts` | `4ae462a7` | 2026-12-01 | 136 | NO_MIGRADO | — |
| 164 | `demos/charts/_testing/run.mjs` | `279f4383` | 2026-12-02 | 121 | NO_MIGRADO | — |
| 165 | `demos/charts/bar-chart/_testing/bar-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 91 | NO_MIGRADO | — |
| 166 | `demos/charts/bar-chart/_testing/bar-chart.test.mjs` | `279f4383` | 2026-12-02 | 254 | NO_MIGRADO | — |
| 167 | `demos/charts/bubble-chart/_testing/bubble-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 63 | NO_MIGRADO | — |
| 168 | `demos/charts/bubble-chart/_testing/bubble-chart.test.mjs` | `279f4383` | 2026-12-02 | 189 | NO_MIGRADO | — |
| 169 | `demos/charts/chart/_testing/chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 108 | NO_MIGRADO | — |
| 170 | `demos/charts/chart/_testing/chart.test.mjs` | `279f4383` | 2026-12-02 | 216 | NO_MIGRADO | — |
| 171 | `demos/charts/doughnut-chart/_testing/doughnut-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 97 | NO_MIGRADO | — |
| 172 | `demos/charts/doughnut-chart/_testing/doughnut-chart.test.mjs` | `279f4383` | 2026-12-02 | 218 | NO_MIGRADO | — |
| 173 | `demos/charts/funnel-chart/_testing/funnel-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 116 | NO_MIGRADO | — |
| 174 | `demos/charts/funnel-chart/_testing/funnel-chart.test.mjs` | `279f4383` | 2026-12-02 | 208 | NO_MIGRADO | — |
| 175 | `demos/charts/line-chart/_testing/line-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 92 | NO_MIGRADO | — |
| 176 | `demos/charts/line-chart/_testing/line-chart.test.mjs` | `279f4383` | 2026-12-02 | 287 | NO_MIGRADO | — |
| 177 | `demos/charts/marks-cartesian/_testing/marks-cartesian.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 55 | NO_MIGRADO | — |
| 178 | `demos/charts/marks-cartesian/_testing/marks-cartesian.test.mjs` | `279f4383` | 2026-12-02 | 83 | NO_MIGRADO | — |
| 179 | `demos/charts/marks-funnel/_testing/marks-funnel.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 44 | NO_MIGRADO | — |
| 180 | `demos/charts/marks-funnel/_testing/marks-funnel.test.mjs` | `279f4383` | 2026-12-02 | 73 | NO_MIGRADO | — |
| 181 | `demos/charts/marks-radial/_testing/marks-radial.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 102 | NO_MIGRADO | — |
| 182 | `demos/charts/marks-radial/_testing/marks-radial.test.mjs` | `279f4383` | 2026-12-02 | 176 | NO_MIGRADO | — |
| 183 | `demos/charts/marks-waterfall/_testing/marks-waterfall.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 115 | NO_MIGRADO | — |
| 184 | `demos/charts/marks-waterfall/_testing/marks-waterfall.test.mjs` | `279f4383` | 2026-12-02 | 202 | NO_MIGRADO | — |
| 185 | `demos/charts/pie-chart/_testing/pie-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 92 | NO_MIGRADO | — |
| 186 | `demos/charts/pie-chart/_testing/pie-chart.test.mjs` | `279f4383` | 2026-12-02 | 253 | NO_MIGRADO | — |
| 187 | `demos/charts/polar-area-chart/_testing/polar-area-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 58 | NO_MIGRADO | — |
| 188 | `demos/charts/polar-area-chart/_testing/polar-area-chart.test.mjs` | `279f4383` | 2026-12-02 | 178 | NO_MIGRADO | — |
| 189 | `demos/charts/radar-chart/_testing/radar-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 107 | NO_MIGRADO | — |
| 190 | `demos/charts/radar-chart/_testing/radar-chart.test.mjs` | `279f4383` | 2026-12-02 | 245 | NO_MIGRADO | — |
| 191 | `demos/charts/scatter-chart/_testing/scatter-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 56 | NO_MIGRADO | — |
| 192 | `demos/charts/scatter-chart/_testing/scatter-chart.test.mjs` | `279f4383` | 2026-12-02 | 191 | NO_MIGRADO | — |
| 193 | `demos/charts/sparkline/_testing/sparkline.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 119 | NO_MIGRADO | — |
| 194 | `demos/charts/sparkline/_testing/sparkline.test.mjs` | `279f4383` | 2026-12-02 | 243 | NO_MIGRADO | — |
| 195 | `demos/charts/treemap-spec/_testing/treemap-spec.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 113 | NO_MIGRADO | — |
| 196 | `demos/charts/treemap-spec/_testing/treemap-spec.test.mjs` | `279f4383` | 2026-12-02 | 219 | NO_MIGRADO | — |
| 197 | `demos/charts/treemap/_testing/treemap.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 60 | NO_MIGRADO | — |
| 198 | `demos/charts/treemap/_testing/treemap.test.mjs` | `279f4383` | 2026-12-02 | 88 | NO_MIGRADO | — |
| 199 | `demos/charts/waterfall-chart/_testing/waterfall-chart.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 120 | NO_MIGRADO | — |
| 200 | `demos/charts/waterfall-chart/_testing/waterfall-chart.test.mjs` | `279f4383` | 2026-12-02 | 221 | NO_MIGRADO | — |
| 201 | `demos/data-viz/Heatmap/_testing/heatmap.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 192 | NO_MIGRADO | — |
| 202 | `demos/data-viz/Heatmap/_testing/heatmap.test.mjs` | `279f4383` | 2026-12-02 | 338 | NO_MIGRADO | — |
| 203 | `demos/data-viz/Heatmap/_testing/lib/harness.mjs` | `279f4383` | 2026-12-02 | 90 | NO_MIGRADO | — |
| 204 | `demos/data-viz/Maps/_testing/lib/harness.mjs` | `279f4383` | 2026-12-02 | 90 | NO_MIGRADO | — |
| 205 | `demos/data-viz/Maps/_testing/maps.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 195 | NO_MIGRADO | — |
| 206 | `demos/data-viz/Maps/_testing/maps.test.mjs` | `279f4383` | 2026-12-02 | 379 | NO_MIGRADO | — |
| 207 | `demos/data/_testing/lib/harness.mjs` | `279f4383` | 2026-12-02 | 90 | NO_MIGRADO | — |
| 208 | `demos/data/ag-grid/_testing/ag-grid.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 164 | NO_MIGRADO | — |
| 209 | `demos/data/ag-grid/_testing/ag-grid.test.mjs` | `279f4383` | 2026-12-02 | 327 | NO_MIGRADO | — |
| 210 | `demos/data/data-grid/_testing/data-grid.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 180 | NO_MIGRADO | — |
| 211 | `demos/data/data-grid/_testing/data-grid.test.mjs` | `279f4383` | 2026-12-02 | 319 | NO_MIGRADO | — |
| 212 | `demos/data/kanban/_testing/kanban.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 183 | NO_MIGRADO | — |
| 213 | `demos/data/kanban/_testing/kanban.test.mjs` | `279f4383` | 2026-12-02 | 335 | NO_MIGRADO | — |
| 214 | `demos/data/pivot-table/_testing/pivot-table.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 179 | NO_MIGRADO | — |
| 215 | `demos/data/pivot-table/_testing/pivot-table.test.mjs` | `279f4383` | 2026-12-02 | 323 | NO_MIGRADO | — |
| 216 | `demos/data/spreadsheet/_testing/spreadsheet.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 183 | NO_MIGRADO | — |
| 217 | `demos/data/spreadsheet/_testing/spreadsheet.test.mjs` | `279f4383` | 2026-12-02 | 310 | NO_MIGRADO | — |
| 218 | `demos/data/stat/_testing/stat.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 178 | NO_MIGRADO | — |
| 219 | `demos/data/stat/_testing/stat.test.mjs` | `279f4383` | 2026-12-02 | 251 | NO_MIGRADO | — |
| 220 | `demos/data/transfer/_testing/transfer.stagehand.test.mjs` | `279f4383` | 2026-12-02 | 172 | NO_MIGRADO | — |
| 221 | `demos/data/transfer/_testing/transfer.test.mjs` | `279f4383` | 2026-12-02 | 297 | NO_MIGRADO | — |
| 222 | `tests/componentes/chart-palette.test.ts` | `31a4b2ee` | 2026-12-02 | 19 | NO_MIGRADO | — |
| 223 | `tests/componentes/marks-extra.test.ts` | `31a4b2ee` | 2026-12-02 | 33 | NO_MIGRADO | — |
| 224 | `tests/exhaustivo/charts-bar-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 64 | NO_MIGRADO | — |
| 225 | `tests/exhaustivo/charts-bubble-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 66 | NO_MIGRADO | — |
| 226 | `tests/exhaustivo/charts-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 96 | NO_MIGRADO | — |
| 227 | `tests/exhaustivo/charts-doughnut-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 66 | NO_MIGRADO | — |
| 228 | `tests/exhaustivo/charts-funnel-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 66 | NO_MIGRADO | — |
| 229 | `tests/exhaustivo/charts-heatmap.test.ts` | `31a4b2ee` | 2026-12-02 | 22 | NO_MIGRADO | — |
| 230 | `tests/exhaustivo/charts-line-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 65 | NO_MIGRADO | — |
| 231 | `tests/exhaustivo/charts-pie-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 67 | NO_MIGRADO | — |
| 232 | `tests/exhaustivo/charts-polar-area-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 66 | NO_MIGRADO | — |
| 233 | `tests/exhaustivo/charts-radar-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 67 | NO_MIGRADO | — |
| 234 | `tests/exhaustivo/charts-scatter-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 65 | NO_MIGRADO | — |
| 235 | `tests/exhaustivo/charts-sparkline.test.ts` | `31a4b2ee` | 2026-12-02 | 58 | NO_MIGRADO | — |
| 236 | `tests/exhaustivo/charts-treemap.test.ts` | `31a4b2ee` | 2026-12-02 | 103 | NO_MIGRADO | — |
| 237 | `tests/exhaustivo/charts-waterfall-chart.test.ts` | `31a4b2ee` | 2026-12-02 | 66 | NO_MIGRADO | — |
| 238 | `tests/componentes/ag-grid-celdas.test.ts` | `cf0525d6` | 2026-12-02 | 598 | NO_MIGRADO | — |
| 239 | `tests/componentes/ag-grid-edicion.test.ts` | `cf0525d6` | 2026-12-02 | 302 | NO_MIGRADO | — |
| 240 | `tests/componentes/ag-grid-exportadores.test.ts` | `cf0525d6` | 2026-12-02 | 40 | NO_MIGRADO | — |
| 241 | `tests/componentes/ag-grid-filas.test.ts` | `cf0525d6` | 2026-12-02 | 907 | NO_MIGRADO | — |
| 242 | `tests/componentes/ag-grid-filtros.test.ts` | `cf0525d6` | 2026-12-02 | 341 | NO_MIGRADO | — |
| 243 | `tests/componentes/data-grid-smoke.test.ts` | `cf0525d6` | 2026-12-02 | 307 | NO_MIGRADO | — |
| 244 | `tests/componentes/data-grid-toolbar.test.ts` | `cf0525d6` | 2026-12-02 | 50 | NO_MIGRADO | — |
| 245 | `tests/componentes/spreadsheet-engine.test.ts` | `cf0525d6` | 2026-12-02 | 669 | NO_MIGRADO | — |
| 246 | `tests/exhaustivo/charts-gauge.test.ts` | `cf0525d6` | 2026-12-02 | 63 | NO_MIGRADO | — |
| 247 | `tests/exhaustivo/data-data-grid.test.ts` | `cf0525d6` | 2026-12-02 | 92 | NO_MIGRADO | — |
| 248 | `tests/exhaustivo/data-kanban.test.ts` | `cf0525d6` | 2026-12-02 | 86 | NO_MIGRADO | — |
| 249 | `tests/exhaustivo/data-pivot-table.test.ts` | `cf0525d6` | 2026-12-02 | 53 | NO_MIGRADO | — |
| 250 | `tests/exhaustivo/data-spreadsheet.test.ts` | `cf0525d6` | 2026-12-02 | 48 | NO_MIGRADO | — |
| 251 | `tests/exhaustivo/data-stat.test.ts` | `cf0525d6` | 2026-12-02 | 82 | NO_MIGRADO | — |
| 252 | `tests/exhaustivo/data-transfer.test.ts` | `cf0525d6` | 2026-12-02 | 70 | NO_MIGRADO | — |
| 253 | `tests/gobernanza/meta-list-contract.test.ts` | `cf0525d6` | 2026-12-02 | 42 | NO_MIGRADO | — |
| 254 | `demos/media/Avatar/_testing/avatar.stagehand.test.mjs` | `b7fbc9cd` | 2026-12-03 | 169 | NO_MIGRADO | — |
| 255 | `demos/media/Avatar/_testing/avatar.test.mjs` | `b7fbc9cd` | 2026-12-03 | 194 | NO_MIGRADO | — |
| 256 | `demos/media/Barcode/_testing/barcode.stagehand.test.mjs` | `b7fbc9cd` | 2026-12-03 | 156 | NO_MIGRADO | — |
| 257 | `demos/media/Barcode/_testing/barcode.test.mjs` | `b7fbc9cd` | 2026-12-03 | 223 | NO_MIGRADO | — |
| 258 | `demos/media/BarcodeScanner/_testing/barcode-scanner.stagehand.test.mjs` | `b7fbc9cd` | 2026-12-03 | 145 | NO_MIGRADO | — |
| 259 | `demos/media/BarcodeScanner/_testing/barcode-scanner.test.mjs` | `b7fbc9cd` | 2026-12-03 | 221 | NO_MIGRADO | — |
| 260 | `demos/media/ImageEditor/_testing/image-editor.stagehand.test.mjs` | `b7fbc9cd` | 2026-12-03 | 148 | NO_MIGRADO | — |
| 261 | `demos/media/ImageEditor/_testing/image-editor.test.mjs` | `b7fbc9cd` | 2026-12-03 | 279 | NO_MIGRADO | — |
| 262 | `demos/overlays/PdfViewer/_testing/lib/harness.mjs` | `b7fbc9cd` | 2026-12-03 | 90 | NO_MIGRADO | — |
| 263 | `demos/overlays/PdfViewer/_testing/pdf-viewer.stagehand.test.mjs` | `b7fbc9cd` | 2026-12-03 | 183 | NO_MIGRADO | — |
| 264 | `demos/overlays/PdfViewer/_testing/pdf-viewer.test.mjs` | `b7fbc9cd` | 2026-12-03 | 287 | NO_MIGRADO | — |
| 265 | `tests/componentes/file-preview.test.ts` | `b7fbc9cd` | 2026-12-03 | 60 | NO_MIGRADO | — |
| 266 | `tests/exhaustivo/media-media-recorder.test.ts` | `b7fbc9cd` | 2026-12-03 | 101 | NO_MIGRADO | — |
| 267 | `tests/exhaustivo/media-video.test.ts` | `b7fbc9cd` | 2026-12-03 | 98 | NO_MIGRADO | — |
| 268 | `tests/gobernanza/figure-contract.test.ts` | `b7fbc9cd` | 2026-12-03 | 45 | NO_MIGRADO | — |
| 269 | `tests/navegador/slots-pg-contract.test.ts` | `3226cd01` | 2026-12-05 | 143 | NO_MIGRADO | — |
| 270 | `demos/actions/button-group/_testing/button-group.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 101 | NO_MIGRADO | — |
| 271 | `demos/actions/button-group/_testing/button-group.test.mjs` | `b61a072a` | 2026-12-05 | 138 | NO_MIGRADO | — |
| 272 | `demos/actions/button/_testing/button.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 103 | NO_MIGRADO | — |
| 273 | `demos/actions/button/_testing/button.test.mjs` | `b61a072a` | 2026-12-05 | 120 | NO_MIGRADO | — |
| 274 | `demos/actions/check-icon-button/_testing/check-icon-button.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 111 | NO_MIGRADO | — |
| 275 | `demos/actions/check-icon-button/_testing/check-icon-button.test.mjs` | `b61a072a` | 2026-12-05 | 120 | NO_MIGRADO | — |
| 276 | `demos/actions/context-menu/_testing/context-menu.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 91 | NO_MIGRADO | — |
| 277 | `demos/actions/context-menu/_testing/context-menu.test.mjs` | `b61a072a` | 2026-12-05 | 106 | NO_MIGRADO | — |
| 278 | `demos/actions/copy-button/_testing/copy-button.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 109 | NO_MIGRADO | — |
| 279 | `demos/actions/copy-button/_testing/copy-button.test.mjs` | `b61a072a` | 2026-12-05 | 122 | NO_MIGRADO | — |
| 280 | `demos/actions/dropdown-item/_testing/dropdown-item.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 281 | `demos/actions/dropdown-item/_testing/dropdown-item.test.mjs` | `b61a072a` | 2026-12-05 | 124 | NO_MIGRADO | — |
| 282 | `demos/actions/dropdown/_testing/dropdown.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 125 | NO_MIGRADO | — |
| 283 | `demos/actions/dropdown/_testing/dropdown.test.mjs` | `b61a072a` | 2026-12-05 | 107 | NO_MIGRADO | — |
| 284 | `demos/actions/fab/_testing/fab.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 106 | NO_MIGRADO | — |
| 285 | `demos/actions/fab/_testing/fab.test.mjs` | `b61a072a` | 2026-12-05 | 117 | NO_MIGRADO | — |
| 286 | `demos/actions/share-button/_testing/share-button.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 111 | NO_MIGRADO | — |
| 287 | `demos/actions/share-button/_testing/share-button.test.mjs` | `b61a072a` | 2026-12-05 | 138 | NO_MIGRADO | — |
| 288 | `demos/actions/speed-dial/_testing/speed-dial.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 116 | NO_MIGRADO | — |
| 289 | `demos/actions/speed-dial/_testing/speed-dial.test.mjs` | `b61a072a` | 2026-12-05 | 149 | NO_MIGRADO | — |
| 290 | `demos/code/code/_testing/code.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 259 | NO_MIGRADO | — |
| 291 | `demos/code/code/_testing/code.test.mjs` | `b61a072a` | 2026-12-05 | 420 | NO_MIGRADO | — |
| 292 | `demos/feedback/badge/_testing/badge.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 137 | NO_MIGRADO | — |
| 293 | `demos/feedback/badge/_testing/badge.test.mjs` | `b61a072a` | 2026-12-05 | 181 | NO_MIGRADO | — |
| 294 | `demos/feedback/badge/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 295 | `demos/feedback/cdn-snippet/_testing/cdn-snippet.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 108 | NO_MIGRADO | — |
| 296 | `demos/feedback/cdn-snippet/_testing/cdn-snippet.test.mjs` | `b61a072a` | 2026-12-05 | 110 | NO_MIGRADO | — |
| 297 | `demos/feedback/cdn-snippet/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 298 | `demos/feedback/confirm-modal/_testing/confirm-modal.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 126 | NO_MIGRADO | — |
| 299 | `demos/feedback/confirm-modal/_testing/confirm-modal.test.mjs` | `b61a072a` | 2026-12-05 | 218 | NO_MIGRADO | — |
| 300 | `demos/feedback/confirm-modal/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 301 | `demos/feedback/palette-selector/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 302 | `demos/feedback/palette-selector/_testing/palette-selector.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 92 | NO_MIGRADO | — |
| 303 | `demos/feedback/palette-selector/_testing/palette-selector.test.mjs` | `b61a072a` | 2026-12-05 | 228 | NO_MIGRADO | — |
| 304 | `demos/feedback/popconfirm/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 305 | `demos/feedback/popconfirm/_testing/popconfirm.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 124 | NO_MIGRADO | — |
| 306 | `demos/feedback/popconfirm/_testing/popconfirm.test.mjs` | `b61a072a` | 2026-12-05 | 235 | NO_MIGRADO | — |
| 307 | `demos/feedback/prefs-clear/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 308 | `demos/feedback/prefs-clear/_testing/prefs-clear.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 71 | NO_MIGRADO | — |
| 309 | `demos/feedback/prefs-clear/_testing/prefs-clear.test.mjs` | `b61a072a` | 2026-12-05 | 192 | NO_MIGRADO | — |
| 310 | `demos/feedback/progress-bar/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 311 | `demos/feedback/progress-bar/_testing/progress-bar.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 99 | NO_MIGRADO | — |
| 312 | `demos/feedback/progress-bar/_testing/progress-bar.test.mjs` | `b61a072a` | 2026-12-05 | 189 | NO_MIGRADO | — |
| 313 | `demos/feedback/progress-ring/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 314 | `demos/feedback/progress-ring/_testing/progress-ring.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 91 | NO_MIGRADO | — |
| 315 | `demos/feedback/progress-ring/_testing/progress-ring.test.mjs` | `b61a072a` | 2026-12-05 | 150 | NO_MIGRADO | — |
| 316 | `demos/feedback/skeleton/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 317 | `demos/feedback/skeleton/_testing/skeleton.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 72 | NO_MIGRADO | — |
| 318 | `demos/feedback/skeleton/_testing/skeleton.test.mjs` | `b61a072a` | 2026-12-05 | 168 | NO_MIGRADO | — |
| 319 | `demos/feedback/spinner/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 320 | `demos/feedback/spinner/_testing/spinner.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 86 | NO_MIGRADO | — |
| 321 | `demos/feedback/spinner/_testing/spinner.test.mjs` | `b61a072a` | 2026-12-05 | 167 | MIGRADO | `agents/tests/feedback/spinner.test.ts` (lib) |
| 322 | `demos/feedback/tag/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 323 | `demos/feedback/tag/_testing/tag.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 106 | NO_MIGRADO | — |
| 324 | `demos/feedback/tag/_testing/tag.test.mjs` | `b61a072a` | 2026-12-05 | 183 | NO_MIGRADO | — |
| 325 | `demos/feedback/theme-toggle/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 326 | `demos/feedback/theme-toggle/_testing/theme-toggle.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 79 | NO_MIGRADO | — |
| 327 | `demos/feedback/theme-toggle/_testing/theme-toggle.test.mjs` | `b61a072a` | 2026-12-05 | 189 | NO_MIGRADO | — |
| 328 | `demos/feedback/toast-item/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 329 | `demos/feedback/toast-item/_testing/toast-item.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 91 | NO_MIGRADO | — |
| 330 | `demos/feedback/toast-item/_testing/toast-item.test.mjs` | `b61a072a` | 2026-12-05 | 190 | NO_MIGRADO | — |
| 331 | `demos/feedback/toast/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 332 | `demos/feedback/toast/_testing/toast.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 129 | NO_MIGRADO | — |
| 333 | `demos/feedback/toast/_testing/toast.test.mjs` | `b61a072a` | 2026-12-05 | 249 | NO_MIGRADO | — |
| 334 | `demos/feedback/tooltip/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 335 | `demos/feedback/tooltip/_testing/tooltip.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 127 | NO_MIGRADO | — |
| 336 | `demos/feedback/tooltip/_testing/tooltip.test.mjs` | `b61a072a` | 2026-12-05 | 222 | NO_MIGRADO | — |
| 337 | `demos/forms/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 338 | `demos/forms/checkbox/_testing/checkbox.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 175 | NO_MIGRADO | — |
| 339 | `demos/forms/checkbox/_testing/checkbox.test.mjs` | `b61a072a` | 2026-12-05 | 173 | NO_MIGRADO | — |
| 340 | `demos/forms/checkbox/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 341 | `demos/forms/color-picker/_testing/color-picker.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 182 | NO_MIGRADO | — |
| 342 | `demos/forms/color-picker/_testing/color-picker.test.mjs` | `b61a072a` | 2026-12-05 | 277 | NO_MIGRADO | — |
| 343 | `demos/forms/color-picker/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 344 | `demos/forms/combobox/_testing/combobox.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 202 | NO_MIGRADO | — |
| 345 | `demos/forms/combobox/_testing/combobox.test.mjs` | `b61a072a` | 2026-12-05 | 358 | NO_MIGRADO | — |
| 346 | `demos/forms/combobox/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 347 | `demos/forms/date-field/_testing/date-field.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 164 | NO_MIGRADO | — |
| 348 | `demos/forms/date-field/_testing/date-field.test.mjs` | `b61a072a` | 2026-12-05 | 295 | NO_MIGRADO | — |
| 349 | `demos/forms/date-field/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 350 | `demos/forms/date-input/_testing/date-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 141 | NO_MIGRADO | — |
| 351 | `demos/forms/date-input/_testing/date-input.test.mjs` | `b61a072a` | 2026-12-05 | 266 | MIGRADO | `agents/tests/forms/date-input.test.ts` (lib) |
| 352 | `demos/forms/date-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 353 | `demos/forms/date-picker/_testing/date-picker.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 142 | NO_MIGRADO | — |
| 354 | `demos/forms/date-picker/_testing/date-picker.test.mjs` | `b61a072a` | 2026-12-05 | 352 | NO_MIGRADO | — |
| 355 | `demos/forms/date-picker/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 356 | `demos/forms/date-range-input/_testing/date-range-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 156 | NO_MIGRADO | — |
| 357 | `demos/forms/date-range-input/_testing/date-range-input.test.mjs` | `b61a072a` | 2026-12-05 | 312 | NO_MIGRADO | — |
| 358 | `demos/forms/date-range-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 359 | `demos/forms/date-range-picker/_testing/date-range-picker.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 153 | NO_MIGRADO | — |
| 360 | `demos/forms/date-range-picker/_testing/date-range-picker.test.mjs` | `b61a072a` | 2026-12-05 | 307 | MIGRADO | `agents/tests/e2e/date-range-picker.test.ts` (lib) |
| 361 | `demos/forms/date-range-picker/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 362 | `demos/forms/date-time-field/_testing/date-time-field.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 164 | NO_MIGRADO | — |
| 363 | `demos/forms/date-time-field/_testing/date-time-field.test.mjs` | `b61a072a` | 2026-12-05 | 373 | NO_MIGRADO | — |
| 364 | `demos/forms/date-time-field/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 365 | `demos/forms/date-time-input/_testing/date-time-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 168 | NO_MIGRADO | — |
| 366 | `demos/forms/date-time-input/_testing/date-time-input.test.mjs` | `b61a072a` | 2026-12-05 | 318 | NO_MIGRADO | — |
| 367 | `demos/forms/date-time-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 368 | `demos/forms/digital-clock/_testing/digital-clock.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 162 | NO_MIGRADO | — |
| 369 | `demos/forms/digital-clock/_testing/digital-clock.test.mjs` | `b61a072a` | 2026-12-05 | 253 | NO_MIGRADO | — |
| 370 | `demos/forms/digital-clock/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 371 | `demos/forms/doc-editor/_testing/doc-editor.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 155 | NO_MIGRADO | — |
| 372 | `demos/forms/doc-editor/_testing/doc-editor.test.mjs` | `b61a072a` | 2026-12-05 | 280 | MIGRADO | `agents/tests/forms/doc-editor.test.ts` (lib) |
| 373 | `demos/forms/doc-editor/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 374 | `demos/forms/dropzone/_testing/dropzone.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 201 | NO_MIGRADO | — |
| 375 | `demos/forms/dropzone/_testing/dropzone.test.mjs` | `b61a072a` | 2026-12-05 | 263 | NO_MIGRADO | — |
| 376 | `demos/forms/dropzone/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 377 | `demos/forms/duration-picker/_testing/duration-picker.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 177 | NO_MIGRADO | — |
| 378 | `demos/forms/duration-picker/_testing/duration-picker.test.mjs` | `b61a072a` | 2026-12-05 | 322 | NO_MIGRADO | — |
| 379 | `demos/forms/duration-picker/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 380 | `demos/forms/file-input/_testing/file-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 314 | NO_MIGRADO | — |
| 381 | `demos/forms/file-input/_testing/file-input.test.mjs` | `b61a072a` | 2026-12-05 | 256 | NO_MIGRADO | — |
| 382 | `demos/forms/file-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 383 | `demos/forms/full-calendar/_testing/full-calendar.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 175 | NO_MIGRADO | — |
| 384 | `demos/forms/full-calendar/_testing/full-calendar.test.mjs` | `b61a072a` | 2026-12-05 | 237 | NO_MIGRADO | — |
| 385 | `demos/forms/full-calendar/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 386 | `demos/forms/inline-edit/_testing/inline-edit.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 165 | NO_MIGRADO | — |
| 387 | `demos/forms/inline-edit/_testing/inline-edit.test.mjs` | `b61a072a` | 2026-12-05 | 322 | NO_MIGRADO | — |
| 388 | `demos/forms/inline-edit/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 389 | `demos/forms/input/_testing/input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 159 | NO_MIGRADO | — |
| 390 | `demos/forms/input/_testing/input.test.mjs` | `b61a072a` | 2026-12-05 | 200 | NO_MIGRADO | — |
| 391 | `demos/forms/input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 392 | `demos/forms/masked-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 393 | `demos/forms/masked-input/_testing/masked-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 177 | NO_MIGRADO | — |
| 394 | `demos/forms/masked-input/_testing/masked-input.test.mjs` | `b61a072a` | 2026-12-05 | 236 | NO_MIGRADO | — |
| 395 | `demos/forms/mention/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 396 | `demos/forms/mention/_testing/mention.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 204 | NO_MIGRADO | — |
| 397 | `demos/forms/mention/_testing/mention.test.mjs` | `b61a072a` | 2026-12-05 | 329 | NO_MIGRADO | — |
| 398 | `demos/forms/month-calendar/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 399 | `demos/forms/month-calendar/_testing/month-calendar.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 147 | NO_MIGRADO | — |
| 400 | `demos/forms/month-calendar/_testing/month-calendar.test.mjs` | `b61a072a` | 2026-12-05 | 221 | NO_MIGRADO | — |
| 401 | `demos/forms/option/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 402 | `demos/forms/option/_testing/option.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 156 | NO_MIGRADO | — |
| 403 | `demos/forms/option/_testing/option.test.mjs` | `b61a072a` | 2026-12-05 | 171 | NO_MIGRADO | — |
| 404 | `demos/forms/pin-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 405 | `demos/forms/pin-input/_testing/pin-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 170 | NO_MIGRADO | — |
| 406 | `demos/forms/pin-input/_testing/pin-input.test.mjs` | `b61a072a` | 2026-12-05 | 251 | NO_MIGRADO | — |
| 407 | `demos/forms/radio-group/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 408 | `demos/forms/radio-group/_testing/radio-group.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 162 | NO_MIGRADO | — |
| 409 | `demos/forms/radio-group/_testing/radio-group.test.mjs` | `b61a072a` | 2026-12-05 | 230 | NO_MIGRADO | — |
| 410 | `demos/forms/radio/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 411 | `demos/forms/radio/_testing/radio.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 153 | NO_MIGRADO | — |
| 412 | `demos/forms/radio/_testing/radio.test.mjs` | `b61a072a` | 2026-12-05 | 173 | NO_MIGRADO | — |
| 413 | `demos/forms/rating/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 414 | `demos/forms/rating/_testing/rating.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 152 | NO_MIGRADO | — |
| 415 | `demos/forms/rating/_testing/rating.test.mjs` | `b61a072a` | 2026-12-05 | 217 | NO_MIGRADO | — |
| 416 | `demos/forms/rte/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 417 | `demos/forms/rte/_testing/rte.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 159 | NO_MIGRADO | — |
| 418 | `demos/forms/rte/_testing/rte.test.mjs` | `b61a072a` | 2026-12-05 | 235 | NO_MIGRADO | — |
| 419 | `demos/forms/select/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 420 | `demos/forms/select/_testing/select.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 188 | NO_MIGRADO | — |
| 421 | `demos/forms/select/_testing/select.test.mjs` | `b61a072a` | 2026-12-05 | 332 | MIGRADO | `agents/tests/e2e/select.test.ts` (lib) |
| 422 | `demos/forms/signature/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 423 | `demos/forms/signature/_testing/signature.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 163 | NO_MIGRADO | — |
| 424 | `demos/forms/signature/_testing/signature.test.mjs` | `b61a072a` | 2026-12-05 | 271 | NO_MIGRADO | — |
| 425 | `demos/forms/slider/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 426 | `demos/forms/slider/_testing/slider.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 217 | NO_MIGRADO | — |
| 427 | `demos/forms/slider/_testing/slider.test.mjs` | `b61a072a` | 2026-12-05 | 367 | MIGRADO | `agents/tests/slider.test.ts` (lib) |
| 428 | `demos/forms/switch/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 429 | `demos/forms/switch/_testing/switch.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 150 | NO_MIGRADO | — |
| 430 | `demos/forms/switch/_testing/switch.test.mjs` | `b61a072a` | 2026-12-05 | 195 | NO_MIGRADO | — |
| 431 | `demos/forms/textarea/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 432 | `demos/forms/textarea/_testing/textarea.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 148 | NO_MIGRADO | — |
| 433 | `demos/forms/textarea/_testing/textarea.test.mjs` | `b61a072a` | 2026-12-05 | 191 | NO_MIGRADO | — |
| 434 | `demos/forms/time-clock/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 435 | `demos/forms/time-clock/_testing/time-clock.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 165 | NO_MIGRADO | — |
| 436 | `demos/forms/time-clock/_testing/time-clock.test.mjs` | `b61a072a` | 2026-12-05 | 399 | NO_MIGRADO | — |
| 437 | `demos/forms/time-field/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 438 | `demos/forms/time-field/_testing/time-field.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 164 | NO_MIGRADO | — |
| 439 | `demos/forms/time-field/_testing/time-field.test.mjs` | `b61a072a` | 2026-12-05 | 352 | NO_MIGRADO | — |
| 440 | `demos/forms/time-input/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 441 | `demos/forms/time-input/_testing/time-input.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 168 | NO_MIGRADO | — |
| 442 | `demos/forms/time-input/_testing/time-input.test.mjs` | `b61a072a` | 2026-12-05 | 361 | MIGRADO | `agents/tests/forms/time-input.test.ts` (lib) |
| 443 | `demos/forms/year-calendar/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 94 | NO_MIGRADO | — |
| 444 | `demos/forms/year-calendar/_testing/year-calendar.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 163 | NO_MIGRADO | — |
| 445 | `demos/forms/year-calendar/_testing/year-calendar.test.mjs` | `b61a072a` | 2026-12-05 | 237 | NO_MIGRADO | — |
| 446 | `demos/isp/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 91 | NO_MIGRADO | — |
| 447 | `demos/isp/_testing/run.mjs` | `b61a072a` | 2026-12-05 | 120 | NO_MIGRADO | — |
| 448 | `demos/isp/accordion-group/_testing/accordion-group.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 92 | NO_MIGRADO | — |
| 449 | `demos/isp/accordion-group/_testing/accordion-group.test.mjs` | `b61a072a` | 2026-12-05 | 204 | NO_MIGRADO | — |
| 450 | `demos/isp/block-layout/_testing/block-layout.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 67 | NO_MIGRADO | — |
| 451 | `demos/isp/block-layout/_testing/block-layout.test.mjs` | `b61a072a` | 2026-12-05 | 171 | NO_MIGRADO | — |
| 452 | `demos/isp/btn-ref/_testing/btn-ref.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 67 | NO_MIGRADO | — |
| 453 | `demos/isp/btn-ref/_testing/btn-ref.test.mjs` | `b61a072a` | 2026-12-05 | 188 | MIGRADO | `agents/tests/e2e/btn-ref.test.ts` (lib) |
| 454 | `demos/isp/catalogo-gen/_testing/catalogo-gen.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 79 | NO_MIGRADO | — |
| 455 | `demos/isp/catalogo-gen/_testing/catalogo-gen.test.mjs` | `b61a072a` | 2026-12-05 | 145 | NO_MIGRADO | — |
| 456 | `demos/isp/confirm-delete/_testing/confirm-delete.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 97 | NO_MIGRADO | — |
| 457 | `demos/isp/confirm-delete/_testing/confirm-delete.test.mjs` | `b61a072a` | 2026-12-05 | 190 | NO_MIGRADO | — |
| 458 | `demos/isp/flex-layout/_testing/flex-layout.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 67 | NO_MIGRADO | — |
| 459 | `demos/isp/flex-layout/_testing/flex-layout.test.mjs` | `b61a072a` | 2026-12-05 | 146 | NO_MIGRADO | — |
| 460 | `demos/isp/flex-options/_testing/flex-options.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 67 | NO_MIGRADO | — |
| 461 | `demos/isp/flex-options/_testing/flex-options.test.mjs` | `b61a072a` | 2026-12-05 | 147 | NO_MIGRADO | — |
| 462 | `demos/isp/float-card/_testing/float-card.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 64 | NO_MIGRADO | — |
| 463 | `demos/isp/float-card/_testing/float-card.test.mjs` | `b61a072a` | 2026-12-05 | 161 | NO_MIGRADO | — |
| 464 | `demos/isp/form-json/_testing/form-json.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 66 | NO_MIGRADO | — |
| 465 | `demos/isp/form-json/_testing/form-json.test.mjs` | `b61a072a` | 2026-12-05 | 151 | NO_MIGRADO | — |
| 466 | `demos/isp/form/_testing/form.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 61 | NO_MIGRADO | — |
| 467 | `demos/isp/form/_testing/form.test.mjs` | `b61a072a` | 2026-12-05 | 210 | NO_MIGRADO | — |
| 468 | `demos/isp/grid-layout/_testing/grid-layout.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 71 | NO_MIGRADO | — |
| 469 | `demos/isp/grid-layout/_testing/grid-layout.test.mjs` | `b61a072a` | 2026-12-05 | 139 | NO_MIGRADO | — |
| 470 | `demos/isp/heading/_testing/heading.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 73 | NO_MIGRADO | — |
| 471 | `demos/isp/heading/_testing/heading.test.mjs` | `b61a072a` | 2026-12-05 | 161 | NO_MIGRADO | — |
| 472 | `demos/isp/loading-overlay/_testing/loading-overlay.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 75 | NO_MIGRADO | — |
| 473 | `demos/isp/loading-overlay/_testing/loading-overlay.test.mjs` | `b61a072a` | 2026-12-05 | 181 | NO_MIGRADO | — |
| 474 | `demos/isp/modal-verificacion/_testing/modal-verificacion.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 84 | NO_MIGRADO | — |
| 475 | `demos/isp/modal-verificacion/_testing/modal-verificacion.test.mjs` | `b61a072a` | 2026-12-05 | 186 | NO_MIGRADO | — |
| 476 | `demos/isp/text/_testing/text.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 70 | NO_MIGRADO | — |
| 477 | `demos/isp/text/_testing/text.test.mjs` | `b61a072a` | 2026-12-05 | 177 | NO_MIGRADO | — |
| 478 | `demos/isp/tree-view/_testing/tree-view.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 63 | NO_MIGRADO | — |
| 479 | `demos/isp/tree-view/_testing/tree-view.test.mjs` | `b61a072a` | 2026-12-05 | 197 | MIGRADO | `agents/tests/navigation/tree-view.test.ts` (lib) |
| 480 | `demos/layout/callout/_testing/callout.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 156 | NO_MIGRADO | — |
| 481 | `demos/layout/callout/_testing/callout.test.mjs` | `b61a072a` | 2026-12-05 | 212 | NO_MIGRADO | — |
| 482 | `demos/layout/callout/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 483 | `demos/layout/card/_testing/card.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 135 | NO_MIGRADO | — |
| 484 | `demos/layout/card/_testing/card.test.mjs` | `b61a072a` | 2026-12-05 | 234 | NO_MIGRADO | — |
| 485 | `demos/layout/card/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 486 | `demos/layout/demo/_testing/demo.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 118 | NO_MIGRADO | — |
| 487 | `demos/layout/demo/_testing/demo.test.mjs` | `b61a072a` | 2026-12-05 | 177 | NO_MIGRADO | — |
| 488 | `demos/layout/demo/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 489 | `demos/layout/details/_testing/details.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 138 | NO_MIGRADO | — |
| 490 | `demos/layout/details/_testing/details.test.mjs` | `b61a072a` | 2026-12-05 | 304 | NO_MIGRADO | — |
| 491 | `demos/layout/details/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 492 | `demos/layout/dialog/_testing/dialog.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 134 | NO_MIGRADO | — |
| 493 | `demos/layout/dialog/_testing/dialog.test.mjs` | `b61a072a` | 2026-12-05 | 357 | NO_MIGRADO | — |
| 494 | `demos/layout/dialog/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 495 | `demos/layout/divider/_testing/divider.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 128 | NO_MIGRADO | — |
| 496 | `demos/layout/divider/_testing/divider.test.mjs` | `b61a072a` | 2026-12-05 | 207 | NO_MIGRADO | — |
| 497 | `demos/layout/divider/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 498 | `demos/layout/dock/_testing/dock.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 115 | NO_MIGRADO | — |
| 499 | `demos/layout/dock/_testing/dock.test.mjs` | `b61a072a` | 2026-12-05 | 272 | NO_MIGRADO | — |
| 500 | `demos/layout/dock/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 501 | `demos/layout/drawer/_testing/drawer.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 143 | NO_MIGRADO | — |
| 502 | `demos/layout/drawer/_testing/drawer.test.mjs` | `b61a072a` | 2026-12-05 | 394 | NO_MIGRADO | — |
| 503 | `demos/layout/drawer/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 504 | `demos/layout/main/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 505 | `demos/layout/main/_testing/main.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 119 | NO_MIGRADO | — |
| 506 | `demos/layout/main/_testing/main.test.mjs` | `b61a072a` | 2026-12-05 | 243 | NO_MIGRADO | — |
| 507 | `demos/layout/scrollspy/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 508 | `demos/layout/scrollspy/_testing/scrollspy.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 129 | NO_MIGRADO | — |
| 509 | `demos/layout/scrollspy/_testing/scrollspy.test.mjs` | `b61a072a` | 2026-12-05 | 280 | NO_MIGRADO | — |
| 510 | `demos/layout/split-panel/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 511 | `demos/layout/split-panel/_testing/split-panel.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 128 | NO_MIGRADO | — |
| 512 | `demos/layout/split-panel/_testing/split-panel.test.mjs` | `b61a072a` | 2026-12-05 | 474 | NO_MIGRADO | — |
| 513 | `demos/navigation/breadcrumb/_testing/breadcrumb.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 167 | NO_MIGRADO | — |
| 514 | `demos/navigation/breadcrumb/_testing/breadcrumb.test.mjs` | `b61a072a` | 2026-12-05 | 300 | NO_MIGRADO | — |
| 515 | `demos/navigation/breadcrumb/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 516 | `demos/overlays/CommandPalette/_testing/command-palette.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 205 | NO_MIGRADO | — |
| 517 | `demos/overlays/CommandPalette/_testing/command-palette.test.mjs` | `b61a072a` | 2026-12-05 | 402 | NO_MIGRADO | — |
| 518 | `demos/overlays/CommandPalette/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 90 | NO_MIGRADO | — |
| 519 | `demos/overlays/Window/_testing/lib/harness.mjs` | `b61a072a` | 2026-12-05 | 91 | NO_MIGRADO | — |
| 520 | `demos/overlays/Window/_testing/window.stagehand.test.mjs` | `b61a072a` | 2026-12-05 | 199 | NO_MIGRADO | — |
| 521 | `demos/overlays/Window/_testing/window.test.mjs` | `b61a072a` | 2026-12-05 | 473 | NO_MIGRADO | — |
| 522 | `tests/_shared/exhaustivo-forms.ts` | `b61a072a` | 2026-12-05 | 245 | NO_MIGRADO | — |
| 523 | `tests/_shared/paginas/a11y-axe.ts` | `b61a072a` | 2026-12-05 | 36 | NO_MIGRADO | — |
| 524 | `tests/_shared/paginas/opciones-adaptativo.ts` | `b61a072a` | 2026-12-05 | 233 | NO_MIGRADO | — |
| 525 | `tests/_shared/paginas/overlays-f8.ts` | `b61a072a` | 2026-12-05 | 209 | NO_MIGRADO | — |
| 526 | `tests/_shared/paginas/textos-f8.ts` | `b61a072a` | 2026-12-05 | 120 | NO_MIGRADO | — |
| 527 | `tests/_shared/paginas/velo-modal.ts` | `b61a072a` | 2026-12-05 | 191 | NO_MIGRADO | — |
| 528 | `tests/componentes/app-shell.test.ts` | `b61a072a` | 2026-12-05 | 725 | NO_MIGRADO | — |
| 529 | `tests/componentes/button-color-appearance.test.ts` | `b61a072a` | 2026-12-05 | 118 | NO_MIGRADO | — |
| 530 | `tests/componentes/button-events.test.ts` | `b61a072a` | 2026-12-05 | 62 | NO_MIGRADO | — |
| 531 | `tests/componentes/code-diff-lang.test.ts` | `b61a072a` | 2026-12-05 | 134 | NO_MIGRADO | — |
| 532 | `tests/componentes/code-theme-native.test.ts` | `b61a072a` | 2026-12-05 | 98 | NO_MIGRADO | — |
| 533 | `tests/componentes/code.test.ts` | `b61a072a` | 2026-12-05 | 241 | NO_MIGRADO | — |
| 534 | `tests/componentes/context-menu-scroll.test.ts` | `b61a072a` | 2026-12-05 | 84 | NO_MIGRADO | — |
| 535 | `tests/componentes/dialog-backdrop-variant.test.ts` | `b61a072a` | 2026-12-05 | 40 | NO_MIGRADO | — |
| 536 | `tests/componentes/em-scale-font-inherit.test.ts` | `b61a072a` | 2026-12-05 | 143 | NO_MIGRADO | — |
| 537 | `tests/componentes/feedback-overlays-contrato.test.ts` | `b61a072a` | 2026-12-05 | 103 | NO_MIGRADO | — |
| 538 | `tests/componentes/gallery-boot.test.ts` | `b61a072a` | 2026-12-05 | 149 | NO_MIGRADO | — |
| 539 | `tests/componentes/isp-color.test.ts` | `b61a072a` | 2026-12-05 | 39 | NO_MIGRADO | — |
| 540 | `tests/componentes/iswc-button-playground.test.ts` | `b61a072a` | 2026-12-05 | 78 | NO_MIGRADO | — |
| 541 | `tests/componentes/layout-geometry-scroll.test.ts` | `b61a072a` | 2026-12-05 | 65 | NO_MIGRADO | — |
| 542 | `tests/componentes/login-gate.test.ts` | `b61a072a` | 2026-12-05 | 58 | NO_MIGRADO | — |
| 543 | `tests/componentes/login.test.ts` | `b61a072a` | 2026-12-05 | 82 | NO_MIGRADO | — |
| 544 | `tests/componentes/main-scroll.test.ts` | `b61a072a` | 2026-12-05 | 206 | NO_MIGRADO | — |
| 545 | `tests/componentes/opciones-contrato.test.ts` | `b61a072a` | 2026-12-05 | 140 | NO_MIGRADO | — |
| 546 | `tests/componentes/palette-dropdown.test.ts` | `b61a072a` | 2026-12-05 | 69 | NO_MIGRADO | — |
| 547 | `tests/componentes/preview-controller.test.ts` | `b61a072a` | 2026-12-05 | 116 | NO_MIGRADO | — |
| 548 | `tests/componentes/preview-ready-hooks.test.ts` | `b61a072a` | 2026-12-05 | 105 | NO_MIGRADO | — |
| 549 | `tests/componentes/responsive-shell.test.ts` | `b61a072a` | 2026-12-05 | 202 | NO_MIGRADO | — |
| 550 | `tests/componentes/tag-info.test.ts` | `b61a072a` | 2026-12-05 | 174 | NO_MIGRADO | — |
| 551 | `tests/componentes/toast-promise.test.ts` | `b61a072a` | 2026-12-05 | 119 | NO_MIGRADO | — |
| 552 | `tests/componentes/tree-view-smoke.test.ts` | `b61a072a` | 2026-12-05 | 409 | NO_MIGRADO | — |
| 553 | `tests/exhaustivo/actions-button.test.ts` | `b61a072a` | 2026-12-05 | 158 | NO_MIGRADO | — |
| 554 | `tests/exhaustivo/feedback-badge.test.ts` | `b61a072a` | 2026-12-05 | 100 | NO_MIGRADO | — |
| 555 | `tests/exhaustivo/feedback-toast.test.ts` | `b61a072a` | 2026-12-05 | 104 | NO_MIGRADO | — |
| 556 | `tests/exhaustivo/forms-checkbox.test.ts` | `b61a072a` | 2026-12-05 | 81 | NO_MIGRADO | — |
| 557 | `tests/exhaustivo/forms-color-picker.test.ts` | `b61a072a` | 2026-12-05 | 100 | NO_MIGRADO | — |
| 558 | `tests/exhaustivo/forms-combobox.test.ts` | `b61a072a` | 2026-12-05 | 72 | NO_MIGRADO | — |
| 559 | `tests/exhaustivo/forms-date-field.test.ts` | `b61a072a` | 2026-12-05 | 126 | NO_MIGRADO | — |
| 560 | `tests/exhaustivo/forms-date-input.test.ts` | `b61a072a` | 2026-12-05 | 92 | NO_MIGRADO | — |
| 561 | `tests/exhaustivo/forms-date-picker.test.ts` | `b61a072a` | 2026-12-05 | 101 | NO_MIGRADO | — |
| 562 | `tests/exhaustivo/forms-date-range-input.test.ts` | `b61a072a` | 2026-12-05 | 63 | NO_MIGRADO | — |
| 563 | `tests/exhaustivo/forms-date-time-field.test.ts` | `b61a072a` | 2026-12-05 | 51 | NO_MIGRADO | — |
| 564 | `tests/exhaustivo/forms-date-time-input.test.ts` | `b61a072a` | 2026-12-05 | 43 | NO_MIGRADO | — |
| 565 | `tests/exhaustivo/forms-file-input.test.ts` | `b61a072a` | 2026-12-05 | 101 | NO_MIGRADO | — |
| 566 | `tests/exhaustivo/forms-full-calendar.test.ts` | `b61a072a` | 2026-12-05 | 86 | NO_MIGRADO | — |
| 567 | `tests/exhaustivo/forms-input.test.ts` | `b61a072a` | 2026-12-05 | 153 | NO_MIGRADO | — |
| 568 | `tests/exhaustivo/forms-month-calendar.test.ts` | `b61a072a` | 2026-12-05 | 70 | NO_MIGRADO | — |
| 569 | `tests/exhaustivo/forms-option.test.ts` | `b61a072a` | 2026-12-05 | 74 | NO_MIGRADO | — |
| 570 | `tests/exhaustivo/forms-radio-group.test.ts` | `b61a072a` | 2026-12-05 | 71 | NO_MIGRADO | — |
| 571 | `tests/exhaustivo/forms-radio.test.ts` | `b61a072a` | 2026-12-05 | 72 | NO_MIGRADO | — |
| 572 | `tests/exhaustivo/forms-rating.test.ts` | `b61a072a` | 2026-12-05 | 76 | NO_MIGRADO | — |
| 573 | `tests/exhaustivo/forms-select.test.ts` | `b61a072a` | 2026-12-05 | 84 | NO_MIGRADO | — |
| 574 | `tests/exhaustivo/forms-signature.test.ts` | `b61a072a` | 2026-12-05 | 80 | NO_MIGRADO | — |
| 575 | `tests/exhaustivo/forms-slider.test.ts` | `b61a072a` | 2026-12-05 | 105 | NO_MIGRADO | — |
| 576 | `tests/exhaustivo/forms-switch.test.ts` | `b61a072a` | 2026-12-05 | 73 | NO_MIGRADO | — |
| 577 | `tests/exhaustivo/forms-textarea.test.ts` | `b61a072a` | 2026-12-05 | 83 | NO_MIGRADO | — |
| 578 | `tests/exhaustivo/forms-time-field.test.ts` | `b61a072a` | 2026-12-05 | 59 | NO_MIGRADO | — |
| 579 | `tests/exhaustivo/forms-time-input.test.ts` | `b61a072a` | 2026-12-05 | 53 | NO_MIGRADO | — |
| 580 | `tests/exhaustivo/forms-year-calendar.test.ts` | `b61a072a` | 2026-12-05 | 59 | NO_MIGRADO | — |
| 581 | `tests/exhaustivo/isp-block-layout.test.ts` | `b61a072a` | 2026-12-05 | 122 | NO_MIGRADO | — |
| 582 | `tests/exhaustivo/isp-heading.test.ts` | `b61a072a` | 2026-12-05 | 95 | NO_MIGRADO | — |
| 583 | `tests/exhaustivo/isp-tree-view.test.ts` | `b61a072a` | 2026-12-05 | 125 | NO_MIGRADO | — |
| 584 | `tests/exhaustivo/layout-dialog.test.ts` | `b61a072a` | 2026-12-05 | 116 | NO_MIGRADO | — |
| 585 | `tests/exhaustivo/layout-split-panel.test.ts` | `b61a072a` | 2026-12-05 | 127 | NO_MIGRADO | — |
| 586 | `tests/exhaustivo/navigation-tab-group.test.ts` | `b61a072a` | 2026-12-05 | 100 | NO_MIGRADO | — |
| 587 | `tests/gobernanza/contrato-controles.test.ts` | `b61a072a` | 2026-12-05 | 65 | NO_MIGRADO | — |
| 588 | `tests/gobernanza/contrato-estructura.test.ts` | `b61a072a` | 2026-12-05 | 89 | NO_MIGRADO | — |
| 589 | `tests/gobernanza/deps-snippet.test.ts` | `b61a072a` | 2026-12-05 | 89 | NO_MIGRADO | — |
| 590 | `tests/gobernanza/gallery-sources-meta.test.ts` | `b61a072a` | 2026-12-05 | 171 | NO_MIGRADO | — |
| 591 | `tests/gobernanza/md-docs-vault-contract.test.ts` | `b61a072a` | 2026-12-05 | 130 | NO_MIGRADO | — |
| 592 | `tests/gobernanza/md-docs-vault-ui.test.ts` | `b61a072a` | 2026-12-05 | 141 | NO_MIGRADO | — |
| 593 | `tests/gobernanza/migrados-avatar-contract.test.ts` | `b61a072a` | 2026-12-05 | 73 | NO_MIGRADO | — |
| 594 | `tests/gobernanza/pager-contract.test.ts` | `b61a072a` | 2026-12-05 | 43 | NO_MIGRADO | — |
| 595 | `tests/gobernanza/preview-controls-tabs.test.ts` | `b61a072a` | 2026-12-05 | 72 | NO_MIGRADO | — |
| 596 | `tests/gobernanza/server-api-docs-contract.test.ts` | `b61a072a` | 2026-12-05 | 226 | NO_MIGRADO | — |
| 597 | `tests/gobernanza/server-api-docs-ui.test.ts` | `b61a072a` | 2026-12-05 | 182 | NO_MIGRADO | — |
| 598 | `tests/gobernanza/spa-state.test.ts` | `b61a072a` | 2026-12-05 | 142 | NO_MIGRADO | — |
| 599 | `tests/gobernanza/theme-toggle-icon.test.ts` | `b61a072a` | 2026-12-05 | 171 | NO_MIGRADO | — |
| 600 | `tests/gobernanza/url-nav.test.ts` | `b61a072a` | 2026-12-05 | 108 | NO_MIGRADO | — |
| 601 | `tests/gobernanza/url-tabs.test.ts` | `b61a072a` | 2026-12-05 | 61 | NO_MIGRADO | — |
| 602 | `tests/gobernanza/w26-lede-trivia-guardian.test.ts` | `b61a072a` | 2026-12-05 | 155 | NO_MIGRADO | — |
| 603 | `tests/gobernanza/w36-info-button-guardian.test.ts` | `b61a072a` | 2026-12-05 | 169 | NO_MIGRADO | — |
| 604 | `tests/gobernanza/w43-no-redundant-sections.test.ts` | `b61a072a` | 2026-12-05 | 55 | NO_MIGRADO | — |
| 605 | `tests/navegador/a11y-axe.test.ts` | `b61a072a` | 2026-12-05 | 35 | NO_MIGRADO | — |
| 606 | `tests/navegador/opciones-adaptativo.test.ts` | `b61a072a` | 2026-12-05 | 20 | NO_MIGRADO | — |
| 607 | `tests/navegador/overlays-f8.test.ts` | `b61a072a` | 2026-12-05 | 19 | NO_MIGRADO | — |
| 608 | `tests/navegador/scrollspy-fallback.test.ts` | `b61a072a` | 2026-12-05 | 136 | NO_MIGRADO | — |
| 609 | `tests/navegador/scrollspy-restore.test.ts` | `b61a072a` | 2026-12-05 | 461 | NO_MIGRADO | — |
| 610 | `tests/navegador/textos-f8.test.ts` | `b61a072a` | 2026-12-05 | 18 | NO_MIGRADO | — |
| 611 | `tests/navegador/velo-modal.test.ts` | `b61a072a` | 2026-12-05 | 21 | NO_MIGRADO | — |
| 612 | `agents/tests/_shared/check-svg.py` | `f146e2d1` | 2026-12-10 | 60 | NO_MIGRADO | — |
| 613 | `agents/tests/componentes/format-bytes-autofit.test.ts` | `5297f587` | 2026-12-12 | 27 | NO_MIGRADO | — |
| 614 | `agents/tests/exhaustivo/helpers-format-date.test.ts` | `5297f587` | 2026-12-12 | 132 | NO_MIGRADO | — |
| 615 | `agents/tests/exhaustivo/helpers-relative-time.test.ts` | `5297f587` | 2026-12-12 | 97 | NO_MIGRADO | — |
| 616 | `agents/tests/.audit/e2e/schemas/e2e-config.schemas.ts` | `708a0e4e` | 2026-12-12 | 12 | NO_MIGRADO | — |
| 617 | `agents/tests/.audit/e2e/schemas/env.schemas.ts` | `708a0e4e` | 2026-12-12 | 27 | NO_MIGRADO | — |
| 618 | `agents/tests/.audit/e2e/schemas/harness.schemas.ts` | `708a0e4e` | 2026-12-12 | 15 | NO_MIGRADO | — |
| 619 | `agents/tests/.audit/e2e/schemas/minimax.schemas.ts` | `708a0e4e` | 2026-12-12 | 61 | NO_MIGRADO | — |
| 620 | `agents/tests/.audit/e2e/schemas/server.schemas.ts` | `708a0e4e` | 2026-12-12 | 15 | NO_MIGRADO | — |
| 621 | `agents/tests/.audit/e2e/schemas/tipos.schemas.ts` | `708a0e4e` | 2026-12-12 | 64 | NO_MIGRADO | — |
| 622 | `agents/tests/.audit/e2e/schemas/vendor-e2e-config.schemas.ts` | `708a0e4e` | 2026-12-12 | 12 | NO_MIGRADO | — |
| 623 | `agents/tests/.audit/motor/schemas/auditor.schemas.ts` | `708a0e4e` | 2026-12-12 | 20 | NO_MIGRADO | — |
| 624 | `agents/tests/.audit/motor/schemas/catalog.schemas.ts` | `708a0e4e` | 2026-12-12 | 53 | NO_MIGRADO | — |
| 625 | `agents/tests/.audit/motor/schemas/cli.schemas.ts` | `708a0e4e` | 2026-12-12 | 17 | NO_MIGRADO | — |
| 626 | `agents/tests/.audit/motor/schemas/reporter.schemas.ts` | `708a0e4e` | 2026-12-12 | 41 | NO_MIGRADO | — |
| 627 | `agents/tests/.audit/motor/schemas/types.schemas.ts` | `708a0e4e` | 2026-12-12 | 92 | NO_MIGRADO | — |
| 628 | `agents/tests/.audit/motor/validators/schemas/consistency.schemas.ts` | `708a0e4e` | 2026-12-12 | 26 | NO_MIGRADO | — |
| 629 | `agents/tests/.audit/motor/validators/schemas/json-contenido.schemas.ts` | `708a0e4e` | 2026-12-12 | 14 | NO_MIGRADO | — |
| 630 | `agents/tests/.audit/motor/validators/schemas/runtime.schemas.ts` | `708a0e4e` | 2026-12-12 | 14 | NO_MIGRADO | — |
| 631 | `agents/tests/exhaustivo/helpers-md-editor.test.ts` | `81d71eb3` | 2026-12-12 | 100 | NO_MIGRADO | — |

## 6. Cómo se regenera y cómo se verifica

```bash
# el inventario, por pantalla (JSON)
node agents/scripts/inventario-pruebas-borradas.mjs --json
# ¿el documento está al día con el historial? (código 1 = desfasado)
node agents/scripts/inventario-pruebas-borradas.mjs --verificar
# regenerar el documento
node agents/scripts/inventario-pruebas-borradas.mjs --escribir
```

## 7. El guardián

`agents/tests/gobernanza/pruebas-borradas.test.ts` (en `deno task test`):

1. **Rojo** si el historial borró un fichero de prueba que no está en este inventario.
2. **Rojo** si este inventario menciona un fichero que el historial no puede justificar.
3. **Rojo** si el veredicto (MIGRADO / NO_MIGRADO) de una fila ya no es el de verdad.
4. **Rojo** si el manifiesto de la LIB está viejo (su SHA no es el pin que registra el repo).

Con eso, borrar pruebas sin registrarlas sale en rojo en el gate.
