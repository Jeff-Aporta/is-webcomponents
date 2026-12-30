# `iswcLoader` (`loader.min.mjs`)

Entry CDN liviano del kit. Carga solo lo pedido, con pin, mirrors y anti-redundancia.

## Rutas

| Artefacto | Path |
| --- | --- |
| Fuente (núcleo, capa 1) | `src/cdn/loader.ts` |
| Capa 2 (al primer uso) | `src/cdn/loader-{sheets,store,mirrors,pages,ref,hashes,autoload,plugin,plugin-externo}.ts` |
| Planificador | `src/cdn/load-plan.ts` |
| Este doc | `src/cdn/loader.md` |
| Publicado | `dist/cdn/core/loader.min.mjs` (núcleo) · `dist/cdn/core/loader-<x>.min.mjs` (capa 2) · `dist/cdn/core/loader.md` |
| Raw | `https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md` |
| CDN | `https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/dist/cdn/core/loader.min.mjs` |

Skill de instalación: [`agents/skills/is-cdn-install/SKILL.md`](../../agents/skills/is-cdn-install/SKILL.md).

Nombre: el kit es **`iswc-base`**; en las URLs va el nombre real del repo en GitHub (`REPO_GITHUB` de `src/core/cdn-ref.ts`). El loader reconoce un pin con cualquiera de los nombres del repo.

## Dos capas (F4, plan D7)

| Capa | Módulo | Qué hace | Cuándo se pide |
| --- | --- | --- | --- |
| 1 | `core/loader.min.mjs` (≤ 8 KB br) | catálogo, host/pin, `load`/`ensure`/`has`/`getLoaded`, anti-redundancia, `registerApp`, inferencia por extensión, precarga del cierre (`deps.json` → `modulepreload`), `is-base.min.css` por `<link>` | siempre |
| 2 | `core/loader-sheets.min.mjs` | `sheets.*` (Cache Storage + adoptedStyleSheets), `loadPageStyles` | `sheets.install/warm*`, `registerApp` (instala la caché), `loadPageStyles` |
| 2 | `core/loader-store.min.mjs` | `asset-store` (IndexedDB), `syncHashMemory` | en reposo y solo con mapa embebido (vendor); nunca en el arranque |
| 2 | `core/loader-mirrors.min.mjs` | cadena jsDelivr → githack → Pages, sticky, reintentos | solo si la raíz primaria falla, o sin raíz (`preferSelf: false` sin host); `listBases`/`fallbackBases` |
| 2 | `core/loader-pages.min.mjs` | `loadPageModules` | `loadPageModules` |
| 2 | `core/loader-ref.min.mjs` | `resolveRef` (API de GitHub) | solo sin pin y con espejos que lo necesiten; con pin, `BOOT_HOST` o `self` nunca |
| 2 | `core/loader-hashes.min.mjs` | `asset-hashes.json` en diferido (`?v=`) | solo en orígenes mutables (Pages/local), en `loadPageModules`/`loadPageStyles`/`assetUrl` |
| 2 | `core/loader-autoload.min.mjs` | autoloader opcional: `observar()` (MutationObserver) y `listos(raiz)` (`allDefined`) | `observar`/`listos` |
| 2 | `core/loader-plugin.min.mjs` | enrutador de plugins: `loadPlugin()` (componentes de OTRA app por repo + SHA + prefijo) y el REGISTRO del kit (`plugins.json`: qué plugin trae cada tag) | `loadPlugin`, un tag de plugin |
| 2 | `core/loader-plugin-externo.min.mjs` | `cargarPlugin()`: app externa por usuario + repo + SHA (componentes, paletas, herramientas); rutas fijas, caché por SHA; su forma declarativa (`[data-iswc-plugin]`) | `cargarPlugin`, `cargarDeclarativos` |

La API pública (`iswcLoaderShape`) no cambia de forma: cada método de capa 2 es un envoltorio `async` que hace
`import()` del módulo y le pasa el contexto del núcleo. Cambios de comportamiento:

- `load(...)` resuelve cuando los módulos del lote están **importados** (promesas de `import()`); no espera
  `whenDefined` de todo. `ensure(tag)` sí lo espera. `LoadResult` sigue siendo `{ loaded, skipped }`. Una app revela
  la página cuando su shell crítico está definido (`ensure`) y lo demás se «upgradea» al llegar.
- `sheets.install()` devuelve una **promesa** de la API de la caché (antes la API); `sheets.get()` sigue síncrono.
- Los hrefs sueltos de `load`, `ensure(tag, { href })`, `registerApp` y `loadPageModules` se cargan por extensión.

## El GATEWAY: `L.gateway` (el catálogo aglomerado y el enrutado por ruta)

El kit publica un **catálogo aglomerado** (`dist/cdn/catalogo.json`): todo el ecosistema en un fichero (plugin, repo,
pin SHA, raíz de CDN con el pin dentro, tags con su URL, vistas, layouts y rutas). El **gateway** lo lee una vez por
página y enruta: `ruta → app → vista → tags`. Capa 2 (`loader-gateway`, no pesa en el núcleo); fuente
`src/cdn/loader-gateway.ts`, contratos en `src/cdn/schemas.ts`, catálogo en
`src/cdn/build/catalogo.ts`.

```js
const L = globalThis.iswcLoader;

const catalogo = await L.gateway.catalogo();   // el catálogo (plugins, tags, vistas, layouts, rutas)
const res = await L.gateway.resolve('/panel'); // { ruta, app, vista, plugin, detalle, tags }
await L.gateway.load('/panel');                // registra el plugin y carga los tags de la vista
await L.gateway.routes();                      // [{ ruta, app, vista }, …] el mapa de rutas
```

- `catalogo(opts?)`: lee `catalogo.json` de la raíz del kit (una vez por página, memorizado). `opts.url` lo apunta a otro
  sitio.
- `resolve(ruta)`: qué app sirve la ruta, qué vista abre y qué tags necesita (sin cargar nada). `null` si nadie la sirve.
- `load(ruta, opts?)`: lo anterior, y además registra el plugin de la app (por repo, SHA y prefijo, **con el pin**) y
  carga los tags de la vista. `opts.hosts` sustituye la raíz de CDN de un plugin (desarrollo local y pruebas).
- `routes()`: el mapa de rutas del ecosistema.

**El kernel enruta y carga; la app sigue siendo dueña de su navegación** (el gateway no sustituye al router de la app:
lo alimenta). Plan y auditoría: `agents/specs/plan-ecosistema-plugins.md`.

## Plugins: `L.loadPlugin()` (el kit como enrutador)

`L.load('iswc-…')` carga los componentes del kit. Los de **otra app** (`crm-*`, `iswd-*`, `peon-*`…) no viven aquí: cada app
es dueña de los suyos y `loadPlugin` solo los **enruta**: dado su repo, su SHA y su prefijo, baja el manifiesto de esa
app, registra sus tags (como `registerApp`) y le enseña al autoloader su prefijo. iswc-base no conoce ningún componente
de los plugins. Capa 2 (`loader-plugin`, no pesa en el núcleo); fuente `src/cdn/loader-plugin.ts`, contratos en
`src/cdn/schemas.ts`.

```js
import { iswcLoader as L } from '@jeff-aporta/iswc-base/core/loader.min.mjs';

const diagramas = await L.loadPlugin({
  app: 'iswc-data-kit',                    // nombre estable; alias de import map `@iswc-data-kit/`
  repo: 'Jeff-Aporta/iswc-data-kit',        // GitHub dueño/repo  →  jsDelivr gh/<repo>@<sha>/dist/cdn/
  sha: '<commit de 40 hex>',               // pin obligatorio (nunca main, rama ni SHA corto)
  prefijo: 'iswdt-',                       // prefijo de sus tags, con guion final; nunca `iswc-`
  tags: ['iswdt-panel'],                    // opcional: cargarlos ya; sin él solo se registran
});
// → { app, repo, sha, prefijo, raiz, tags: [...], alias: { '@iswc-data-kit/': raiz } }
await L.ensure('iswdt-panel');             // un tag del plugin se pide igual que uno propio
await L.observar();                        // y el autoloader ya pide también los `iswd-*` que aparezcan
L.getPlugins();                            // los plugins registrados en esta página
```

