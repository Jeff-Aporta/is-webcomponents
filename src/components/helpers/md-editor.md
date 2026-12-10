---
tag: iswc-md-editor
tags:
  - iswc-md-editor
category: helpers
status: public
source: ./md-editor.ts
style: ./md-editor.scss
preview: ./md-editor.json
---
# `<iswc-md-editor>`

## Propósito

Vista previa de solo lectura (markdown + HTML híbrido + chips `{{variable}}`) que al hacer clic, doble clic o Enter abre un `<iswc-dialog>` a pantalla completa para revisar (solo lectura) o editar (WYSIWYG + texto plano) el contenido. Port de la UX de `PromptBodyEditor` de PatyIA.

Este módulo registra `<iswc-md-editor>`.

## Cuándo usarlo

- Instrucciones/prompts con `{{variables}}` que hay que revisar o editar en un diálogo grande.
- Snippets generados (p. ej. `iswc-cdn-snippet`) que solo se revisan y copian, sin edición.
- Cualquier bloque de texto MD/HTML donde una vista embebida (siempre visible) sería demasiado alta.

## Cuándo no usarlo

- Solo pintar MD embebido (sin modal/tools): usar `<iswc-md-render>`.
- Edición ligera in-place: `<iswc-md-render can-edit>`.
- Formularios de texto corto: usar `<iswc-input>`/`<iswc-textarea>`.
- Rich text WYSIWYG de propósito general sin variables ni preview: usar `<iswc-rte>`.

## Importación

```js
import './md-editor.js';
```

## Ejemplo mínimo

