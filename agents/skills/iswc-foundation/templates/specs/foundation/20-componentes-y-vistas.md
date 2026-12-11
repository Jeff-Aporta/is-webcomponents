<!-- @vendor 2026-10-13T15:51:18.306Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/specs/foundation/20-componentes-y-vistas.md -->
# 20 — Componentes, vistas y kit

> Alcance: cómo se define un componente `__PREFIJO__-*`, cómo se registra, cómo se define una vista
> y el catálogo de componentes y vistas. Fuera: build y pines (spec `10`).

## 1. Propósito (WHAT)

La app es una única página hecha de piezas con nombre propio (`<__PREFIJO__-…>`) sobre el kit
iswc-base. Cada pieza muestra una parte concreta, recibe datos (atributos o `props`) y avisa hacia
arriba con eventos `__PREFIJO__-…`; se ve igual en claro y oscuro; tiene una ficha (`.md`) y un
ejemplo vivo en la galería.

## 2. Requisitos WHAT

- [W-COMP-01] Toda pieza visible es un elemento `__PREFIJO__-<algo>`; encapsula su DOM y sus estilos y nunca se ve sin estilos, ni un frame.
- [W-COMP-02] `props` mezcla lo nuevo con lo anterior; asignado antes de registrar el tag, no se pierde.
- [W-COMP-03] Una clave de `props` o un atributo que la pieza no conoce se avisa por consola con el tag y la clave; la pieza no falla.
- [W-COMP-04] Los eventos de una pieza suben por el documento atravesando el shadow DOM.
- [W-COMP-05] Todo color sale del tema activo (tokens del kit); con «reducir movimiento» nada anima.
- [W-COMP-06] Cada pieza aparece en el playground (`demo/`) con un ejemplo vivo y «cuándo usarla / cuándo no».
- [W-DEMO-01] La demo de la app se ve **exactamente igual** que la del kit (`iswc-base/index.html`): mismo shell, mismo layout, misma navegación, mismo playground. La app solo aporta su catálogo; nada de UI propia (`tests/vistas/demo-compartida.test.ts`).
- [W-VD-01] `view/` contiene SOLO vistas: cada carpeta de `view/` es una vista y tiene `index.html` en su raíz.
- [W-VD-02] En `view/` no se define ningún componente: ni `.ts`/`.scss` de componente, ni `components/`, ni `utils/` (la lógica sin DOM vive en `src/js/`).
- [W-VD-03] El playground vive en la RAÍZ del repo: `demo/index.html` (la página) y `demo/manifest.json` (el catálogo `iswc-preview/v1`).
- [W-VD-04] El catálogo de `demo/` lista **todos** los tags registrados (los transversales y los de cada vista).
- [W-VD-05] El playground presenta las vistas: cada vista tiene su página aislada con datos de muestra en `demo/<vista>/index.html` y sus piezas en el catálogo (`tests/vistas/vistas-y-demo.test.ts`).
- [W-ICO-01] Todo ícono que la app pinta, y todo ícono de lo que consume (kit y otras apps), está en la propia app (`assets/`): se carga en local y se ve aunque la API de Iconify no responda.
- [W-ICO-02] El mapa de íconos dice qué hay en local y dónde está publicada la app (`host`).
- [W-ICO-03] `<iswc-icon>` carga en local lo que el mapa lista; todo lo demás (o si el archivo local falla) sale de la API de Iconify. No hay otras rutas.
- [W-VIEW-01] Cada dominio es una vista con un único shell; la app solo conoce el shell. Se abre sola (`/view/<v>/index.html`) y se presenta en el playground (`/demo/<v>/index.html`, con datos de muestra).

### Catálogo

**`<__PREFIJO__-app>` — shell** `[W-CAT-01]`: barra con la marca y el conmutador de tema; debajo, el shell de la vista activa. `props = { vista }` (`"hola"` por defecto; una vista sin shell cae en `hola`).

**`<__PREFIJO__-hola-mundo>` — título** `[W-CAT-04]`: un título «Hola mundo». Sin props, atributos ni eventos. Es el molde mínimo de un componente.

**`<__PREFIJO__-hola>` — bienvenida (shell de `hola`)** `[W-CAT-02]`: portada con cejilla «__TITULO__ · ISWC», el título `<__PREFIJO__-hola-mundo>`, un lema, el botón «Ver cómo está hecha», cuatro chips (Vanilla, Deno, Zod, SCSS) y cuatro tarjetas: Componentes, Vistas, Tipos, Pruebas (icono, título y texto cada una).

**Modal de la bienvenida** `[W-CAT-03]`: «Ver cómo está hecha» abre un modal «Cómo está hecha» con la regla de los cuatro archivos y los comandos para empezar (`deno install`, `deno task build`, `deno task serve`, `deno task test:all`, uno por línea con su propósito alineado). «Entendido», Esc o un clic fuera lo cierran. Abrir y cerrar se avisan con `__PREFIJO__-hola-modal { abierto }`. `props = { modal = false }` lo abre o cierra desde fuera sin repintar el resto.

