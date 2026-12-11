---
title: "17 — La demo de una app: el armazón compartido de iswc-base"
tags: [iswc-base, skills]
aliases: [demo-compartida]
---

<!-- @vendor 2026-11-30T00:00:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/17-demo-compartida.md -->
# 17 — La demo de una app: el armazón compartido de iswc-base

> Decisión del autor (2026-11-30): **la demo de referencia es la del kit** (`iswc-base/index.html`,
> servida en `http://127.0.0.1:5500/transversales/iswc-full/base/is-webcomponents/index.html`). **TODAS** las demos de todas
> las apps ISWC se forman **exactamente igual**: los mismos componentes del kit, la misma estructura,
> el mismo layout, la misma navegación. **Solo cambia el catálogo de componentes de la app.**
> Nada de UI propia reinventada.

## 1. El QUÉ (lo que se ve)

| | Demo del kit (referencia) | Demo de una app |
| --- | --- | --- |
| Shell | `<iswc-doc-demo>` | el mismo |
| Layout y navegación | los del kit (`iswc-split-panel`, `iswc-drawer`, nav por categorías) | los mismos |
| Componente de la demo | `<iswc-preview-component>` + playground `iswc-preview/v1` | el mismo |
| Tema y paletas | `<iswc-theme-toggle>` + `<iswc-palette-selector>` | los mismos |
| Catálogo | el manifest del kit (`src/manifest.ts`) | **el de la app**: `demo/manifest.json` |

La demo de una app muestra **cada componente registrado**, con su playground, como la del kit.

## 2. El CÓMO (el contrato)

### 2.1 Estructura de carpetas

> **Regla de vistas y demo (autor, 10-dic-2026)**: el playground vive en **`demo/`, en la RAÍZ del
> repo**, y `view/` contiene **solo vistas**.

```
<app>/
├── index.html                    ← shell de la app (<p-app>) (ver 03)
├── view/
│   └── <vista>/                  ← SOLO vistas: index.html, README.md y los recursos de la página
│                                   (nada de componentes, ni de `utils/`: eso va a `src/js/`)
└── demo/                         ← EL PLAYGROUND (en la raíz del repo)
    ├── index.html                ← la página: <iswc-doc-demo> + el módulo compartido
    ├── manifest.json             ← el catálogo: [{ "tag", "file" }]
    ├── <vista>/index.html        ← cada vista aislada, con datos de muestra
    └── components/
        └── <p>-galeria.ts        ← (opcional) el puente: valida el catálogo y llama al kit
```

Reglas de la carpeta `demo/`:

- **`manifest.json`**: una línea por componente de la app, `{ "tag", "file" }`, con `file` relativo a
  `demo/` (admite `?v=<hash>`). Un componente sin línea aquí **no aparece** en el playground.
- **`index.html`**: la página del playground. Solo el shell `<iswc-doc-demo>` y el módulo del kit.
  **Nada de nav, layout ni playground propios.**
- **`<vista>/index.html`**: la vista aislada, con datos de muestra. El playground presenta **todas** las
  vistas, no solo los componentes.
- **`components/<p>-galeria.ts`**: opcional. Si existe, es un **puente** al módulo del kit (validar el
  catálogo y pasarle las categorías), no una galería reimplementada.

Si el repo tenía la galería en la raíz (`index.html`), esa página pasa a `demo/index.html` y la raíz
**redirige** a `demo/` conservando `?s=` y el ancla (es el patrón que usaba `view/demo/index.html`).

### 2.2 Qué importa la página de la demo

El armazón del kit lo publica el build en `dist/cdn/preview/`:

| Módulo | Para qué |
| --- | --- |
| `preview/doc-demo-host.min.mjs` | arranca el loader, el tema/paleta y el shell `<iswc-doc-demo>` |
| `preview/doc-demo-galeria.min.mjs` | la galería compartida (`montarGaleria`): nav por categorías, `?s=`, playground |
| `preview/demo-compartida.min.mjs` | **entrada única**: host + galería + precarga de los tags de la app |

La app importa **el módulo del kit**, nunca una copia:

```js
// En el HTML (con el import map que escribe el build) o en el módulo puente:
const { montarDemoCompartida } = await import('@jeff-aporta/iswc-base/preview/demo-compartida.min.mjs');
await montarDemoCompartida({ manifest: new URL('./manifest.json', location.href) });
```

`@jeff-aporta/iswc-base/` es el alias que el build apunta **al pin de la app**: nunca escribas la URL
del kit a mano.

> **Typecheck sin red**: un `import` estático del módulo del kit (`.min.mjs`) hace que `deno task check`
> baje el archivo. Si el módulo se pide en runtime, usa la ruta publicada del loader
> (`new URL('../', L.selfBase).href`), que ya va al pin correcto. **Ojo**: ese import NO puede ser
> estático en el código del kit (`src/`): el guardián `alias-imports` (L2) exige que todo
> especificador con alias apunte a un archivo que exista en `src/`, y el módulo publicado es
> `dist/cdn/preview/…`. En el kit, el módulo se llama en runtime (URL relativa a `import.meta.url`); en
> la app, el alias sí vale (lo resuelve su import map).

