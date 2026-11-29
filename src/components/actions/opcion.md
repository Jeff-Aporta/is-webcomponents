---
tag: iswc-opcion
tags:
  - iswc-opcion
category: actions
status: public
source: ./opciones.ts
style: ./opciones.scss
preview: ./opcion.json
---
# `<iswc-opcion>`

## Propósito

Declaración de una opción del panel de `<iswc-opciones>`: valor, etiqueta, icono, tono y estado deshabilitado.

## Cuándo usarlo

Dentro de `<iswc-opciones>`, para declarar una de las opciones que el usuario puede elegir. No pinta nada por su cuenta: el panel lee sus atributos y pinta el botón.

## Cuándo no usarlo

- Para las opciones de un `iswc-select` o un `iswc-combobox`: para eso está `iswc-option`.
- Para contenido libre dentro del panel: `iswc-opciones` no proyecta el slot por defecto.

## Importación

```js
import './opciones.js';
```

Ese módulo registra este tag junto con `<iswc-opciones>`.

## Ejemplo mínimo

```html
<iswc-opciones for="acciones" label="Acciones del documento">
  <iswc-opcion value="editar" icon="mdi:pencil">Editar</iswc-opcion>
  <iswc-opcion value="borrar" icon="mdi:delete" tono="peligro">Borrar</iswc-opcion>
</iswc-opciones>
```

## API

### Atributos y propiedades

#### Atributos observados

| Atributo | Tipo | Notas |
| --- | --- | --- |
| `value` | string | El valor que se emite al elegirla. Si falta, se usa la etiqueta. |
| `icon` | string | Icono Iconify (`mdi:pencil`). |
| `tono` | string | `neutro` \| `marca` \| `exito` \| `aviso` \| `peligro` \| `info`. |
| `disabled` | boolean | La opción no se puede elegir (se salta al navegar). |
| `selected` | boolean | Marca la opción actual. |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `value` | solo lectura | El valor de la opción. |
| `label` | solo lectura | El texto de la opción. |
| `icon` | solo lectura | El icono declarado. |
| `tono` | solo lectura | El tono declarado. |
| `disabled` | solo lectura | Si está deshabilitada. |
| `selected` | solo lectura | Si es la opción actual. |

### Slots

| Slot | Uso |
| --- | --- |
| `default` | La etiqueta de la opción. |

### Eventos

Ninguno: la elección la emite `<iswc-opciones>` con `iswc-elegir`.

### Métodos y propiedades públicas

Ninguno.

### CSS parts

Ninguno: la opción no se proyecta, la pinta el panel.

### Custom states

No expone.

### CSS custom properties

Ninguno propio: los tokens son los de `<iswc-opciones>`.

## Comportamiento

El panel lee sus opciones al abrirse y se repinta si cambian sus atributos o su texto. Al elegirla, `<iswc-opciones>` emite `iswc-elegir` con `{ value }` y cierra el panel.

## Dependencias y componentes relacionados

- [`./opciones.ts`](./opciones.ts) — el módulo que define este tag y `<iswc-opciones>`.
- [`./opciones.scss`](./opciones.scss) — los estilos de la opción (los pinta el panel).

## Accesibilidad

La opción la pinta el panel como un `button` con `role="menuitem"`: recibe el foco con las flechas, se activa con `Enter` o `Espacio` y se salta si está deshabilitada. El texto de la opción es su nombre accesible.

## Errores comunes

- Ponerla fuera de `<iswc-opciones>`: nadie la lee.
- Confundirla con `iswc-option` (la de los `iswc-select`): son cosas distintas.

## Reglas para LLM

- Va dentro de `<iswc-opciones>`.
- Siempre lleva `value` (o, en su defecto, un texto que sirva de valor).
- El tono se escribe en español: `peligro`, `aviso`, `exito`, `marca`, `info` o `neutro`.

## Fuentes

- [JavaScript](./opciones.ts)
- [CSS](./opciones.scss)
- [Preview](./opcion.json)
