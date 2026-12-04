---
tag: iswc-tooltip
tags:
  - iswc-tooltip
category: feedback
status: public
source: ./tooltip.ts
style: ./tooltip.scss
preview: ./tooltip.json
---
# `<iswc-tooltip>`

## Propósito

Tip breve anclado con for. Depende de iswc-popover.

Este módulo registra `<iswc-tooltip>`.

## Cuándo usarlo

Estado, progreso, confirmación, carga o resultado de operaciones.

## Cuándo no usarlo

No saturar interfaz con señales redundantes o alertas sin acción.

## Importación

```js
import './tooltip.js';
```

## Ejemplo mínimo

```html
<iswc-button id="tip-target">Hover Me</iswc-button>
<iswc-tooltip for="tip-target">This is a tooltip</iswc-tooltip>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `for` | string/según contrato | Fuente define default/restricción. |
| `open` | boolean | Fuente define default/restricción. |
| `placement` | string/según contrato | Fuente define default/restricción. |
| `trigger` | string/según contrato | Fuente define default/restricción. |
| `distance` | string/según contrato | Fuente define default/restricción. |
| `skidding` | string/según contrato | Fuente define default/restricción. |
| `show-delay` | string/según contrato | Fuente define default/restricción. |
| `hide-delay` | string/según contrato | Fuente define default/restricción. |
| `disabled` | boolean | Fuente define default/restricción. |
| `without-arrow` | boolean | Oculta la flecha. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `open` | lectura/escritura | Declarada por clase. |
| `disabled` | lectura/escritura | Declarada por clase. |
| `for` | lectura/escritura | Declarada por clase. |
| `placement` | lectura/escritura | Declarada por clase. |
| `trigger` | lectura/escritura | Declarada por clase. |
| `distance` | lectura/escritura | Declarada por clase. |
| `skidding` | lectura/escritura | Declarada por clase. |
| `showDelay` | lectura/escritura | Declarada por clase. |
| `hideDelay` | lectura/escritura | Declarada por clase. |
| `withoutArrow` | lectura/escritura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-show` | `undefined` | sí |
| `iswc-after-show` | `undefined` | no |
| `iswc-hide` | `undefined` | sí |
| `iswc-after-hide` | `undefined` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-show` | Emitido justo antes de mostrarse (cancelable). |
| `iswc-after-show` | Emitido tras finalizar la animación de apertura. |
| `iswc-hide` | Emitido justo antes de ocultarse (cancelable). |
| `iswc-after-hide` | Emitido tras finalizar la animación de cierre. |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-tooltip');
el.addEventListener('iswc-show', (e) => {
  console.log('iswc-show', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `show()` | Método público declarado. |
| `hide()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `base` | Personalizable con `::part(base)`. |
| `tooltip` | Personalizable con `::part(tooltip)`. |
| `body` | Personalizable con `::part(body)`. |
| `base__arrow` | Flecha del tooltip. |
| `base__popup` | Panel flotante interno del tooltip. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--iswc-tooltip-bg` | Fondo del globo y de la flecha. Default `--iswc-text`: invertido respecto al tema. |
| `--iswc-tooltip-fg` | Texto del globo. Default `--iswc-bg-elev`. |
| `--iswc-tooltip-arrow-size` | Mitad del lado de la flecha. Default `0.375em`. |
| `--iswc-radius-sm` | Token leído o definido por componente. |
| `--iswc-font-family` | Token leído o definido por componente. |
| `--iswc-tooltip-font-size` | Tamaño del texto. Default `0.85em`. |
| `--iswc-tooltip-line-height` | Interlineado. Default `1.4`. |
| `--iswc-shadow` | Token leído o definido por componente. |
| `--iswc-mono` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Escape cierra cualquier tooltip abierto sin mover puntero ni foco (WCAG 1.4.13), salvo con `trigger="none"`, que es del dueño. El id del tooltip se suma a `aria-describedby` del ancla sin pisar lo que ya tenga, y se retira al desvincular. Cambiar `for` o `trigger` vuelve a enlazar. `disabled` cierra si estaba abierto.

Documentación de cabecera preservada desde fuente:

> <iswc-tooltip> — tip contextual anclado vía `for`.
> Attrs: for, open, placement, trigger, distance, skidding,
>        show-delay, hide-delay, disabled, without-arrow
> trigger (default "hover focus"): combina hover | focus | click. Además
>   manual → solo show()/hide(), y se cierra con click fuera o Escape
>   none   → solo show()/hide(), sin cierre automático (lo controla el dueño)
> Methods: show(), hide()
> Events: iswc-show, iswc-after-show, iswc-hide, iswc-after-hide
> Parts: ::part(tooltip) ::part(body) ::part(base__popup) ::part(base__arrow)
> CSS: --max-width

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`../helpers/floating.js`](../helpers/floating.js)

Tags del módulo: `<iswc-tooltip>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-describedby`.

## Ejemplo avanzado

```html
<iswc-tooltip for="t-html" trigger="click" style="--max-width:22rem">
<p><strong>Resumen</strong></p>
<ul><li>…</li></ul>
</iswc-tooltip>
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

- [JavaScript](./tooltip.ts)
- [CSS](./tooltip.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./tooltip.json)
