---
tag: iswc-badge
tags:
  - iswc-badge
category: feedback
status: public
source: ./badge.ts
style: ./badge.scss
preview: ./badge.json
---
# `<iswc-badge>`

## Propósito

Etiqueta compacta con colores semánticas y apariencias.

Este módulo registra `<iswc-badge>`.

## Cuándo usarlo

Estado, progreso, confirmación, carga o resultado de operaciones.

## Cuándo no usarlo

No saturar interfaz con señales redundantes o alertas sin acción.

## Importación

```js
import './badge.js';
```

## Ejemplo mínimo

```html
<iswc-badge color="success" variant="filled">OK</iswc-badge>
<iswc-badge pill attention="pulse">Live</iswc-badge>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `color` | `brand` / `neutral` / `text` / `info` / `success` / `warning` / `danger` / `error` | Default `brand`; `error` es alias de `danger`. |
| `variant` | string/según contrato | Fuente define default/restricción. |
| `pill` | boolean | Fuente define default/restricción. |
| `attention` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

No expone.

### Slots

| Slot | Uso |
| --- | --- |
| `start` | Contenido proyectado. |
| `default` | Contenido proyectado. |
| `end` | Contenido proyectado. |

### Eventos


| Evento | Descripción |
| --- | --- |

No expone.


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-badge');
el.addEventListener('click', (e) => {
  console.log('click', e.detail);
});
```

</details>

### Métodos y propiedades públicas

No expone.

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `badge` | Personalizable con `::part(badge)`. |
| `start` | Personalizable con `::part(start)`. |
| `label` | Personalizable con `::part(label)`. |
| `end` | Personalizable con `::part(end)`. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--pulse-color` | Token leído o definido por componente. |
| `--iswc-accent` | Token leído o definido por componente. |
| `--_bg` | Token leído o definido por componente. |
| `--iswc-brand-soft` | Token leído o definido por componente. |
| `--_border` | Token leído o definido por componente. |
| `--_text` | Token leído o definido por componente. |
| `--iswc-brand-text` | Token leído o definido por componente. |
| `--_on` | Token leído o definido por componente. |
| `--iswc-on-brand` | Token leído o definido por componente. |
| `--iswc-font-family` | Token leído o definido por componente. |
| `--iswc-control-bg` | Token leído o definido por componente. |
| `--iswc-control-border` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--iswc-text-dim` | Token leído o definido por componente. |
| `--iswc-success-soft` | Token leído o definido por componente. |
| `--iswc-color-success-500` | Token leído o definido por componente. |
| `--iswc-success-text` | Token leído o definido por componente. |
| `--iswc-warning-soft` | Token leído o definido por componente. |
| `--iswc-color-warning-500` | Token leído o definido por componente. |
| `--iswc-warning-text` | Token leído o definido por componente. |
| `--iswc-danger-soft` | Token leído o definido por componente. |
| `--iswc-color-danger-500` | Token leído o definido por componente. |
| `--iswc-danger-text` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Los huecos de los slots `start` y `end` solo existen si tienen contenido. Un texto que no cabe en el contenedor se corta con puntos suspensivos. El texto de `filled` se elige solo (blanco o negro) según el fondo. Sin contenido lleva una etiqueta accesible automática, que se retira en cuanto llega texto.

Documentación de cabecera preservada desde fuente:

> <iswc-badge> — Web Component (vanilla).
> Etiqueta compacta con colores semánticas.
> Atributos
>   color      brand | neutral | success | warning | danger (default brand)
>   variant   accent | filled | outlined | filled-outlined (default accent)
>   pill         boolean
>   attention    none | pulse | bounce (default none)
> Slots: default, start, end

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-badge>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-badge color="success" variant="filled">OK</iswc-badge>
<iswc-badge pill attention="pulse">Live</iswc-badge>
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

- [JavaScript](./badge.ts)
- [CSS](./badge.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./badge.json)
