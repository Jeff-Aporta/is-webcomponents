---
title: SPA, páginas sueltas, loader/plugin y deberes transversales de una app SaaS
tags: [iswc-base, skills]
aliases: [spa-y-paginas-sueltas]
---

# SPA, páginas sueltas, loader/plugin y deberes transversales de una app SaaS

Estándar de lo que una app ISWC debe cumplir cuando es un SaaS: la navegación es una SPA de verdad, las páginas
legales y las demos viven FUERA del layout, los componentes se publican como plugin del kit y los datos personales
tienen retención configurable. Referencia viva: el CRM (`Jeff-Aporta/crm`: `front-crm`, `api-crm`).

## 1. SPA de verdad (no "una página que navega")

- **Rutas reales sin `#/`**: `core/rutas.ts` con `VISTAS` (id, ruta, título, descripción, icono, tag), `baseApp()`,
  `rutaActual()`, `urlDe()`, `vistaDe()`, `navegar()` y `engancharNavegacion()`.
- **Sin recarga**: `history.pushState` + un evento propio (`crm:ruta`); los enlaces internos llevan `data-ruta` y se
  atrapan en `window` (con `composedPath()`, para que funcione dentro de shadow roots). Nunca `location.href =`.
- **Atrás/adelante**: `popstate` re-emite `crm:ruta`; el componente que pinta la vista escucha y vuelve a pintar.
- **Enlaces profundos**: una ruta que no es un archivo (Pages NO reescribe) cae en `404.html`, que guarda la ruta en
  `sessionStorage` y vuelve a la raíz; el script del `<head>` de `index.html` la restaura con `replaceState`. Las
  rutas de sección se declaran en la lista `RUTAS` de ese script (si no, la `<base>` sale mal).
- **Estado y sesión**: navegar no recarga, así que la sesión y el estado de los componentes sobreviven; lo que deba
  perderse se resetea a mano al cambiar de vista.
- **Prueba obligatoria** (`tests/vistas/spa-rutas.test.ts`): con jsdom, un contador en `window` que sobrevive a
  navegar entre dos rutas; el clic en un `data-ruta` cambia la URL; `popstate` re-emite el evento; los enlaces
  profundos resuelven su vista. Sin esta prueba, "parece SPA" no es SPA.

## 2. Páginas sueltas (fuera del layout)

- Los documentos legales (`/legal`, `/legal/terminos`, `/legal/privacidad`, `/legal/dpa`, `/legal/pagos`, alias
  `/privacidad`) y las demos (`/demo`, `/demo/<componente>`) NO se pintan dentro del shell: son páginas públicas.
- Se declaran en `VISTAS` con `enPanel: false` (título/descripción y rutas profundas) y en una lista
  `PAGINAS_SUELTAS` (`{ ruta, tag }`) con un helper `paginaSuelta(ruta)`.
- El **arranque** (`index.html`) decide el MODO antes de definir los tags: `app` (monta el shell) o `pagina`
  (quita `<crm-app>` del documento, monta solo el componente de la página y no arranca la app detrás: ni sesión ni
  websockets). Un elemento sin definir no se "upgradea", por eso el orden importa.
- Desde el shell se enlazan con **enlaces normales** (sin `data-ruta`): cambiar de documento es a propósito ahí.
- El contenido legal es DATO (`view/<v>/utils/documentos.ts`), no markup, con `version` y `actualizado` por
  documento; la aceptación (clickwrap) va en el login, con los cuatro documentos enlazados en el pie.

## 3. Loader y plugin del kit (`iswc-plugin/v1`)

- `deno task build` (`construirApp` → `plugin: { app, repo, titulo }`) publica en `dist/cdn/`: `plugin.json`
  (manifiesto: prefijo, `loader`, kit, `tags` → módulo, `deps` → cierre de cada tag, `chunks` → todos los chunks y
  `hashes` → hash de contenido de lo publicado), `<prefijo>Loader.min.mjs` (registrador con `registerApp`, carga
  perezosa de `<prefijo>Loader.deps.json` y `<html data-icons>`) y cada componente.
- Otra app lo carga con `iswcLoader.loadPlugin({ app, repo, sha40, prefijo, tags? })`; el enrutador solo necesita
  repo + sha + prefijo. Pineado siempre a SHA de 40 hex.
- El propio kit lo consume igual: **el plugin es el mecanismo de reuso entre apps**.

### 3.1 Publicar manifiesto, paletas y herramientas (`dist/cdn/`)

Todo repo de app publica su `dist/cdn/` **en la raíz del repo** (rutas fijas; un monorepo no cumple el estándar). `construirApp({ …, plugin: { app, repo, titulo, version, paletas?, herramientas? } })` escribe:

| Fichero | Origen |
| --- | --- |
| `dist/cdn/plugin.json` | `iswc-plugin/v1`: `app`, `repo`, `prefijo`, `version`, `loader`, `kit`, `tags`, `deps`, `chunks`, `hashes`, `herramientas` |
| `dist/cdn/<prefijo>Loader.min.mjs` | registrador de los tags (siempre ese nombre) |
| `dist/cdn/palettes.json` | todas las paletas del plugin en un archivo, copiado de `src/palettes.json` (ruta configurable con `plugin.paletas`; no se declara en el manifiesto) |
| `dist/cdn/<ruta>` de cada herramienta | módulos ya construidos que declaras en `plugin.herramientas: [{ nombre, ruta }]` (el build falla si no existen) |

`deps` se declara para TODOS los tags (array vacío si el tag no arrastra chunks), `chunks` es la lista completa de
`_chunks/` y `hashes` el hash de contenido del registrador, de cada entrada, de cada chunk y de cada paleta. Con esas
tres cosas, quien carga el plugin precarga el cierre de una vez (sin cascada) y puede invalidar la caché. Contrato
canónico: [`src/cdn/loader.md`](https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md)
§ «CONTRATO de rendimiento».

Una paleta son las semillas del kit (`h` 0–360, `s` y `b` en %, opcionales `contrastH/S/L`, `tint`, `fontTint`, `label`, `family`, `mood`);
`tint: 0` da superficies en grises (p. ej. `suspendida`). Cada app define las suyas (`peligro-1..5` de naranja a rojo, `suspendida`…): el kit no
trae paletas de estado. Los nombres van en minúsculas y guiones y no repiten las 25 del kit.

### 3.2 Consumir una app externa por usuario + repo + SHA

```js
await iswcLoader.cargarPlugin({ usuario: 'Jeff-Aporta', repo: 'crm', sha: '<40 hex>', tipo: 'todo', paletaDefecto: 'peligro-1' });
```

Rutas fijas `https://cdn.jsdelivr.net/gh/<usuario>/<repo>@<sha>/dist/cdn/…` (`plugin.json`, `<prefijo>Loader.min.mjs`, `palettes/*.json`);
el consumidor solo cambia el SHA. `tipo` elige `componentes`, `paletas`, `herramientas` o `todo`; caché por SHA; las paletas aparecen en el
`<iswc-palette-selector>` (y con varias apps, el usuario elige entre todas); `fijarPaletaDefecto` / `cambiarPaleta` (`styles/palette-registry.js`)
fijan la inicial y cambian en caliente. Contrato: `src/cdn/loader.md` § «Plugins externos».

**Monorepo**: un repo que publica su `dist/cdn/` en una subcarpeta declara `ruta` (relativa al repo, sin `..` ni barra
inicial): `cargarPlugin({ usuario, repo, sha, ruta: 'front-crm/dist/cdn/' })`. Sin `ruta`, la carpeta es `dist/cdn/`.

**Orden de carga (sin cascadas)**: manifiesto (cache-first) → precarga del cierre (`modulepreload` de los chunks y de las
herramientas, en paralelo con la importación del loader) → loader de la app → `configure({ deps })`: al pedir un tag
salen su entrada y sus chunks juntos → paletas en paralelo (`Promise.all`) → herramientas en paralelo.

**Caché inmutable por SHA**: sobre un SHA de 40 hex la URL no cambia: todo se pide con `cache-first` (`force-cache`),
nunca se revalida. Lo pedido queda en la caché de la página (repetir la llamada no toca la red). Para que esto sea
posible, el plugin publica `deps`, `chunks` y `hashes` en su manifiesto.

### 3.3 Consumir de forma declarativa (sin una línea de JS)

La misma carga, pero la página **declara** el plugin en el HTML y el loader lo carga al arrancar:

```html
<script type="application/json" data-iswc-plugin>
{ "usuario": "Jeff-Aporta", "repo": "crm", "sha": "<40 hex>", "tipo": "todo", "paletaDefecto": "peligro-1" }
</script>
```

- El bloque admite **un objeto o una lista** (varias apps en la misma página).
- `<script type="application/json" data-iswc-plugin>` trae el JSON en su texto; otro elemento con el atributo lo trae en el valor.
- El núcleo los carga solo al arrancar; `iswcLoader.cargarDeclarativos()` devuelve `{ cargados, errores }` para esperarlo.
- Una entrada rota (SHA malo, JSON inválido, repo caído) no tumba la página: queda en `errores` con su mensaje.

Contrato: `src/cdn/loader.md` § «Forma declarativa».


- Cada componente trae sus cuatro hermanos (.ts/.scss/.md/.json) y su línea en `view/demo/manifest.json`;
  `.md` es la skill (6 H2 exactos) y `.json` el meta/preview `iswc-preview/v1` con playground (`controls`).
- **Demos folderizadas**: `/demo` lista todos los componentes y `/demo/<componente>` muestra el suyo (segmento sin
  el prefijo). Se sirven con un componente que lee el manifest y las definiciones: el contrato es el mismo del kit.