Qué hace, en orden: (1) valida la petición (`TypeError` con el campo que falla); (2) **importa el loader propio de la app**,
`<prefijo sin guion>Loader.min.mjs` (`iswd-` → `iswdLoader.min.mjs`), de `gh/<repo>@<sha>/dist/cdn/`: jsDelivr → githack con el
mismo SHA (con `host` alterno, solo ese origen: desarrollo y pruebas); (3) ese loader, generado por el build de la app con
las mismas optimizaciones del kit (chunks, `.min.mjs`, hashes, `?v=`, espejos), resuelve **sus propias rutas** respecto a su
`import.meta.url` y se registra con `iswcLoader.registerApp`; (4) `loadPlugin` lee de `getAppComponents()` los tags que quedaroncon el prefijo y se lo enseña al autoloader (`observar()` pide los `<prefijo>*` al verlos); (5) si hay `tags`, los carga ya.
**El kit solo enruta**: no conoce rutas, manifiestos ni archivos de la app, y la versión de la app no depende de la del kit.

Reglas: una página usa **una versión por app** (misma petición = misma promesa; otro SHA para la misma app, un prefijo ya
tomado o un tag ya registrado por otro módulo fallan con mensaje claro); un fallo deja la app libre para reintentar. Un
plugin importa el kit por el alias `@jeff-aporta/iswc-base/` del import map de la **página** (una sola instancia del kit).

### Plugins del ecosistema: un tag de plugin se pide como uno del kit (`L.load('iswc-meta-list')`)

El kit reparte sus dominios en plugins (`iswc-ui-kit`, `iswc-data-kit`, `iswc-docs-kit`) y **los tags no cambian de nombre**:
`iswc-meta-list` sigue siendo `iswc-meta-list`, aunque viva en el plugin de datos. Como el núcleo no puede importar un
plugin, el loader resuelve esos tags por el **REGISTRO del kit** (`dist/cdn/plugins.json`): qué plugin trae cada tag, de qué
repo y con qué SHA. El registro se pide **una vez por página y solo cuando hace falta** (un tag que no está en el catálogo
del kit); el resto de la página no lo nota.

```js
await L.load('iswc-meta-list');    // el loader ve el tag en el registro, carga el plugin y su tag
await L.ensure('iswc-ag-grid');     // lo mismo con `ensure` (define el elemento y espera)
```

Qué hace: (1) el tag no está en el catálogo del kit ni entre los tags ya registrados → se pide `plugins.json` (en la raíz
del CDN del kit, con su `?v=` si el origen es mutable); (2) el registro dice de qué plugin es (repo, SHA de 40 hex y
prefijo) → el enrutador importa el loader de ese plugin (`loadPlugin`), que registra sus tags; (3) el tag se carga como
cualquier otro. Un tag que no está en el registro responde como siempre (`load` falla con «desconocido»; `ensure` responde
`false`).

**Tags que no empiezan por el prefijo del plugin.** Los plugins del ecosistema registran tags `iswc-*` (el kit no renombra
tags) pero su registrador tiene su propio prefijo (`iswdtLoader.min.mjs`). Por eso `loadPlugin` acepta `registra`: la lista
de tags que registra el plugin. Sin ella, el enrutador solo reconoce los tags que empiezan por el prefijo.

```js
await L.loadPlugin({
  app: 'iswc-data-kit', repo: 'Jeff-Aporta/iswc-data-kit', sha: '<40 hex>', prefijo: 'iswdt-',
  registra: ['iswc-meta-list', 'iswc-ag-grid'],   // los tags que registra (no empiezan por `iswdt-`)
});
```

Si el plugin no registra lo que declara, `loadPlugin` falla con el nombre del tag que falta (no deja tags mudos).

El registro del kit vive en `agents/scripts/plugins.json` (la misma lista que vigila `deno task shas`) y el build publica su parte
pública en `dist/cdn/plugins.json`. **El SHA de cada plugin vive en un solo sitio**: el registro.

### Contrato que cada app expone (`iswc-plugin/v1`)

Una app es plugin si publica, en `dist/cdn/` de su repo (los archivos viajan commiteados, como `dist/` del kit):

| Archivo | Quién lo escribe | Para qué |
| --- | --- | --- |
| `<prefijo>Loader.min.mjs` | `construirApp` | **el contrato**: registrador de la app (`registerApp` de sus tags con rutas propias); lo importa `loadPlugin` |
| `plugin.json` | `construirApp({ …, plugin: { app, repo, titulo?, registra? } })` | metadato para herramientas (catálogo, `deno task shas`, docs); el enrutador **no** lo lee |
| `deps.json`, `_chunks/`, `*.min.mjs` | `construirApp` | los módulos y el cierre |

```jsonc
{
  "schema": "iswc-plugin/v1",
  "app": "iswc-data-kit", "repo": "Jeff-Aporta/iswc-data-kit", "prefijo": "iswdt-", "titulo": "Kit de datos ISWC",
  "loader": "iswdtLoader.min.mjs",
  "kit": { "repo": "Jeff-Aporta/is-webcomponents", "sha": "<pin del kit con el que se construyó>" },
  "tags": { "iswd-flowchart": "diagrams/iswd-flowchart.min.mjs", "iswd-x": { "href": "…min.mjs", "css": ["…css"] } },
  "deps": { "iswd-flowchart": ["_chunks/chunk-ABCD1234.mjs"] }
}
```

Rutas relativas al manifiesto (con `?v=` en origen mutable, igual que el registrador). Los tags de la app empiezan por
`<prefijo>-` y el prefijo es único en el ecosistema (`iswc-` kit, `iswd-` diagramas, `crm-`, `peon-`).

**Tags que no empiezan por el prefijo (`registra`).** Un plugin del ecosistema puede publicar tags `iswc-*` (el kit **no**
renombra tags): el motor de gráficos de `iswc-data-kit` (ex iswc-diagrams) es `iswc-chart`, aunque su prefijo sea `iswdt-`. Esos tags se declaran
en `construirApp({ plugin: { …, registra: ['iswc-chart', …] } })` y el manifiesto los publica en `registra`:

- el **build** acepta el tag (sin la lista, falla: un tag ajeno al prefijo no se publica a escondidas);
- el **manifiesto** los declara en `registra` y el validador del cargador externo los acepta;
- el **registro del kit** (`agents/scripts/plugins.json`) lista esos mismos tags: es lo que el enrutador usa para saber a qué
  plugin pedir un tag (`loadPlugin` exige que el plugin registre lo que declara).

**Alias por app en el import map** (para diseñar con imports en la app que consume): `construirApp({ importMap: { '@diagrams/':
'https://cdn.jsdelivr.net/gh/<repo>@<sha>/dist/cdn/' } })` lo escribe en el bloque `iswc:precarga`; en tiempo de ejecución
la misma entrada llega en `info.alias`. Un import map no admite entradas nuevas tras el primer `import()`, así que el
alias se declara en el HTML y `loadPlugin` carga por tag.

Hermeticidad: el plugin se consume **solo por CDN con SHA** (la misma regla que el kit): nunca rutas locales entre repos. El
SHA del plugin vive en UN sitio del consumidor (constante o `deno.json`), y subirlo es una decisión del consumidor.

## Plugins externos por usuario + repo + SHA: `L.cargarPlugin()` (componentes, paletas, herramientas)

`loadPlugin` pide el prefijo y el repo completo; **`cargarPlugin`** es la forma homogénea para apps que **no existen en el kit**
y siguen la estructura de foundation: se las referencia por **usuario de GitHub + repo + SHA** y las rutas de carga son
**fijas**. El consumidor solo cambia el SHA para mover el pin. Capa 2 (`loader-plugin-externo`, no pesa en el núcleo); fuente
`src/cdn/loader-plugin-externo.ts`, contratos Zod en `src/cdn/schemas.ts`.

