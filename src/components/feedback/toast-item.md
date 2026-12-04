---
tag: iswc-toast-item
tags:
  - iswc-toast-item
category: feedback
status: public
source: ./toast-item.ts
style: ./toast-item.scss
preview: ./toast-item.json
---
# `<iswc-toast-item>`

## Propósito

Un toast individual: la tarjeta que muestra el mensaje, su icono opcional, el
botón de cerrar y la barra de countdown que se agota hasta auto-ocultarse
(pausa al pasar el ratón o al enfocar dentro).

Es la pieza que apila `<iswc-toast>`; normalmente no se instancia a mano, pero
puede declararse suelto cuando se quiere un aviso fijo en una zona concreta.
No tiene `create()` — eso vive en `<iswc-toast>` (ver [toast.md](./toast.md)).

Este módulo registra `<iswc-toast-item>`.

## Cuándo usarlo

Estado, progreso, confirmación, carga o resultado de operaciones.

## Cuándo no usarlo

No saturar interfaz con señales redundantes o alertas sin acción.

## Importación

```js
import './toast-item.js';
```

## Ejemplo mínimo

```html
<iswc-toast-item></iswc-toast-item>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `color` | string/según contrato | Fuente define default/restricción. |
| `duration` | string/según contrato | Fuente define default/restricción. |
| `open` | boolean | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `color` | lectura/escritura | Declarada por clase. |
| `duration` | lectura/escritura | Declarada por clase. |
| `open` | lectura/escritura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Título. |
| `icon` | Contenido proyectado. |
| `start` | Contenido proyectado. |
| `caption` | Texto menor bajo el título. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-after-show` | `{ color: string; message: string; caption: string \| undefined; log: unknown }` | no |
| `iswc-after-hide` | `undefined` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-after-show` | Emitido tras finalizar la animación de apertura. |
| `iswc-after-hide` | Emitido tras finalizar la animación de cierre. |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-toast-item');
el.addEventListener('iswc-after-show', (e) => {
  console.log('iswc-after-show', e.detail);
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
| `icon` | Personalizable con `::part(icon)`. |
| `message` | Personalizable con `::part(message)`. |
| `title` | Personalizable con `::part(title)`. |
| `caption` | Personalizable con `::part(caption)`. |
| `close-button` | Personalizable con `::part(close-button)`. |
| `progress` | Personalizable con `::part(progress)`. |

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
| `--_accent` | Token leído o definido por componente. |
| `--iswc-muted` | Token leído o definido por componente. |
| `--iswc-font-family` | Token leído o definido por componente. |
| `--iswc-color-brand-50` | Token leído o definido por componente. |
| `--iswc-color-brand-500` | Token leído o definido por componente. |
| `--iswc-color-brand-700` | Token leído o definido por componente. |
| `--iswc-color-success-50` | Token leído o definido por componente. |
| `--iswc-color-success-500` | Token leído o definido por componente. |
| `--iswc-color-success-700` | Token leído o definido por componente. |
| `--iswc-color-warning-50` | Token leído o definido por componente. |
| `--iswc-color-warning-500` | Token leído o definido por componente. |
| `--iswc-color-warning-700` | Token leído o definido por componente. |
| `--iswc-color-danger-50` | Token leído o definido por componente. |
| `--iswc-color-danger-500` | Token leído o definido por componente. |
| `--iswc-color-danger-700` | Token leído o definido por componente. |
| `--iswc-focus` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Colores: `brand`, `info`, `success`, `warning`, `danger`, `error` (alias de `danger`, también anunciado como alerta), `neutral` y `text`. El fondo siempre es sólido: flota sobre cualquier contenido. Sin slot `icon` ni `start` no hay columna de ícono. `--iswc-toast-lineas` limita el título (default 6).

Documentación de cabecera preservada desde fuente:

> <iswc-toast-item> — Web Component (vanilla).
> Ítem individual de toast con countdown y cierre.
> Atributos
>   color   brand | success | warning | danger | neutral (default brand)
>   duration  number ms (default 5000; 0 = hasta dismiss). Reflect.
>   open      boolean — visible
> Slots: default (título), caption, icon | start
> Métodos: show(), hide()
> Eventos (bubbles, composed): iswc-after-show { color, message, caption, log }, iswc-after-hide
> CSS Parts: ::part(base) ::part(icon) ::part(message) ::part(title) ::part(caption) ::part(close-button) ::part(progress)

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`../media/icon.js`](../media/icon.js)

Tags del módulo: `<iswc-toast-item>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-live`, `aria-label`, `aria-hidden`.

## Ejemplo avanzado

```html
<iswc-toast-item></iswc-toast-item>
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

- [JavaScript](./toast-item.ts)
- [CSS](./toast-item.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./toast-item.json)
