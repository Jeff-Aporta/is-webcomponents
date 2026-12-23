---
title: Spec — Galería y previews
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — Galería y previews

Shell de demostración, estado en URL y previews controlados por JSON.

Diario: [[lessons|lessons.md]] · [[constraints|constraints.md]] (previews, URL, boot).

## Contexto

La galería (`index.html` + `src/previews/`) es el laboratorio visual del kit. Cada tag tiene un preview homogéneo; el consumidor real usa CDN, no copia estos JSON.

## S-G1 Previews JSON

- Archivo: `src/previews/<categoria>/<tag>.json` con `$schema: "iswc-preview/v1"`.
- `src/manifest.ts` → `page` apunta al `.json`, no a HTML por tag.
- Único HTML bajo previews: `src/previews/_shell.html` (fullscreen).
- Comportamiento dinámico: `src/previews/behaviors/<tag>.js` (`mount` / `unmount`). **Prohibido** `eval` o listeners en strings del JSON.

## S-G2 Chrome

- Componente: `<iswc-preview-component>` (`src/components/layout/preview-component.js`).
- Catálogo: `src/previews/catalog.ts` + `registry.loadPreview(tag)`.
- Utilerías públicas en `helpers/`: tab en nav + JSON + MD (`agents/tests/governance/components/helpers-homogeneity.test.ts`).
- Playground de producto: `<iswc-playground>` ([[playground|playground.md]]).
  Si el JSON trae seccion playground, va **primera**. Knobs = contrato `controls`;
  no HTML nativo de formularios en el chrome.

## S-G3 Estado en URL

- Un solo query: `?s=<b64url JSON>`. Claves internas (`component`, `docs`, `cdnTab`, `theme`, `palette`, …) viven **dentro** de `s`.
- Módulo: `src/components/_shared/url-nav.js` (`readUrlNav` / `writeUrlNav`).
- Al cambiar `component`, merge del resto de keys (no borrar `docs` / `cdnTab`).

## S-G4 Boot de galería

- CSS en `<link>` estático; shell mínimo con `await`; resto on-demand (`GALLERY_CHROME_TAGS` + tags del JSON activo).
- `setHostPreview`: borrar own-property `.preview` antes de asignar al CE.
- Dev server oficial: `deno run -A --no-check agents/scripts/dev/serve.mjs` (puerto 8391, `Cache-Control: no-store`).

## S-G5 Demo compartida de las apps (el armazón es del kit)

Decisión del autor (2026-11-30): **la demo de referencia es la del kit** (`index.html`). Toda app ISWC
forma su demo **exactamente igual**: el mismo shell `<iswc-doc-demo>`, el mismo layout, la misma
navegación, el mismo playground `iswc-preview/v1`, el mismo tema y las mismas paletas. **Solo cambia
el catálogo de componentes de la app.** Nada de UI propia reinventada.

- **Shell**: `<iswc-doc-demo>` (`src/components/layout/doc-demo.ts`); el catálogo va en `#shellNav` y la
  demo en `#previewHost`.
- **Galería compartida**: `montarGaleria` (`src/components/layout/utils/doc-demo-galeria.ts`) y su
  entrada única `montarDemoCompartida` (`…/utils/demo-compartida.ts`, publicada en
  `dist/cdn/preview/demo-compartida.min.mjs`): host + galería + precarga de los tags de la app.
- **Catálogo**: `view/demo/manifest.json` = `[{ tag, file }]`; `file` es la definición `iswc-preview/v1`
  del componente, relativa al manifiesto (admite `?v=<hash>`). El manifiesto puede estar en **otro
  origen** (el catálogo de otra app o de un plugin).
- **Tags de la app**: la galería pide al loader el tag del propio componente (`def.tag`) y los que
  aparecen en el markup de su demo, **sea cual sea su prefijo** (`iswd-`, `paty-`, …): sin eso, el
  playground de un componente de la app saldría sin definir.
- **Sin UI propia**: la app no pinta nav, layout ni playground. Un módulo local en `view/demo/components/`
  solo puede ser el **puente** al módulo del kit.
- **Grupos de la app**: `montarGaleria` acepta `categoriasPorTag` (tag → id de grupo): la app agrupa sus
  fichas por sus propios grupos (por módulo de negocio, por ejemplo) sin tocar las fichas del kit.
  `categorias` sigue siendo el rótulo de cada grupo y el orden de sus claves es el del nav.

### Guardián

`src/vendor-distributions/shared/tools/demo-compartida.ts` (lo vendorizan las apps):

| Requisito | Qué mira |
| --- | --- |
| **W-DEMO-01** | la demo se monta con el armazón compartido (`<iswc-doc-demo>` + `doc-demo-galeria`/`demo-compartida`); una galería propia es un fallo |
| **W-DEMO-02** | el catálogo existe y es `[{ tag, file }]` |
| **W-DEMO-03** | todo componente registrado (`APP_TAGS` + `VIEW_TAGS`) está en el catálogo |
| **W-DEMO-04** | cada entrada apunta a su definición `iswc-preview/v1`, del mismo tag, con ≥1 bloque `demo` |

- En la app: `tests/vistas/shared-demo.test.ts` (gate) y `deno run -A src/vendor/iswc-base/tools/demo-compartida.ts`.
- En el kit: `agents/tests/governance/components/shared-demo.test.ts` (además exige que la plantilla lo pase).
- Doc del COMO: `agents/skills/iswc-foundation/references/17-demo-compartida.md`.

## Contratos

| Pieza | Contrato |
|---|---|
| Manifest | `page: "<cat>/<tag>.json"` |
| Schema | `$schema: "iswc-preview/v1"` |
| URL | `?s=` único; sin params sueltos |
| Servidor dev | `agents/scripts/dev/serve.mjs` :8391 |

## Aceptación

| Caso | Resultado | Verificación |
|---|---|---|
| JSON válido por tag con page | schema + chrome montado | `agents/tests/governance/components/preview-json-contract.test.ts` |
| Controller sin eval | behaviors aislados | `tests/componentes/preview-controller.test.ts` |
| Paths de assets en preview | 0 links rotos | `agents/tests/governance/components/preview-paths.test.ts` |
| Solo `?s=` en nav | sin query huérfanos | `tests/gobernanza/url-nav.test.ts` |
| Boot sin FOUC crítico | shell + deps ordenadas | `tests/componentes/gallery-boot.test.ts` |
| Invariantes UX galería | tabs, meta, fuentes | `agents/tests/governance/quality/ux-gallery-invariants.test.ts` |
| Demo de app con el armazón del kit | W-DEMO-01..04 en verde | `agents/tests/governance/components/shared-demo.test.ts` |