```js
const crm = await L.cargarPlugin({
  usuario: 'Jeff-Aporta',        // usuario u organización de GitHub (sin barras)
  repo: 'crm',                   // solo el nombre del repo
  sha: '<commit de 40 hex>',     // obligatorio; nunca main, rama ni SHA corto (TypeError con el campo)
  tipo: 'todo',                  // 'componentes' | 'herramientas' | 'todo' (por defecto)
  tags: ['crm-chat'],            // opcional: cargar ya esos tags (solo con componentes)
  paletaDefecto: 'crm-peligro',    // opcional: paleta inicial de la app (solo si el usuario no eligió otra)
  ruta: 'front-crm/dist/cdn/',   // opcional: carpeta publicada dentro del repo (monorepos; por defecto `dist/cdn/`)
});
// → { usuario, repo, sha, nombre, version, prefijo, raiz, cargado: { componentes, paletas, herramientas },
//     tags: [...], paletas: ['crm-peligro', …], herramientas: { exportar: <módulo> }, manifiesto }
```

**Rutas fijas** (todas bajo `dist/cdn/` del repo; jsDelivr y, de respaldo, githack con el mismo SHA; con `host` alterno solo ese
origen, para desarrollo y pruebas):

| Qué | URL |
| --- | --- |
| manifiesto | `https://cdn.jsdelivr.net/gh/<usuario>/<repo>@<sha40>/dist/cdn/plugin.json` |
| componentes | `<raíz>/<prefijo sin guion>Loader.min.mjs` (lo importa `loadPlugin`; registra sus tags) |
| paletas | `<raíz>/palettes.json` (UN archivo con todas las paletas del plugin, junto a `plugin.json`) |
| herramientas | `<raíz>/<ruta declarada en plugin.json>` (módulos ESM) |

Con `ruta` (monorepo) la raíz es otra: `<usuario>/<repo>@<sha40>/<ruta>/plugin.json`.

Orden: valida la petición (Zod) → baja `plugin.json` y lo valida (`iswc-plugin/v1`; si no cumple, el error lista cada campo:
`cargarPlugin(Jeff-Aporta/crm@abcdef01): plugin.json no cumple iswc-plugin/v1: loader: debe ser crmLoader.min.mjs; …`) → carga solo
lo que pide `tipo`. **Caché por SHA**: el manifiesto, los componentes, las paletas y las herramientas se piden una sola vez por
`usuario/repo@sha` y página (repetir la petición, o pedir otro `tipo` ya cargado, no toca la red); otro SHA baja otro
manifiesto y reemplaza las paletas del mismo plugin. Los componentes siguen la regla de `loadPlugin`: una versión por app y página.

### Forma declarativa (el HTML declara el plugin)

La misma carga, sin una línea de JS: la página **declara** el plugin en el HTML y el loader lo carga al arrancar.

```html
<!-- Una app externa: el bloque trae la misma petición que cargarPlugin -->
<script type="application/json" data-iswc-plugin>
{ "usuario": "Jeff-Aporta", "repo": "crm", "sha": "<commit de 40 hex>", "tipo": "todo", "tags": ["crm-chat"], "paletaDefecto": "crm-peligro" }
</script>
```

- El bloque puede ser **un objeto o una lista** de objetos (varias apps declaradas en la misma página).
- `<script type="application/json" data-iswc-plugin>` trae el JSON en su texto; cualquier otro elemento con el atributo
  (`<div data-iswc-plugin='{…}'>`) lo trae en el valor del atributo.
- El núcleo los carga solo al arrancar (sin bloques en el HTML no se importa ni la capa). `L.cargarDeclarativos()`
  devuelve lo mismo para que la app pueda esperarlo: `{ cargados: [...], errores: [...] }`.
- Una entrada que falla (SHA malo, JSON roto, repo caído) **no tumba la página**: queda en `errores` con su mensaje y las
  demás siguen.
- Con un bloque declarativo el núcleo **también enciende el autoloader** (`observar()` del documento, uno por página: si la
  app lo vuelve a pedir recibe el mismo). La página entera es el `<script type="module" src=".../loader.min.mjs">` más el
  bloque JSON: sin script propio.

### Por dirección de API (`{ api }`)

Cuando la app sirve su propio front, el plugin se declara con la dirección de su API en lugar de usuario + repo + SHA. Los
archivos y el resto de campos (`tipo`, `tags`, `paletas`, `paletaDefecto`) son los mismos; `cargarPlugin` y la forma declarativa
aceptan lo mismo.

```html
<!-- Solo las paletas del cliente -->
<script type="application/json" data-iswc-plugin>
{ "api": "/api/cdn/", "tags": [], "paletas": ["*"] }
</script>
```

```js
// Componentes desde el API de otra app
await L.cargarPlugin({ api: 'https://api.ejemplo.co/api/cdn/', tags: ['crm-chat'] });
```

| Regla | Detalle |
| --- | --- |
| Dirección | relativa a la página, o absoluta `https`; `http` solo en `localhost`, `127.0.0.1` y `[::1]` |
| Excluye | `usuario`, `repo`, `sha`, `host` y `ruta`: mezclarlos es un `TypeError` |
| Archivos | `<api>plugin.json`, `<api>palettes.json`, `<api><prefijo sin guion>Loader.min.mjs` y las herramientas declaradas |
| Caché | una carga por dirección normalizada y página; al recargar se revalida con el `ETag` del API, nunca `force-cache` |
| Fallo | la página sigue con las paletas del kit y el motivo queda en `errores` |
| Resultado | trae `api`; `usuario` y `sha` van vacíos |
| Iconos | no se piden: `iconos` es una carpeta del repo, fuera de lo que sirve el API |

Un API en otro origen debe permitir CORS a la página. Ejemplo que funciona: `demos/helpers/plugin-api/plugin-api.html`.

#### Paletas en la entrada (`paletas`)

Cada plugin publica **un solo** `palettes.json` en la ruta fija (junto a `plugin.json`, como sus componentes): el loader
infiere la ruta sin leerla del manifiesto. Cada entrada dice cuáles registra; el `<iswc-palette-selector>` no trae
paletas propias y lista solo esas. **Por defecto, lo mínimo**:

| `paletas` en la entrada | Qué hace |
| `tags: []` (con `paletas`) | entrada de solo paletas: no carga componentes ni herramientas |
| --- | --- |
| omitido o `[]` | ninguna: ni se baja `palettes.json` |
| `["*"]` | todas las del plugin (modo dev, para revisarlas en el selector) |
| `["crm-peligro", …]` | solo esas; un nombre que el plugin no publica falla (`no publica la paleta X`) |

### Perfil de entidades: `init` y `variante` (`palette-perfil.ts`)

Una paleta del `palettes.json` de un plugin puede traer, además de las semillas `h/s/b`, un `init`: Panda y el perfil de tres
entidades, `bg` (fondo de página), `card` (superficies) y `title` (texto de títulos). Todo es opcional y **los defectos dan el
CSS de hoy**: sin ajustes no se emite nada.

| Campo | Rango | Qué hace |
| --- | --- | --- |
| `hue` | -180..180 | rota el tono respecto al de la marca |
| `lum` | -100..100 | brillo RELATIVO al tema: «+» en `bg`/`card` aleja del texto (más claro en light, más oscuro en dark); en `title` acerca al máximo contraste. A ±100 llega a blanco o negro |
| `sat` | 0..100 | solo `bg` y `card`; 100 = color de hoy, 0 = gris |
| `angle` | 0..360 | dirección del degradado |
| `to` | `{hue,lum,sat}` | color final del degradado: variación del color de la propia entidad; si no cambia nada no se emite `linear-gradient` |
| `panda` (en `init`) | boolean | la paleta arranca con la página invertida |