### El pin

El pin de la app tiene que incluir el **armazón compartido**. Los dos módulos del kit:

| Módulo publicado | Para qué | Pin |
| --- | --- | --- |
| `preview/doc-demo-galeria.min.mjs` | la galería compartida (`montarGaleria`) | `2a651e44bbd1316b96942f14f26ff1c6175ac2c8` (verificado: es el que usa la app de diagramas) |
| `preview/demo-compartida.min.mjs` | la entrada única (`montarDemoCompartida`): host + galería + precarga | el commit que la introduce (el pin del kit, `PIN`) |

Con un pin anterior al armazón, la app **no puede** armar su demo: sube el pin
(`deno task pin --nuevo=ultimo && deno task vendor:ISWC`) y re-vendoriza las tools.

### 2.3 El manifest

```json
[
  { "tag": "<p>-app", "file": "../src/js/components/<p>/<p>-app.json" },
  { "tag": "<p>-hola", "file": "../src/js/components/<p>/hola/<p>-hola.json" }
]
```

> Los componentes de una vista viven en `src/js/components/<p>/<vista>/` (no en `view/`): en `view/` solo
> hay vistas.

- `file` es la **definición** del componente (`iswc-preview/v1`): la que trae su demo y su playground.
- El catálogo puede estar **en otro origen** (el de otra app, el de un plugin): `montarGaleria` acepta
  una URL absoluta y resuelve cada `file` contra ella.
- La galería agrupa el nav por la `category` de cada definición; `categorias` (opcional) solo les da
  rótulo y orden: `{ diagrams: 'Diagramas', editores: 'Editores' }`.

### 2.4 Qué hace la galería compartida por ti (y qué NO tienes que hacer)

- Pide al loader el **tag del propio componente** (`def.tag`) y **los tags que aparecen en el markup
  de su demo**, sean del kit (`iswc-*`) o de la app (`iswd-`, `paty-`, cualquier prefijo): el
  playground se ve igual que en la del kit.
- Espera al registrador de la app (`<p>Loader.min.mjs`, que escribe el build) si todavía no ha
  registrado sus tags.
- Guarda la selección en `?s=` y levanta el tema, la paleta, el buscador de categorías y el modo
  compacto, igual que la del kit.

## 3. Ejemplo mínimo copiable

Tres archivos. Copiarlos tal cual (cambia `<p>` por el prefijo de tu app) y la demo ya es la del kit.

**`demo/index.html`**

```html
<!doctype html>
<html lang="es" data-theme="dark" data-palette="delfin">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mi App · componentes</title>
<meta name="robots" content="noindex">
<script src="../../dist/cdn/boot.js"></script>
<!-- iswc:precarga:inicio -->
<!-- iswc:precarga:fin -->
<style>
  /* La fuente la define la app (NO la paleta): mismo token que el resto de la app. */
  :root { --iswc-font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
</style>
</head>
<body>
  <!-- La MISMA demo que la del kit (iswc-base/index.html): shell <iswc-doc-demo> + galería compartida.
       La app no pinta nav, ni layout, ni playground: solo aporta su catálogo (demo/manifest.json). -->
  <iswc-doc-demo
    brand="Mi App"
    brand-icon="mdi:apps-box"
    brand-href="../../"
    sheets-cache="miapp-sheets"
    storage-key-nav="miapp-nav"
  ></iswc-doc-demo>
  <script type="module">
    const { montarDemoCompartida } = await import('@jeff-aporta/iswc-base/preview/demo-compartida.min.mjs');
    await montarDemoCompartida({ manifest: new URL('./manifest.json', location.href) });
  </script>
  <!-- La galería compartida marca `data-app-ready` al montar; el watchdog revela la página si falla. -->
  <script>setTimeout(function () { document.documentElement.setAttribute('data-app-ready', ''); }, 6000);</script>
</body>
</html>
```

**`demo/manifest.json`**

```json
[
  { "tag": "miapp-app", "file": "../src/js/components/miapp/miapp-app.json" },
  { "tag": "miapp-hola", "file": "../src/js/components/miapp/hola/miapp-hola.json" }
]
```

**`demo/components/miapp-galeria.ts`** (opcional; solo si quieres validar el catálogo o poner rótulos)