```html
<iswc-md-editor
  label="Prompt del sistema"
  value="# Instrucción&#10;&#10;Eres un asistente que responde en **español**."
></iswc-md-editor>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `value` | string | Markdown/HTML fuente con `{{variables}}`. |
| `can-edit` | boolean | Habilita edición (toolbar, contenteditable, texto plano, botón Guardar). |
| `readonly` | boolean | Fuerza solo lectura aunque haya `can-edit`. |
| `label` | string | Título del diálogo (o usar el atributo global `title`). |
| `placeholder` | string | Texto cuando la vista previa está vacía. |
| `edit-block-reason` | string | Tooltip de la vista previa cuando no se puede editar. |
| `open` | boolean | Diálogo abierto (reflejado); ver `open()`/`close()`. |
| `api` | string (JSON) | Config `IswcMdEditorApiConfig` (endpoints HTTP). |
| `src` | string | Atajo GET: equivale a `api.endpoints.get`. |
| `filename` | string | Nombre de archivo en el header del diálogo. |
| `fullscreen-scope` | `global` \| `local` | Ámbito del diálogo fullscreen. |
| `fill` | boolean | El preview estira al 100% del alto del padre (paneles flex / splits). |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `value` | lectura/escritura | Refleja el atributo `value`. |
| `canEdit` | lectura/escritura | Refleja `can-edit`. |
| `readonly` | lectura/escritura | Refleja `readonly`. |
| `label` | lectura/escritura | Refleja `label`. |
| `placeholder` | lectura/escritura | Refleja `placeholder`. |
| `editBlockReason` | lectura/escritura | Refleja `edit-block-reason`. |
| `api` | lectura/escritura | `IswcMdEditorApiConfig` — persistencia por fetch. |
| `actions` | lectura/escritura | `IswcMdEditorActions` — callbacks custom (JS only; prioridad sobre `api`/`src`). |
| `document` | lectura/escritura | Documento canónico (meta + content). |
| `src` / `filename` / `fullscreenScope` | lectura/escritura | Reflejan atributos. |

### Slots

No expone.

### Eventos

<!-- eventos: generado por agents/scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-open` | `Record<string, never>` | no |
| `iswc-close` | `Record<string, never>` | no |
| `iswc-load` | `{ document: unknown }` | no |
| `iswc-error` | `{ action: 'load' \| 'persist' \| 'delete'; error: string }` | no |
| `iswc-persist` | `{ value: string; document: unknown }` | no |
| `iswc-delete` | `{ document: unknown }` | no |
| `iswc-download` | `{ filename: string; bytes: number }` | no |
| `iswc-change` | `undefined` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-change` | Emitido al confirmar el cambio de valor (escribe como `change` nativo). |
| `iswc-persist` | Evento personalizado del componente (persist). |
| `iswc-load` | Emitido cuando el recurso se ha cargado. |
| `iswc-error` | Emitido cuando se produce un error. |
| `iswc-download` | Emitido al iniciar una descarga. |
| `iswc-open` | Evento personalizado del componente (open). |
| `iswc-close` | Evento personalizado del componente (close). |

| Evento | Detail | Cuándo |
| --- | --- | --- |
| `iswc-change` | `{ value, document? }` | Al cerrar confirmando borrador — solo si `can-edit`. |
| `iswc-persist` | `{ value, document? }` | Al pulsar «Guardar» (y tras `actions.persist` / PUT remoto). |
| `iswc-load` | `{ document }` | Tras `load()` exitoso. |
| `iswc-error` | `{ action, error }` | Fallo en load/persist/delete. |
| `iswc-download` | `{ filename, bytes }` | Tras `download()`. |
| `iswc-open` | `{}` | Diálogo abierto. |
| `iswc-close` | `{}` | Diálogo cerrado. |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-md-editor');
el.addEventListener('iswc-change', (e) => {
  console.log('iswc-change', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Notas |
| --- | --- |
| `open()` / `close()` | Abre / cierra el diálogo. |
| `load()` | `actions.load` → `src` / `api.endpoints.get`. |
| `persistRemote()` | `actions.persist` → PUT/POST de `api`. |
| `removeRemote()` | `actions.delete` → DELETE de `api`. |
| `setDocument(doc)` | Aplica documento canónico. |
| `download()` | Descarga el markdown actual. |

### CSS parts

| Part | Uso |
| --- | --- |
| `preview` | Contenedor de la vista previa (clic para abrir). |
| `preview-body` | Contenido renderizado (markdown + HTML + chips). |
| `preview-empty` | Texto de estado vacío. |
| `copy` | `<iswc-copy-button>` de la vista previa. |
| `dialog` | El `<iswc-dialog>` interno. |
| `dialog-label` | Título del diálogo. |
| `toolbar` | Barra de formato (solo si `can-edit`). |
| `toolbar-button` | Cada botón de la toolbar. |
| `plain-switch` | Switch «Texto plano». |
| `vars` / `vars-label` / `vars-list` | Tira de chips `{{variable}}`. |
| `surface` | Superficie editable/preview dentro del diálogo. |
| `plain` | `<textarea>` del modo texto plano. |
| `footer` / `footer-close` / `footer-discard` / `footer-save` | Pie del diálogo. |
| `dialog-filename` | Subtítulo del diálogo con el nombre del archivo. |
| `footer` | Pie del diálogo. |
| `footer-discard` | Botón «Descartar» del pie. |
| `footer-download` | Botón «Descargar» del pie. |
| `footer-meta` | Metadatos del archivo en el pie (tamaño, fecha, etc.). |
| `footer-save` | Botón «Guardar» del pie. |
| `vars` | Sección de variables detectadas en el markdown. |
| `vars-label` | Título de la sección de variables. |
| `vars-list` | Lista de variables detectadas. |

### Custom states

No expone.

### CSS custom properties

| Propiedad | Notas |
| --- | --- |
| `--preview-max-height` | Alto máximo de la vista previa (default `16em`). |
| `--var-tone-h` | (por chip) tono hsl determinista derivado del nombre de la variable. |

### Integración con formularios

No es form-associated: es un visor/editor de contenido, no un control de formulario.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> `<iswc-md-editor>` — Web Component (vanilla, zero dependencias).
> Vista previa de solo lectura (markdown + HTML híbrido + chips `{{var}}`) que
> al hacer clic/doble clic/Enter abre un `<iswc-dialog>` a pantalla completa
> para revisar (modo solo lectura) o editar (modo WYSIWYG + texto plano).

Con `can-edit=false` (default): abrir el diálogo es solo revisión — sin toolbar, contenido no editable, «Guardar» deshabilitado; «Descartar»/«Cerrar» solo cierran. El botón de copiar de la vista previa funciona siempre, con o sin `can-edit`.

Con `can-edit`: el contenido es editable en modo WYSIWYG (contenteditable) con toolbar (deshacer/rehacer, negrita, cursiva, H1/H2, lista) y un switch «Texto plano» para editar el markdown fuente sin renderizar. Escribir `{{nombre}}` completo lo convierte automáticamente en chip de color determinista por nombre.

El **preview** (y la superficie readonly del diálogo) usa el mismo hydrate que `<iswc-md-render>`: fences/`inline` → `iswc-code`, ` ```iswc-* ` → diagramas viewer, HTML `is-*` con `ensure` lazy. Clic en embeds no abre el diálogo.