Reglas fijas del derivador: `card` siempre más clara que `bg`, contraste AA (4.5) del título y del texto sobre `bg`/`card` en el
inicio y el fin del degradado (se corrige `lum`), y todo sale por variables `--iswc-*` en la hoja de la paleta (light, dark y
Panda). `variante: "<base>"` hace que una paleta reutilice las semillas de su base y solo cambie el `init`.
**Unicidad:** dos bases distintas deben diferir en ΔE2000 ≥ 20 o, con saturación > 25 %, en tono ≥ 18°; lo cercano es variante.
Las pruebas `W-PERF-*` cubren la derivación y `W-PERFNAV-*` la compara con el navegador real.

```html
<script type="application/json" data-iswc-plugin>
  [
    {
      "usuario": "Jeff-Aporta",
      "repo": "iswc-ui-kit",
      "sha": "<commit de 40 hex>",
      "tags": ["iswc-palette-selector"],
      "paletas": ["delfin", "cardenal"]
    }
  ]
</script>
```

- `null` no es un valor: ninguna es `[]` (o no poner la clave).
- **Prefijo contra colisiones**: el `value` de cada paleta empieza por el `prefijo` del plugin (`crm-peligro` en el plugin
  `crm-`). La única excepción son las 25 del kit, que un plugin puede **republicar tal cual** (mismas semillas; con otras,
  `ya es del kit`): así el ui-kit las lleva a la página como cualquier otra.
- Al registrar paletas el núcleo enlaza `palettes.min.css` (la capa que deriva los colores de las semillas): la página no
  lo pide a mano.
- Una entrada que falla no tumba las demás. `palettes.json` se baja una vez por SHA aunque varias entradas lo pidan.

### Manifiesto homogéneo (`dist/cdn/plugin.json`)

```jsonc
{
  "schema": "iswc-plugin/v1",
  "app": "crm", "repo": "Jeff-Aporta/crm", "prefijo": "crm-", "titulo": "CRM", "version": "1.2.0",
  "loader": "crmLoader.min.mjs",                       // siempre <prefijo sin guion>Loader.min.mjs
  "kit": { "repo": "Jeff-Aporta/is-webcomponents", "sha": "<pin con el que se construyó>" },
  "tags": { "crm-chat": "js/components/crm/crm-chat.min.mjs" },
  "deps": { "crm-chat": ["_chunks/chunk-AAAA.mjs"] },   // el cierre de CADA tag (array vacío si no tiene)
  "chunks": ["_chunks/chunk-AAAA.mjs"],                  // TODOS los chunks (una ráfaga, no una cascada)
  "hashes": { "crmLoader.min.mjs": "1dj4v0" },          // hash de contenido de lo que se publica
  "iconos": "src/assets/iconify/",                      // la carpeta de iconos que publica (opcional)
  "herramientas": [ { "nombre": "exportar", "ruta": "js/tools/exportar.min.mjs" } ]
}
```

La carpeta de iconos (`iconos`) es **opcional** y va **relativa a la raíz del repo** (`src/assets/iconify/`): sin ella el
plugin no publica iconos y el núcleo no pide NADA a esa carpeta (ni su índice ni un SVG: cero 404). Con ella, el índice
`<base>icons.json` se lee una vez y cada ícono se pide solo a la base que lo lista. `construirApp` la escribe sola cuando
la app publica `src/assets/iconify/icons.json`.

`construirApp({ …, plugin: { app, repo, titulo?, version?, paletas?, herramientas? } })` lo escribe y copia
`src/palettes.json` (archivo configurable con `plugin.paletas`) a `dist/cdn/palettes.json`, con su hash (no se declara en el
manifiesto: la ruta es fija); las
`herramientas` son módulos ya construidos (`ruta` relativa a `dist/cdn/`) y el build comprueba que existan. Un repo que
publique `dist/cdn/` en una subcarpeta (monorepo) no cumple la ruta fija: usa `loadPlugin({ ruta })`, `cargarPlugin({ ruta })`
o publica su `dist/cdn/` en la raíz.

### Paletas de plugin (`palettes.json`)

Un array con todas las paletas del plugin. Una paleta son las **semillas** de `palettes.json` del kit (la rampa, el
contraste y las superficies los deriva `palettes.min.css` desde `[data-palette]`). `value` va en minúsculas, dígitos y
guiones, empieza por el prefijo del plugin y no puede repetir una del kit (salvo copia exacta) ni de otro plugin:

```json
[
  { "value": "crm-peligro", "label": "Peligro 1", "family": "Estados", "mood": "Naranja de aviso.", "h": 35, "s": "95%", "b": "52%", "tint": 0.6 },
  { "value": "crm-suspendida", "label": "Suspendida", "h": 0, "s": "0%", "b": "50%", "tint": 0 }
]
```

`brightness: { "darker": 10, "lighter": 10 }` es el tope de cambio de brillo de la marca, en puntos de luminosidad
oklch (0–100): el kit usa solo lo que hace falta para que se lea y nunca lo supera. **Con `0` y `0` el color es exacto**
y solo cambia la letra (blanca o negra). Sin el campo valen 10 y 10.

Campos: `h` (0–360), `s` y `b` (`56%`), opcionales `brightness`, `contrastH/S/L`, `tint` y `fontTint` (0–2; **`tint: 0` = superficies en
grises neutros**, p. ej. `crm-suspendida`: `{ "h": 0, "s": "0%", "b": "50%", "tint": 0 }`), `label`, `family` (grupo del selector;
por defecto el `titulo` de la app), `origin`, `mood`. Cada consumidor define las suyas: el kit no trae paletas de estado. Una
escala de peligro, de naranja a rojo, son cinco paletas `crm-peligro-1..5` con `h` de 35 a 0.

**Configuración única**: el catálogo, la paleta por defecto, la elección del usuario y su restauración tardía viven en un solo módulo (`src/styles/palette-registry.ts`, ficha [paletas-cfg.md](../styles/paletas-cfg.md)). `esPaleta` de `core/app-init` = «está registrada», sin listas fijas.

**Registro y selector**: `registrarPaletas` (`src/styles/palette-registry.ts`) escribe una `<style data-iswc-palettes-plugin>` con
el bloque de semillas de cada paleta y avisa con el evento `iswc-palettes-change`. El `<iswc-palette-selector>` **lista también
las del plugin** (agrupadas por `family`) y se redibuja solo al llegar nuevas; con una lista `palettes` propia las suma si lleva
`con-plugins`. Con varias apps cargadas, el usuario elige entre las paletas de todas.

```js
import { fijarPaletaDefecto, cambiarPaleta, paletasExternas } from '@jeff-aporta/iswc-base/styles/palette-registry.js';
fijarPaletaDefecto('crm-peligro');            // paleta inicial de la app; solo manda si el usuario no guardó otra (también antes de cargar el plugin)
cambiarPaleta('crm-suspendida');                // cambio en caliente: data-palette del <html>; el selector lo sigue
cambiarPaleta('crm-peligro-3', { guardar: true }); // además queda como elección del usuario (app-cfg)
paletasExternas();                          // las registradas por plugins
```

Si el usuario había elegido una paleta de plugin en otra visita, `registrarPaletas` la restaura al llegar el plugin (`initApp` solo
conoce las 25 del kit).

## CONTRATO de rendimiento (apps y plugins)

Este es el ÚNICO contrato de arranque y caché del kit: lo que cumple una app del kit tiene que cumplirlo un plugin
externo que otra app carga con `cargarPlugin`. Lo vigila el guardián
[`contrato-rendimiento.ts`](build/contrato-rendimiento.ts) (`agents/tests/gobernanza/contrato-rendimiento.test.ts`); cualquier app
puede correrlo sobre su `dist/cdn/`.

### Las siete reglas

