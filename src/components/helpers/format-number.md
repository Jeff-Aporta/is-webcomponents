---
tag: iswc-format-number
tags:
  - iswc-format-number
category: helpers
status: public
source: ./format-number.ts
style: ./format-number.scss
preview: ./format-number.json
---
# `<iswc-format-number>`

## Propósito

Números con Intl.NumberFormat. Locale = lang del documento.

Es un **alias** de `<iswc-format type="number">`: la implementación vive una sola vez en el
núcleo (`iswc-format`) y este tag solo fija el tipo. La API pública es la misma.

Este módulo registra `<iswc-format-number>`.

## Cuándo usarlo

Formato, observación y posicionamiento reutilizable sobre APIs nativas.

## Cuándo no usarlo

No crear wrapper nuevo si Intl/Observer/position existente cubre caso.

## Importación

```js
import './format-number.js';
```

## Ejemplo mínimo

```html
<iswc-format-number value="0.875" type="percent"></iswc-format-number>
<iswc-format-number value="99.9" type="currency" currency="USD"></iswc-format-number>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `value` | number | Número a formatear. |
| `type` | `decimal` \| `currency` \| `percent` | Estilo de `Intl.NumberFormat`. |
| `currency` | string (ISO 4217) | Moneda, por ejemplo `COP`. |
| `minimum-fraction-digits` | number | Decimales mínimos. |
| `maximum-fraction-digits` | number | Decimales máximos. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `value` | lectura/escritura | Declarada por clase. |

### Slots

No expone.

### Eventos


| Evento | Descripción |
| --- | --- |

No expone.


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-format-number');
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
| `number` | Personalizable con `::part(number)`. |

### Custom states

No expone.

### CSS custom properties

No expone.

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-format-number> — alias de <iswc-format type="number">.
> La implementación vive UNA sola vez en `iswc-format` (el núcleo del kit);
> este tag es el puente histórico: fija el tipo `number` y conserva su API.
>
> Atributos
>   value                    number — el número a formatear
>   type                     decimal | currency | percent | unit (default decimal)
>   currency                 ISO 4217 (p.ej. USD, COP)
>   locale                   BCP 47 (default: html lang → sistema → es)
>   minimum-fraction-digits  number
>   maximum-fraction-digits  number
>   minimum-integer-digits   number — ceros a la izquierda vía Intl (1–21)
>   pad-start                carácter de relleno (default "0" si hay pad-length)
>   pad-length               longitud mínima del texto ya formateado (padStart)

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)

Tags del módulo: `<iswc-format-number>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: ninguno explícito en fuente.

## Ejemplo avanzado

```html
<iswc-format-number value="1234.5" minimum-fraction-digits="2"></iswc-format-number>
<iswc-format-number value="1234.56" maximum-fraction-digits="0"></iswc-format-number>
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

- [JavaScript](./format-number.ts)
- [CSS](./format-number.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./format-number.json)
