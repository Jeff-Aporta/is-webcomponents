---
title: Referencias de iswc-foundation
tags: [iswc-base, skills]
aliases: [README, readme]
---

<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/README.md -->
# Referencias de `iswc-foundation`

Cada archivo documenta un tema del estándar; lo que una app vendoriza del kit (`dist/cdn/vendor-distributions/…`)
apunta aquí con `// @doc <URL jsDelivr por SHA>`.

| Referencia | Tema |
| --- | --- |
| [[01-estructura|01-estructura.md]] | Estructura de carpetas y responsabilidades |
| [[02-deno-y-build|02-deno-y-build.md]] | Deno, tareas y build a `dist/cdn` |
| [[03-registro-y-carga|03-registro-y-carga.md]] | Registro y carga de componentes |
| [[04-estilos|04-estilos.md]] | Estilos SCSS |
| [[05-zod-y-tipos|05-zod-y-tipos.md]] | Zod y tipos (W54) |
| [[06-pines-y-vendor|06-pines-y-vendor.md]] | Pines por SHA y vendor por barrido de cabeceras `@vendor` (código, skills, json…) con perfil server/client (`shared/tools/vendor.ts`, `shared/tools/pin-update.mjs`, hook `scripts/vendor-stamp.mjs`) |
| [[07-pruebas-y-gate|07-pruebas-y-gate.md]] | Sistema común de pruebas (`shared/testing/pruebas.ts`, cooldown, cola) y gate |
| [[08-sync-entregable|08-sync-entregable.md]] | Sync `_experimental` → `_entregable` (`tools/sync-entregable.ts`) |
| [[09-alinear-app|09-alinear-app.md]] | Alinear una app existente al estándar |
| [[10-iconos|10-iconos.md]] | Íconos (`tools/download-iconify.ts`) |
| [[11-stagehand|11-stagehand.md]] | Stagehand compartido: proveedores LLM, generador con fallback, destino por protocolo (`client/testing/stagehand.ts`, `shared/testing/proveedores-llm.ts`) |
| [[12-jueces|12-jueces.md]] | Jueces opcionales de las pruebas: semántica local determinista (`shared/testing/semantica.ts`), JEV y LLM (`shared/testing/jueces.ts`) |
| [[13-crear-app|13-crear-app.md]] | `create-iswc-app` en detalle |
| [[14-herramientas-de-test|14-herramientas-de-test.md]] | Herramientas de test: qué usar y cuándo (guía única para agentes) |
| [[15-spa-y-paginas-sueltas|15-spa-y-paginas-sueltas.md]] | SPA de verdad, páginas sueltas (legal y demos), loader/plugin y retención de datos |
| [[16-patrones-de-producto|16-patrones-de-producto.md]] | Patrones de producto que salieron de una app real (adjuntos pendientes, cita, hover, presentador, splits, grupos, notificaciones) |
| [[17-demo-compartida|17-demo-compartida.md]] | El playground de una app con el armazón compartido de iswc-base: qué importa, qué manifest, `demo/` (en la raíz), ejemplo mínimo copiable, guardián `W-DEMO-01..04` y la regla de vistas y demo (`W-VD-01..05`) |
| [[19-triggers-testall|19-triggers-testall.md]] | Triggers del gate: `test:all --trigger`, la plantilla del contexto (`plantillaTestsDsh`) y el triaje de refactor (el paso 0 del agente) |

Índice de lo vendorizable: `src/vendor-distributions/README.md` (publicado en `dist/cdn/vendor-distributions/README.md`).
