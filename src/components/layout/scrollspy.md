---
tag: iswc-scrollspy
tags:
  - iswc-scrollspy
category: layout
status: public
source: ./scrollspy.ts
style: ./scrollspy.scss
preview: ./scrollspy.json
---
# `<iswc-scrollspy>`

## Propósito

<iswc-scrollspy> — Web Component (vanilla, zero dependencies).

Este módulo registra `<iswc-scrollspy>`.

## Cuándo usarlo

Resaltar en un índice propio la sección visible al desplazarse.

## Cuándo no usarlo

Una página documental completa: `iswc-doc-layout` ya lo trae resuelto.

## Importación

```js
import './scrollspy.js';
```

## Ejemplo mínimo

```html
<iswc-scrollspy></iswc-scrollspy>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `target` | string/según contrato | Fuente define default/restricción. |
| `trigger` | string/según contrato | Fuente define default/restricción. |
| `root-margin` | string/según contrato | Fuente define default/restricción. |
| `threshold` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `triggers` | solo lectura | Declarada por clase. |
| `active` | solo lectura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-deactivated` | `{ id: string; link: HTMLElement \| null }` | no |
| `iswc-activated` | `{ id: string; link: HTMLElement }` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-deactivated` | Evento personalizado del componente (deactivated). |
| `iswc-activated` | Evento personalizado del componente (activated). |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-scrollspy');
el.addEventListener('iswc-deactivated', (e) => {
  console.log('iswc-deactivated', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `refresh()` | Método público declarado. |
| `activate()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

No expone.

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--iswc-text-soft` | Token leído o definido por componente. |
| `--iswc-bg-elev` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--iswc-accent-bg` | Token leído o definido por componente. |
| `--iswc-brand-text` | Token leído o definido por componente. |
| `--iswc-accent` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-scrollspy> — Web Component (vanilla, zero dependencies).
> Observa la intersección de un conjunto de "triggers" dentro de un contenedor
> scrollable y va marcando el enlace correspondiente del nav con
>   aria-current="location"   y la clase CSS  iswc-scrollspy-active
> a medida que el usuario hace scroll.
> Pensado para la navegación lateral de los previews de docs:
>   <iswc-main slot="start">
>     <section id="intro">…</section>
>     <section id="examples">…</section>
>     <section id="reference">…</section>
>   </iswc-main>
>   <aside class="sidebar" slot="end">
>     <iswc-scrollspy target="iswc-main">
>       <a href="#intro">Introducción</a>
>       <a href="#examples">Ejemplos</a>
>       <a href="#reference">Referencia</a>
>     </iswc-scrollspy>
>   </aside>
> Atributos
>   target        CSS selector — contenedor scrollable que se observa.
>                 Si no se da, se resuelve al ancestro: <iswc-main>, <main>,
>                 [role="main"] o el propio <iswc-split-panel>.
>   trigger       CSS selector — qué hijos del target actuan como secciones.
>                 Por defecto: section[id], article[id], iswc-demo-section[id].
>   root-margin   string pasado a IntersectionObserver. Default "-30% 0px -55% 0px"
>                 (en el centro del viewport, igual que el IO inline de los previews).
>   threshold     number 0..1. Default 0.
> Slots
>   default   enlaces <a href="#id"> que el componente va marcando.
>             Cada <a> cuyo hash coincida con el id de un trigger activo
>             recibe aria-current="location" e `iswc-scrollspy-active`.
> API
>   spy.activate(id)   fuerza la marca del enlace con ese id (sin scroll)
>   spy.refresh()       re-registra los triggers (si el target cambió)
>   spy.triggers        array con los triggers observados
>   spy.active          id del trigger activo (o null)
> Eventos
>   iswc-activated  detail: { id, link }  — cada vez que un enlace se marca
>   iswc-deactivated detail: { id, link } — al perder la marca
> CSS hooks
>   El nav marcado: `iswc-scrollspy-nav.iswc-scrollspy-active` y el enlace
>   `a.iswc-scrollspy-active` (mismo estilo que `.sidebar nav a.active`).

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-scrollspy>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-current`.

## Ejemplo avanzado

```html
<iswc-scrollspy></iswc-scrollspy>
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

- [JavaScript](./scrollspy.ts)
- [CSS](./scrollspy.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
