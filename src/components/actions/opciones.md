---
tag: iswc-opciones
tags:
  - iswc-opciones
category: actions
status: public
source: ./opciones.ts
style: ./opciones.scss
preview: ./opciones.json
---
# `<iswc-opciones>`

## Propósito

Panel de opciones o de confirmación que se adapta a la pantalla: hoja inferior en móvil, desplegable anclado al disparador o modal centrado en escritorio.

## Cuándo usarlo

Una lista de acciones que el usuario elige (un menú de un botón, las acciones de una fila) o una confirmación de sí/no. El componente elige solo la superficie según el ancho, así que la app no tiene que decidir si va un menú o un diálogo.

## Cuándo no usarlo

- Para un menú que ya tiene su propio componente: `iswc-dropdown` o `iswc-context-menu`.
- Para un diálogo con contenido libre: `iswc-dialog`.
- Para un formulario con validación: `iswc-dialog` con un `iswc-form` dentro.

## Importación

```js
import './opciones.js';
```

Ese módulo registra `<iswc-opciones>` y `<iswc-opcion>`.

## Ejemplo mínimo

```html
<iswc-button id="acciones">Acciones</iswc-button>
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
| `open` | boolean | Si el panel está abierto (reflejado). |
| `modo` | `auto` \| `dropdown` \| `modal` \| `drawer` | Superficie (`ModoOpciones`). `auto` (defecto) la decide el ancho. |
| `for` | string | Id del disparador externo. Alternativa al slot `trigger`. |
| `label` | string | Nombre accesible del panel. Defecto: «Opciones». |
| `titulo` | string | Título de la confirmación. |
| `mensaje` | string | Texto de la confirmación. |
| `aceptar` | string | Texto del botón de aceptar. Defecto: «Aceptar». |
| `cancelar` | string | Texto del botón de cancelar. Defecto: «Cancelar». |
| `tono` | string | Tono del botón de aceptar: `neutro` \| `marca` \| `exito` \| `aviso` \| `peligro` \| `info` (y los alias en inglés). |
| `value` | string | Valor de la opción elegida. |
| `placement` | string | Dónde se abre el desplegable (`bottom-start` por defecto). |
| `no-backdrop` | boolean | Sin velo (solo en `modal` y `drawer`). |

#### Propiedades públicas

| Propiedad | Acceso | Notas |
| --- | --- | --- |
| `open` | lectura/escritura | Refleja el atributo `open`. |
| `modo` | lectura/escritura | Refleja el atributo `modo`. |
| `trigger` | lectura/escritura | Refleja el atributo `for`. |
| `label` | lectura/escritura | Refleja el atributo `label`. |
| `titulo` | lectura/escritura | Refleja el atributo `titulo`. |
| `mensaje` | lectura/escritura | Refleja el atributo `mensaje`. |
| `aceptar` | lectura/escritura | Refleja el atributo `aceptar`. |
| `cancelar` | lectura/escritura | Refleja el atributo `cancelar`. |
| `tono` | lectura/escritura | Refleja el atributo `tono`. |
| `value` | lectura/escritura | Refleja el atributo `value`. |
| `placement` | lectura/escritura | Refleja el atributo `placement`. |
| `noBackdrop` | lectura/escritura | Refleja el atributo `no-backdrop`. |
| `opciones` | lectura/escritura | `OpcionOpciones[]` por propiedad; manda sobre las declarativas. Sin atributo. |
| `modoEfectivo` | solo lectura | La superficie que se está usando ahora mismo. |

### Slots

| Slot | Uso |
| --- | --- |
| `trigger` | El disparador, si va dentro del componente. |
| `default` | Los `<iswc-opcion>` declarativos: no se proyectan, son declaraciones. |

### Eventos

<!-- eventos: generado por scripts/sondas/eventos.ts desde declare static events -->

| Evento | detail | cancelable |
| --- | --- | --- |
| `iswc-elegir` | `{ value: string }` | no |
| `iswc-abrir` | `{ modo: string }` | no |
| `iswc-cerrar` | `{ modo: string }` | no |

<!-- /eventos -->

En una confirmación, `iswc-elegir` llega con `value` `aceptar` o `cancelar`.

### Métodos y propiedades públicas

| Método | Uso |
| --- | --- |
| `show()` | Abre el panel. |
| `hide()` | Cierra el panel. |
| `toggle()` | Abre o cierra el panel. |
| `IswcOpciones.confirmar(opciones)` | Confirmación adaptable; devuelve `Promise<boolean>`. |
| `confirmar(opciones)` | Lo mismo, como función suelta del módulo. |

`confirmar` recibe un `OpcionesConfirmar` (`{ titulo, mensaje, aceptar, cancelar, tono, modo }`) y devuelve una `Promise<boolean>`: abre un `<iswc-opciones>` en modo `auto` y resuelve `true` si se acepta y `false` si se cancela, se cierra o se descarta. Es el sustituto de `confirm()`: no congela la página y respeta el tema.

### CSS parts

| Part | Uso |
| --- | --- |
| `trigger-wrap` | La envoltura del disparador. |
| `backdrop` | El velo (solo en `modal` y `drawer`). |
| `panel` | El panel. |
| `handle` | El asa de la hoja inferior. |
| `header` | La cabecera del título y el mensaje. |
| `title` | El título. |
| `message` | El mensaje. |
| `list` | La lista de opciones (`role="menu"`). |
| `option` | Cada opción. |
| `icon` | El icono de la opción. |
| `label` | La etiqueta de la opción. |
| `actions` | La fila de botones de la confirmación. |
| `accept` | El botón de aceptar. |
| `cancel` | El botón de cancelar. |

### Custom states

| Estado | Uso |
| --- | --- |
| `open` | El panel está abierto (`:state(open)`). |

### Atributos de estado

| Atributo | Valores | Uso |
| --- | --- | --- |
| `data-state` | `opening` \| `open` \| `closing` | Estado de la animación (igual que `iswc-dialog`/`iswc-drawer`). En `modal` y `drawer` el host se oculta (`visibility: hidden`) sin este atributo. |
| `data-modo` | `dropdown` \| `modal` \| `drawer` | Superficie efectiva en curso. |

### CSS custom properties

| Token | Uso |
| --- | --- |
| `--iswc-opciones-width` | Ancho del panel. |
| `--iswc-opciones-spacing` | Relleno interno. |
| `--iswc-opciones-radius` | Radio de las esquinas. |
| `--iswc-opciones-option-height` | Alto mínimo de la opción (2.75em por defecto). |
| `--iswc-opciones-option-padding` | Relleno de la opción. |
| `--iswc-opciones-option-gap` | Hueco entre el icono y la etiqueta. |
| `--iswc-opciones-option-hover` | Fondo de la opción al pasar por encima. |
| `--iswc-opciones-backdrop-color` | Color del velo. |
| `--iswc-opciones-backdrop-blur` | Desenfoque del velo. |

## Comportamiento

- **Modo adaptativo.** `modo="auto"` (defecto) mide el ancho: por debajo de 48rem el panel es una hoja inferior (drawer desde abajo, con asa y opciones de 2.75em); en ancho, un desplegable anclado al disparador si lo hay, o un modal centrado si no lo hay.
- **Modo forzado.** `dropdown`, `modal` y `drawer` mandan sobre el ancho. Una confirmación nunca se presenta como desplegable: cae a `modal`.
- **Desplegable.** Se coloca junto al disparador con el motor de `core/position.ts`: si no cabe, voltea y se desplaza para caber en la pantalla. Al desplazarse o redimensionar, se vuelve a colocar.
- **Hoja inferior y modal.** Se abren con velo (oscuro + desenfoque leve), `inert` alrededor, el Tab atrapado dentro, `Escape` para cerrar y el scroll del fondo bloqueado. El clic en el velo cierra.
- **Foco.** Al abrir, el foco va a la primera opción (o a «Cancelar» en una confirmación). Con las flechas, `Inicio` y `Fin` se recorre la lista. Al cerrar, el foco vuelve al disparador.
- **Opciones declarativas y por propiedad.** Los `<iswc-opcion>` hijos se leen al abrir y si cambian de atributo o de texto, el panel se repinta. La propiedad `opciones` (`OpcionOpciones[]`) manda sobre ellos.
- **Atributo `data-modo`.** El host publica la superficie en curso (`dropdown`, `modal` o `drawer`) para poder estilarla desde fuera.
- **Atributo `data-state`.** En `modal` y `drawer` el host gestiona `data-state` (`opening` → `open` → `closing`) igual que `iswc-dialog`/`iswc-drawer`: sin este atributo el host está oculto (`visibility: hidden`), evitando que intercepte eventos cuando el panel está cerrado.

## Dependencias y componentes relacionados

- [`./opciones.scss`](./opciones.scss) — los estilos del panel y de sus opciones.
- [`../layout/dialog.js`](../layout/dialog.js) — el modal equivalente cuando el contenido es libre.
- [`../layout/drawer.js`](../layout/drawer.js) — el cajón equivalente cuando el contenido es una lista larga.
- [`./dropdown.js`](./dropdown.js) — el menú anclado cuando solo hay opciones y no hace falta adaptación.

## Accesibilidad

- El desplegable es un `menu` (`role="menu"`) con sus opciones como `menuitem`; el modal y la hoja inferior son un `dialog` (o un `alertdialog` en la confirmación) con `aria-modal="true"` y nombre accesible.
- El disparador recibe `aria-haspopup` (`menu` o `dialog`), `aria-expanded` y `aria-controls`.
- Las flechas, `Inicio` y `Fin` recorren las opciones; `Enter` y `Espacio` eligen; `Escape` cierra y devuelve el foco al disparador.
- En la confirmación el foco va a «Cancelar» (la opción menos destructiva, como pide WAI-APG para `alertdialog`).
- Las opciones deshabilitadas se saltan al navegar y no reciben el foco.

## Ejemplo avanzado

```html
<iswc-opciones id="acciones" label="Acciones del documento">
  <iswc-button slot="trigger">Acciones</iswc-button>
  <iswc-opcion value="editar" icon="mdi:pencil">Editar</iswc-opcion>
  <iswc-opcion value="borrar" icon="mdi:delete" tono="peligro">Borrar</iswc-opcion>
