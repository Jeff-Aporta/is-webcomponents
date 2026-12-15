---
title: ISWC
tags: [iswc-base, raiz]
aliases: [README, readme]
---

# ISWC

Galería de [Web Components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components) vanilla de ISWC (`iswc-*`).

Nombre del kit: **`iswc-base`**. El repo de GitHub conserva por ahora su nombre en las URLs (se renombrará coordinado con las apps); fuera de una URL el kit siempre es `iswc-base`.

## Para agentes

- [[transversales/iswc-full/base/is-webcomponents/AGENTS|AGENTS.md]] — las reglas vigentes, en corto. Léelo antes de tocar nada.
- [[transversales/iswc-full/base/is-webcomponents/INDICE|INDICE.md]] — el índice de todos los documentos del kit, generado.
- [[constitution|agents/specs/constitution.md]] — lo que no se negocia.

## Demo (GitHub Pages)

**https://jeff-aporta.github.io/is-webcomponents/**

## Uso local

```bash
deno install
deno task dev
```

Abre `http://127.0.0.1:8391/`.

## CDN (build)

```bash
deno install
deno task build
```

Artefactos en `dist/cdn/` (`{categoria}/{tag}.min.mjs` + `.min.css`, `core/loader.min.mjs`, `is-base.min.css`).

Medir la carga de una página (Edge headless: tiempos, ráfagas, duplicados, web vitals y SEO):
`deno task medir -- --url=<url> [--warm] [--throttle] [--seo] [--corridas=5] [--json=<ruta>]`; detalle en `agents/specs/cdn.md` §Medir la carga.

**npm: preparado, no publicado.** El build escribe el `package.json` de la raíz (`@jeff-aporta/iswc-base`, versión
provisional `0.0.0-<yyyymmdd>.<sha7>`, `exports` hacia `dist/cdn/`) y `deno task npm:pack` arma el tarball en
`.tmp/npm/` sin publicar nada. Hoy el kit se consume por CDN (import map a jsDelivr@sha); cuando se publique, el mismo
especificador `@jeff-aporta/iswc-base/<ruta>` resolverá por `node_modules`. Detalle en `agents/specs/cdn.md` §npm.

## Scripts deterministas (apps y LIBs)

El kit trae los COMANDOS con los que se fundan y se separan las apps y las LIBs (plugins): el agente ejecuta
comandos y verifica; no arma el esqueleto a mano.

```bash
# Crear una APP (con vistas y su shell)
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-app.mjs <carpeta> --prefijo=<p> --titulo="<t>"

# Crear una LIB (plugin: publica componentes, sin vistas)
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs <carpeta> --prefijo=<p> --titulo="<t>" --repo-lib=<dueño/repo>

# Mover dominios del núcleo a una LIB (copia, borra del núcleo, reescribe imports, registra tags y galería)
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs --base <iswc-base> --plugin <carpeta> --dominios <a,b> [--sha-plugin <sha40>]

# Calibrar: ¿la estructura de esta LIB es la misma que la de la referencia?
deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/comparar-estructura.mjs --referencia <dir> --candidato <dir>
```

Detalle: [`agents/skills/iswc-foundation/references/18-crear-lib.md`](agents/skills/iswc-foundation/references/18-crear-lib.md) (lib)
y [`17-protocolo-plugins.md`](agents/skills/iswc-foundation/references/17-protocolo-plugins.md) (separar componentes).

## Estructura

| Ruta | Contenido |
|------|-----------|
| `src/components/` | Fuentes por categoría (`actions`, `feedback`, `helpers`, …) |
| `src/styles/` | Tokens (`is-base.css`) y shell |
| `src/assets/iconify/` | Íconos Iconify que el kit usa (`deno task icons`); el build los publica en `dist/cdn/assets/iconify/`; el resto, API de Iconify |
| `dist/assets/` | Favicon, playlist y material de demos |
| `agents/skills/iswc-base/` | Guía para agentes IDE (CDN-first) — fuente en raíz, se copia a `dist/cdn/skills/` en el build |
| `agents/skills/iswc-foundation/` | El estándar de las apps y LIBs ISWC: plantillas (`templates/`, `templates-lib/`) y los scripts que las crean (`tools/`) |
| `src/components/**/*.md` | Docs LLM por módulo / categoría — raw bajo `…/main/src/components/` |
| `src/manifest.ts` | Índice de la galería |
| `AGENTS.md` | Carta de leyes + guía para agentes (único diario en raíz) |
| `robots.txt` | Crawl de GitHub Pages (`Allow: /`) |
| `agents/scripts/` · `dist/cdn/` · `agents/tests/` | Build, CDN, invariantes (`*.test.mjs` commiteados) |

## Agentes / LLM (CDN)

No hay publicación npm aún: el kit se consume por **CDN jsDelivr**. En cada preview, `<iswc-cdn-snippet>` muestra los enlaces y un prompt CDN-first.

```
Usa el kit ISWC solo por CDN (jsDelivr), sin npm ni npx.
Bootstrap: `loader.min.mjs` + `L.load(tags de la vista)`. Sin `all.min.js` ni bundles de categoría.
Reutiliza tags iswc-* existentes; no reinventes botones, dialogs, tablas, charts, toasts ni iconos.
Antes de inventar API: lee [`agents/specs/componentes.md`](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md) (índice global) y el `.md` del módulo.
```

Docs raw: [índice componentes](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/componentes.md) · [catálogo de errores](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/lessons.md) · skill en `agents/skills/iswc-base/SKILL.md`.

## Licencia

Uso interno ISWC / Jeff-Aporta salvo indicación contraria.