| # | Regla | Cómo se cumple | Cómo se comprueba |
| --- | --- | --- | --- |
| R1 | **Un build, un conversor** | `construirApp` (el del kit, desde el pin): `.min.mjs`, splitting en `_chunks/chunk-<hash>.mjs`, `deps.json`, registrador `<prefijo>Loader.min.mjs` y el bloque `iswc:precarga` de cada HTML | el registrador y `deps.json` existen |
| R2 | **Precarga cerrada** (sin cascadas) | la página precarga el cierre del shell crítico (kit y app) con `modulepreload`, que pone `boot.js`; el manifiesto declara el cierre de cada tag (`deps`) y la lista de chunks (`chunks`) | `html-precarga`, `manifiesto-precarga` |
| R3 | **Hash de contenido** | `?v=<hash>` en origen mutable (`asset-hashes.json`); los chunks llevan el hash en el nombre y NUNCA llevan `?v=`; ningún `.mjs` lleva `?v=` dentro | `html-sello`, `manifiesto-hashes` |
| R4 | **Caché inmutable por SHA** | sobre un SHA de 40 hex la URL no cambia: `cache-first` (`force-cache`), nunca se revalida; en origen mutable, `?v=` | `manifiesto-hashes` + el `fetch` con `force-cache` |
| R5 | **Sin cascadas al cargar un plugin** | `cargarPlugin` pide el manifiesto, precarga el cierre del plugin (entradas y chunks) **en paralelo** con la importación de su loader, pide las paletas **en paralelo** y pasa el cierre al loader (`configure({ deps })`) | precarga antes de importar; paletas en paralelo |
| R6 | **CSS sin bloquear y CSS dentro del componente** | `is-base.min.css` y `palettes.min.css` van como `preload`+`<noscript>`; el CSS del componente va incrustado (`import css from 'iswc:css'`) y el molde lo adopta; la app no pide la hoja hermana por red | `html-precarga` (sin `as="fetch"` de componentes) |
| R7 | **Arranque mínimo y sin JS** | el primer pintado no depende de JS: splash/`boot.js` (IIFE) pinta tema y paleta antes; `data-app-ready` marca el final; los iconos son locales (`<html data-icons>`) | `html-cascada` |

### Qué publica un plugin (`dist/cdn/plugin.json`)

El manifiesto es el contrato entre la app que publica y la que carga. Además de lo que ya se leía (`schema`, `app`, `repo`,
`prefijo`, `titulo`, `version`, `loader`, `kit`, `tags`, `paletas`, `herramientas`), un plugin que quiera el mismo arranque y
caché que el kit **publica también**:

```jsonc
{
  "schema": "iswc-plugin/v1",
  "app": "crm", "repo": "Jeff-Aporta/crm", "prefijo": "crm-", "titulo": "CRM", "version": "1.0.0",
  "loader": "crmLoader.min.mjs",
  "kit": { "repo": "Jeff-Aporta/is-webcomponents", "sha": "<pin con el que se construyó>" },
  "tags": { "crm-chat": "js/components/crm/crm-chat.min.mjs" },   // rutas relativas, con ?v= en origen mutable
  "deps": { "crm-chat": ["_chunks/chunk-ABCD1234.mjs"] },        // R2: el cierre de CADA tag (array vacío si no tiene)
  "chunks": ["_chunks/chunk-ABCD1234.mjs"],                       // R2: todos los chunks (una ráfaga, no una cascada)
  "hashes": {                                                    // R3/R4: hash de contenido de lo que publica
    "crmLoader.min.mjs": "1dj4v0",
    "js/components/crm/crm-chat.min.mjs": "9f2a1c",
    "palettes.json": "7c0b31"
  },
  "herramientas": [ { "nombre": "exportar", "ruta": "js/tools/exportar.min.mjs" } ]
}
```

- `deps` se declara para **todos** los tags (array vacío si el tag no arrastra chunks): quien carga el plugin sabe de
  antemano qué precargar, sin descubrirlo tag a tag.
- `chunks` es la lista completa de `_chunks/`: quien carga el plugin los pide de una vez.
- `hashes` es el hash de contenido (`?v=`) del registrador, de cada entrada, de cada chunk y de cada paleta. Sin hash no
  hay caché invalidable en origen mutable, y el guardián lo rechaza.
- **Las URLs del manifiesto se usan TAL CUAL** (con su `?v=` si lo tienen): quien carga el plugin no las reescribe, así
  nunca hay dos URLs del mismo módulo (dos instancias). `hashes` sirve para comprobar que lo publicado no cambió y para
  sellar en origen mutable.
- `construirApp({ …, plugin: { … } })` escribe las tres cosas (`deps`, `chunks`, `hashes`) y comprueba que todo lo
  declarado exista en `dist/cdn/`.

### Cómo carga un plugin un consumidor (`cargarPlugin`)

El núcleo (`core/loader-plugin-externo.min.mjs`) hace, en este orden y **sin cascadas**:

1. Valida la petición (`usuario`, `repo`, `sha` de 40 hex) y baja `plugin.json` con **cache-first** (sobre un SHA la URL
   es inmutable: `force-cache`, nunca se revalida).
2. **Precarga el cierre del plugin**: `<link rel="modulepreload">` por cada entrada de `tags`, cada chunk de
   `chunks`/`deps` y cada herramienta, resueltos contra la raíz publicada. Salen **en paralelo** con la importación
   del loader.
3. Importa el loader de la app (`<prefijo>Loader.min.mjs`), que registra sus tags con sus rutas propias.
4. Pasa el cierre al loader (`configure({ deps })`): cuando se pida un tag, su entrada y sus chunks salen juntos.
5. Si la entrada pide paletas, baja **un** `palettes.json` (precargado con `<link rel="preload" as="fetch">`, misma caché
   inmutable) en paralelo con lo demás y registra solo las pedidas.
6. Importa las **herramientas en paralelo**.

Todo lo que se pide una vez por `usuario/repo@sha` queda en la caché de la página: repetir la llamada no toca la red.

> `L.loadPlugin()` (el enrutador antiguo) NO lee el manifiesto: solo importa el loader de la app. Para el arranque sin
> cascadas (y para las paletas y las herramientas) usa `L.cargarPlugin()`, que sí lee el manifiesto y precarga el cierre.

### Qué tiene que cumplir una app

- `src/utils/build.ts` llama a `construirApp` del kit (desde la URL del pin) con **todo**: `tags`, `html` (una entrada por
  página con su `kit` y su `app`), `planos` (el `boot.ts`), y `plugin` si la app se publica como plugin.
- Cada HTML tiene las marcas `<template data-iswc="precarga:inicio"></template>` / `<template data-iswc="precarga:fin"></template>`: el bloque lo escribe el build,
  no se edita a mano. Dentro solo van el import map, el loader y el registrador; la precarga de la página está en `boot.js`.
- El primer pintado no depende de JS (splash o `boot.js` IIFE); `?v=` no se escribe a mano (lo pone el build).
- La paleta de marca de la app se publica como **paleta de plugin** (en `src/palettes.json`, con el prefijo de la app): se
  cachea igual que el resto y llega al `<iswc-palette-selector>` del consumidor.
- La app se registra en el kit (`agents/scripts/plugins.json`) para que `deno task shas` la vigile.

## Bootstrap recomendado (apps)

El arranque más rápido no espera a que el loader descubra nada: el HTML de la app ya trae el import map, la precarga
del cierre del shell crítico (sacada del grafo vendorizado `src/vendor/iswc-base/deps.json` en el build de la app), la
marca `iswc-precargado` y las hojas base sin bloquear.

