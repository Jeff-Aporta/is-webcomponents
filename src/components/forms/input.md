---
tag: iswc-input
tags:
  - iswc-input
category: forms
status: public
source: ./input.ts
style: ./input.scss
preview: ./input.json
---
# `<iswc-input>`

## Propósito

Campo de texto form-associated con paridad funcional con el
TextField de MUI:
tres variants, estado de error ligado a la validación nativa, adornos, contador de
caracteres y ancho controlable. Participa en <form> vía
ElementInternals.

Este módulo registra `<iswc-input>`.

## Cuándo usarlo

Captura, selección y validación de valores compatibles con formularios.

## Cuándo no usarlo

No duplicar validación, form association ni pickers shared.

## Importación

```js
import './input.js';
```

## Ejemplo mínimo

```html
<iswc-input label="outlined (default)"></iswc-input>
<iswc-input variant="filled" label="filled"></iswc-input>
<iswc-input variant="underlined" label="underlined"></iswc-input>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `type` | string/según contrato | Fuente define default/restricción. |
| `name` | string/según contrato | Fuente define default/restricción. |
| `value` | string/según contrato | Fuente define default/restricción. |
| `placeholder` | string/según contrato | Fuente define default/restricción. |
| `label` | string/según contrato | Fuente define default/restricción. |
| `hint` | string/según contrato | Fuente define default/restricción. |
| `disabled` | boolean | Fuente define default/restricción. |
| `required` | boolean | Fuente define default/restricción. |
| `readonly` | boolean | Fuente define default/restricción. |
| `clearable` | boolean | Fuente define default/restricción. |
| `password-toggle` | boolean | Fuente define default/restricción. |
| `min` | string/según contrato | Fuente define default/restricción. |
| `max` | string/según contrato | Fuente define default/restricción. |
| `step` | string/según contrato | Fuente define default/restricción. |
| `maxlength` | string/según contrato | Fuente define default/restricción. |
| `autocomplete` | string/según contrato | Fuente define default/restricción. |
| `error` | boolean | Fuente define default/restricción. |
| `error-text` | string/según contrato | Fuente define default/restricción. |
| `show-count` | boolean | Fuente define default/restricción. |
| `prefix` | string/según contrato | Fuente define default/restricción. |
| `suffix` | string/según contrato | Fuente define default/restricción. |
| `label-placement` | `top` / `start` / `float` | Default `top`. `float` = etiqueta flotante estilo ISP. |
| `data-typing-delay` | número (ms) | Debounce de `iswc-typing-end`. Default 600. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `value` | lectura/escritura | Declarada por clase. |
| `defaultValue` | solo lectura | Declarada por clase. |
| `type` | lectura/escritura | Declarada por clase. |
| `variant` | lectura/escritura | Declarada por clase. |
| `labelPlacement` | lectura/escritura | Declarada por clase. Acepta `float`. |
| `typingDelay` | lectura/escritura | Refleja `data-typing-delay` (ms). |
| `name` | lectura/escritura | Declarada por clase. |
| `disabled` | lectura/escritura | Declarada por clase. |
| `required` | lectura/escritura | Declarada por clase. |
| `readonly` | lectura/escritura | Declarada por clase. |
| `clearable` | lectura/escritura | Declarada por clase. |
| `passwordToggle` | lectura/escritura | Declarada por clase. |
| `error` | lectura/escritura | Declarada por clase. |
| `errorText` | lectura/escritura | Declarada por clase. |
| `showCount` | lectura/escritura | Declarada por clase. |
| `fullWidth` | lectura/escritura | Declarada por clase. |
| `prefixText` | lectura/escritura | Declarada por clase. |
| `suffixText` | lectura/escritura | Declarada por clase. |
| `placeholder` | lectura/escritura | Declarada por clase. |
| `label` | lectura/escritura | Declarada por clase. |
| `hint` | lectura/escritura | Declarada por clase. |
| `min` | lectura/escritura | Declarada por clase. |
| `max` | lectura/escritura | Declarada por clase. |
| `step` | lectura/escritura | Declarada por clase. |
| `maxlength` | lectura/escritura | Declarada por clase. |
| `autocomplete` | lectura/escritura | Declarada por clase. |
| `input` | solo lectura | Declarada por clase. |
| `validity` | solo lectura | Declarada por clase. |
| `validationMessage` | solo lectura | Declarada por clase. |
| `willValidate` | solo lectura | Declarada por clase. |

### Slots

| Slot | Uso |
| --- | --- |
| `label` | Contenido proyectado. |
| `start` | Contenido proyectado. |
| `end` | Contenido proyectado. |
| `hint` | Contenido proyectado. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-invalid` | `{ message: string }` | no |
| `iswc-input` | `{ value: string }` | no |
| `iswc-change` | `{ value: string }` | no |
| `iswc-typing-end` | `{ value: string }` | no |
| `iswc-enter` | `{ value: string }` | no |
| `iswc-otp` | `{ code: string }` | no |

<!-- /eventos -->


| Evento | Descripción |
| --- | --- |
| `input` | Evento nativo al cambiar el valor. |
| `change` | Evento nativo al confirmar el cambio de valor. |
| `iswc-input` | Emitido en cada cambio del valor (escribe como `input` nativo). |
| `iswc-change` | Emitido al confirmar el cambio de valor (escribe como `change` nativo). |
| `iswc-typing-end` | Emitido tras el debounce de escritura (default 600 ms). |
| `iswc-otp` | Emitido al autocompletar el valor vía Web OTP (autocomplete="one-time-code"). |


<details>
<summary>Ejemplo en vivo</summary>

```js
const el = document.querySelector('iswc-input');
el.addEventListener('input', (e) => {
  console.log('input', e.detail);
});
```

