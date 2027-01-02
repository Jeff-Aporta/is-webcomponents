---
title: Spec — El repo y cómo se trabaja en él
tags: [iswc-base, specs]
aliases: [spec]
---

# Spec — El repo y cómo se trabaja en él

Contrato operativo del kit: qué es, dónde vive cada cosa, cómo se compila y
qué convenciones no se rompen. La carta de invariantes está en
[[constitution|../constitution.md]]; el diario de errores, en
[[lessons|../lessons.md]].

Guardián de layout: [`agents/tests/gobernanza/src-layout.test.ts`](../../tests/gobernanza/src-layout.test.ts).
Guardián de nomenclatura: [`agents/tests/gobernanza/nomenclatura.test.ts`](../../tests/gobernanza/nomenclatura.test.ts).

## R1 Qué es este repo

Galería de Web Components vanilla de ISWC (`iswc-*`). Todo escrito a mano con
Custom Elements + Shadow DOM, sin frameworks, empaquetado con esbuild.

- Demo publicada: <https://jeff-aporta.github.io/is-webcomponents/>
- Nombre del kit: **`iswc-base`** en prosa, rutas, carpetas y nombres. El repo de GitHub sigue con su nombre
  actual solo dentro de las URLs (y en `REPO_GITHUB` de `src/core/cdn-ref.ts`) hasta que se renombre.
- Repo: `Jeff-Aporta/is-webcomponents`
- Se sirve por CDN jsDelivr con el SHA del commit en la URL (nunca `@main`).

## R2 Estructura — no inventar, sigue esto

Las fuentes viven en `src/`. En la raíz del repo **no** se recrean `components/`,
`styles/`, `previews/` ni `skills/` (guardián `src-layout`).

```
<repo>/
├── src/
│   ├── components/<categoria>/   # un modulo por tag (actions, charts, code, data, data-viz,
│   │                             #   diagrams, feedback, files, forms, helpers, layout,
│   │                             #   media, navigation, overlays, preview)
│   ├── core/                     # IswcElement, IswcReactive, IswcFormControl, i18n, cdn-ref, code.js
│   ├── styles/                   # is-base.scss (tokens), palettes.scss, presentation.scss,
│   │                             #   shell.scss, system.scss y kit/ (mixins y funciones)
│   ├── previews/                 # un preview por tag (JSON iswc-preview/v1) + behaviours/
│   ├── pages/                    # HTML de la galeria
│   ├── app/                      # armazon de la app (shell, pestanas, sesion)
│   ├── cdn/                      # loader, refs y build del CDN
│   ├── utils/                    # utilidades compartidas (testing, auditor)
│   ├── ai/                       # motores y contratos de IA
│   └── vendor-distributions/     # lo que se vendoriza a los consumidores (client/server/shared)
├── skills/                       # 6 skills vigentes + 2 alias (ver agents/skills/README.md)
├── specs/                        # contrato vigente (esta carpeta)
├── agents/tests/                        # guardianes (gobernanza/) y motor de pruebas (.audit/)
├── agents/scripts/                      # build, serve, sondas, codemods
├── assets/                       # iconify (solo los iconos que usa el kit) + dl.js
├── demos/                        # demos de negocio
├── dist/cdn/                     # artefactos generados (no editar a mano)
├── deno.json                     # tareas y dependencias
├── AGENTS.md                     # reglas vigentes, en corto
└── INDICE.md                     # mapa de documentos (generado)
```

`docs/`, `.superpowers/`, `.impeccable/` y `dist/` se regeneran o son notas
personales: no los toques a menos que sea explícito.

## R2.1 El módulo compartido `deno-utils` (una sola implementación, por CDN)