```html
<script type="importmap">
{ "imports": { "@jeff-aporta/iswc-base/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/" } }
</script>
<!-- Pin del que salió la precarga: el loader no pide deps/<cat>.json para lo que ya está precargado (F7). -->
<meta name="iswc-precargado" content="SHA">
<!-- Cierre del shell crítico: tags[tag] de cada tag del shell (chunks tal cual, sin ?v=; lib/zod incluido). -->
<link rel="modulepreload" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/core/loader.min.mjs">
<link rel="modulepreload" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/layout/app-shell.min.mjs">
<link rel="modulepreload" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/_chunks/chunk-XXXXXXXX.mjs">
<!-- Hojas base no bloqueantes (F7): no frenan la ejecución de los módulos que siguen. -->
<link rel="preload" as="style" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/is-base.min.css" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/is-base.min.css"></noscript>
<link rel="preload" as="style" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/palettes.min.css" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/palettes.min.css"></noscript>
<script type="module">
  import { iswcLoader as L } from '@jeff-aporta/iswc-base/core/loader.min.mjs';
  await Promise.all(['iswc-app-shell', 'iswc-button'].map((t) => L.ensure(t)));   // shell crítico definido
  document.documentElement.setAttribute('data-app-ready', '');
  void L.load('iswc-dialog', 'iswc-ag-grid');                                       // el resto, progresivo
</script>
```

- Sobre un pin SHA (jsDelivr/githack) las URLs no llevan `?v=` (son inmutables). En un origen mutable (Pages, carpeta
  local) el build de la app sella las entradas con el `?v=` del grafo (`v`) y deja tal cual los chunks y los módulos
  que otro importa (`lib/zod`, capas del loader, tags pedidos por `import()`): esos no llevan `?v=` en ninguna parte.
- Si el HTML ya enlaza `is-base.min.css` (con o sin `?v=`, como `stylesheet` o como `preload as=style`), el loader no
  lo duplica; los `modulepreload` del HTML tampoco se repiten.
- Grafo partido (F7): `dist/cdn/deps.json` es solo un índice (`sha` + tag → categoría, ~6 KB) y el cierre de cada tag
  va en `dist/cdn/deps/<cat>.json` (1–20 KB; el del core en `deps/core.json`). `sha` es el SHA **base** del build (el
  commit sobre el que se construyó, anterior al que lo publica): informativo, no se compara con el pin.
- Si una entrada pedida ya está en un `<link rel="modulepreload">` del HTML (no puesto por el loader), el loader la
  importa con ese mismo href y no pide `deps/<cat>.json`: el build de la app ya emitió su cierre. Con
  `<meta name="iswc-precargado" content="SHA">`, esa precarga solo cuenta si el SHA coincide con el pin de la raíz
  (un HTML de otro pin pide `deps` igual).
- Sin precarga en el HTML, `load()` pide `deps/<cat>.json` de cada categoría del lote (una vez) e inyecta
  `<link rel="modulepreload">` para todo el cierre: el navegador lo baja en una ráfaga en vez de un nivel por
  `import()`. Sobre pin SHA va con `cache: 'force-cache'` y en paralelo con el primer `import()`; en un origen mutable el
  loader lo espera (trae el `?v=` de las entradas: sin él, una entrada cacheada pediría chunks que ya no existen).
- Nada de top-level await en los módulos que cargan las apps (regla del WebView Android): el núcleo y la capa 2 no
  lo usan.

## Bootstrap mínimo

```js
import { iswcLoader as L } from
  'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@REF/dist/cdn/core/loader.min.mjs';

// Sin configure: el loader ya trae quemado el SHA de ESTE build (o el de @REF
// si la URL venía pinneada). load() pide componentes a jsDelivr@eseSha.
// is-base.min.css se auto-carga al import (W52).
await L.loadPageStyles(['iswc-palettes-default']);
await L.load('iswc-button', 'iswc-button-group');
// o: L.load('actions') | L.load('all')
```

Con import map (alias `@jeff-aporta/iswc-base/`, la entrada que publica `dist/cdn/importmap.json`; ver `agents/specs/cdn.md` §Alias):

```html
<script type="importmap">
{ "imports": { "@jeff-aporta/iswc-base/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@REF/dist/cdn/" } }
</script>
<script type="module">
  import { iswcLoader as L } from '@jeff-aporta/iswc-base/core/loader.min.mjs';
  await L.load('iswc-button');
</script>
```

### Pin quemado (default)

Cada `loader.min.mjs` lleva `__IS_BUILD_SHA__` (HEAD al publicar). Si el
`script src` / `import` usa `@<sha>/…/loader.min.mjs`, ese SHA de la URL gana.

| | |
| --- | --- |
| `L.shaDefault` | Pin efectivo de este loader |
| `L.shaFromUrl` | SHA leído de la URL, o `null` |
| `L.host` | `https://cdn.jsdelivr.net/gh/…@<sha>/dist/cdn/` si el loader vino de jsDelivr o githack; `null` en cualquier otro origen |

**Regla del host de arranque.** El loader solo arranca contra jsDelivr@`shaDefault` cuando él
mismo fue cargado desde `cdn.jsdelivr.net` o `raw.githack.com` (`esOrigenCdn(import.meta.url)` en
`src/core/cdn-ref.ts`). Desde cualquier otro origen (GitHub Pages, `localhost`, `file:`, un vendor
copiado dentro de otra app) `L.host` es `null` y `preferSelf` manda: los componentes salen de la
carpeta del propio loader (`dist/cdn/`), y la cadena jsDelivr → githack → Pages queda como
fallback (con el mismo pin, para no consultar la API de GitHub). Motivo: la galería en Pages
moría cuando el SHA quemado ya no existía en GitHub (historia reescrita). `shaDefault`,
`shaFromUrl`, `configure({ sha | host })` y `pin()` funcionan igual en todos los orígenes.

No hace falta `L.configure({ host: '…@sha…/dist/cdn' })` en apps externas que importan el loader
desde jsDelivr.

### Host y cache-bust (opcional)

Para **otro** commit, otro espejo o bust de caché:

```js
// Otro pin (pisar el quemado)
L.configure({ sha: 'abcdef0123456789…' });

// Host absoluto (githack, vendor, etc.) — manda sobre sha
const KIT = 'https://raw.githack.com/Jeff-Aporta/is-webcomponents/main/dist/cdn';
L.configure({
  host: KIT,
  preferSelf: false,
  v: 2,               // → ?v=2 en cada asset
  mirrors: ['githack', 'pages'],
});

await L.load('iswc-dropdown');
```

| Opción | Efecto |
| --- | --- |
| `host` | URL absoluta a `dist/cdn/`. Primera base de carga. Gana sobre `sha` |
| `sha` | Arma `host` con `hostDefault`, sustituyendo `{{sha}}`. Vacío usa `shaDefault` (quemado). **Opcional** — sin esto ya hay pin de arranque |
| `cdnUrl` | Sustituye `{{cdnUrl}}` de la plantilla. Vacío usa `cdnUrlDefault` |
| `v` | Escribe `query.v` (p. ej. `2` → `?v=2`) |
| `query` | Mapa o string de search params en cada asset |
| `mirrors: ['githack']` | Prioriza `raw.githack.com` (la cadena canónica sigue detrás) |

## Fallback de espejos

Cadena fija al cargar JS/CSS del kit (si un espejo cae, el siguiente responde):

1. **jsDelivr** (`cdn.jsdelivr.net/gh/…@<sha>/dist/cdn`) — primario, pin por commit
2. **raw.githack** (`raw.githack.com/…/<sha>/dist/cdn`) — mismo pin, MIME JS fiable
3. **GitHub Pages** (`jeff-aporta.github.io/…/dist/cdn`) — último recurso (tip desplegado)

`host` o `preferSelf` van **antes** de esa cadena. El primer espejo que responde bien queda *sticky* en la página: los siguientes `load` no reintentan primero un espejo que ya falló.

## Hash de contenido (`?v=`)

Cada build deja un mapa de 6 caracteres en `dist/cdn/asset-hashes.json`. El loader **no** lo lleva embebido
(`__IS_ASSET_HASHES__` queda en `{}`); desde F4 sella solo en orígenes mutables (Pages, `localhost`, carpeta local) y
nunca sobre un pin SHA de jsDelivr/githack (`esUrlInmutable`: la URL ya es inmutable):

