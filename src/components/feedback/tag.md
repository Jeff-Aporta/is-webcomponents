---
tag: iswc-tag
tags:
  - iswc-tag
category: feedback
status: public
source: ./tag.ts
style: ./tag.scss
preview: ./tag.json
---
# `<iswc-tag>`

## Propósito

Etiqueta interactiva con colores y botón de quitar opcional. Escala con font-size del contexto.

Este módulo registra `<iswc-tag>`.

## Cuándo usarlo

Estado, progreso, confirmación, carga o resultado de operaciones.

## Cuándo no usarlo

No saturar interfaz con señales redundantes o alertas sin acción.

## Importación

```js
import './tag.js';
```

## Ejemplo mínimo

```html
<span style="font-size:1.25rem">
<iswc-tag pill>Grande</iswc-tag>
</span>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `color` | string/según contrato | Fuente define default/restricción. |
| `variant` | string/según contrato | Fuente define default/restricción. |
| `pill` | boolean | Fuente define default/restricción. |
| `with-remove` | boolean | Fuente define default/restricción. |
| `remove-label` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `withRemove` | lectura/escritura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `start` | Contenido proyectado. |
| `default` | Contenido proyectado. |
| `end` | Contenido proyectado. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-remove` | `undefined` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-remove` | Emitido al eliminar un elemento. |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-tag');
el.addEventListener('iswc-remove', (e) => {
  console.log('iswc-remove', e.detail);
});
```

</details>

### Métodos y propiedades públicas

No expone.

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `tag` | Personalizable con `::part(tag)`. |
| `start` | Personalizable con `::part(start)`. |
| `label` | Personalizable con `::part(label)`. |
| `end` | Personalizable con `::part(end)`. |
| `remove-button` | Personalizable con `::part(remove-button)`. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--_bg` | Token leído o definido por componente. |
| `--iswc-control-bg` | Token leído o definido por componente. |
| `--_border` | Token leído o definido por componente. |
| `--iswc-control-border` | Token leído o definido por componente. |
| `--_text` | Token leído o definido por componente. |
| `--iswc-control-text` | Token leído o definido por componente. |
| `--iswc-font-family` | Token leído o definido por componente. |
| `--iswc-focus` | Token leído o definido por componente. |
| `--iswc-color-brand-100` | Token leído o definido por componente. |
| `--iswc-color-brand-500` | Token leído o definido por componente. |
| `--iswc-color-brand-700` | Token leído o definido por componente. |
| `--iswc-color-success-100` | Token leído o definido por componente. |
| `--iswc-color-success-500` | Token leído o definido por componente. |
| `--iswc-color-success-700` | Token leído o definido por componente. |
| `--iswc-color-warning-100` | Token leído o definido por componente. |
| `--iswc-color-warning-500` | Token leído o definido por componente. |
| `--iswc-color-warning-700` | Token leído o definido por componente. |
| `--iswc-color-danger-100` | Token leído o definido por componente. |
| `--iswc-color-danger-500` | Token leído o definido por componente. |
| `--iswc-color-danger-700` | Token leído o definido por componente. |
| `--iswc-on-brand` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Los huecos de los slots `start` y `end` solo existen si tienen contenido, y un texto que no cabe se corta con puntos suspensivos. `error` es alias de `danger`. El texto de `filled` se elige solo (blanco o negro) según el fondo.

Documentación de cabecera preservada desde fuente:

> <iswc-tag> — Web Component (vanilla).
> Similar a iswc-badge; default variant filled-outlined, color brand.
> Escala con font-size del contexto (métricas en em).
> Atributos
>   color       brand | neutral | info | success | warning | danger (default brand)
>   variant    accent | filled | outlined | filled-outlined (default filled-outlined)
>   pill          boolean
>   with-remove   boolean — muestra botón de quitar
>   remove-label  string — aria-label del botón (default Quitar)
> Eventos
>   iswc-remove  — click en botón quitar (bubbles, composed)

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`../media/icon.js`](../media/icon.js)

Tags del módulo: `<iswc-tag>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-label`, `aria-hidden`.

## Ejemplo avanzado

```html
<span style="font-size:1.25rem">
<iswc-tag pill>Grande</iswc-tag>
</span>
```

## Errores comunes

- Usar tag sin importar módulo primero.
- Inventar API por similitud con otro componente.
- Pasar objeto complejo por atributo cuando API exige propiedad/payload.
- Copiar preview contra fuente actual; JS/CSS prevalecen.
- Crear size color; usar font-size contextual y em.

## Reglas para LLM

- Reusar componente y dependencias antes de implementación paralela.
- Mantener nombres exactos de tags y API.
- Booleano se activa por presencia; no usar `attr="false"` salvo contrato explícito.
- Leer callers/shared antes de cambiar; corregir raíz común.
- No modificar API basándose solo en preview.

## Fuentes

- [JavaScript](./tag.ts)
- [CSS](./tag.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./tag.json)