Lo transversal **no** se reimplementa aquí: vive una vez en el repo público
[`Jeff-Aporta/deno-utils`](https://github.com/Jeff-Aporta/deno-utils) y el kit lo consume **por CDN, pineado
por SHA**. Este repo **no tiene carpeta `vendor/`**: no hay copias de nada.

```
src/vendor-distributions/shared/deno-utils.ts   # el pin: repo + sha (40) + modulos + ficheros
src/types/deno-utils.d.ts                       # los tipos (el módulo es JS y `tsc` es estricto)
```

- **El pin es por SHA**: el que se anota es el commit donde ese módulo cambió por última vez
  (`6d23b28c6b0793446ad641e262a9498e27037fce`). Un SHA inventado no se usa nunca.
- **El consumo es por URL con pin** (`https://cdn.jsdelivr.net/gh/Jeff-Aporta/deno-utils@<sha40>/…`): el
  specifier va escrito a mano en el `import` (no se puede calcular), y el guardián
  `agents/tests/gobernanza/deno-utils-pin.test.ts` comprueba que el literal y el pin no se desincronicen.
- **Los tipos** los declaramos nosotros (`src/types/deno-utils.d.ts`): declaran su API, no su lógica.
- **Una sola implementación**: en el kit nadie reescribe el reintento ni la escritura atómica (guardián
  `agents/tests/gobernanza/deno-utils-pin.test.ts`).
- **El guardián de perfiles** (`agents/tests/gobernanza/vendor-perfiles.test.ts`, P2) ya no admite excepciones:
  ningún relativo sale de `vendor-distributions/` (el módulo se importa por URL).
- **Los consumidores**: en Deno la URL se resuelve sola. Si la copia se corre en **Node** (no importa URLs
  `https`), el `vendor.ts` del kit **materializa** el módulo en la carpeta `vendor/` del consumidor
  (`vendor/<repo>/…` + `vendor/<repo>/vendor.json` con el pin) y el import pasa a ser relativo; lo mismo hace
  `agents/scripts/vendor/vendor-iswc-tools.mjs` en las apps y LIBs.
- **Cómo se sube el pin**: [[modulo-compartido-deno-utils|agents/runbooks/modulo-compartido-deno-utils.md]].

## R3 Comandos

```bash
deno install                 # dependencias (esbuild, typescript, playwright)
deno task dev                # dev server (puerto 8391, canonico)
deno task build              # iconos + scss + bundle en dist/cdn
deno task bundle             # bundles de los scripts online
deno task typecheck          # tsc --noEmit (baseline en deno.json)
deno task test               # guardianes (runner agents/tests/.audit/run.ts)
deno task test:all           # typecheck + test + audit  <-- el gate
deno task test:all --trigger # el gate; si sale rojo escribe el contexto y llama a dsh-trigger
deno task audit              # auditor del repo (JSON)
deno task icons              # baja a assets/iconify/ los iconos que el codigo usa
deno task indice             # regenera INDICE.md
deno task readmes            # regenera los README de componentes
deno task css:equivalente    # compara el CSS antes/despues de un cambio de SCSS
deno task medir              # cascada, web vitals y SEO en Edge headless
deno task test:foundation    # comprueba que las skills siguen siendo ciertas
```

Filtrar una suite: `deno task test -- --solo=<id>` (el id es el prefijo del
nombre de la prueba). El cooldown es obligatorio: no se salta con
`--sin-cooldown` ni ninguna otra vía: una prueba roja vuelve a correr sola y una verde espera a que venza el suyo.
Para volver a probar lo que cubre tu cambio, toca el archivo de la prueba: su huella deja de valer y corre sola.
La memoria es una por equipo, `~/.cooldown/iswc-base.sqlite`, y `deno task salud resumen --app iswc-base` dice qué está en pausa, cuánto se ahorra y qué está rojo.

> **NO uses VS Code Live Server en este proyecto.** No transpila TypeScript ni
> mapea specifiers `.js` -> `.ts`, asi que cualquier import de `*.ts` da 404 y la
> galeria se queda en loading eterno.

## R3.1 El build termina en verde siempre

> Guardián: [`agents/tests/gobernanza/staging-build.test.ts`](../../tests/gobernanza/staging-build.test.ts) (S-ST1…S-ST3).

El build (`deno task build`) lee las hojas del staging de SCSS (`.tmp-scss/src/`), un
artefacto **local** que `deno task build:scss` publica. El gate puede correr dos builds a
la vez en el mismo repo (el del gate y el del sync) y antes eso tumbaba el build con
«Could not resolve .tmp-scss/src/<hoja>.css».

### S-ST1 El build no se cae por una hoja que falta

Si al empaquetar falta alguna hoja del staging, el build la compila y sigue: el resultado
del build (los `.min.mjs` y los `.min.css` de `dist/cdn/`) sale igual, con sus hojas.

### S-ST2 Quien lee el staging lo encuentra siempre

Mientras se publica, el staging no desaparece: quien lo lee (otro build, el dev server)
siempre encuentra las hojas, nuevas o viejas.

### S-ST3 Lo que ya no tiene fuente se retira

Una hoja del staging cuyo `.scss` ya no existe (se renombro o se borro) desaparece del
staging en el build siguiente.

### S-ST4 Las pruebas del gate corren con un `DENO_DIR` escribible

> Guardián: [`agents/tests/gobernanza/deno-dir.test.ts`](../../tests/gobernanza/deno-dir.test.ts) (S-DD1…S-DD2).

El `localStorage` de Deno es una base SQLite en el `DENO_DIR`. Si esa carpeta no se puede
escribir (en un VPS la cache del usuario puede ser de solo lectura), las pruebas que
guardan estado fallan con «attempt to write a readonly database»: es del entorno, no del
codigo. El runner (`agents/tests/.audit/run.ts`) deja un `DENO_DIR` escribible antes de lanzar
los archivos de pruebas (que heredan el entorno), y no toca nada cuando el actual ya
sirve.

### S-ST5 La cache de npm del gate tambien es escribible

> Guardián: [`agents/tests/gobernanza/npm-cache.test.ts`](../../tests/gobernanza/npm-cache.test.ts) (S-NP1…S-NP2).

La prueba del tarball (`npm pack` + `npm i`) escribe en la cache de npm. Si esa carpeta no se
puede escribir, npm falla con «npm error code EACCES» y la prueba sale en rojo: es del
entorno, no del codigo. El runner deja una cache escribible antes de lanzar las pruebas.

### S-ST6 El build y el gate no se pisan

> Guardián: [`agents/tests/gobernanza/cerrojo-build.test.ts`](../../tests/gobernanza/cerrojo-build.test.ts) (S-CER1…S-CER3).

`dist/cdn/` se borra y se rehace en cada build, y las pruebas del gate leen ese dist. Si dos
gates del mismo repo corren a la vez (el del gestor y el de una sesion), el build del uno
borra el dist mientras el otro lo esta leyendo: aparecen rojos que no son fallos de codigo
(«dist/cdn/_chunks/ vacio», «ENOENT: deps/core.json»).

Hay un **cerrojo** (exclusivo) en `.tmp/build.lock`: el build lo retiene mientras construye y
el gate (las pruebas y el audit) lo retiene mientras leen el dist. Quien llega segundo
espera; un cerrojo de un proceso que ya no existe no bloquea a nadie.

## R4 Convenciones del repo

### R4.1 Nombres y categorias

- Cada componente es `<iswc-{nombre}>` (siempre prefijo `iswc-`).
- Categorias validas (en `src/manifest.ts`): `actions`, `feedback`, `forms`, `data`,
  `charts`, `diagrams`, `layout`, `navigation`, `helpers`, `media`, `code`,
  `overlays`, `files`, `preview`. `data-viz` figura en el manifest como
  **legacy alias** de `charts/` (solo conserva `heatmap` + `maps`); si ves
  `data-viz` en un preview, la categoria logica sigue siendo `charts`.
- Los sub-componentes (`iswc-kanban-card`, `iswc-tab-panel`) no aparecen en el
  sidebar; el manifest los lista pero comparten `page` con su padre.

### R4.2 Previews

- Un preview por tag = JSON `iswc-preview/v1` en `src/previews/<cat>/<tag>.json`
  + chrome `<iswc-preview-component>`. No hay HTML por tag.
- El comportamiento va en `src/previews/behaviors/<tag>.js`.
- Los paths de un preview se resuelven contra la raiz del repo: `../` en `home`,
  `../../` en `previews/<categoria>/`. Si equivocas el nivel, el script de carga
  da 404 y la pagina queda en blanco sin error visible.
- `<base href>` cambia la resolucion de **todas** las rutas relativas: los iconos
  locales requieren `rootFromBaseURI()` para seguir viendo el `pathname`.

### R4.3 Tema y paleta

- `data-theme="light|dark"` en `<html>`.
- `data-palette="delfin|cardenal|turquesa|..."` (25 paletas, `src/styles/palettes.json`)
  y `data-panda` opcional en el nodo con `data-theme`. `palettes.scss` se GENERA
  (`agents/scripts/gen-palettes.mjs`).
- Tokens: `--iswc-bg`, `--iswc-text`, `--iswc-border`, `--iswc-color-brand-500`,
  etc. El prefijo `--iswc-*` es el canonico. **No uses `--pg-*`** (legacy).
- API de tamano en componentes: `size="sm|md|lg"` o por CSS — **nunca mezcles
  `size=...` con `pgSize=...`**. Si encuentras `pgSize` es deuda, eliminalo.
- Contrato AA: `agents/scripts/verify-theme-contract.cjs`.

### R4.4 Iconos

Solo se usa `<iswc-icon icon="mdi:home">` (prefijo Iconify) o
`<iswc-icon src="...">` (SVG/imagen custom). **Nunca uses `<iconify-icon>`
directamente en light DOM**: es API interna del componente.

### R4.5 Commits

Conventional commits en espanol, scope corto, mensajes concisos:

```
feat(icons): 13k iconos locales + loader local-first
chore(previews): ajustar paths un nivel arriba + build copia icons
refactor(previews): folderizar por categoria
build(cdn): regenerar bundles despues de folderize
```

**No mezcles cambios no relacionados en un commit.**

### R4.6 Formato del codigo (reglas del autor, 11-dic-2026)

Tres reglas obligatorias para TODO el codigo del repo (`.ts`, `.js`, `.mjs`):

1. **Una sentencia por linea** (la mas importante): nunca dos sentencias en la
   misma linea.
2. **Un type por linea**: cada declaracion de tipo en su propia linea (el tipo no
   se reparte en varias lineas).
3. **`type` en vez de `interface`**: el tipo se declara siempre con `type`.

Fuente: `ESTANDARES-FORMATO.md` (repo `dsh-agentes`).

Quien las vigila (en este repo):

| Qué | Dónde |
|---|---|
| El detector | `agents/scripts/check-formato.mjs` (Node puro, sin dependencias) |
| El codemod de la regla 1 | `agents/scripts/codemod-formato.mjs` |
| El codemod de las reglas 2 y 3 | `agents/scripts/codemods/tipos-formato.mjs` |
| La prueba que hace fallar la regla | `agents/tests/gobernanza/formato-codigo.test.ts` |

```bash
node agents/scripts/check-formato.mjs --repo .            # informa (codigo 1 si hay violaciones)
node agents/scripts/codemod-formato.mjs --repo . --aplicar # parte las lineas con dos sentencias
node agents/scripts/codemods/tipos-formato.mjs --repo . --aplicar # un tipo por linea y `type`
```

La prueba `formato-codigo.test.ts` llama a `analizarRepo(RAIZ)` y sale en ROJO
si hay una sola violacion: la regla **falla sola** cuando alguien la rompe.

Trampa del detector (ya resuelta aqui, pero conviene conocerla): el
enmascarado de comentarios y cadenas tiene que respetar las **plantillas
anidadas** (`` `… ${x(`…`)} …` ``) y la **division** (`size / 2`), o el
detector ve codigo donde solo hay texto y da falsos positivos.

Cobertura: el detector barre TODO el codigo del repo, incluidas las carpetas
con punto inicial que tengan codigo versionado (`PUNTO_CON_CODIGO` en
`agents/scripts/check-formato.mjs`; en este repo, `agents/tests/.audit/`, el
motor de auditoria: 25 ficheros). Las carpetas con punto SIN codigo
(`.serena`, `.shots`, `.tmp-scss`, `.github`) se saltan.

Trampas del codemod de tipos (ya resueltas en la copia del repo): tiene que
**conservar la sangria** de la declaracion (un tipo dentro de una funcion se
queda dentro; si no, el guardian W54 sale en rojo), **acotar el alcance** a 40
lineas (si no, se come el fichero) y **mirar dos lineas por delante** al cerrar
un tipo objeto (si tras la `}` sigue `| A | B`, la expresion no termina ahi).
El `declare global { interface Window … }` no se puede convertir en `type`
(choca con la `Window` de la libreria): lo que cuelga de la ventana pasa a
`declare global { var __algo: Tipo | undefined; }`.

## R5 Capas de composicion (bases compartidas)

El repo tiene una jerarquia clara de bases para evitar duplicacion. Cada
componente nuevo usa la capa mas especifica que le aplique.

| Capa | Ubicacion | Aplica a | Que te da |
|---|---|---|---|
| **1. Base de formulario** | `src/core/iswc-form-control.ts` (`IswcFormControl`) | form-controls (input, select, checkbox, ...) | `label`, `hint`, `error-text`, `disabled`, `readonly`, `required`, `aria-describedby`, `aria-invalid` |
| **2. Base de familia** | `src/components/layout/utils/modal-base.ts` (`ModalBase`) | `<iswc-dialog>`, `<iswc-drawer>` | open/close animado cancelable, focus trap, light-dismiss, slots label/footer, events `iswc-show`/`iswc-hide` |
| **3. Base generica** | `src/core/iswc-reactive.ts` (`IswcReactive`) | todos los demas | initShadow, `#mounted`, upgradeProperties, hooks `onConnected`/`onDisconnected`/`onAttributeChanged` |
| **4. Base minima** | `src/core/iswc-element.ts` (`IswcElement`) | cuando el componente no necesita reactividad | `defineElement`, `emit`, helpers de shadow |
| **5. Helpers sueltos** | `src/components/helpers/ui.ts` (`adoptCss`), `src/core/` | cuando aplica | Una sola cosa, importada bajo demanda |

### Como decidir que usar

- **Es un form-control** (acepta `name`/`value`/`required` y muestra label/hint/error)
  -> extiende `IswcFormControl`. Ver `<iswc-input>` y `<iswc-checkbox>`.
- **Es un modal con focus management** (overlay, backdrop, escape cierra) -> extiende
  `ModalBase`. La subclase solo aporta template + animaciones.
- **Es un Web Component normal** con shadow + atributos observados -> extiende
  `IswcReactive`. Te quita ~30 lineas de boilerplate.
- **Necesitas un unico helper** -> importalo de `src/core/` o `src/components/helpers/`.

### Jerarquia de herencia

```
HTMLElement
  ^ extends
IswcElement              (shadow + helpers + emit)
  ^ extends
IswcReactive             (props reactivas + lifecycle + observed + hooks)
  ^ extends
IswcFormControl           (atributos de formulario + sync de aria)
```

```
HTMLElement
  ^ extends
ModalBase                (open/close + focus + animaciones)
  ^ extends
IsDialog                 (template + animaciones fade/scale)
IsDrawer                 (template + animaciones slide + placement)
```

### Red flags

Si estas escribiendo uno de estos, para y reconsidera:

- `el.hasAttribute('foo')` + `el.toggleAttribute('foo', v)` -> usa `IswcReactive` y sus
  props.
- `#upgradeProperties() { for (const a of ...) ... }` -> usa el helper de `src/core/`.

## R6 Resaltado de `<pre class="code">`

El resaltado lo hace `<iswc-code>` con su **motor nativo** (`code-highlight`):
no hay CodeMirror ni sus temas (`cm-s-*`).

- La logica vive en `src/core/code.js` (`paint`, `watchDom`) para que
  `<iswc-cdn-snippet>` (un componente) pueda importarla;
  `agents/scripts/highlight-pre.js` solo arranca el pintado en la pagina.
- Se monta `<iswc-code readonly compact>` por cada `<pre class="code">`.
- El tema son las custom properties `--iswc-code-*`: el componente reacciona al
  evento `iswc-theme-change` y vuelve a pintar solo.
- `data-cm-source` es un nombre **legacy** de la era CodeMirror: hoy es la cache
  del texto ya dedentado.
- El docs no es HTML estatico: `<iswc-preview-component>` monta cada preview
  cuando su JSON termina de bajar, asi que el arranque solo alcanza a los `<pre>`
  que ya existian. `watchDom()` encola los que aparezcan despues y
  `iswc-preview-ready` dispara el repintado.

**Errores a NO repetir:**

- **NO** introduzcas CodeMirror ni sus clases `cm-s-*`: el tema va por `--iswc-code-*`.
- **NO** pintes solo al arrancar: sin `watchDom()` y sin `iswc-preview-ready` los
  previews que llegan despues quedan sin resaltar.

Guardianes: `agents/tests/componentes/code-highlight.test.ts` y
`tests/componentes/code-theme-native.test.ts`.