- **Entradas del kit** (`<cat>/<tag>.min.mjs`): su `?v=` viaja en `deps/<cat>.json` (`v`), que el loader ya pide para
  la precarga. No hace falta bajar `asset-hashes.json` para `load`/`ensure`.
- **Ningún `.mjs` lleva `?v=` dentro** (F7): ni chunks ni entradas sellan sus imports. Un módulo que otro importa por
  ruta relativa (`lib/zod.min.mjs`, las capas `core/loader-<x>`, un tag pedido por `import()` desde otro) tiene UNA
  URL sin `?v=` para todos: queda fuera de `asset-hashes.json` y de `v`, así nadie lo pide con dos URLs (dos
  instancias). En Pages/local se revalida por la caché HTTP (`max-age` corto); sobre pin SHA es inmutable.
- **Hojas, módulos de página y `assetUrl()`**: `loader-hashes` lee `asset-hashes.json` en diferido (en
  `loadPageModules`/`loadPageStyles`; `assetUrl` lo dispara y sella cuando llega).
- **Chunks** (`_chunks/chunk-<hash>.mjs`): nunca llevan `?v=` (el nombre ya es el hash de su contenido). Su URL es una
  sola para todos sus importadores y para el `modulepreload` del loader.

Si el archivo cambia, el hash cambia y el navegador pide esa URL: no hace falta un refresco forzado.

**Extensiones y grafo.** Los módulos ES del kit son `.min.mjs` (`<cat>/<tag>.min.mjs`, `core/<x>.min.mjs`, `_chunks/chunk-<hash>.mjs`); `.js` queda para lo clásico (`*.classic.js`, `<script src>`) y para la copia compat `core/loader.min.js` (se retira en F5). `dist/cdn/deps.json` es el índice (tag → categoría) y `dist/cdn/deps/<cat>.json` da, por tag, el cierre completo de módulos que trae (`tags`; `deps/core.json`: `core`) y el `?v=` de cada entrada (`v`): el loader pide solo la parte de la categoría que carga para precargar el lote con `modulepreload`. Los consumidores vendorizan el grafo unido (`pin-update`, `vendor:ISWC`).

**La extensión declara el tipo (D2).** En `load(href)`, `ensure(tag, { href })`, `registerApp` y `loadPageModules`:
`.mjs`, `.ts` o sin extensión → `import()`; `.js` → `<script src>` clásico (promesa en `load`/`error`); `.css` →
`<link>`. Overrides: prefijo `classic:` / `module:` (page modules), `type: 'module' | 'classic'` (`registerApp`,
`registerPageModule`). Un componente de app que es módulo ES con extensión `.js` necesita `type: 'module'`.

Los `import` relativos entre entradas `.min.mjs` llevan el `?v=` de su destino, sellado en el build en orden de dependencias. Los módulos se cargan solo con `import()` (dedupe por URL); no pasan por Cache Storage: la caché HTTP (`immutable` en jsDelivr, `?v=` en orígenes mutables) cubre la revisita sin pedir cada módulo dos veces. El arranque no usa IndexedDB ni Cache Storage: `is-base.min.css` va por `<link rel=stylesheet>` (sin fetch previo). El `asset-store` (cuerpos por ruta+hash en IndexedDB) queda en la capa 2 para quien lo use a mano.

Generadores para otros proyectos (CDN o vendor): `src/cdn/build/` (`bundleMinJs`, `bundleLoader`, `stampHashTexts`, `hashBase`/`hashJs`/`hashCss`/`hashHtml`). El build los publica en `dist/cdn/build/`.

Render headless de diagramas (SVG/PNG): `src/vendor-distributions/client/tools/` (`renderDiagram`, `renderDiagramBatch`, `writeDiagramOutputs`). El build los publica en `dist/cdn/vendor-distributions/client/tools/`. Playwright **no** va en el vendor: el consumidor lo inyecta (`createRequire(…​)('playwright').chromium`). Sirve para las apps que publican sus diagramas y para generadores Deno de otros repos (ISS, etc.) con el mismo contrato.

### Lote con caché por hash (`render-lote.ts`)

Lo que ISS e ISW corren en `deno task docs:diagramas`: una carpeta de editables `<slug>.json` `{ slug?, module, tag, script, attrs?, payload }` → `<svg>/<slug>.svg` + `<png>/<slug>.png`, renderizando solo lo que cambió.

```
deno run -A --no-check --sloppy-imports ISU/render-lote.ts --carpeta=<dir> --svg=<dir> --png=<dir> [--cache=<archivo>] [--kit=<dir>] [--forzar] [--solo=a,b]
```

- **Huella** (`planificarLote`, puro): sha256 del JSON canónico de `{ version, pinKit, module, tag, script, attrs, payload }` con el payload YA RESUELTO (`RefObj.resolver` sobre las referencias `{ path, query, actions }` relativas al editable). Así un value de `../fuentes/codigo.json` que entra al diagrama cambia su huella; uno que no entra, no. `pinKit` = `<kit>/PIN` (o `dist/cdn/build-stamp.json`) salvo que el consumidor lo pase; `version` es la constante del módulo (sube cuando cambie el formato). Una referencia que no resuelve deja el diagrama en `error` con el motivo.
- **Decisión por diagrama**: `render` si la huella difiere, no está en caché, falta el SVG/PNG o `--forzar`; `skip` si todo coincide. `_*.json` (fuentes de solo soporte) y el caché no son diagramas.
- **Caché** `diagramas-iswc.cache.json` (junto a los editables, o `--cache`): `{ version, diagramas: { [slug]: { huella, svg, png, fecha, ancho, alto } } }`, rutas relativas al caché. Se escribe atómico tras cada diagrama OK, así un lote interrumpido conserva lo logrado.
- **Render** (`renderizarLote`): un proceso hijo por diagrama (`--one <slug>`, mismas opciones por env) con hasta 5 intentos (Chromium a veces no arranca en Windows, os error 6). Líneas `OK <slug>.svg (WxH)` / `SKIP <slug> (sin cambios)` / `reintento…` / `FAIL …` y resumen `lote · N renderizados · M sin cambios · K fallidos`; exit 1 si hay fallidos.

## Sheet cache (apps)

Evita flicker de CSS en ShadowRoot: Cache Storage + `adoptedStyleSheets`.

```js
await L.sheets.install({ cacheName: 'mi-app-sheets-v1' });   // capa 2: promesa de la API
await L.sheets.warmFromCache();
await L.sheets.warmFromManifest('./dist/cdn/hojas-manifest.json', {
  base: './dist/cdn/',
});
await L.load('iswc-button');
```

API: `install`, `get`, `warm(hrefs)`, `warmFromCache`, `warmFromManifest(url, { base, key })`.

## App components (`registerApp`)

Registra tags propios (fuera del catálogo del kit). `load` / `ensure` los tratan igual que los `is-*` y calientan el CSS hermano si sheet-cache está activo (en paralelo con el `import()`). El tipo sale de la extensión: `.mjs` → `import()`, `.js` → script clásico, salvo `type`. Con `deps` (`tag` → hrefs, en `registerApp` o en `configure`) el loader precarga ese cierre con `modulepreload` al pedir el tag; sin `deps`, solo la entrada.

```js
L.registerApp(
  {
    // ⚠️ NO uses `./dist/cdn/all.min.js`: es una *lista de imports* (~250 B),
    // no un bundle importable. Para apps, registra cada tag o cada
    // `<category>/<tag>.min.mjs` por separado. Ver `agents/specs/cdn.md` §CDN y
    // §Anti-patrones.
    'paty-shell': './dist/cdn/<category>/paty-shell.min.mjs',
    'mi-widget': { href: './widgets/mi-widget.js', type: 'module', css: './widgets/mi-widget.css' },
  },
  { cacheName: 'mi-app-sheets-v1', deps: { 'paty-shell': ['./dist/cdn/_chunks/paty-base.mjs'] } },
);

await L.load('iswc-button', 'paty-shell');
await L.ensure('iswc-code'); // lazy: load + whenDefined
```

