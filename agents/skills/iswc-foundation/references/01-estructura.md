---
title: 01 — Estructura de una app ISWC
tags: [iswc-base, skills]
aliases: [estructura]
---

<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/01-estructura.md -->
# 01 — Estructura de una app ISWC

```
<app>/
├── index.html                    ← shell de la app (<p-app>); arranque estándar (ver 03)
├── deno.json · deno.lock         ← imports fijados + tareas (sin package.json)
├── tsconfig.json                 ← solo editor; el typecheck es `deno task check`
├── AGENTS.md · README.md
├── src/
│   ├── js/
│   │   ├── iswc.ts               ← pin canónico del kit (URL del loader con @sha40)
│   │   ├── kit-tags.ts           ← REGISTRO ÚNICO de tags (KIT_TAGS, APP_TAGS, VIEW_TAGS) + rutas
│   │   ├── boot.ts               ← script plano: tema/paleta antes del primer pintado
│   │   ├── base/                 ← componente.ts (CSS, html, define, fábrica), zod.ts, props-registro.ts
│   │   ├── consts/schemas/       ← *.schemas.ts: Zod y TODOS los tipos (z.infer)
│   │   ├── core/                 ← estado, red, sesión, URL (?s=): sin DOM, compartido
│   │   ├── dominio/              ← reglas de negocio compartidas: sin DOM
│   │   └── components/<p>/       ← componentes transversales (los usan varias vistas) + all.ts
│   ├── styles/                   ← _tokens.scss, _mixins.scss, app.scss (solo light DOM)
│   ├── utils/build.ts            ← build (ver 02)
│   └── vendor/iswc-base/         ← tools del kit al SHA del pin (tools/, build/). NO se edita
├── view/
│   └── <vista>/                  ← SOLO VISTAS: index.html, README.md y los recursos de la página
│                                   (nada de componentes ni de lógica: ver nueva-vista)
├── demo/                         ← EL PLAYGROUND, en la RAÍZ del repo (regla de vistas y demo, 10-dic-2026):
│   ├── index.html                ← la página: <iswc-doc-demo> + el módulo compartido del kit
│   ├── manifest.json             ← el catálogo: [{ "tag", "file" }] (iswc-preview/v1)
│   ├── <vista>/index.html        ← cada vista aislada, con datos de muestra
│   └── components/<p>-galeria.ts ← (opcional) el puente al módulo del kit
├── scripts/
│   ├── build/                    ← build-scss.mjs
│   ├── gate/                     ← run-test-all, gate-cooldown, test-health, sync-*, e2e/{run,servidor,harness}
│   ├── vendor/                   ← vendor-iswc-tools.mjs
│   └── calidad/ · diagnostico/ · migraciones/   ← (opcionales) scripts de mantenimiento
├── tests/<area>/*.test.ts        ← pruebas (plataforma, componentes, vistas, e2e…)
├── specs/                        ← README, FOUNDATION, W2H, especificar-what, foundation/, iswc/
└── dist/cdn/                     ← artefactos del build; se versionan (es lo que sirve el hosting)
```

Todas las apps comparten este árbol. Avatar y Jeff-Aporta son la referencia. Cada componente —en `src/js/components/<p>/` (transversales) o en `src/js/components/<p>/<vista>/` (los de una vista)— son cuatro archivos con el nombre del tag:

```
<tag>.ts · <tag>.scss · <tag>.md · <tag>.json
```

## Reglas de ubicación

| Pieza | Va en | Nunca en |
| --- | --- | --- |
| Lógica con DOM (pintar, emitir) | componente `.ts` | `core/`, `dominio/` |
| Lógica sin DOM de una vista | `src/js/core/` o `src/js/dominio/` | `view/` (nunca) |
| Lógica sin DOM compartida | `src/js/core/` o `src/js/dominio/` | una vista |
| Tipos y schemas | `src/js/consts/schemas/*.schemas.ts` | junto a la lógica (`type` sueltos) |
| Componente de una vista | `src/js/components/<p>/<vista>/` | `view/` (nunca), otra vista |
| Componente de varias vistas | `src/js/components/<p>/` | una vista |
| Estilos de componente | `.scss` hermano | el `.ts` (`<style>`, constantes CSS) |
| Estilos de página | `src/styles/app.scss` | — |
| Código del kit | `src/vendor/iswc-base/` (vendorizado) | editado a mano |

El prefijo `<p>` es el de la app (`paty`, `docs`, `mia`…): minúsculas, sin guiones, igual en todos sus tags.

## La regla de vistas y demo (autor, 10-dic-2026)

1. **`view/` contiene SOLO vistas**: cada carpeta dentro de `view/` es una vista y tiene `index.html`.
   En `view/` no se define ningún componente (ni `.ts`/`.scss` de componente, ni `components/`, ni `utils/`).
2. **El playground vive en `demo/`, en la raíz del repo**: `demo/index.html` (la galería compartida del
   kit) + `demo/manifest.json` (el catálogo `iswc-preview/v1`) + `demo/<vista>/index.html` (cada vista
   aislada, con datos de muestra). El playground presenta **todos** los componentes, **incluidas las vistas**.
3. Si el repo tenía la galería en la raíz (`index.html`), esa página pasa a `demo/index.html` y la raíz
   **redirige** a `demo/` conservando `?s=` y el ancla.
4. Lo que se guarda en la web es lo único que se publica: los pines siguen siendo por CDN con SHA y no
   queda nada en `dist/cdn/view/…`.

Los guardianes de la regla (`W-VD-01..05`) están en
[[17-demo-compartida|17-demo-compartida.md]] y en `specs/foundation/20-componentes-y-vistas.md`.
