---
tag: iswc-details
tags:
  - iswc-details
category: layout
status: public
source: ./details.ts
style: ./details.scss
preview: ./details.json
---
# `<iswc-details>`

## Propósito

Disclosure colapsable: muestra un resumen y, al expandir, el contenido. Equivalente
accesible al <details> nativo, con apariencias,
iconos, animaciones y comportamiento de accordion opcional.

Este módulo registra `<iswc-details>`.

## Cuándo usarlo

Contenido secundario que se pliega: una sección suelta o un bloque de ayuda.

## Cuándo no usarlo

Varias secciones exclusivas: `iswc-accordion-group`. Vistas del mismo nivel: `iswc-tab-group`.

## Importación

```js
import './details.js';
```

## Ejemplo mínimo

```html
<iswc-details summary="¿Qué es ISWC?">
ISWC es un ERP modular…
</iswc-details>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `open` | boolean | Fuente define default/restricción. |
| `summary` | string/según contrato | Fuente define default/restricción. |
| `name` | string/según contrato | Fuente define default/restricción. |
| `disabled` | boolean | Fuente define default/restricción. |
| `variant` | string/según contrato | Fuente define default/restricción. |
| `icon-placement` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `open` | lectura/escritura | Declarada por clase. |
| `summary` | lectura/escritura | Declarada por clase. |
| `name` | lectura/escritura | Declarada por clase. |
| `disabled` | lectura/escritura | Declarada por clase. |
| `variant` | lectura/escritura | Declarada por clase. |
| `iconPlacement` | lectura/escritura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `summary` | Contenido proyectado. |
| `expand-icon` | Contenido proyectado. |
| `default` | Contenido proyectado. |

### Eventos


| Evento | Descripción |
| --- | --- |
| `iswc-show` | Emitido justo antes de mostrarse (cancelable). |
| `iswc-after-show` | Emitido tras finalizar la animación de apertura. |
| `iswc-hide` | Emitido justo antes de ocultarse (cancelable). |
| `iswc-after-hide` | Emitido tras finalizar la animación de cierre. |

| Evento | detail | bubbles | composed | cancelable |
| --- | --- | --- | --- | --- |
| `iswc-show` | según cabecera | según cabecera | según cabecera | según cabecera |
| `iswc-after-show` | según cabecera | según cabecera | según cabecera | según cabecera |
| `iswc-hide` | según cabecera | según cabecera | según cabecera | según cabecera |
| `iswc-after-hide` | según cabecera | según cabecera | según cabecera | según cabecera |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-details');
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
| `toggle()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `base` | Personalizable con `::part(base)`. |
| `header` | Personalizable con `::part(header)`. |
| `summary` | Personalizable con `::part(summary)`. |
| `icon` | Personalizable con `::part(icon)`. |
| `content` | Personalizable con `::part(content)`. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--spacing` | Token leído o definido por componente. |
| `--show-duration` | Token leído o definido por componente. |
| `--hide-duration` | Token leído o definido por componente. |
| `--iswc-space-m` | Token leído o definido por componente. |
| `--_bg` | Token leído o definido por componente. |
| `--iswc-bg-elev` | Token leído o definido por componente. |
| `--_border` | Token leído o definido por componente. |
| `--iswc-border` | Token leído o definido por componente. |
| `--_text` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--_header-bg` | Token leído o definido por componente. |
| `--_header-bg-hover` | Token leído o definido por componente. |
| `--iswc-font-family` | Token leído o definido por componente. |
| `--iswc-radius` | Token leído o definido por componente. |
| `--iswc-focus` | Token leído o definido por componente. |
| `--iswc-text-muted` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-details> — Web Component (vanilla, zero dependencies).
> Disclosure colapsable: muestra un resumen y, al expandir, el contenido.
> Equivalente a wa-details / <details>.
> Atributos
>   open             boolean — si está expandido (reflected)
>   summary          string  — texto del summary si no se usa el slot
>   name             string  — grupo accordion: si dos <iswc-details> comparten
>                             `name`, abrir uno cierra el resto
>   disabled         boolean
>   variant       filled | outlined | filled-outlined | plain
>                    (default 'outlined', reflected)
>   icon-placement   start | end
>                    (default 'end', reflected)
> Slots
>   (default)         contenido principal
>   summary           summary propio (gana sobre el atributo summary)
>   expand-icon       icono de expandido
>   collapse-icon     icono de colapsado
> Métodos
>   show() / hide() / toggle()
> Eventos
>   iswc-show       detail: {} — antes de abrir (cancelable)
>   iswc-after-show detail: {} — tras la animación de apertura
>   iswc-hide       detail: {} — antes de cerrar (cancelable)
>   iswc-after-hide detail: {} — tras la animación de cierre
> CSS Parts: ::part(base) ::part(header) ::part(summary) ::part(icon) ::part(content)
> CSS custom properties
>   --spacing          espacio del header/contenido
>   --show-duration    duración de la animación de apertura
>   --hide-duration    duración de la animación de cierre

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-details>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-expanded`, `aria-hidden`, `aria-disabled`.

## Ejemplo avanzado

```html
<iswc-details variant="filled" summary="…">…</iswc-details>
```

## Errores comunes

- Usar tag sin importar módulo primero.
- Inventar API por similitud con otro componente.
- Pasar objeto complejo por atributo cuando API exige propiedad/payload.
- Copiar preview contra fuente actual; JS/CSS prevalecen.
- Agregar un atributo `size`: el tamaño sale del `font-size` del contexto y de `em`.

## Reglas para LLM

- Reusar componente y dependencias antes de implementación paralela.
- Mantener nombres exactos de tags y API.
- Booleano se activa por presencia; no usar `attr="false"` salvo contrato explícito.
- Leer callers/shared antes de cambiar; corregir raíz común.
- No modificar API basándose solo en preview.

## Fuentes

- [JavaScript](./details.ts)
- [CSS](./details.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./details.json)
