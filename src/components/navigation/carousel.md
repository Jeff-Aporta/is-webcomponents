---
tag: iswc-carousel
tags:
  - iswc-carousel
  - iswc-carousel-item
category: navigation
status: public
source: ./carousel.ts
style: ./carousel.scss
preview: ./carousel.json
---
# `<iswc-carousel>` / `<iswc-carousel-item>`

## Propósito

Carrusel tipo slides con paginación, autoplay, loop, navegación prev/next,
indicadores, scroll-snap y soporte para swipe en touch.

Este módulo registra `<iswc-carousel>`, `<iswc-carousel-item>`.

## Cuándo usarlo

Orientación, movimiento entre vistas y navegación jerárquica o secuencial.

## Cuándo no usarlo

No separar children multi-tag ni romper teclado/ARIA.

## Importación

```js
import './carousel.js';
```

## Ejemplo mínimo

```html
<iswc-carousel loop>
<iswc-carousel-item>Slide 1</iswc-carousel-item>
<iswc-carousel-item>Slide 2</iswc-carousel-item>
…
</iswc-carousel>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `active` | string/según contrato | Fuente define default/restricción. |
| `loop` | boolean | Fuente define default/restricción. |
| `autoplay` | string/según contrato | Fuente define default/restricción. |
| `without-controls` | boolean | Fuente define default/restricción. |
| `without-indicators` | boolean | Fuente define default/restricción. |
| `vertical` | boolean | Fuente define default/restricción. |
| `slides-per-page` | string/según contrato | Fuente define default/restricción. |
| `aspect-ratio` | string/según contrato | Fuente define default/restricción. |
| `label` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `active` | lectura/escritura | Declarada por clase. |
| `autoplay` | lectura/escritura | Declarada por clase. |
| `loop` | lectura/escritura | Declarada por clase. |
| `vertical` | lectura/escritura | Declarada por clase. |
| `slidesPerPage` | lectura/escritura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |
| `prev-icon` | Contenido proyectado. |
| `next-icon` | Contenido proyectado. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-carousel-slide-end` | `undefined` | no |
| `iswc-carousel-change` | `{ from: number; to: number; item: unknown }` | no |
| `iswc-carousel-play` | `undefined` | no |
| `iswc-carousel-pause` | `{ reason: string }` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-carousel-slide-end` | Evento personalizado del componente (carousel slide end). |
| `iswc-carousel-change` | Evento personalizado del componente (carousel change). |
| `iswc-carousel-play` | Evento personalizado del componente (carousel play). |
| `iswc-carousel-pause` | Evento personalizado del componente (carousel pause). |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-carousel');
el.addEventListener('iswc-carousel-slide-end', (e) => {
  console.log('iswc-carousel-slide-end', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `next()` | Método público declarado. |
| `prev()` | Método público declarado. |
| `pause()` | Método público declarado. |
| `play()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `base` | Personalizable con `::part(base)`. |
| `viewport` | Personalizable con `::part(viewport)`. |
| `track` | Personalizable con `::part(track)`. |
| `indicators` | Personalizable con `::part(indicators)`. |
| `controls` | Personalizable con `::part(controls)`. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--aspect-ratio` | Token leído o definido por componente. |
| `--ctrl-bg` | Token leído o definido por componente. |
| `--iswc-bg-2` | Token leído o definido por componente. |
| `--ctrl-fg` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--ctrl-border` | Token leído o definido por componente. |
| `--iswc-border` | Token leído o definido por componente. |
| `--indicator-active` | Token leído o definido por componente. |
| `--iswc-brand` | Token leído o definido por componente. |
| `--indicator` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-carousel> + <iswc-carousel-item> — Web Components (vanilla, zero dependencies).
> Carrusel tipo slides con paginación, autoplay, loop, navegación prev/next,
> indicadores y soporte para swipe en touch.
>   <iswc-carousel autoplay loop>
>     <iswc-carousel-item>…</iswc-carousel-item>
>     <iswc-carousel-item>…</iswc-carousel-item>
>     <iswc-carousel-item>…</iswc-carousel-item>
>   </iswc-carousel>
> Atributos <iswc-carousel>
>   active             number (0-indexed)
>   loop               boolean                  (default false)
>   autoplay           number (ms)              (default 0 — desactivado)
>   without-controls   boolean                  (oculta prev/next)
>   without-indicators boolean                  (oculta indicators)
>   vertical           boolean                  (slides verticales)
>   slides-per-page    number                   (default 1)
>   aspect-ratio       string                   (CSS, e.g. "16/9")
> Atributos <iswc-carousel-item>
>   label              string (accesibilidad)
>   disabled           boolean
> Slots
>   <iswc-carousel>
>     (default)    items.
>     prev-icon    override del icono prev.
>     next-icon    override del icono next.
>   <iswc-carousel-item>
>     (default)   contenido del slide.
> Eventos
>   iswc-carousel-change detail: { from, to, item }
>   iswc-carousel-pause  detail: { reason: 'user' | 'auto' | 'visibility' }
>   iswc-carousel-play   detail: {}
>   iswc-carousel-slide-end (cuando termina swipe)
> CSS Parts
>   iswc-carousel: ::part(base) ::part(viewport) ::part(track) ::part(indicators) ::part(controls)
>   iswc-carousel-item: ::part(base)

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-carousel>`, `<iswc-carousel-item>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-label`, `aria-hidden`, `aria-selected`.

## Ejemplo avanzado

```html
<iswc-carousel loop>
<iswc-carousel-item>Slide 1</iswc-carousel-item>
<iswc-carousel-item>Slide 2</iswc-carousel-item>
…
</iswc-carousel>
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

- [JavaScript](./carousel.ts)
- [CSS](./carousel.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./carousel.json)
