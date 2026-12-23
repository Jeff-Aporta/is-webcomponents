---
name: tour-deploy
description: "El tour que se corre antes y despues de cada push a main: que comprueba (bundles criticos, catalogo de demos y consola del navegador), que se hace cuando sale en rojo y los antipatrones que lo rompen."
disparadores:
  - tour pre-push
  - tour post-push
  - prepush
  - postpush
  - 404 en github pages
  - el push da 404
---

# RUNBOOK: el tour pre-push y post-push

**Estado**: ACTIVO (obligatorio antes y después de cada push a `main`).
**Por qué**: GitHub Pages servía 404s (las rutas de fuente TS de `src/components/<cat>/*.preview.js`
no se sirven). El tour los detecta ANTES del push (en local) y confirma DESPUÉS (contra lo publicado).

> Este runbook se rescató del historial de la campaña `types-strong-2026` (cerrada), donde vivía como
> checkpoint. El tour y sus tareas (`prepush`, `postpush`) siguen vivos en `deno.json`.

## TL;DR

- Antes del push: `deno task prepush` (levanta `serve.mjs` en local y ejecuta `tour-deploy.mjs --local`).
- Después del push: `deno task postpush` (`tour-deploy.mjs --remote` contra `jeff-aporta.github.io/is-webcomponents`).
- Si el tour sale rojo (cualquier 404), **no se hace push** hasta corregir.

## Tres capas del tour

### Capa 1 — HEAD checks (binarios)

`agents/scripts/tour-deploy.mjs` hace `HEAD` contra cada bundle crítico:

```javascript
const CRITICAL_PATHS = [
  'index.html',
  'dist/cdn/core/loader.min.mjs',
  'dist/gallery-app.min.js',
  ...SCRIPTS_BUNDLES.map(s => `dist/scripts/${s}.min.js`),
  ...PAGES_BUNDLES.flatMap(p => [`dist/pages/${p}.min.js`, `dist/pages/${p}.json`]),
  'dist/cdn/skills/iswc-base/PROMPT.md',
];
```

Estas listas se sincronizan con `bundle-scripts.mjs`: si se añade un script o una página nueva, se
actualizan **las dos**.

### Capa 2 — Catalog walk

Descubre todos los `*.preview.min.js` en `dist/previews/<cat>/`, los mapea a `<tag>` y hace
`GET ?s=<base64(component:tag)>` para cada uno. Cualquier 404 indica una demo que falla.

```javascript
function discoverPreviews() {
  const out = [];
  for (const cat of readdirSync('dist/previews', { withFileTypes: true })) {
    if (!cat.isDirectory()) continue;
    const catDir = join('dist/previews', cat.name);
    for (const f of readdirSync(catDir)) {
      if (!f.endsWith('.preview.min.js')) continue;
      const tag = `is-${f.replace(/\.preview\.min\.js$/, '')}`;
      out.push({ category: cat.name, tag });
    }
  }
  out.sort((a, b) => a.tag.localeCompare(b.tag));
  return out;
}
```

### Capa 3 — Browser real (pendiente)

Capturar los errores de consola con Playwright/Stagehand. Para añadirlo:
1. Sustituir `fetchDemo()` por `page.goto(...)` + `page.on('console', ...)`.
2. Mantener el catálogo de demos como fuente de verdad.

## Hook al flujo de trabajo

| Comando | Cuándo | Qué hace |
|---|---|---|
| `deno task prepush` (alias de `tour:local`) | Antes de `git push origin main` | Levanta `serve.mjs` local (puerto 8491) y ejecuta el tour HEAD + catalog walk |
| `deno task postpush` (alias de `tour:remote`) | Después de `git push origin main` (esperar ~90 s por la cache de GH Pages) | Ejecuta el tour contra `jeff-aporta.github.io/is-webcomponents` |
| `deno task bundle` | Antes de cualquier push | Regenera `dist/scripts/`, `dist/pages/`, `dist/previews/` y `dist/cdn/skills/` |
| `deno task test:all` | Antes de cualquier push | Typecheck + tests + auditoría |

## Diagnóstico de fallos frecuentes

| Síntoma | Causa probable | Fix |
|---|---|---|
| `FAIL dist/scripts/<x>.min.js (404)` | `bundle-scripts.mjs` no se corrió | `deno task bundle` |
| `FAIL dist/pages/<x>.min.js (404)` | Página agregada sin bundle | Añadir `<x>` al array `pages` de `bundle-scripts.mjs` |
| `FAIL dist/previews/<cat>/<tag>.preview.min.js (404)` | El preview no se bundleó | Verificar que `bundle-scripts.mjs` lo detectó (revisar el log) |
| `FAIL dist/cdn/skills/.../PROMPT.md (404)` | La skill no se copió | Verificar el copiado de `skills` en `build.mjs` |
| `FAIL index.html (404)` | Árbol de trabajo sucio o rama equivocada | `git status` y `git checkout main` |
| La cache devuelve la versión vieja | La cache de GH Pages tarda 1-3 min | Re-ejecutar después de 90 s |

## Antipatrones (NO hacer)

- NO añadir `?v=Ticks` ni similar al URL del fetch (rompe el tour-script).
- NO usar `Promise.all` en el catalog walk (golpea GH Pages con N peticiones simultáneas → throttle).
- NO saltarse el tour «porque ya sé que está verde»: la fuente del bug es precisamente el bypass.
- NO hacer push sin `deno task prepush` previo.

## Pendiente

- [ ] Capa 3: integrar `@browserbasehq/stagehand` (ya instalado) para la captura real de errores de consola.
- [ ] Capa 4: comparar capturas antes/después (deriva visual).
- [ ] Crear `agents/tests/gobernanza/tour-deploy.test.ts` con fixtures que simulan `fetch` para CI.
- [ ] Integrarlo en CI (`.github/workflows/deploy.yml`, paso pre-push + post-deploy).
