# CRM

App de web components (vanilla, sin framework) sobre el kit
[iswc-base](https://github.com/Jeff-Aporta/is-webcomponents), creada con `create-iswc-app`.

```bash
deno install
deno task build
deno task serve        # http://127.0.0.1:4310/
```

- Galería de componentes: `/view/demo/`.
- Vista de ejemplo aislada: `/view/hola/`.
- Agentes: [`AGENTS.md`](AGENTS.md). Specs: [`specs/`](specs/README.md).
- **Montar el CRM en otra empresa (tenant): [`docs/MONTAJE-EMPRESA.md`](docs/MONTAJE-EMPRESA.md)** — guia del kit:
  `iswc-base/skills/iswc-crm-foundation/SKILL.md`.
- El CRM como plugin del kit (otra app lo monta): [`specs/loader-plugin.md`](specs/loader-plugin.md) y el ejemplo
  real [`examples/plugin-externo/index.html`](examples/plugin-externo/index.html).

## El build (y el contrato de rendimiento)

El build es el del kit: `deno task build` → `src/utils/build.ts` → `construirApp` del kit (desde la URL del pin, el
MISMO SHA que `src/js/iswc.ts`).

| Paso | Qué deja |
| --- | --- |
| `icons` · `build:scss` | los iconos que usa la app y el CSS de `src/` y `view/` en `.tmp-scss/` |
| `construirApp` | `dist/cdn/**/*.min.mjs` con splitting (`_chunks/chunk-<hash>.mjs`), `deps.json`, el registrador `crmLoader.min.mjs` y el bloque `<template data-iswc="precarga"></template>` de cada HTML (import map, `modulepreload` del cierre del kit y de la app, hojas base sin bloquear, loader y registrador) |
| `?v=` | lo pone el build (hash de contenido en `dist/cdn/asset-hashes.json`); no se escribe a mano |
| `completarManifiesto` | `version`, `ruta` (el repo es un monorepo), `vistas` y el contrato de rendimiento (`deps`, `chunks`, `hashes`) en `dist/cdn/plugin.json` |

El CRM cumple el **contrato de rendimiento** del kit (el mismo que cumple un plugin que otra app carga con
`iswcLoader.cargarPlugin`; el contrato está en `src/cdn/loader.md` §CONTRATO de rendimiento del kit):

- **Precarga cerrada**: cada HTML precarga el cierre del shell crítico y de la app; el módulo que el HTML importa
  al arrancar (`src/js/kit-tags.ts`) va en el `app` de cada página, para que su `import()` no sea un nivel de red.
- **Sin cascadas**: ningún módulo de la app se carga por `<script>` sin `modulepreload` previo.
- **Hash de contenido**: el manifiesto publica `hashes` (el hash de lo que se publica), `deps` (el cierre de cada
  tag) y `chunks` (la lista completa), para que quien lo carga lo precargue de una vez y lo cachee por SHA sin
  revalidar.
- **Primer pintado sin JS**: el splash está en el `<head>` y `boot.js` (script plano) pone el tema antes de
  pintar; su estilo va en `styles/app.css`, que bloquea el primer pintado a propósito (el splash debe verse con
  su aspecto, no en blanco).
- **Paleta de marca como plugin**: `src/palettes/crm-riogo24.json` se publica en `dist/cdn/palettes/` y se declara
  en el manifiesto; otra app la carga y la cachea igual que el resto. El prefijo `crm-` evita que choque con la
  paleta de la misma marca publicada por otra app.

El guardián es `tests/plugin/contrato-rendimiento.test.ts`: falla si el manifiesto no trae hash, si no declara el
cierre o si un HTML carga un módulo sin precargar.

### Montarlo como plugin desde otra app

El repo es un monorepo, así que la carpeta publicada no es la raíz: el manifiesto declara `ruta` y quien lo carga la
dice:

```js
const crm = await iswcLoader.cargarPlugin({
  usuario: 'Jeff-Aporta',
  repo: 'crm',
  sha: '<commit de 40 hex>',
  ruta: 'front-crm/dist/cdn/',   // monorepo: la carpeta publicada dentro del repo
  tipo: 'todo',
  tags: ['crm-chat'],
});
```

## Publicación en GitHub Pages

La app se publica en **<https://jeff-aporta.github.io/crm/>**. El front es esta carpeta; el sitio que se sube lo
arma `deno task pages` (lo mínimo que la app necesita en la raíz del sitio).

```bash
deno task build     # iconos + SCSS + el build del kit → dist/cdn/ (esto es lo que se versiona)
deno task pages     # arma .pages/: index.html, dist/cdn, assets, .nojekyll y 404.html
```

El workflow [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) hace esas dos cosas y sube el sitio a
Pages (`actions/configure-pages` + `upload-pages-artifact` + `deploy-pages`). Se dispara con cada `push` a `main`
que toque `front-crm/`, y también a mano («Run workflow»).

**La primera vez hay que activar Pages en el repo** (Settings → Pages → Source: *GitHub Actions*), o por API:

```bash
gh api --method POST repos/Jeff-Aporta/crm/pages -f build_type=workflow
```

### Rutas y carpeta

La app **no tiene rutas**: es una sola página y lo que se ve viaja en la query `?s=<base64url>` (el JSON del estado
en base64url). GitHub Pages sirve el repo en un SUBDIRECTORIO (`/crm/`), así que:

- Todos los recursos son **relativos** (`./dist/cdn/...`, `./assets/...`): el `<base>` lo fija el arranque de
  `index.html` con la carpeta donde vive la app, así que nada se pide en la raíz del dominio.
- Las URLs son `<carpeta>/?s=<base64url>`: `core/rutas.ts` sabe dónde está la app (`baseApp()`). El mapa completo de
  vistas y enlaces está en [`specs/rutas.md`](specs/rutas.md).
- Las rutas viejas por path (`/chat`, `/chat/<id>`…) se entienden igual y se convierten a `?s=` al entrar (sin
  recargar): un enlace guardado antes no se rompe.
- `404.html` (copiado al sitio por `deno task pages`) es la red de seguridad: Pages NO reescribe rutas, así que una
  ruta que no es un archivo cae ahí, guarda la ruta y vuelve a la raíz de la app, que la recupera al arrancar.
- `.nojekyll` (fichero vacío) desactiva Jekyll, que se comería los `_chunks` del build.

### Dónde está el API

El API **no** se sirve desde Pages (es el servicio de Deno + DER). El front lo apunta con `window.CRM_API`,
definido en el `<head>` de `index.html` y **se cambia sin recompilar** (se edita esa línea y se recarga):

```html
<script>
  window.CRM_API = window.CRM_API || '';   // '' = el puerto 8431 del mismo host (por defecto)
</script>
```

La prioridad es: `?api=https://.../api` en la URL > `window.CRM_API` > el puerto 8431 del mismo host
(`core/sesion.ts` → `baseApi()`).

Ojo: una página https (GitHub Pages) no puede llamar a un certificado autofirmado ni a una dirección privada, así
que el API tiene que estar en una URL **pública con TLS válido** (el VPS sirve hoy con un certificado autofirmado
por IP: no sirve tal cual).
