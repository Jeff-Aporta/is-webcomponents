---
tag: iswc-pin-input
tags:
  - iswc-pin-input
category: forms
status: public
source: ./pin-input.ts
style: ./pin-input.scss
preview: ./pin-input.json
---
# `<iswc-pin-input>`

## Propósito

Casillas para OTP / PIN de 3 a 8 dígitos. Auto-avance al escribir,
Backspace retrocede, pegar reparte todos los dígitos, navegación con
flechas y soporte para enmascarar el contenido.

Este módulo registra `<iswc-pin-input>`.

## Cuándo usarlo

Captura, selección y validación de valores compatibles con formularios.

## Cuándo no usarlo

No duplicar validación, form association ni pickers shared.

## Importación

```js
import './pin-input.js';
```

## Ejemplo mínimo

```html
<iswc-pin-input length="6"></iswc-pin-input>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `length` | string/según contrato | Fuente define default/restricción. |
| `type` | string/según contrato | Fuente define default/restricción. |
| `mask` | boolean | Fuente define default/restricción. |
| `disabled` | boolean | Fuente define default/restricción. |
| `invalid` | boolean | Fuente define default/restricción. |
| `placeholder` | string/según contrato | Fuente define default/restricción. |
| `value` | string/según contrato | Fuente define default/restricción. |
| `autocomplete` | string/según contrato | Fuente define default/restricción. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `value` | lectura/escritura | Declarada por clase. |

### Slots

No expone.

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-pin-change` | `{ value: string; index: number }` | no |
| `iswc-otp` | `{ code: string }` | no |
| `iswc-pin-complete` | `{ value: string }` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `iswc-pin-change` | Evento personalizado del componente (pin change). |
| `iswc-pin-complete` | Evento personalizado del componente (pin complete). |
| `iswc-pin-invalid` | Evento personalizado del componente (pin invalid). |
| `iswc-otp` | Emitido al autocompletar el valor vía Web OTP (autocomplete="one-time-code"). |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-pin-input');
el.addEventListener('iswc-pin-change', (e) => {
  console.log('iswc-pin-change', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `reset()` | Método público declarado. |
| `focus()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `base` | Personalizable con `::part(base)`. |
| `cells` | Personalizable con `::part(cells)`. |

### Custom states

No expone.

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--cell-size` | Token leído o definido por componente. |
| `--gap` | Token leído o definido por componente. |
| `--bg` | Token leído o definido por componente. |
| `--iswc-bg-2` | Token leído o definido por componente. |
| `--fg` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--border` | Token leído o definido por componente. |
| `--iswc-border` | Token leído o definido por componente. |
| `--brand` | Token leído o definido por componente. |
| `--iswc-brand` | Token leído o definido por componente. |
| `--danger` | Token leído o definido por componente. |
| `--iswc-danger` | Token leído o definido por componente. |

### Integración con formularios

No declara integración form-associated propia en este módulo.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-pin-input> — Web Component (vanilla, zero dependencies).
> Casillas para OTP / PIN de 4 a 6 dígitos. Auto-avance al escribir, Backspace
> retrocede, pegar distribuye todos los dígitos, focus automático.
>   <iswc-pin-input length="6" required></iswc-pin-input>
> Atributos
>   length       number  (3-8, default 6)
>   type         number | text   (default 'number')
>   mask         boolean — si true, muestra asteriscos.
>   disabled     boolean
>   invalid      boolean
>   placeholder  string — carácter para casillas vacías.
>   autocomplete one-time-code | numeric
> Slots
>   (default)  — hijos ignorados (este componente es self-contained).
> Eventos
>   iswc-pin-change  detail: { value, index }
>   iswc-pin-complete detail: { value }
>   iswc-pin-invalid detail: { value }
> API
>   .value         string
>   .reset()       void
>   .focus()       void
>
> Web OTP: con `autocomplete` `one-time-code` (default) rellena las casillas y emite `iswc-otp`.

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`../_shared/web-otp.js`](./utils/input-tokens.js)

Tags del módulo: `<iswc-pin-input>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-hidden`, `aria-label`.

## Ejemplo avanzado

```html
<iswc-pin-input length="6"></iswc-pin-input>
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

- [JavaScript](./pin-input.ts)
- [CSS](./pin-input.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./pin-input.json)
