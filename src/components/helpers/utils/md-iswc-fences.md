---
tag: ""
category: helpers
status: module
source: ./md-iswc-fences.ts
---
# `md-iswc-fences` (módulo)

## Propósito

Resuelve fences Markdown ` ```iswc-<nombre> ` → tag de diagrama `iswd-*` (del plugin de diagramas
`iswc-diagrams`, solo lectura). Acepta kind corto (`flowchart`, `er`) o nombre de tag
(`er-diagram`, `sequence-diagram`).

El **lenguaje** del fence sigue siendo `iswc-<kind>` (es el dialecto del fence); lo que cambia es el
**tag** que se monta: los diagramas ya no son del kit, así que se montan con el prefijo del plugin
(`iswd-`). Un kind que no esté en el mapa devuelve el nombre tal cual (`iswc-<kind>`); si el lang no
empieza por `iswc-`, devuelve `null` y el fence se pinta como bloque de código.

Tras el lenguaje, el fence acepta **atributos** del diagrama: `nombre=valor` o `nombre="valor con espacios"`
(por ejemplo `diagram-style`, que con el estilo ISWC activa los carriles del flujo). Solo nombres en kebab; `on*`, `class` y
`color` se ignoran. Los arma `fenceAttrs(info)` de `md-lite`.

## Importación

```js
import { resolveIswcFenceTag, escapeJsonForScript } from
  'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@SHA/dist/cdn/helpers/md-iswc-fences.min.mjs';

resolveIswcFenceTag('iswc-flowchart'); // 'iswd-flowchart'
resolveIswcFenceTag('iswc-er');        // 'iswd-er-diagram'
resolveIswcFenceTag('js');             // null
```

## API

| Export | Uso |
| --- | --- |
| `resolveIswcFenceTag(lang)` | Lang del fence → tag del plugin (`iswd-*`), o `null` si no es fence `iswc-` o el kind no existe. |
| `escapeJsonForScript(text)` | Evita romper `</script>` al embeber JSON. |

Kinds mapeados: flowchart, sequence, class, state, er, block, component, mindmap,
gantt, timeline, org-chart, sankey, quadrant, venn, usecase, swimlane, journey
(+ alias con sufijo `-diagram` / `-map` / `-chart`).

Consumido por `md-lite`. No inventar otro mapa de fences en la app.

## Eventos

| Evento | Descripción |
| --- | --- |
| _(ninguno)_ | Este componente no emite eventos personalizados. |

<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-component');
// El componente no emite eventos personalizados.
// Escucha los nativos si los necesitas:
el.addEventListener('click', (e) => {
  console.log('click', e);
});
```

</details>
