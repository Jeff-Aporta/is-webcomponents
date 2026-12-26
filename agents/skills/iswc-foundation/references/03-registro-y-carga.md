---
title: 03 — Registro y carga de componentes
tags: [iswc-base, skills]
aliases: [registro-y-carga]
---

<!-- @vendor 2026-10-14T16:13:19.844Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/03-registro-y-carga.md -->
# 03 — Registro y carga de componentes

## Registro único: `src/js/kit-tags.ts`

```ts
export const KIT_TAGS = ['iswc-button', 'iswc-card', 'iswc-icon', …] as const;   // del kit, solo padres registrables
export const PREFIJO = 'mia';
export const APP_TAGS = ['mia-app'] as const;                                     // transversales
export const VIEW_TAGS = { hola: ['mia-hola'] } as const;                          // por vista (hijos antes que el shell)
export function rutaComponente(tag): string | null;   // 'js/components/mia/' | 'view/<v>/components/'
export function mapaRutas(): Record<string, string>;  // tag → ruta del .js (exige el prefijo)
export const VISTA_INICIAL: keyof typeof VIEW_TAGS = 'hola';                           // vista del primer pintado
export const tagsArranque = () => [...APP_TAGS, ...VIEW_TAGS[VISTA_INICIAL]];   // NO todas las vistas
```

- Un componente se declara **una vez**, en la lista que le toca. Todo lo demás se deriva: el
  registrador (build), el bundle de compatibilidad (hojas por tag), la galería, los guardianes.
- `APP_TAGS ∩ ⋃VIEW_TAGS = ∅`. Un tag en la lista equivocada pide un 404 y la vista sale vacía sin error.
- `KIT_TAGS` lista solo padres; los hijos (`iswc-tab`, `iswc-tab-panel`, `iswc-tree-item`…) los registra su padre.

## Arranque estándar (TODA página: raíz, vista aislada, demo, galería; kit F4+)

Implementado en las plantillas (`index.html`, `view/<v>/index.html`, `view/<v>/demo/index.html`, `view/demo/index.html`):
es la referencia que copian las apps existentes al re-pinear (F5b).

```html
<html lang="es" data-theme="dark" data-palette="delfin" data-vista="<v>">   <!-- sin data-vista: la app entera -->
<script src="./dist/cdn/boot.js"></script>                         <!-- tema antes de pintar, y la precarga de la página -->
<link rel="stylesheet" href="./dist/cdn/styles/app.css">
<template data-iswc="precarga:inicio"></template>                  <!-- lo escribe `deno task build` -->
<script type="importmap">{ "imports": { "@jeff-aporta/iswc-base/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/" } }</script>
<meta name="iswc-precargado" content="<sha40>">                     <!-- el loader no pide deps de lo precargado -->
<script type="module" src="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/loader.min.mjs"></script>
<script type="module" src="./dist/cdn/<prefijo>Loader.min.mjs"></script>  <!-- registerApp: tag → { href: URL?v=, type: 'module' } -->
<template data-iswc="precarga:fin"></template>
<script type="module" src="./dist/cdn/js/arranque.min.mjs"></script>
```

- **Página corta**: 40 líneas como mucho, sin comentarios, sin `<style>` y sin scripts en línea. El arranque es
  `src/js/arranque.ts`, uno para todas las páginas: carga los tags de la app (o los de la vista de `data-vista`), llama a
  `observar()` y marca `data-app-ready`. Lo propio de una página va en su `.scss` hermano.

- **Import map**: el alias `@jeff-aporta/iswc-base/` al pin; lo usan los componentes de la app
  (`import { define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs'`), que el build deja con el especificador
  tal cual. Es la misma entrada de `deno.json` (typecheck). `deno task pin` mueve las dos.
- **Precarga**: `construirApp` deja en `dist/cdn/boot.js` los `<link>` de cada página: el loader, el cierre de
  `SHELL_CRITICO` (`src/js/kit-tags.ts`) y el de su `app`, y las hojas base sin bloquear. `boot.js` es síncrono: los pone
  antes de que el navegador llegue al loader. La marca `iswc-precargado` lleva el pin (el loader no pide `deps` para lo
  que ya está precargado). Sobre pin SHA todo es inmutable: sin `?v=`. Idempotente.
- **Orden**: el `<script type="module">` del loader va ANTES del registrador (los módulos se ejecutan en orden de
  documento y el registrador necesita `globalThis.iswcLoader`).
- **Sin cascadas**: todo módulo de la app que cargue la página va en su `app` (`src/utils/build.ts`), empezando por
  `src/js/arranque.ts`: el build lo mete en el splitting y `boot.js` precarga su cierre.
