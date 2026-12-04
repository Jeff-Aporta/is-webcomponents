---
tag: iswc-mutation-observer
tags:
  - iswc-mutation-observer
category: helpers
status: public
source: ./mutation-observer.ts
style: ./mutation-observer.scss
preview: ./mutation-observer.json
---
# `<iswc-mutation-observer>`

## Propósito

Responde a: ¿cambió el HTML de este nodo?
Cuando alguien añade/quita hijos, cambia un atributo o el texto, emite
iswc-mutate con el detalle de qué pasó.

Este módulo registra `<iswc-mutation-observer>`.

## Cuándo usarlo

Formato, observación y posicionamiento reutilizable sobre APIs nativas.

## Cuándo no usarlo

No crear wrapper nuevo si Intl/Observer/position existente cubre caso.

## Importación

```js
import './mutation-observer.js';
```

## Ejemplo mínimo

```html
<iswc-mutation-observer></iswc-mutation-observer>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `disabled` | boolean | Fuente define default/restricción. |
| `attr` | boolean | Observa cambios de atributos. |
| `child-list` | boolean | Fuente define default/restricción. |
| `character-data` | boolean | Fuente define default/restricción. |

#### Propiedades públicas

No expone.

### Slots

| Slot | Uso |
| --- | --- |
| `default` | Contenido proyectado. |

### Eventos


| Evento | Descripción |
| --- | --- |
| `iswc-mutate` | Emitido al detectarse una mutación en el árbol observado. |

| Evento | detail | bubbles | composed | cancelable |
| --- | --- | --- | --- | --- |
| `iswc-mutate` | sí | sí | sí | no |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-mutation-observer');
el.addEventListener('iswc-mutate', (e) => {
  console.log('iswc-mutate', e.detail);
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

> <iswc-mutation-observer> — Web Component (vanilla).
> display:contents — observa mutaciones en el host y sus hijos.
> Atributos (booleanos salvo attr)
>   disabled         boolean
>   attr             string — filtro de atributos
>   child-list       boolean (default true)
>   character-data   boolean
> Eventos
>   iswc-mutate  detail: { records }

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-mutation-observer>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-mutation-observer></iswc-mutation-observer>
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

- [JavaScript](./mutation-observer.ts)
- [CSS](./mutation-observer.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./mutation-observer.json)
