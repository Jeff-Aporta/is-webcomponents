---
title: 09 — Alinear una app existente al estándar
tags: [iswc-base, skills]
aliases: [alinear-app]
---

<!-- @vendor 2026-10-14T00:34:42.553Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/09-alinear-app.md -->
# 09 — Alinear una app existente al estándar

Para apps anteriores a `create-iswc-app` (ISW-TestPatyIA…). Referencia viva: genera una app
de prueba con `create-iswc-app` y compara carpeta por carpeta.

| Paso | Qué | Verificación |
| --- | --- | --- |
| 1 | Deno: `deno.json` con los imports de [[02-deno-y-build|02]]; fuera `package.json`/npm | `deno task build` |
| 2 | Pin único + vendor `src/vendor/iswc-base/` al mismo SHA | `deno task pin` exit 0 |
| 3 | Layout de [[01-estructura|01]]: `src/js/{base,core,dominio,components/<p>,consts/schemas}`, `view/<v>/` | guardián de estructura |
| 4 | Registro único en `kit-tags.ts` + registrador `L.registerApp` + arranque estándar ([[03-registro-y-carga|03]]) | e2e de arranque |
| 5 | Componentes con sus 4 archivos; fichas con las 6 secciones; `.json` con playground en la galería | `tests/vistas/contrato-componentes.test.ts` |
| 6 | SCSS con tokens del kit, `_tokens`/`_mixins`, anidado ([[04-estilos|04]]) | guardián de estilos |
| 7 | Zod: schemas en `*.schemas.ts`, `safeParse` de lo externo, props registradas ([[05-zod-y-tipos|05]]) | `deno task check` |
| 8 | Specs fundación WHAT y pruebas con `definirPruebas` ([[07-pruebas-y-gate|07]]) | cada `[W-*]` con prueba |
| 9 | Gate `test:all` y, si hay entregable, sync estándar ([[08-sync-entregable|08]]) | `deno task test:all` verde |

Nombres del kit: el kit se llama **iswc-base** en todo (prosa, rutas, carpetas de vendor `src/vendor/iswc-base/`).
El repo de GitHub conserva por ahora su nombre real y solo aparece dentro de las URLs (jsDelivr, githack, raw, Pages);
`deno task pin --nuevo=<sha>` reescribe al nombre real los pines que traigan otro nombre del kit.
