# 30 — Galería y estilos de la LIB

> Alcance: la galería (la SPA de la demo) y los estilos propios de la LIB. Fuera: el comportamiento de cada
> componente (sus `.md`) y el registro de tags (spec `20`).

## 1. Propósito (WHAT)

La galería de una LIB (plugin) es su demo: una ficha por componente (`iswc-preview/v1`), el catálogo en la barra
lateral y el estado en la URL (`?s=`). La LIB no reimplementa la galería: usa la del kit (`<iswc-doc-demo>` +
`montarGaleria`) y le aporta solo su catálogo (`view/demo/manifest.json`).

Los estilos propios (tokens, mixins, hoja de la app) viven en `src/styles/`; los parciales del kit se vendorizan
al pin (`deno task vendor:scss`).

## 2. Requisitos WHAT

- [W-GAL-01] La galería se monta con el shell del kit (`<iswc-doc-demo>`) y `montarGaleria`, con el catálogo de la
  LIB (`view/demo/manifest.json`); la LIB no pinta su propia galería.
- [W-GAL-02] El estado de la galería viaja en `?s=` (JSON en base64url, sin relleno): el componente abierto y si
  los paneles están compactados. Un enlace conserva el estado.
- [W-GAL-03] La galería es la raíz de la LIB (`index.html`); `view/demo/index.html` redirige allí.
- [W-GAL-04] Cada componente de la LIB tiene su ficha `iswc-preview/v1` en `view/demo/manifest.json` (con `?v=`).
- [W-EST-01] Los colores de la LIB salen de tokens `--iswc-*`; nunca hex literales.
- [W-EST-02] La fuente se define en `:root` (`--iswc-font-sans`), nunca dentro de `[data-palette="…"]`.

## 3. Verificación

- `deno task build` publica la demo y el manifiesto del plugin (`dist/cdn/plugin.json`).
- `deno task test:all` en verde.
