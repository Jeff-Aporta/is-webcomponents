---
title: seleccion — elegir varios en cualquier lista
tags: [iswc-base, core]
aliases: [seleccion]
---

# seleccion — elegir varios es igual en toda lista

La utilidad común de `src/core/seleccion.ts`: la usa cualquier catálogo (mensajes, perfiles, empresas, filas, tarjetas). No pinta
nada: escucha los gestos en el host, guarda **ids** y marca los elementos. Lo que cambia entre catálogos es la presentación y las
acciones extra. La barra de lote es `<iswc-batch-bar>` (iswc-ui-kit).

```js
import { seleccion } from '.../dist/cdn/core/seleccion.min.mjs';

const sel = seleccion(host, {
  items: '.fila',                        // selector (shadow y light DOM del host) o () => Element[], en orden
  idDe: (el) => el.dataset.id,
  modo: 'multiple',                      // 'ninguno' | 'uno' | 'multiple'
  acciones: [{ id: 'unir', titulo: 'Unir', icono: 'mdi:merge', minimo: 2 }],
  menu: ({ x, y, acciones, ejecutar }) => abrirMenu(x, y, acciones, ejecutar),
  alCambiar: (ids) => { barra.count = ids.length; },
});
barra.addEventListener('iswc-batch-release', () => sel.soltar());
```

Devuelve `{ elegidos, elegir, quitar, alternar, todos, soltar, actualizar, desconectar }`.

## Gestos

| Gesto | Efecto |
| --- | --- |
| ctrl/cmd + clic | suma o quita uno |
| mayús + clic | el tramo desde el último |
| mantener pulsado (450 ms, 8 px de holgura) | elige y vibra corto; desde ahí cada toque suma o quita |
| clic derecho | llama a `menu` con «Seleccionar» (o «Quitar de la selección») primero y las acciones que aplican |
| espacio · mayús+flechas · ctrl+A · Escape | lo mismo con teclado |
| clic fuera o en el fondo de la lista | suelta |

## Reglas

- Se guarda por id: sobrevive a un repintado y a lo que llega en vivo; lo que ya no existe se suelta solo.
- Sin nada elegido, un clic sin teclas hace lo de siempre.
- Un botón, enlace o campo de dentro conserva su uso. Arrastrar o desplazar no es mantener pulsado.
- Clic derecho con texto marcado, sobre un enlace o campo, con mayús, o sin `menu`: el menú del navegador.
- Fuera de la lista no sueltan: `iswc-batch-bar`, menús, diálogos, cajones y lo que lleve `data-seleccion-conserva`.
- En listas virtuales o paginadas pasa `ids: () => string[]` (todos, en orden). Si la lista se vacía un momento para recargar y no
  pasas `ids`, lo elegido se suelta.

## Lo que marca

| Dónde | Marca |
| --- | --- |
| host | `aria-multiselectable="true"` (modo `multiple`) |
| elemento | `aria-selected`, `:state(selected)` si es un componente del kit y `data-selected` si no; `tabindex="0"` si no tenía |

El color lo pone el catálogo con tokens: `.fila[data-selected], tarjeta:state(selected) { … var(--iswc-accent) … }`.

## Eventos (en el host)

| Evento | detail |
| --- | --- |
| `iswc-seleccion` | `{ ids }` |
| `iswc-seleccion-accion` | `{ accion, ids }`: se eligió una acción extra en el menú |

## Datos

`src/core/seleccion.schemas.ts` (Zod): `OpcionesSeleccionSchema`, `AccionSeleccionSchema` (`{ id, titulo, icono, minimo?, maximo? }`),
`ModoSeleccionSchema`. `accionesPara(acciones, n)` filtra las que aplican con `n` elegidos.

## Pruebas

`agents/tests/core/seleccion.test.ts` (sin navegador) y `agents/tests/navegador/seleccion.test.ts`: casos S1 a S9.