Una app Deno no escribe este registrador a mano: lo genera el conversor del kit (`<prefijo>Loader.min.mjs`, con
`{ href, type: 'module' }` y `deps` desde el metafile) junto con el bloque de precarga de sus HTML. Ver
[`agents/specs/cdn.md` §Conversor `construirApp`](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/cdn.md) y
[`02-deno-y-build.md`](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/skills/iswc-foundation/references/02-deno-y-build.md).

## Ensure (lazy)

```js
await L.ensure('iswc-code');           // catálogo del kit
await L.ensure('mi-widget');         // registerApp
await L.ensure('iswc-code', { href }); // href explícito (por extensión: .mjs → import(), .js → clásico)
L.isReady('iswc-code');                // sync
```

`load()` resuelve al **importar**; `ensure()` resuelve al **definirse** (`whenDefined`).

## Autoloader (opcional)

- `L.observar(raiz?)` — pide `ensure` de cada tag `iswc-*` sin definir que aparezca bajo `raiz` (o en el documento); la capa 2 se importa con `import()` la primera vez que se llama y devuelve el tirador `parar()`.
- `L.listos(raiz?)` — `true` si todos los tags `iswc-*` que cuelgan de `raiz` (o del documento) ya están definidos; el equivalente de `allDefined()`.

## Componentes documentales

Los tres viven en `layout/` y se piden por su tag: el bundle trae sus dependencias (índice, markdown,
código, paginador, diálogo), sin listas de tags ni un segundo CDN.

| Tag | Para | Ejemplo |
| --- | --- | --- |

## Anti-redundancia

Registro **persistente** en la página:

1. `load('actions')` marca la categoría y todos sus tags.
2. Un `load('iswc-button')` posterior **no** vuelve a pedir red: ya está cubierto.
3. `load('all')` cubre todo; cargas siguientes se omiten.
4. En el mismo `load('actions', 'iswc-button')`, el tag se salta si la categoría va en el mismo lote.

API:

- `has('iswc-button' | 'actions' | 'all')` → boolean
- `getLoaded()` → `{ all, categories, tags }`
- `load(...)` → `{ loaded: string[], skipped: string[] }`

## Pin y mirrors

| Método | Efecto |
| --- | --- |
| `pin(ref)` | Fija branch o SHA (jsDelivr `@ref`) |
| `unpin()` | Tip de `main` vía API GitHub |
| `configure({ mirrors, preferSelf, ref, host, sha, cdnUrl, v, query })` | Espejos / self / host / bust |
| `listBases()` / `fallbackBases()` | Bases que se probarán |

Orden por defecto: `host` (si hay) → `self` (si `preferSelf` y no hay host) → **jsDelivr → githack → Pages**. Un fallo en un espejo prueba el siguiente; el que funciona queda sticky. El núcleo solo prueba la primera base (host o self); la cadena y el sticky viven en `loader-mirrors` (capa 2), que se pide únicamente si esa base falla. Sin pin la cadena consulta la API de GitHub (`loader-ref`); con pin, `BOOT_HOST`, `self` o `mirrors: []` (modo local) nunca.

Una hoja cuenta como caída solo si cae ella: un `@import` que no responde (las fuentes web de `doc-presentation` sin red) también dispara `error` en el `<link>`, pero si la hoja propia llegó (estado 2xx/3xx en Resource Timing o, sin estado, reglas legibles) el `<link>` se queda y no se baja a los espejos. Guardián: `tests/navegador/scrollspy-restore.test.ts` (galería sin red externa).

## CSS

### Apps consumidoras (CDN)

- Documento: `loadPageStyles(['iswc-palettes-default'])` (o `<link>` a `palettes.min.css`). `is-base` se auto-inyecta al importar el loader.
- Componente: lo trae cada `.min.js` con `adoptCss` en shadow.
- Relativos al documento: `loadPageStyles([...])` / `loadPageModules([...])` (sin mirrors). Alias CDN del kit: prefijo `cdn:` o alias registrado (`iswc-palettes-default`).

### Shell doc-demo (`iswc-doc-demo`) — reutilizable

Misma pieza para la galería ISWC y para **cualquier app** de docs/demos.

```html
<!-- CDN / otra app -->
<script type="module" src="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents/dist/cdn/preview/doc-demo-host.min.mjs"></script>
<script type="module" src="./app.min.js"></script>
<body>
  <iswc-doc-demo brand="MiApp" sheets-cache="mi-app-sheets"></iswc-doc-demo>
</body>
```

```html
<!-- Galería local (self-test) — solo loader; sin ?v= ni script src de bundles -->
<script type="module">
  import { iswcLoader as L } from './dist/cdn/core/loader.min.mjs';
  await L.loadPageModules(['iswc-doc-demo-host']);
  await L.loadPageModules(['iswc-gallery-app']);
</script>
<body>
  <iswc-doc-demo brand="ISWC" local dev sheets-cache="iswc-gallery-sheets"></iswc-doc-demo>
</body>
```

| Artefacto | Tipo | Rol |
| --- | --- | --- |
| `loader.min.mjs` | module | entry; enruta `?v=` y espejos |
| `iswc-doc-demo-host` | alias module | `configure` + boot + `L.load('iswc-doc-demo')` |
| `iswc-gallery-app` | alias module | SPA `dist/gallery-app.min.js` |
| `iswc-doc-demo-boot` | alias module | theme/palette + CSS crítico |
| `iswc-doc-demo` | CE (catálogo) | shell light-DOM + page styles/modules |

Aliases CSS: `iswc-palettes-default`, `iswc-doc-shell`, `iswc-doc-presentation`.  
Page modules: `type: 'module' | 'classic'` (`dev-reload` classic, **opt-in** con attr `dev`).
Tema ER (sin CE nuevo): alias JS `iswc-diagram-theme` → `cdn:diagrams/theme.min.mjs`
(`json2css`, `resolveErTheme`, `ISWC_THEME`); JSON editable en `dist/cdn/diagrams/themes/paradigm.json`.
Uso: `<iswc-er-diagram theme="paradigm">` / `<iswc-er-editor theme="paradigm">`.
El nombre viejo `insoft` sigue valiendo por alias (avisa: está deprecado).  
Evento canónico: `iswc-doc-demo-ready` / `.whenReady()`.

| Opción | Efecto |
| --- | --- |
| `local: true` | `preferSelf`, `host` = raíz del kit (`import.meta.url` → `dist/cdn/`), `mirrors: []`, sin pin |
| `host: 'self' \| './'` | Misma raíz relativa al loader (sin quemar localhost) |
| `host: 'dist/cdn/'` | Relativo a la página montada |
| `mirrors: []` | Sin fallback jsDelivr/githack/Pages |

Detalle: `src/components/layout/doc-demo.md` · guardián `tests/gallery-boot.test.ts`.
### Pines al día: `deno task shas`

`agents/scripts/shas.ts` (tarea `deno task shas`) consulta con `gh api` el SHA de HEAD del kit y de cada app plugin registrada y lo
compara con el pin que usan los consumidores, para que subirlos sea un comando. La lista vive en `agents/scripts/plugins.json`:
`kit` (repo y rama), `plugins` (`app`, `repo`, `rama`, `prefijo`; `privado: true` si `gh` necesita acceso) y `consumidores`
(`repo`, `archivo` donde está el pin, `pinea` = `kit` o el nombre de la app, y el `comando` que lo sube). Un plugin nuevo
(`crm`, `peon`…) se registra añadiendo su fila; si el repo aún no existe, avisa y sigue.

```bash
deno task shas              # tabla: HEAD vs. pin vigente, con el comando para actualizar los desfasados
deno task shas --json       # lo mismo para otros scripts
deno task shas --escribir   # además guarda scripts/shas.lock.json (HEAD de cada repo y pines, con fecha)
```