## 3. Guía HOW WEAK

- [HW-COMP-01] El componente solo pinta y emite; la lógica (sin DOM) vive en `src/js/` (`core/`, `dominio/`), nunca en `view/`.
- [HW-COMP-02] Repintar entero es aceptable; si rompe foco o scroll, repintado parcial.

## 4. Contratos HOW STRONG

- [HS-COMP-01] Cuatro archivos hermanos por componente: `<tag>.ts`, `<tag>.scss`, `<tag>.md` (H2 exactos: Anatomía, Atributos observados, Props, Eventos, Slots, Ejemplos; excluir con `<!-- exclude: X -->`, Anatomía nunca), `<tag>.json` (`iswc-preview/v1`).
- [HS-COMP-02] Registro: el tag se declara una vez en `src/js/kit-tags.ts` (`APP_TAGS` transversales en `src/js/components/__PREFIJO__/`; `VIEW_TAGS.<vista>` en `src/js/components/__PREFIJO__/<vista>/`), su línea en `demo/manifest.json` y, si tiene `props`, su schema Zod en `componentes.schemas.ts` registrado en `props-registro.ts`.
- [HS-COMP-03] Molde del kit: cada componente extiende `Componente<P>` de `src/js/base/componente.ts` (props, `pintar`, `parcial`, `html`/`raw`/`el`, `avisar`), `IswcReactive` de `@jeff-aporta/iswc-base/core/iswc-reactive.min.mjs` (atributos sueltos con `@prop`/`@state`, sin setters que reflejan a mano) o `IswcElement` (estático), declara `static tag`/`css`/`deps`, toma su CSS con `import css from 'iswc:css'` y se registra con `define(Clase)` de `@jeff-aporta/iswc-base/core/iswc-element.min.mjs`. Eventos con `this.emit`. Nada de `adoptCss`, `<link>` a la hoja hermana ni `static get observedAttributes`.
- [HS-ICO-01] Íconos: ids Iconify literales `set:nombre` en el código (`icon="mdi:home"`, `icono: 'mdi:home'`); un id armado en ejecución va en `extra` de `assets/dl.js`. `deno task icons` (dentro de `build`) baja a `assets/iconify/<set>/<nombre>.svg` los íconos de la app (sin mapa; los que pintan por dentro los componentes del kit van en `extra`). El registrador del build declara `<html data-icons>` = `deno.json` → `iswc.host` + `assets/iconify/` (URL absoluta): `<iswc-icon>` resuelve localStorage → esa base → API, y si un ícono no estaba publicado avisa `[iswc-icon] falta en local: <id>`. `assets/dl.js` solo lleva rutas e importa la herramienta online del kit (@main).
- [HS-VIEW-01] Vista: `view/<v>/index.html` y `README.md` (y los recursos de la página). Ni componentes ni `utils/` en `view/`: sus piezas van a `src/js/components/__PREFIJO__/<v>/` (cuatro archivos por tag + `all.ts`) y su lógica sin DOM a `src/js/core/` o `src/js/dominio/`. La página aislada de la vista, con datos de muestra, va a `demo/<v>/index.html`.

## 5. Casos borde y errores

- [W-ICO-05] Sin red al construir, `deno task icons` no rompe el build: conserva los íconos que ya están y avisa. Un id que no existe en Iconify se reporta y no entra al mapa.

- [W-COMP-07] Un componente sin hoja o fuera del registro no se carga: los guardianes lo detectan antes de publicar.

## 6. Pruebas (WHAT / HOW WEAK)

- [W-COMP-08] Cada componente registrado tiene sus 4 archivos, su `.md` declara las 6 secciones y su `.json` valida contra `iswc-preview/v1`, trae playground y está en el catálogo del playground (`tests/vistas/contrato-componentes.test.ts`).
- [W-COMP-09] El dominio de la bienvenida cumple [W-CAT-02] y [W-CAT-03] sin navegador (`tests/vistas/bienvenida`).
- [W-ICO-04] Los íconos de la app están en `assets/iconify/` [W-ICO-01], `deno.json` declara `iswc.host` [W-ICO-02] y el registrador declara `<html data-icons>` (`tests/iconos`); en e2e, la bienvenida tiene `data-icons` absoluto, pinta sus íconos y los deja en localStorage `iswc:icon:*` (`tests/e2e/00.bienvenida`).
- [W-COMP-10] E2E: la bienvenida arranca, muestra el título y las tarjetas, y el modal se abre y se cierra como lo haría un usuario (`tests/e2e/00.bienvenida`).

## 7. Notas

Sin notas.
