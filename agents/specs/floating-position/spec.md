---
title: Spec — Posicionamiento de los paneles flotantes
tags: [iswc-base, specs, posicion]
aliases: [spec, posicion]
---

# Spec — Posicionamiento de los paneles flotantes

> Pedido del autor (13-dic-2026): «los dropdown deben tener como filosofía que si se salen del viewport deben hacer tx o ty para que el área se vea completa y no cortada por una salida».

## 1. Alcance

El motor de posición del kit (`src/core/dom/position.ts`), el bloque de posicionamiento (`<iswc-floating>`) y su
wrapper público (`<iswc-popover>`). Todo panel flotante del kit y de los plugins se coloca con ESTE motor:
no hay posicionamientos propios (nadie calcula `top`/`left` a mano).

## 2. La regla

Un panel flotante que se sale del viewport **se voltea (flip) o se desplaza (shift) para quedar COMPLETO
dentro de la ventana**. Nunca queda cortado.

| Parte | Contrato |
|---|---|
| `flip` | **Encendido por defecto.** Si el panel no cabe del lado pedido, se prueban los demás lados y se elige el que menos se sale. Se apaga con `flip="false"`. |
| `shift` | **Encendido por defecto.** Si aun así el panel se sale en x o en y, se desplaza para que quepa entero. Se apaga con `shift="false"`. |
| Margen | El panel no se pega al borde de la ventana: deja `0.5em` (`MARGEN_VISTA_EM`). Se cambia con `margin-em` (em) o con `shift-padding` / `flip-padding` (px o `0.5em`). |
| Encaje (`fit`) | Si el panel es más grande que el espacio disponible se recorta a la medida disponible (`max-block-size` / `max-inline-size`) y **el contenido hace scroll interno**. Se apaga con `fit="false"`. |
| Lado elegido | Primero el lado donde el panel cabe **entero**; si no cabe en ninguno, el lado con **más hueco**, y el panel se recorta a ese hueco. El hueco se mide entre el ancla y el borde de la ventana en ese lado (no contra la ventana entera). |
| Recálculo | Al hacer scroll o al redimensionar la ventana el panel se vuelve a colocar con `requestAnimationFrame` (una medición, una escritura: sin layout thrashing). |
| Recálculo por tamaño | Si el contenido del panel llega tarde (un calendario que se monta perezoso), el panel **cambia de tamaño** y se vuelve a colocar: sin esto se queda con la medida vieja y se sale de la ventana. |

## 3. El motor (una sola implementación)

`computePosition(opts)` en `src/core/dom/position.ts`:

1. Mide el panel (tamaño **natural**: si ya estaba recortado, se quita SOLO el recorte antes de medir; el
   ancho que el consumidor fija en línea es el ancho real del panel y el motor coloca con él).
2. Calcula el límite (viewport o contenedor de scroll) con el margen aplicado.
3. Elige el lado: el que deja el panel entero; si ninguno, el que más hueco tiene.
4. Recorta el panel al hueco de ese lado si no cabe (`fit`).
4. Elige el lado (`flip`): el primero que no se sale; si ninguno, el que menos se sale.
5. Desplaza en x/y (`shift`) para que quepa entero.
6. Coloca la flecha (si la hay) y devuelve el resultado.

El recorte se publica en el panel con dos variables (`--iswc-floating-max-block-size` y
`--iswc-floating-max-inline-size`) para que el contenido de dentro haga su propio scroll.

### Opciones nuevas

| Opción | Tipo | Qué hace |
|---|---|---|
| `marginEm` | number | Margen por defecto contra el borde de la ventana, en em (0.5 por defecto). |
| `fit` | boolean | Recortar el panel al espacio disponible (true por defecto). |

El resultado (`ComputePositionResult`) publica `maxInlineSize` y `maxBlockSize` (o `null`).

## 4. Componentes

- `<iswc-floating>`: el bloque de posicionamiento. Su contenido va en `.content` (el scroller) y el panel
  se recorta con `--iswc-floating-max-block-size`.
- `<iswc-popover>`: el wrapper público. `.dialog` es una columna flexible y `.body` hace el scroll interno,
  para que la tarjeta (fondo, borde y radio) no se vaya con el contenido.

## 5. Guardián

`agents/tests/navegador/floating-position.test.ts` (WHAT, Edge headless, 390 px y 1280 px):

- un panel pegado a cada borde (arriba-izq, arriba-der, abajo-izq, abajo-der) queda **entero** en la ventana,
  con su margen;
- un panel con el ancho fijado en línea conserva ese ancho y queda entero en la ventana;
- un panel que **crece** después de colocarse (su contenido llega tarde) vuelve a colocarse entero;
- un panel más alto que la ventana se **recorta** y hace **scroll interno**.

## 6. Lo que NO se hace

- Cada plugin no calcula su propia posición: pide el motor del kit (o usa `<iswc-popover>`).
- El panel no se recorta con `overflow: hidden`: se recorta con la medida disponible y hace scroll.
- No hay márgenes en px escritos a mano en los componentes: el margen vive en el motor (em).