```ts
// @contexto INDICE.md · agents/skills/iswc-foundation/SKILL.md
/**
 * Galería de componentes `miapp-*`. NO es una galería propia: es el puente al armazón del kit.
 */
import { type LoaderGaleria, ManifestDemoSchema } from '../../src/js/consts/schemas/demo.schemas.js';

const L = (globalThis as { iswcLoader?: LoaderGaleria }).iswcLoader;
if (!L) throw new Error('galería: falta iswcLoader');
const kit = new URL('../', L.selfBase).href; // …/dist/cdn/ del kit (su pin)
type ModuloDemo = {
  montarDemoCompartida(opts: { manifest: URL; categorias?: Record<string, string> }): Promise<void>;
};
const modulo: ModuloDemo = await import(new URL('preview/demo-compartida.min.mjs', kit).href);

const indice = ManifestDemoSchema.parse(
  await fetch(new URL('./manifest.json', document.baseURI)).then((r) => r.json()),
);
await modulo.montarDemoCompartida({
  manifest: new URL('./manifest.json', document.baseURI),
  categorias: { shell: 'Shell', hola: 'Hola' },
});
```

Y el build de la app tiene que declarar la página (para que el import map y las precargas se escriban):

```ts
// src/utils/build.ts
{ archivo: 'demo/index.html', kit: ['iswc-doc-demo', ...KIT_TAGS], app: ['demo/components/miapp-galeria.ts', MODULO_ARRANQUE] },
```

## 4. El guardián (W-DEMO-01..04)

La app trae el guardián vendorizado (`src/vendor/iswc-base/tools/demo-compartida.ts`):

```bash
deno run -A src/vendor/iswc-base/tools/demo-compartida.ts   # 0 verde · 1 rojo
# o, en una app creada con create-iswc-app:
deno task demo:verificar
```

| Requisito | Qué mira |
| --- | --- |
| **W-DEMO-01** | la demo se monta con el armazón compartido (`<iswc-doc-demo>` + `doc-demo-galeria`/`demo-compartida`); una galería propia es un fallo |
| **W-DEMO-02** | el catálogo (`demo/manifest.json`) existe y es `[{ tag, file }]` |
| **W-DEMO-03** | **todo componente registrado** (`APP_TAGS` + `VIEW_TAGS` de `src/js/kit-tags.ts`) está en el catálogo |
| **W-DEMO-04** | cada entrada apunta a su definición `iswc-preview/v1`, del mismo tag, con al menos un bloque `demo` (el playground) |

Como las rutas por defecto de la herramienta son las de la regla vieja (`view/demo/`), la app le pasa
las suyas (`{ html: 'demo/index.html', manifest: 'demo/manifest.json' }`); la plantilla lo hace con
`deno task demo:verificar` (`scripts/gate/demo-verificar.ts`).

En la app entra en el gate por `tests/vistas/demo-compartida.test.ts` (`deno task test:all`).
En el kit lo prueba `tests/gobernanza/demo-compartida.test.ts`, que además exige que **la plantilla**
pase el guardián.

### 4.1 El guardián de la regla de vistas y demo (`W-VD-01..05`)

El guardián de la demo no mira la forma de `view/`. Eso lo vigila otra prueba, la del **QUÉ** de la
regla de vistas y demo (autor, 10-dic-2026), sembrada en la plantilla como
`tests/vistas/vistas-y-demo.test.ts`:

| Requisito | Qué mira |
| --- | --- |
| **W-VD-01** | toda carpeta de `view/` tiene `index.html` |
| **W-VD-02** | en `view/` no hay componentes: ni `.ts`/`.scss` de componente, ni `components/`, ni `utils/` |
| **W-VD-03** | `demo/` existe en la raíz, con `index.html` y `manifest.json` |
| **W-VD-04** | el catálogo lista todos los tags registrados (`APP_TAGS` + `VIEW_TAGS`) |
| **W-VD-05** | el playground presenta las vistas (`demo/<vista>/index.html` y sus tags en el catálogo) |

## 5. Errores típicos

| Síntoma | Causa | Fix |
| --- | --- | --- |
| La demo sale en blanco | el componente no está registrado en el loader | que el registrador de la app (`<p>Loader.min.mjs`) se cargue antes que la galería; el guardián W-DEMO-03 avisa |
| El componente se ve sin definir | el tag no está en `manifest.json` | añadir su línea al catálogo |
| La demo se ve distinta a la del kit | la app se pintó su propia galería | borrarla y usar el módulo del kit (W-DEMO-01) |
| `deno task check` pide red | `import` estático del `.min.mjs` del kit | pedirlo en runtime por `L.selfBase` |
| El playground no aparece | el bloque `demo` no trae `target`/`controls` | revisar el `.json` del componente (W-DEMO-04) |

## 6. Dónde está el código

| Pieza | Ruta (en el kit) |
| --- | --- |
| Galería compartida | `src/components/layout/utils/doc-demo-galeria.ts` |
| Entrada única de la demo | `src/components/layout/utils/demo-compartida.ts` |
| Host del shell | `src/components/layout/utils/doc-demo-host.ts` |
| Guardián (lo vendorizan las apps) | `src/vendor-distributions/shared/tools/demo-compartida.ts` |
| Spec del dominio | `agents/specs/galeria/spec.md` (§S-G5) |

Siguiente: [[09-alinear-app|09-alinear-app.md]] (si la app ya existe) ·
[[01-estructura|01-estructura.md]] (dónde va cada cosa).
