---
title: src/core — el nucleo del kit
tags: [iswc-base, src]
aliases: [README, readme]
---

# src/core — el nucleo del kit

Lo que todos los componentes comparten: los moldes, las utilidades de DOM, el foco, el color y
el acceso al CDN. Si algo lo usan mas de un componente y no es un componente, vive aqui.

## Moldes

- `iswc-element.ts` — `IswcElement`: el molde base. Aplica el CSS, reparte los atributos observados y
  da la API comun (`connected`, `disconnected`, `render`).
- `iswc-reactive.ts` — `IswcReactive`: `@prop`, `@state`, `@watch` y `render()` con el `html` de
  `core/plantilla.ts`.
- `props-element.ts` — `PropsElement`: `props` validadas con un esquema; cada una es tambien un atributo.
- `componente.ts` — `Componente`: `props` sin esquema ni atributos, para los componentes de plugins y apps. Trae su
  `html` (devuelve un fragmento) y los avisos de props y atributos sin declarar (`registrarClaves`,
  `instalarVigilanciaAtributos`). Los plugins y las apps la importan de aqui: no llevan copia.
- `iswc-form-control.ts` — `IswcFormControl`: los controles de formulario (form-associated cuando
  hace falta, `FormControlValue`).
- `iswc-form-chrome.ts` — `IswcFormChrome`: lo anterior con etiqueta, ayuda, texto de error y un borrador opcional, apagado por
  defecto: `draft`, `draft-area` (`session`|`local`), `draft-ttl` (minutos), `clearDraft()` y `restoreDraft()`. Va aparte para que
  no lo pague la base que descargan todos los componentes.

## Utilidades

- `dom.ts`, `attrs.ts` — el DOM y los atributos. `attrs.ts` lleva la lista de colores CSS y las rampas de
  tono; los ayudantes minimos (`styleAttrNames`, `setStringAttr`, `igualesPorContenido`) viven aparte en `attrs-basics.ts`
  para que un componente que solo los necesita (como `iswc-icon`) no los arrastre enteros en su cierre
  (3,7 KB). `attrs.ts` los reexporta: la API publica no cambia.
- `color.ts`, `code.ts`, `code-highlight.ts` — color y resaltado de codigo.
- `icon-loader.ts` — la carga de iconos.
- `iswc-storage.ts` — el almacen con prefijo `iswc:` (llaves de la app).
- `forma.ts` — la memoria de forma de una vista (`rememberShape`, `shapeOf`: un entero 0..200 bajo `iswc:shape:*`, nunca datos) para reservar esqueletos.
- `seleccion.ts` — `seleccion(host, …)`: elegir varios en cualquier lista (ctrl/mayús+clic, pulsación larga, clic derecho,
  teclado), por id y sin DOM propio; esquema en `seleccion.schemas.ts`. Ficha: [seleccion.md](seleccion.md).
- `fx.ts` — los efectos `iswc-fx-*` (pulse, radar, run, breathe, shimmer, flash, pop y esqueleto) y `useFx(shadowRoot)`. Ficha: [[transversales/iswc-full/base/is-webcomponents/src/core/fx|src/core/fx.md]].
- `url-corta.ts` — los enlaces cortos (`#u-<código>`) que publica el acortador del server de la app:
  al abrir la app se detecta el fragmento, se pregunta al server (`initUrlCorta`) y se lleva al
  destino; si el enlace no sirve (anulado, usado, caducado, inexistente), se muestra el estado con
  `<iswc-empty-state>`. Spec: [[transversales/iswc-full/base/is-webcomponents/agents/specs/urls-cortas/spec|agents/specs/urls-cortas/spec.md]].
- `cargar-controllers.ts` — `cargarControllers(api, opciones)`: carga los controllers de cliente que
  sirve el API (`GET {api}/public-controllers` de DER), los importa por version (el hash va en el
  nombre del archivo), los cachea por version (memoria y `sessionStorage`) y avisa con el evento
  `iswc:controllers-version` cuando la version cambia en caliente. `conectar(nombre, { token })`
  devuelve el cliente listo (lo mismo que `createClient`). Spec:
  [[transversales/iswc-full/base/is-webcomponents/agents/specs/public-controllers/spec|agents/specs/public-controllers/spec.md]].
- `cdn-ref.ts` — el pin de `main` a SHA y los espejos del CDN. La fuente de `REPO_GITHUB`.
- `pedir-tag.ts` — `pedirTag(tag)`: pide al loader que deje definido un tag (puede ser de un plugin
  del ecosistema) sin tocar el DOM, para que un modulo del core que lo usa se pueda importar en Deno
  sin navegador. Es el camino del nucleo para pedir un componente que ya no vive en el kit
  (protocolo 17): el nucleo NUNCA importa un plugin.

## Estilos

- `host-base.scss`, `focus-ring.scss`, `diagram-kit.scss` — el CSS que
  comparten los componentes. Los estilos que se repiten en varios van a `src/styles/_kit.scss`.

## Reglas

- Un molde no sabe de un componente concreto: si lo necesita, se lo pasan por atributo o propiedad.
- Nada de estado global: lo compartido va por `@prop` o por una clase utilitaria.
- **Un módulo del core no importa un componente**: al cargarlo, el componente toca el DOM
  (`document.createElement('template')`, `customElements.define`) y el módulo deja de poder
  importarse sin DOM (las pruebas en Deno, el SSR). Para pintarlo: `document.createElement(<tag>)`
  y que el loader lo pida (`iswcLoader.ensure(<tag>)`). Ejemplo: `core/url-corta.ts` pintando
  `<iswc-empty-state>`.
- Lo que se exporta desde aqui es API publica: su forma no cambia sin avisar (ver las excepciones
  de `agents/tests/gobernanza/sin-codigo-muerto.test.ts`).

## Guardianes

- `agents/tests/gobernanza/molde-iswc-element.test.ts` — los moldes tienen la forma que espera el kit.
- `agents/tests/gobernanza/reactivo.test.ts` — `@prop`/`@state`/`@watch` se usan como deben.
- `agents/tests/gobernanza/sin-codigo-muerto.test.ts` — API publica y archivos sin importador.
- `agents/tests/core/url-corta.test.ts` — los enlaces cortos (`#u-<código>`): detección, consulta al server,
  redirección y estado.
- `agents/tests/core/cargar-controllers.test.ts` — los controllers que sirve el API: manifiesto, módulos por
  version, caché por version, aviso de version nueva y `list()` real contra un API DER de prueba.
- `agents/tests/navegador/controllers-navegador.test.ts` — lo mismo, en un navegador de verdad, con el
  modulo publicado (`dist/cdn/core/cargar-controllers.min.mjs`).
