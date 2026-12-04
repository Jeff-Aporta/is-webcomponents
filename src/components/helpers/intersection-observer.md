---
tag: iswc-intersection-observer
tags:
  - iswc-intersection-observer
category: helpers
status: public
source: ./intersection-observer.ts
style: ./intersection-observer.scss
preview: ./intersection-observer.json
---
# `<iswc-intersection-observer>`

## Propósito

Responde a una pregunta simple: ¿este elemento está (parcialmente) visible
dentro de un contenedor? Si sí, aplica una clase y/o dispara el evento
iswc-intersect.

Este módulo registra `<iswc-intersection-observer>`.

## Cuándo usarlo

Formato, observación y posicionamiento reutilizable sobre APIs nativas.

## Cuándo no usarlo

No crear wrapper nuevo si Intl/Observer/position existente cubre caso.

## Importación

```js
import './intersection-observer.js';
```

## Ejemplo mínimo

```html
<iswc-intersection-observer root="#scroller" intersect-class="iswc-in" threshold="0.4" once>
<article class="io-card">…</article>
</iswc-intersection-observer>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `disabled` | boolean | Fuente define default/restricción. |
| `intersect-class` | string | Clase que se pone al hijo mientras es visible. |
| `once` | boolean | Fuente define default/restricción. |
| `root` | string (selector) | Contenedor de referencia; sin él, la ventana. |
| `root-margin` | string | Margen de `IntersectionObserver`. |
| `threshold` | number 0–1 | Fracción visible que dispara el evento. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `disabled` | solo lectura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |

### Eventos


| Evento | Descripción |
| --- | --- |
| `iswc-intersect` | Emitido al entrar/salir de la zona observada. |

| Evento | detail | bubbles | composed | cancelable |
| --- | --- | --- | --- | --- |
| `iswc-intersect` | sí | sí | sí | no |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-intersection-observer');
el.addEventListener('iswc-intersect', (e) => {
  console.log('iswc-intersect', e.detail);
});
```

</details>

### Métodos y propiedades públicas

No expone.

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

No expone.

### Custom states

No expone.

### CSS custom properties

No expone.

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-intersection-observer> — Web Component (vanilla).
> display:contents — observa hijos directos con IntersectionObserver.
> Atributos
>   disabled         boolean
>   intersect-class  string — clase a togglear en el hijo
>   once             boolean — deja de observar tras primera intersección
>   root             string — selector del root (closest → shadow → document; default viewport)
>   root-margin      string
>   threshold        number 0–1
> Eventos
>   iswc-intersect  detail: { entry }

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-intersection-observer>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-intersection-observer root="#scroller" intersect-class="iswc-in" threshold="0.4" once>
<article class="io-card">…</article>
</iswc-intersection-observer>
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

- [JavaScript](./intersection-observer.ts)
- [CSS](./intersection-observer.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./intersection-observer.json)