- **La demo la arma el kit**: shell `<iswc-doc-demo>` + galería compartida + el catálogo de la app. El folderizado
  (`/demo`, `/demo/<componente>`) es el mismo armazón con la selección en la URL. Detalle:
  [[17-demo-compartida|17-demo-compartida.md]].
- En GitHub Pages hay que publicar los `.json` de las definiciones (solo los `.json`): Pages no sirve `view/` del
  repo. Ver `scripts/build/pages.mjs`.

### 3.4 El arranque mínimo (el estándar de todas las páginas)

Una página que consume el kit **no** lleva la lógica de arranque escrita a mano: la lleva el loader. El estándar son
tres piezas y nada más:

```html
<!-- 1) Plugins externos declarados (uno o varios): el núcleo los carga solo al arrancar. -->
<script type="application/json" data-iswc-plugin>
[{ "usuario": "Jeff-Aporta", "repo": "iswc-ui-kit", "sha": "<40 hex>", "tipo": "componentes", "tags": ["iswc-button"] }]
</script>

<!-- 2) Arranque: tres llamadas y ya está. -->
<script type="module">
  const { iswcLoader: L } = await import('https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/loader.min.mjs');
  await Promise.all([L.loadPageStyles(['iswc-palettes-default']), L.cargarDeclarativos()]);
  await L.observar();
</script>
```

- `loadPageStyles(['iswc-palettes-default'])` → la paleta por defecto (el CSS base lo inyecta el núcleo solo).
- `cargarDeclarativos()` → los plugins declarados en el bloque `data-iswc-plugin`.
- `observar()` → el autoloader: ve los tags `iswc-*` que quedan en el DOM y los carga. **No cruza shadow roots**: los
  tags que viven dentro de un shadow (los componentes propios de la app) se piden a mano con `L.load(...)`.

Reglas duras:

1. `observar()` siempre: es lo que carga lo que nadie pidió.
2. `load()` solo con lo necesario: nunca la lista del kit entero (`KIT_TAGS` + todas las vistas).
3. Sin `<link rel="stylesheet">` a `is-base.min.css` ni a `palettes.min.css`: el loader los pone.
4. Sin imports estáticos de componentes ni `L.load('iswc-x')` sueltos: el loader resuelve los tags.
5. El bloque `precarga:inicio`/`precarga:fin` lo escribe `deno task build`: no se edita a mano.
6. La lista `tags` del bloque declarativo debe ser COMPLETA (incluidos los tags que solo aparecen dentro de un
   shadow): `observar()` no los ve.
7. Pines por SHA publicado (40 hex), nunca `@main`.
8. La marca `data-app-ready` y su watchdog se conservan: el gate la mira.

Página local (la que se construye con `construirApp`): el bloque trae loader y registrador, `boot.js` pone la precarga y las
hojas base, y el arranque es un módulo de la app, el mismo en todas sus páginas:

```html
<script type="module" src="./dist/cdn/js/arranque.min.mjs"></script>
```

`arranque.ts` pide `KIT_TAGS` y `tagsArranque()` (o los tags de la vista que diga `<html data-vista>`), después de
`cargarDeclarativos()` y antes de `observar()`.

Excepción: una página que usa **un solo** componente y lo importa directamente (los demos del kit) no necesita el
loader: con el loader serían dos peticiones para lo mismo.

Contrato: `agents/tests/governanza/arranque-minimo.test.ts` lo vigila sobre las plantillas.
## 4. Deberes transversales de un SaaS

- **Legal**: términos, política de datos (Ley 1581 de 2012 / habeas data), DPA (cliente = Responsable,
  app = Encargado), suscripciones (renovación automática con consentimiento expreso, cancelación sin fricción,
  retracto de 5 días hábiles, factura electrónica) y aviso de aceptación en el login.
- **Retención configurable por empresa** (tabla propia, p. ej. `crm_retencion`): plazos de mensajes, vectores,
  media/transcripciones y resúmenes; `GET/PUT /api/retencion`; tarea DIARIA de purga que borra lo vencido, conserva
  los resúmenes/destilado (salvo que se configure un plazo) y engancha el purgado de embeddings del kit de datos.
- **Bases SQLite versionadas** (si el dueño lo pide): se versiona una copia CONSISTENTE en `datos/repo/` sacada con
  `VACUUM INTO` (tarea `db:guardar`), nunca el archivo en vivo ni sus `-wal`/`-shm`.

## 5. Cómo se verifica

- `deno task test:all` en verde (build + check + pin + health + e2e).
- Pruebas de caja negra: la SPA con jsdom (`tests/vistas/spa-rutas.test.ts`), el API con `deno test`
  (`tests/retencion.test.ts` del CRM), y el contrato de componentes (`tests/vistas/contrato-componentes.test.ts`).
