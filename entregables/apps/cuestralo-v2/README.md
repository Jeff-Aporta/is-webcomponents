# Muéstralo v2

App de web components (vanilla, sin framework) sobre el kit
[iswc-base](https://github.com/Jeff-Aporta/is-webcomponents), creada con `create-iswc-app`.

```bash
deno install
deno task build       # hornea app.config.json y compila a dist/cdn/
deno task serve       # http://127.0.0.1:4320/
```

## El build (y el contrato de rendimiento)

El build es el del kit: `deno task build` → `scripts/build/build-app.ts` → `src/utils/build.ts` →
`construirApp` del kit (desde la URL del pin, el MISMO SHA que `src/js/iswc.ts`).

| Paso | Qué deja |
| --- | --- |
| `build:scss` | el CSS de `src/` y `view/` en `.tmp-scss/` |
| `construirApp` | `dist/cdn/**/*.min.mjs` con splitting (`_chunks/chunk-<hash>.mjs`), `deps.json`, el registrador `m2Loader.min.mjs` y el bloque `<template data-iswc="precarga"></template>` de cada HTML (import map, `modulepreload` del cierre del kit y de la app, hojas base sin bloquear, loader y registrador) |
| `?v=` | lo pone el build (hash de contenido en `dist/cdn/asset-hashes.json`); no se escribe a mano |
| `hornear` | el splash y la paleta de la app en el `<head>` (`index.html`), desde `app.config.json` |
| `publicar-plugin` | `dist/cdn/plugin.json` (manifiesto `iswc-plugin/v1`) y `dist/cdn/palettes/<nombre>.json` |

La app cumple el **contrato de rendimiento** del kit (el mismo que cumple un plugin que otra app carga con
`iswcLoader.cargarPlugin`; el contrato está en `src/cdn/loader.md` §CONTRATO de rendimiento del kit):

- **Precarga cerrada**: cada HTML precarga el cierre del shell crítico y de la app; el módulo que el HTML
  importa al arrancar (`src/js/kit-tags.ts`) va en el `app` de cada página, para que su `import()` no sea un
  nivel de red.
- **Sin cascadas**: ningún módulo de la app se carga por `<script>` sin `modulepreload` previo.
- **Hash de contenido**: el manifiesto publica `hashes` (el hash de lo que se publica), `deps` (el cierre de
  cada tag) y `chunks` (la lista completa), para que quien lo carga lo precargue de una vez y lo cachee por
  SHA sin revalidar.
- **Primer pintado sin JS**: el splash va en el `<head>` (CSS en línea) y `boot.js` pone el tema antes de
  pintar; la hoja de la app no bloquea el primer pintado.
- **Paleta de marca como plugin**: `apps/palettes/riogo24.json` se publica en `dist/cdn/palettes/` y se
  declara en el manifiesto; otra app la carga y la cachea igual que el resto.

El guardián es `tests/contrato/contrato-rendimiento.test.ts`: falla si el manifiesto no trae hash, si no
declara el cierre o si un HTML carga un módulo sin precargar.

## La app

- La app es Rio Go 24: su configuración (app, servidor, modo, layout, paleta y tema) está en
  [`app.config.json`](app.config.json) y se hornea en el build. Para la app de demostración:
  `deno task build:app apps/demo.config.json`.
- Galería de componentes: `/view/demo/`.
- Vistas aisladas (QA): `/view/catalogo/`, `/view/carrito/`, `/view/checkout/`, `/view/pedido/`, `/view/reserva/`.
- El carrito y los pedidos son la MISMA vista: arriba lo que va a pedir, abajo el historial. El
  perfil (iniciar sesión, datos, tema y configuración) vive en el botón de perfil, en el riel o en la barra.
- El layout del shell es EXCLUSIVO y la navegación tiene UNA sola regla: en el ancho (60em o más) está
  solo el riel (el logo —que abre la vista principal—, las categorías y, abajo, el contacto, el carrito y
  el perfil) y NO hay hamburguesa ni cajón: todas las opciones están en el riel. En el estrecho (menos de
  60em) están la barra superior (la marca) y la barra inferior de navegación (la vista principal, las
  categorías, el contacto, el carrito y el perfil); la hamburguesa con su cajón aparece SOLO si las
  opciones NO caben en la barra inferior (si caben todas, no hay hamburguesa). El carrito se ve una sola
  vez en cada tamaño.
- La app NO tiene rutas: es una sola página y lo que se ve viaja en la query `?s=<base64url>` (el producto
  abierto, la sección, el carrito). Un enlace se copia y se pega tal cual, sin que el servidor tenga que
  reescribir nada. Las rutas viejas (`/producto/<id>`, `/carrito`…) se convierten solas al entrar.
- La MARCA (paleta `riogo24`, amarillo `#f0a818` sobre negro `#181818`, tema oscuro por defecto) es de la
  app: sus semillas viven en [`apps/palettes/riogo24.json`](apps/palettes/riogo24.json) y el build las
  hornea en `src/js/core/app-config.gen.ts` y en el `<head>` de `index.html` (ganan al azul por defecto
  del kit). Además la app se publica como PLUGIN de sí misma: `dist/cdn/plugin.json` (manifiesto
  `iswc-plugin/v1`) y `dist/cdn/palettes/<nombre>.json`, en las rutas fijas que lee
  `iswcLoader.cargarPlugin({ usuario, repo, sha })`. Si el loader todavía no tiene esa capa, la app
  sigue con su marca en línea (nunca se queda sin color).
- Agentes: [`AGENTS.md`](AGENTS.md). Specs: [`specs/`](specs/README.md).
