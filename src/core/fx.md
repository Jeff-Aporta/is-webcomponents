---
title: fx — los efectos de atención y de esqueleto
tags: [iswc-base, core, efectos]
aliases: [fx, iswc-fx, useFx]
---

# fx — los efectos de atención y de esqueleto

Una familia de efectos de movimiento (`iswc-fx-*`) para cualquier app o componente, con una línea. Vive en el núcleo del kit, la
trae `is-base` y se publica suelta como `core/fx.min.css` y `core/fx.min.mjs`. Su fuente es UNA sola: `src/styles/_efectos.scss`.

## Los efectos

| Clase | Qué dice | Cuándo |
|---|---|---|
| `iswc-fx-pulse` | titila hacia un color | hay prisa: algo se pasó de tiempo o falla |
| `iswc-fx-radar` | un aro que se abre | mira o toca aquí; o está vivo |
| `iswc-fx-run` | un borde que recorre la caja | algo está en marcha |
| `iswc-fx-breathe` | respira | se espera una respuesta |
| `iswc-fx-shimmer` | un brillo que pasa | está cargando |
| `iswc-fx-flash` | un destello, una vez | mira este |
| `iswc-fx-pop` | un rebote, una vez | acaba de llegar o se abre |
| `iswc-fx-skeleton` | la caja queda en un gris medio que respira | todavía no hay datos; se reserva el hueco |

Tonos (salen de la paleta activa): `iswc-fx-danger`, `-warning`, `-success`, `-info`, `-brand` y `-off`. Sin tono, el pulso, el
radar y los demás van en `danger`; `run` y `flash`, en `brand`.

Ajustes por variable (en el elemento o en un ancestro): `--iswc-fx-speed` (duración), `--iswc-fx-times` (repeticiones de flash y pop;
`infinite` en una demo), `--iswc-fx-dir` (dirección de pop), `--iswc-fx-hue` y `--iswc-fx-sat` (destino del pulso) y `--iswc-fx-color`.

## El esqueleto

```css
.iswc-fx-skeleton { filter: invert(.5); animation: iswc-fx-skeleton var(--iswc-fx-speed, 1.4s) ease-in-out infinite; pointer-events: none; }
@keyframes iswc-fx-skeleton { 50% { opacity: .4 } }
```

`invert(.5)` lleva CUALQUIER color a un gris medio (`#808080`): texto, fondo y borde se igualan, así que la caja conserva su tamaño, el
contenido no se lee y sirve igual en claro, en oscuro, en panda y con cualquier paleta. Con «menos movimiento» queda quieto a opacidad
.6. El contenedor lleva `aria-busy="true"` y las cajas `aria-hidden="true"`: no se anuncia diez veces.

## Cómo se usa

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/fx.min.css">
<div class="iswc-fx-radar iswc-fx-info">Nuevo</div>
```

Los efectos no entran en un shadow. Dentro de un componente:

```ts
import { useFx } from '@jeff-aporta/iswc-base/core/fx.js';
useFx(this.shadowRoot);   // una hoja compartida (adoptedStyleSheets): una sola copia en memoria
```

- `useFx(root)` es idempotente y nunca lanza: devuelve `false` si ya estaban o el entorno no puede aplicarlos.
- `setFx(el, 'pulse', 'danger')` pone un efecto (y su tono) y quita los otros `iswc-fx-*` del elemento.
- `run` anima `--giro`: en una hoja de shadow no se puede registrar con `@property`, así que `useFx` la registra en la página por JS.
- Solo se animan `opacity`, `filter`, `box-shadow`, `scale`, `translate` o un pseudo-elemento: nunca algo que recalcule la página.

## La memoria de forma

Para que nada salte al cargar, una vista recuerda CUÁNTAS cajas tenía (nunca qué había en ellas) y pinta esa cantidad de esqueletos.
Vive en `core/forma.ts` (aparte de `iswc-storage` para no engordar la base de componentes):

```ts
import { rememberShape, shapeOf } from '@jeff-aporta/iswc-base/core/forma.js';
const n = shapeOf('crm:<empresa>:mesas', 6);     // lo guardado, o 6
// … al llegar la respuesta real:
rememberShape('crm:<empresa>:mesas', mesas.length);
```

- La llave es `iswc:shape:<app>:<empresa>:<vista>` y el valor, un entero de 0 a 200. Lo que no encaje no se guarda y, si hay basura
  guardada o el almacenamiento está bloqueado, `shapeOf` devuelve el valor por defecto sin fallar.
- Como cuelga de `iswc:`, `clearIswcStorage()` (el botón `<iswc-prefs-clear>`) la borra sin nada más.
- Ni nombres, ni montos, ni estados: solo la forma.

## Pruebas

- `agents/tests/navegador/fx-shadow.test.ts` — dentro de un shadow, en claro, oscuro y panda: cada efecto anima, los tonos salen de la
  paleta y el esqueleto es el mismo gris medio (píxeles reales); con menos movimiento queda quieto.
- `agents/tests/gobernanza/memoria-de-forma.test.ts` — el entero 0..200, la basura, el almacenamiento bloqueado y la limpieza.
- Demo: `demos/fx/fx.html`. Manifiesto del plugin (`iswc-plugin/v1`): `core/fx.plugin.json`. Runbook de consumo: [[transversales/iswc-full/base/is-webcomponents/agents/runbooks/usar-efectos-fx|usar-efectos-fx.md]].