- `data-app-ready` es la marca común de «arranque terminado» (las pruebas e2e la esperan; `app.scss`
  oculta el body hasta entonces). El watchdog revela la página a los 6 s aunque algo falle.
- Variante progresiva (apps grandes): revelar cuando el shell está **definido** (`await Promise.all(shell.map((t) =>
  L.ensure(t)))`) y dejar el resto en `void L.load(...)`.
- `load()` resuelve al importar (no espera `whenDefined`); `ensure()` resuelve al definirse.
- El loader infiere el tipo por extensión (`.mjs` → módulo, `.js` → clásico): el registrador pasa `type: 'module'`
  para los componentes de la app (`.js` ES). `registerApp(…, { deps })` precarga el cierre de un tag de la app.
- El arranque no usa IndexedDB, Cache Storage (salvo que la app instale `sheets`) ni la API de GitHub.
- El registrador nunca carga el kit: si falta el loader, lanza un error claro.
- **Ya no hay un cierre unico**: el bundle con todos los tags dejo de existir en D2. El kit se
  consume por capas: el nucleo (`core/loader.min.mjs`) y, por cada tag que se use, su cierre y su CSS.
  Un host externo que quiera un solo `<script>` declara los tags que usa en su `deps.json` y deja que el
  loader los pida; el import map sigue siendo el mismo.

## Enlaces cortos: el arranque los resuelve solo

Si la app publica enlaces cortos (`sitio.com#u-<codigo>`: un link de pago, un acceso de un solo
uso…), el arranque los resuelve: al cargar la app se detecta el fragmento, se pregunta al server
de la app dónde está el destino y se lleva allí. Si el enlace ya no sirve (anulado, usado,
caducado o inexistente) **no** redirige: se muestra el estado con `<iswc-empty-state>`.

```ts
import { initUrlCorta } from '@jeff-aporta/iswc-base/core/url-corta.min.mjs';

initUrlCorta({ server: 'https://api.miapp.com/api' });   // o <html data-url-server="…">
```

- Es una llamada más en el arranque, al lado de `initApp`. No es un tag: no va en `KIT_TAGS`.
- El server debe permitir la consulta desde el origen de la app (CORS) o estar en el mismo origen.
- Si la app carga el kit por el loader, `<iswc-empty-state>` se pide solo; si no, llévalo en su
  HTML (`KIT_TAGS`).
- Los textos del estado se cambian con `textos: { anulado: { titulo, texto } }`.
- Spec: [[transversales/iswc-base/agents/specs/urls-cortas/spec|urls-cortas]] del kit.

## Componentes: el molde del kit (`IswcElement`/`IswcReactive`) y la base `Componente`

Forma canónica (la misma que los componentes del kit):

```ts
import { define } from '@jeff-aporta/iswc-base/core/iswc-element.min.mjs';
import css from 'iswc:css';                                  // .css compilado hermano: el build lo incrusta
import { Componente, html } from '../../base/componente.js';

class MiaX extends Componente<MiaXProps> {
  static override tag = 'mia-x';                                      // = nombre del archivo
  static override css = css;                                          // el molde crea UNA CSSStyleSheet por clase
  static override observed = ['color'];                               // atributos observados
  static override deps = ['iswc-button'];                             // hijos del kit: el molde los pide al loader
  protected override inicial(): MiaXProps { return { … }; }
  protected override pintar(root: ShadowRoot, props: MiaXProps): void { root.append(html`…`); }
  protected override parcial(props: MiaXProps, previos: MiaXProps): boolean { … }   // opcional
}
define(MiaX);
```

- Sin `props` y con atributos o estado: `class X extends IswcReactive` (`core/iswc-reactive.min.mjs`) con
  `@prop() accessor label = ''`, `@prop({ type: 'bool' })`, `@prop({ enum: […] })` y `@state()`, como los componentes
  del kit (forma canónica en `agents/specs/componentes.md` S-K2 del kit). Nunca un par get/set que refleja el atributo a mano.
  El build (`construirApp`, esbuild `es2022`) baja los decoradores.
- Estático: `class X extends IswcElement` (mismo import que `define`), con `static template`.
- `Componente` (`src/js/base/componente.ts`) pone `props` (mezcla, `revisarProps`, repintado), `parcial`, el rescate
  de props tardías, `html`/`raw`/`el` y `avisar`. Eventos: `this.emit(nombre, detail)` del molde (bubbles + composed).
- Nada de `adoptCss`, `<link>` a la hoja hermana ni `static get observedAttributes` a mano. Los estáticos van sin
  `override` (el molde llega como JS publicado). Detalle: [[transversales/iswc-base/agents/skills/iswc-foundation/templates/specs/iswc/nuevo-componente|nuevo-componente.md]].
