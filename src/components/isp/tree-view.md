---
tag: iswc-tree-view
tags:
  - iswc-tree-view
category: isp
status: public
source: ./tree-view.ts
style: ./tree-view.scss
preview: ./tree-view.json
---
# `<iswc-tree-view>`

## Propósito

Árbol jerárquico editable portado de `TreeRowView.svelte` (ClientesIS / cursos):
expansión, drag & drop, historial undo/redo, modo protegido, drawer de ficha
y confirmación de borrado. Distinto de `<iswc-tree>` (navegación, sin mutaciones).

Este módulo registra `<iswc-tree-view>`.

## Cuándo usarlo

Planes de estudio, catálogos anidados y cualquier lista plana con `flatPath`
tipo `"1.2.3"` que el consumidor mapea vía `customs`.

## Cuándo no usarlo

Navegación de archivos o menú jerárquico de solo lectura → `<iswc-tree>`.
CRUD tabular sin jerarquía → `<iswc-catalogo-gen>`.

## Importación

```js
import './tree-view.js';
```

## Ejemplo mínimo

```html
<iswc-tree-view id="tv" label-field="titulo" style="height: 24rem;"></iswc-tree-view>
<script type="module">
  const tv = document.getElementById('tv');
  tv.list = [
    { iplan: '1', titulo: 'Módulo 1' },
    { iplan: '1.1', titulo: 'Introducción' },
  ];
  tv.customs = {
    entrie: 'contenido',
    entries: 'Plan',
    getFlatPath: (r) => String(r.iplan ?? '').trim(),
    setFlatPath: (r, fp) => { r.iplan = fp; },
    topMenuActions: (tree) => [{
      icon: 'mdi:plus-circle-outline', title: 'Agregar',
      onClick: () => tree.addRoot?.(),
    }],
  };
</script>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `readonly` | boolean | Apaga mutaciones. |
| `draggable` | boolean | Default true. `draggable="false"` lo apaga. |
| `disabled` | boolean | Host inerte. |
| `label-field` | string | Campo del nodo para el label. Default `titulo`. |
| `helper-field` | string | Texto secundario a la derecha. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `list` / `List2Rows` | lectura/escritura | Array plano. Alternativa: `customs.list()`. |
| `customs` | lectura/escritura | Contrato `ITreeCustoms` (hooks del consumidor). |
| `treeController` | lectura/escritura | `TreeRowViewAdapter`. Se crea si falta. |
| `bAllowed` | lectura/escritura | `{ Crear, Modificar, Eliminar, Visualizar }`. |
| `onError` | lectura/escritura | `(msg) => void`. |
| `renderRow` | lectura/escritura | `(node, el) => void` pinta el label. |
| `renderHelper` | lectura/escritura | `(node, el) => void`. |

### Slots

| Slot | Uso |
| --- | --- |
| `header` | Extra debajo del toolbar. |
| `frm` | Formulario de la ficha (drawer). |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-error` | `{ message: string }` | no |
| `iswc-select` | `{ node: unknown; flatPath: string }` | no |
| `iswc-frm-open` | `{ record: unknown; itdForm: string; ancestors: unknown[]; isNew: boolean }` | no |
| `iswc-frm-close` | `Record<string, never>` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-select` | Emitido al seleccionar un elemento. |
| `iswc-frm-open` | Evento personalizado del componente (frm open). |
| `iswc-frm-close` | Evento personalizado del componente (frm close). |
| `iswc-error` | Emitido cuando se produce un error. |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-tree-view');
el.addEventListener('iswc-select', (e) => {
  console.log('iswc-select', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `refresh()` | Reinyecta list + pinta. |
| `showDelete(obj)` | Abre confirm-delete del nodo. |
| `runCustomsPreSubmit()` | Sanea + `commitFlatPaths` antes de persistir. |

Las piezas para personalizar se importan de su módulo de origen (sin re-exports, S-TS9):
`TreeCustomsBase` de `./isp/customs-base.min.mjs`, `TreeRowViewAdapter` de `./isp/tree-view-adapter.min.mjs`,
`TreeRowAdapter` de `./isp/tree-view-row-adapter.min.mjs` y `objRootsToNodes` / `groupedWithSeparators` /
`TreeNode` de `./isp/tree-view-flow.min.mjs`.

### CSS parts

| Part | Uso |
| --- | --- |
| `root` | Host interno `.isp-tree`. |
| `toolbar` | Barra superior. |
| `body` | Lista scrollable. |
| `drawer` | Ficha lateral. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--trvwr-hvr-dflt` | Hover de fila. |
| `--trvwr-hghlght-bg` | Fila seleccionada/enfocada. |
| `--trvwr-fcs-rng` | Anillo de foco. |
| `--iswc-text` | Color de texto. |
| `--iswc-accent` | Acento (drop + caret). |

### Integración con formularios

No es form-associated. El formulario de ficha vive en el slot `frm`.

## Comportamiento

- `customs.getFlatPath` / `setFlatPath` mapean el id de dominio (`iplan`, etc.).
  `flatPath` muta durante moves; el dominio se escribe en `runCustomsPreSubmit`.