</details>

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `focus()` | Método público declarado. |
| `blur()` | Método público declarado. |
| `select()` | Método público declarado. |
| `setSelectionRange()` | Método público declarado. |
| `checkValidity()` | Método público declarado. |
| `reportValidity()` | Método público declarado. |
| `setCustomValidity()` | Método público declarado. |

Propiedades públicas aparecen en tabla anterior; APIs heredadas se verifican en dependencia base.

### CSS parts

| Part | Uso |
| --- | --- |
| `form-control` | Personalizable con `::part(form-control)`. |
| `label` | Personalizable con `::part(label)`. |
| `base` | Personalizable con `::part(base)`. |
| `start` | Personalizable con `::part(start)`. |
| `prefix` | Personalizable con `::part(prefix)`. |
| `input` | Personalizable con `::part(input)`. |
| `clear` | Personalizable con `::part(clear)`. |
| `toggle` | Personalizable con `::part(toggle)`. |
| `end` | Personalizable con `::part(end)`. |
| `suffix` | Personalizable con `::part(suffix)`. |
| `support` | Personalizable con `::part(support)`. |
| `hint` | Personalizable con `::part(hint)`. |
| `error-text` | Personalizable con `::part(error-text)`. |
| `count` | Personalizable con `::part(count)`. |

### Custom states

| Estado | Uso |
| --- | --- |
| `:state(invalid)` | Estado usado por implementación/CSS. |
| `:state(disabled)` | Estado usado por implementación/CSS. |
| `:state(readonly)` | Estado usado por implementación/CSS. |
| `:state(blank)` | Estado usado por implementación/CSS. |
| `:state(focused)` | Estado usado por implementación/CSS. |
| `:state(password-visible)` | Estado usado por implementación/CSS. |

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--iswc-field-width` | Token leído o definido por componente. |
| `--iswc-field-label-width` | Token leído o definido por componente. |
| `--iswc-input-border-radius` | Token leído o definido por componente. |
| `--iswc-radius-sm` | Token leído o definido por componente. |
| `--iswc-input-border` | Token leído o definido por componente. |
| `--iswc-control-border` | Token leído o definido por componente. |
| `--iswc-input-bg` | Token leído o definido por componente. |
| `--iswc-control-bg` | Token leído o definido por componente. |
| `--iswc-input-text` | Token leído o definido por componente. |
| `--iswc-control-text` | Token leído o definido por componente. |
| `--iswc-input-focus` | Token leído o definido por componente. |
| `--iswc-focus` | Token leído o definido por componente. |
| `--iswc-accent` | Token leído o definido por componente. |
| `--iswc-input-danger` | Token leído o definido por componente. |
| `--iswc-color-danger-500` | Token leído o definido por componente. |
| `--iswc-input-danger-text` | Token leído o definido por componente. |
| `--iswc-danger-text` | Token leído o definido por componente. |
| `--iswc-color-danger-700` | Token leído o definido por componente. |
| `--_border` | Token leído o definido por componente. |
| `--_focus` | Token leído o definido por componente. |
| `--iswc-sans` | Token leído o definido por componente. |
| `--iswc-text` | Token leído o definido por componente. |
| `--iswc-text-soft` | Token leído o definido por componente. |
| `--iswc-text-dim` | Token leído o definido por componente. |
| `--iswc-control-bg-hover` | Token leído o definido por componente. |

### Integración con formularios

Participa mediante ElementInternals/helpers form-associated; respetar name, value, disabled, reset, restore y validación.

## Comportamiento

Documentación de cabecera preservada desde fuente:

> <iswc-input> — Campo de texto form-associated (vanilla + Shadow DOM).
> Atributos
>   type            text | email | password | number | search | tel | url | date  (default text)
>   name, value, placeholder, label, hint, autocomplete
>   variant      outlined (default) | filled | underlined
>   label-placement top (default) | start
>   error-text      mensaje mostrado en lugar del hint cuando hay error
>   prefix, suffix  adornos de texto corto ("$", "kg") sin usar slot
>   min, max, step, maxlength     (pasan al input nativo interno)
>   disabled, required, readonly, clearable, password-toggle,
>   error, show-count, full-width                              (boolean)
> Slots: label, hint, start, end
> Parts: form-control, label, base, start, prefix, input, clear, toggle, suffix, end,
>        support, hint, error-text, count
> Custom states: blank, disabled, readonly, focused, invalid, password-visible
> Eventos: iswc-input, iswc-change (bubbles + composed) y los nativos input/change
> Tokens: --iswc-field-width, --iswc-field-label-width, --iswc-input-*
>
> Web OTP: si `autocomplete` es `one-time-code` u `otp`, `navigator.credentials.get({ otp })`
> rellena `value` y emite `iswc-otp`. El SMS debe incluir el origen (HTTPS).

## Dependencias y componentes relacionados

- [`../_shared/adopt-css.js`](../_shared/adopt-css.js)
- [`../_shared/form-associated.js`](../../core/form-associated.js)
- [`../_shared/web-otp.js`](./utils/input-tokens.js)
- [`../media/icon.js`](../media/icon.js)

Tags del módulo: `<iswc-input>`.

## Accesibilidad

Preservar semántica, foco, teclado, labels y ARIA. ARIA detectado: `aria-describedby`, `aria-label`, `aria-invalid`.

## Ejemplo avanzado

```html
<iswc-input type="password" label="Contraseña" password-toggle></iswc-input>
<iswc-input type="number" label="Cantidad" min="0" max="100" step="5"></iswc-input>
<iswc-input type="search" label="Buscar" clearable></iswc-input>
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

- [JavaScript](./input.ts)
- [CSS](./input.scss)
- [Índice de categoría](../../../agents/specs/componentes.md)
- [Preview](./input.json)

## Tamaño

`size="sm"` compacta el campo.