**Persistencia:** elige una vía.

1. **API HTTP** — `api` / `src` con `IswcMdEditorApiConfig.endpoints`.
2. **Actions custom** — `el.actions = { load, persist, delete }` (prioridad sobre HTTP; útil sin app URL).
3. **Solo local** — sin `api` ni `actions`: Guardar emite `iswc-persist` y el host decide.

## Dependencias y componentes relacionados

- [`./md-render.md`](./md-render.md) (`<iswc-md-render>`) — render inline sin tools
- [`./md-hydrate.js`](./utils/md-hydrate.js) — lazy ensure + upgrade iswc-code / diagramas
- [`./md-iswc-fences.js`](./utils/md-iswc-fences.js) — mapa `iswc-*` → tag
- [`../layout/dialog.js`](../layout/dialog.js) (`<iswc-dialog>`)
- [`../actions/button.js`](../actions/button.js) (`<iswc-button>`)
- [`../actions/copy-button.js`](../actions/copy-button.js) (`<iswc-copy-button>`)
- [`../forms/switch.js`](../forms/switch.js) (`<iswc-switch>`)
- [`../media/icon.js`](../media/icon.js) (`<iswc-icon>`)
- [`./md-lite.js`](./utils/md-lite.js) — `mdToHtml()`, markdown ligero sin dependencias npm.
- [`./md-editor-api.js`](./utils/md-editor-api.js) + [`./md-editor-api.d.ts`](./md-editor-api.d.ts)
- [`../_shared/prompt-md.js`](./utils/prompt-md.js) — variables `{{nombre}}` + render MD/HTML híbrido.
- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-md-editor>`.

## Accesibilidad

- La vista previa tiene `role="button"` y `tabindex="0"`; Enter/Espacio abren el diálogo.
- El diálogo hereda el manejo de foco, Escape y `aria-modal` de `<iswc-dialog>`.
- El surface editable usa `role="textbox"` y `aria-multiline="true"`.

## Ejemplo avanzado

```html
<iswc-md-editor id="tpl" can-edit label="Plantilla"></iswc-md-editor>
<script type="module">
  const el = document.getElementById('tpl');

  // Opción A — sin app URL: callbacks manuales
  el.actions = {
    async load() {
      return { content: localStorage.getItem('tpl') || 'Hola {{nombre}}', filename: 'tpl.md' };
    },
    async persist(doc) {
      localStorage.setItem('tpl', doc.content);
      return { ...doc, updatedAt: new Date().toISOString() };
    },
  };
  await el.load();

  // Opción B — API HTTP (alternativa)
  // el.api = { baseUrl: 'https://api.ejemplo.com', endpoints: { get: '/docs/1', put: '/docs/1' } };
  // await el.load();
</script>
```

## Errores comunes

- Usar el tag sin importar el módulo primero.
- Esperar que `Descartar` emita algún evento: no emite nada, solo cierra.
- Esperar edición con `can-edit` ausente: por defecto es solo lectura.
- Inventar una propiedad `open` de lectura/escritura: es un atributo reflejado + métodos `open()`/`close()`, no un accessor.
- Usar este tag solo para pintar MD embebido: preferir `<iswc-md-render>`.
- Copiar preview contra fuente actual; JS/CSS prevalecen.

## Reglas para LLM

- Reusar componente y dependencias antes de implementación paralela.
- Mantener nombres exactos de tags y API.
- Booleano se activa por presencia; no usar `attr="false"` salvo contrato explícito.
- Leer callers/shared antes de cambiar; corregir raíz común.
- No modificar API basándose solo en preview.

## Fuentes

- [JavaScript](./md-editor.ts)
- [CSS](./md-editor.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./md-editor.json)
