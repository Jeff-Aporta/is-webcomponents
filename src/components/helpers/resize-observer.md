---
tag: iswc-resize-observer
tags:
  - iswc-resize-observer
category: helpers
status: public
source: ./resize-observer.ts
style: ./resize-observer.scss
preview: ./resize-observer.json
---
# `<iswc-resize-observer>`

## Propósito

Observa hijos directos y emite iswc-resize con entries.

Este módulo registra `<iswc-resize-observer>`.

## Cuándo usarlo

Formato, observación y posicionamiento reutilizable sobre APIs nativas.

## Cuándo no usarlo

No crear wrapper nuevo si Intl/Observer/position existente cubre caso.

## Importación

```js
import './resize-observer.js';
```

## Ejemplo mínimo

```html
<iswc-resize-observer></iswc-resize-observer>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `disabled` | boolean | Fuente define default/restricción. |

#### Propiedades públicas

No expone.

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |

### Eventos


| Evento | Descripción |
| --- | --- |
| `iswc-resize` | Emitido al cambiar el tamaño del elemento observado. |

| Evento | detail | bubbles | composed | cancelable |
| --- | --- | --- | --- | --- |
| `iswc-resize` | sí | sí | sí | no |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-resize-observer');
el.addEventListener('iswc-resize', (e) => {
  console.log('iswc-resize', e.detail);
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

> <iswc-resize-observer> — Web Component (vanilla).
> display:contents — observa hijos directos con ResizeObserver.
> Atributos
>   disabled  boolean
> Eventos
>   iswc-resize  detail: { entries }

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-resize-observer>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-resize-observer></iswc-resize-observer>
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

- [JavaScript](./resize-observer.ts)
- [CSS](./resize-observer.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./resize-observer.json)