- **Roles 3D** por nodo: tres ejes (`topology`, `containment`, `mobility`) más
  `freeze` puntual. Los getters (`isAtom`, `isPrison`, …) son solo lectura.
  Guía ilustrativa completa con casos de uso y matriz de efectos:
  **[tree-view-roles.md](./utils/tree-view-roles.md)**.
- Toolbar default: extender `TreeCustomsBase` (agregar, expandir, undo/protección/redo).
- Drag: reorder entre hermanos y nest `into` en agrupadores. `canDrop` combina roles
  (`hermetic`, `freezer`, anti-ciclos). Ver guía de roles.
- Doble clic abre drawer en edit (o view si readonly). Delete pide reescribir el código.
  `extinguish` / `release` dependen de `containment` (prisión vs celda).

## Dependencias y componentes relacionados

- [`../layout/drawer.js`](../layout/drawer.js), [`../layout/dialog.js`](../layout/dialog.js)
- [`./confirm-delete.js`](./confirm-delete.js)
- [`../actions/button.js`](../actions/button.js), [`../actions/dropdown.js`](../actions/dropdown.js)
- No confundir con [`../navigation/tree.md`](../navigation/tree.md) (`<iswc-tree>`).

Tags del módulo: `<iswc-tree-view>`.

## Accesibilidad

El body es `role="tree"`; cada summary es `role="treeitem"` con teclado
(↑/↓/←/→/Home/End). El drawer y los modales atrapan foco.

## Ejemplo avanzado

Ver también **[Roles 3D](./utils/tree-view-roles.md)** para cuándo usar `atom`,
`hermetic`, `prison`, `freezer`, etc.

```html
<iswc-tree-view id="plan" label-field="titulo" style="height: 28rem;">
  <form slot="frm">
    <iswc-input name="titulo" label="Título"></iswc-input>
  </form>
</iswc-tree-view>
<script type="module">
  import './isp/tree-view.min.mjs';
  import { TreeCustomsBase } from './isp/customs-base.min.mjs';
  class PlanCustoms extends TreeCustomsBase {
    entrie = 'contenido';
    entries = 'Plan de contenidos';
    getFlatPath = (r) => String(r.iplan ?? '').trim();
    setFlatPath = (r, fp) => { r.iplan = fp; };
    levelName = ({ depth }) => depth === 0 ? 'Módulo' : 'Lección';
    updateNode = (node, isNew) => {
      const depth = Number(node.depth ?? 0);
      node.topology = depth >= 1 ? 'atom' : 'group';
      if (depth < 1) node.containment = 'hermetic';
      if (!isNew) return;
      if (!node.titulo) node.titulo = node.isAtom ? 'Nueva lección' : 'Nuevo módulo';
    };
    rowActions = (node, tree) => [
      { icon: 'mdi:arrow-up', title: 'Subir', onClick: () => tree.move?.(node, 'up') },
      { icon: 'mdi:arrow-down', title: 'Bajar', onClick: () => tree.move?.(node, 'down') },
    ];
  }
  const el = document.getElementById('plan');
  el.customs = new PlanCustoms();
  el.list = [ { iplan: '1', titulo: 'Módulo 1' }, { iplan: '1.1', titulo: 'Tema A' } ];
</script>
```

## Errores comunes

- Usar `<iswc-tree>` pensando que trae drag/historial: ese tag es solo navegación.
- Olvidar `getFlatPath` / `setFlatPath`: los moves no llegan al dominio al guardar.
- Llamar `commitFlatPaths()` a mano: el punto de entrada es `runCustomsPreSubmit()`.
- Inventar `variant="ghost"` en botones del consumidor sin mirar `VALID_*` de `iswc-button`.
- Usar tag sin importar módulo primero.

## Reglas para LLM

- Reusar componente y dependencias antes de implementación paralela.
- Mantener nombres exactos de tags y API.
- Booleano se activa por presencia; no usar `attr="false"` salvo `draggable="false"`.
- **Roles:** leer [tree-view-roles.md](./utils/tree-view-roles.md) antes de modelar nodos;
  asignar `topology` / `containment` / `mobility` en `updateNode`, nunca getters.
- Leer callers/shared antes de cambiar; corregir raíz común.
- No modificar API basándose solo en preview.
- No portar ObjJConfig: drawer + slot `frm` + `iswc-confirm-delete`.

## Fuentes

- [JavaScript](./tree-view.ts)
- [CSS](./tree-view.scss)
- [Roles 3D — guía ilustrativa](./utils/tree-view-roles.md)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./tree-view.json)

## Relación con ISP

Fuente: `ISW-ClientesIS/.../cursos/TreeView/TreeRowView.svelte` + cascada
`_treeAdapter/` + `_asRow/`. UI Svelte traducida a tags `is-*`:
`FlexOptions` → `<iswc-flex-options>`, `FloatingComponent` → `<iswc-float-card>`.
ObjJConfig no se porta: drawer + slot `frm` + `iswc-confirm-delete`.