</iswc-opciones>
```

```js
import { confirmar } from './opciones.js';

document.querySelector('#borrar').addEventListener('click', async () => {
  if (await confirmar({ titulo: '¿Borrar?', mensaje: 'No se puede deshacer.', tono: 'peligro' })) {
    // …
  }
});
```

## Errores comunes

- Poner `<iswc-opcion>` fuera de `<iswc-opciones>`: no se pinta nada.
- Esperar un desplegable en una confirmación: `modo="dropdown"` cae a `modal` a propósito.
- Usar `confirm()` del navegador: `confirmar()` del kit mantiene el tema y no congela la página.
- Olvidar el `for` (o el slot `trigger`): sin disparador el panel solo se abre por `open` o por `show()`.

## Reglas para LLM

- No reimplementes la adaptación de superficie: `modo="auto"` ya la hace.
- Las opciones se declaran con `<iswc-opcion value icon tono>` o con la propiedad `opciones`; no inventes un tercer formato.
- El evento de elección es `iswc-elegir` con `{ value }`; en una confirmación vale `aceptar` o `cancelar`.
- `no-backdrop` es la única forma de quitar el velo: úsalo solo si lo pides de forma explícita.
- Booleano se activa por presencia; no uses `attr="false"`.

## Fuentes

- [JavaScript](./opciones.ts)
- [CSS](./opciones.scss)
- [Preview](./opciones.json)
