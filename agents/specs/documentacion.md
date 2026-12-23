---
title: Spec — Documentación para agentes
tags: [iswc-base, specs]
aliases: [documentacion]
---

# Spec — Documentación para agentes

[[constraints|constraints.md]] / [[lessons|lessons.md]], MD por tag y skills.

## Contexto

Humanos y agentes consumen el kit vía galería, CDN y markdown raw en GitHub. La documentación debe ser verificable y no contradecir la carta.

## S-D1 Jerarquía

| Capa | Archivo | Rol |
|---|---|---|
| Carta (DO/DON'T, errores) | [[constraints|constraints.md]] + [[lessons|lessons.md]] | Registro pagado |
| SDD | [[transversales/iswc-full/base/is-webcomponents/agents/specs/README|agents/specs/README.md]] | Contrato por dominio |
| Inventario tags | [`manifest.ts`](../../src/manifest.ts) | Mapa categorías → MD |
| Por tag | `src/components/<cat>/<tag>.md` | API del componente |
| Skills | `agents/skills/iswc-base/` | Prompt + catálogo |

## S-D2 MD por componente

- Un `.md` junto al `.js` del tag (mismo basename).
- Enlazar la sección de grupo de [[componentes|componentes.md]]; no repetir la carta entera.
- URLs raw: `https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components/...`
- No presentar internos (`marks-*`, engines, `_shared` helpers) como tags públicos.

## S-D3 SEO vs agentes

- `docs/` en raíz: HTML plano generado (`deno task docs`) para crawlers.
- `src/docs/`: notas de agente / superpowers; no confundir con `docs/` SEO.

## Contratos

| Pieza | Contrato |
|---|---|
| Generar SEO | `deno task docs` |
| Banner loader | comentario `/*! … */` en bundles + `dist/cdn/loader.md` |
| Catálogo skill | `agents/skills/iswc-base/catalog.md` |

## Aceptación

| Caso | Resultado | Verificación |
|---|---|---|
| Carta/DO/DON'T/errores en specs | secciones consolidadas | `agents/tests/governance/quality/llm-contract.test.ts` *(requiere migrar el test a los specs consolidados)* |
| Manifest ↔ disco | 0 huérfanos | `agents/tests/governance/components/manifest-paths.test.ts` |
| Robots | Allow / y sin `Sitemap:` colgado | `agents/tests/governance/quality/robots-sitemap.test.ts` |
| Specs SDD | mapa + enlaces + guardianes citados | `agents/tests/governance/structure/specs-sdd.test.ts` |
