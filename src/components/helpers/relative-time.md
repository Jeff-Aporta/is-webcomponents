---
tag: iswc-relative-time
tags:
  - iswc-relative-time
category: helpers
status: public
source: ./relative-time.ts
style: ./relative-time.scss
preview: ./relative-time.json
---
# `<iswc-relative-time>`

## Propósito

Fechas relativas con Intl.RelativeTimeFormat.

Es un **alias** de `<iswc-format type="relative">`: la implementación vive una sola vez en el
núcleo (`iswc-format`) y este tag solo fija el tipo. La API pública es la misma.

Este módulo registra `<iswc-relative-time>`.

## Cuándo usarlo

Formato, observación y posicionamiento reutilizable sobre APIs nativas.

## Cuándo no usarlo

No crear wrapper nuevo si Intl/Observer/position existente cubre caso.

## Importación

```js
import './relative-time.js';
```

## Ejemplo mínimo

```html
<iswc-relative-time date="2026-07-30T10:00:00" sync></iswc-relative-time>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `date` | fecha ISO \| `Date` | Fecha a mostrar; sin ella, ahora. |
| `format` | `long` \| `short` \| `narrow` | Estilo de `Intl.RelativeTimeFormat`. |
| `numeric` | `always` \| `auto` | `auto` admite «ayer» en vez de «hace 1 día». |
| `sync` | boolean | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `date` | lectura/escritura | Declarada por clase. |
| `format` | solo lectura | Declarada por clase. |
| `numeric` | solo lectura | Declarada por clase. |
| `sync` | solo lectura | Declarada por clase. |

### Slots

No expone.

### Eventos


| Evento | Descripción |
| --- | --- |

No expone.


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-relative-time');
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
| `time` | Personalizable con `::part(time)`. |

### Custom states

No expone.

### CSS custom properties

No expone.

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-relative-time> — alias de <iswc-format type="relative">.
> La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
> este tag es el puente histórico: fija el tipo `relative` y conserva su API.
>
> Atributos
>   date      string | number — ISO o timestamp
>   format    long | short | narrow (default long)
>   numeric   always | auto (default auto)
>   locale    BCP 47 — default: lang del documento → sistema → es
>   sync      boolean — actualiza periódicamente (~30s)
>   label     string — etiqueta explícita (aria-label del host)

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-relative-time>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-relative-time date="2026-07-30T10:00:00" sync></iswc-relative-time>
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

- [JavaScript](./relative-time.ts)
- [CSS](./relative-time.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./relative-time.json)
