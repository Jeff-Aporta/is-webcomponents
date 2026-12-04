---
tag: iswc-text
tags:
  - iswc-text
category: isp
status: public
source: ./text.ts
style: ./text.scss
preview: ./text.json
---
# `<iswc-text>`

## Propósito

Texto en línea con color semántico y recorte por número de líneas. Port de
`src/lib/typography/Text.svelte` de ISP.

Este módulo registra `<iswc-text>`.

## Cuándo usarlo

Para dar color semántico a un fragmento de texto, o para recortar contenido
largo a N líneas con elipsis dentro de una tarjeta o celda.

## Cuándo no usarlo

No usar para títulos (usa `<iswc-heading>`) ni para párrafos de contenido donde
un `<p>` normal ya sirve.

## Importación

```js
import './text.js';
```

## Ejemplo mínimo

```html
<iswc-text color="success">Aprobado</iswc-text>
<iswc-text lines="2">Texto largo que se recorta a dos líneas…</iswc-text>
```

## Mapeo Svelte → Web Component

- `color` en ISP pasaba por `colorVar()` → `var(--iswc-<color>)`. Aquí el mapeo
  vive en el CSS (`:host([color=…])`) y cae siempre a tokens del tema
  (`--iswc-brand-text`, `--iswc-color-success-500`, …), nunca a un literal.
- El clamp: ISP resolvía `--mx-lns` con `attr(data-clamp-lines type(<integer>))`,
  soportado hoy solo en Chrome. Aquí el JS escribe `--mx-lns` en el host desde
  el atributo `lines`, con la misma normalización (`max(0, floor(Number(lines)))`
  y clamp solo si es `>= 1`).
- ISP marcaba `data-clamp-lines`; aquí el selector de estado es el propio
  atributo `lines` (`:host([lines])`).

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `color` | semántico · `current` · color CSS | Sin attr: hereda. `current` → `currentColor`. Otro string → color CSS. |
| `mix` | string (`0%`…`100%`) | Mezcla hacia `mix-with` vía `color-mix`. |
| `mix-with` | `text` · `transparent` · `white` · `black` · `current` · CSS | Destino del mix (default: texto del tema). |
| `lines` | number | Recorte a N líneas. |
| `lines` | number | `>= 1` activa el clamp; ausente o `0` lo desactiva. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `color` | lectura/escritura | Refleja el atributo. |
| `lines` | lectura/escritura | Normaliza a entero `>= 1` o elimina el atributo. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Texto. |

### Eventos


| Evento | Descripción |
| --- | --- |

No emite eventos propios.


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-text');
el.addEventListener('click', (e) => {
  console.log('click', e.detail);
});
```

</details>

### Métodos y propiedades públicas

No expone métodos públicos: el componente es declarativo y su estado se controla por atributos.

### CSS parts

| Part | Uso |
| --- | --- |
| `content` | El `<slot>` del texto. |

### Custom states

No expone custom states.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--text-clr` | Color resuelto; se puede pisar directamente. |
| `--mx-lns` | Líneas del clamp (la escribe el JS). |


### Integración con formularios

No declara integración form-associated.
## Comportamiento

Con `lines` el host pasa a `display: -webkit-box` con `-webkit-box-orient:
vertical` y `-webkit-line-clamp: var(--mx-lns)`, que recorta exactamente a N
líneas con elipsis independientemente del `line-height` heredado. Antes se
limitaba también `max-height` a `calc(var(--mx-lns) * 1.3em)` (copia literal de
ISP), pero con `line-height > 1.3` ese tope se cumplía antes que el clamp y
cortaba la última línea visible: por eso se eliminó.

No hay atributo `size`: la escala sale del `font-size` heredado.

## Dependencias y componentes relacionados

- [`../_shared/element-base.js`](../_shared/element-base.js)
- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`heading.md`](heading.md)

Tags del módulo: `<iswc-text>`.

## Accesibilidad

El texto recortado sigue completo en el DOM: los lectores de pantalla lo leen
entero. Si el recorte debe ser también semántico, acortar el contenido.

## Ejemplo avanzado

```html
<div style="font-size: 1.25em; max-width: 20rem">
  <iswc-text color="danger" lines="3">Mensaje de error largo…</iswc-text>
</div>
```

## Errores comunes

- Esperar que `lines="0"` recorte: `0` desactiva el clamp.
- Meter el color en `variant`: `color` y `variant` son dimensiones distintas.
- Agregar un atributo `size`: el tamaño sale del `font-size` del contexto y de `em`.

## Reglas para LLM

- Usar los seis colores semánticos documentados; no inventar otros.
- Booleano se activa por presencia; no usar `attr="false"`.
- No modificar API basándose solo en el preview.

## Fuentes

- [JavaScript](./text.ts)
- [CSS](./text.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./text.json)
