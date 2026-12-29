# src/cdn/build — las herramientas de construccion

Lo que usa el build para convertir el repo en lo que se publica: el conversor de apps, el
generador de bundles, el resolutor de alias y el sellador de assets.

## Piezas

- `construir-app.ts` — el conversor: de una app (HTML + JS) a una app que se sirve sola, con su
  registrador, sus hojas y su `build-stamp.json`.
- `precarga-boot.ts` — la precarga de cada página, que `construir-app.ts` deja al final de `boot.js`: el HTML queda corto.
- `plugin-lib.ts` — lo común del build de los kits que son plugins (ui y data): el sello del manifiesto de la demo, `zod` por
  la URL del kit y la base de los íconos.
- `contrato-rendimiento.ts` — el guardián del contrato de rendimiento (src/cdn/loader.md §CONTRATO de
  rendimiento): mira lo publicado (`dist/cdn/`) y los HTML de la app y devuelve los incumplimientos (sin
  hash, sin precarga, con cascadas, rutas que no existen). Lo usan el kit y cualquier app.
- `bundle-kit.ts`, `bundle-min.ts` — los bundles del kit y el minificado.
- `alias.ts` — el alias `@jeff-aporta/iswc-base/` y el `iswc:css`.
- `css-virtual.ts` — el plugin de esbuild que resuelve `iswc:css`.
- `asset-url.ts` — las URLs de assets (con `?v=` si el origen es mutable).
- `stamp-hashes.ts` — el sello de hashes (`asset-hashes.json`).
- `graph.ts` — el grafo de dependencias entre componentes.
- `json.ts` — como se escribe un JSON (minificado en `dist/`, legible en `src/`).

## Reglas

- Cada modulo tiene su `*.schemas.ts`: el contrato, validado con zod.
- Nada de rutas absolutas: todo se resuelve desde la raiz del repo.
- El conversor no inventa: si la app declara una dependencia, se cumple; si no, no se agrega.
- Los JSON que se publican salen minificados (ver `json.ts`).

## Guardianes

- `agents/tests/gobernanza/construir-app.test.ts` — el conversor cumple su contrato.
- `agents/tests/gobernanza/plugin-lib.test.ts` — los tres pasos del build de un plugin; repetirlos no cambia nada.
- `agents/tests/gobernanza/alias-imports.test.ts` — el alias y el import map son los del kit.
- `agents/tests/gobernanza/json-minificado.test.ts` — lo publicado, minificado.
