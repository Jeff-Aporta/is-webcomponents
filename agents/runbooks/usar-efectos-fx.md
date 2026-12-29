---
name: usar-efectos-fx
description: "Usar desde una app los efectos iswc-fx-* (atención y esqueleto) y la memoria de forma, por CDN con el SHA fijado."
disparadores:
  - "efectos fx"
  - "esqueleto de carga"
  - "rememberShape"
  - "shapeOf"
  - "useFx"
---

# Runbook: usar los efectos y la memoria de forma desde una app

Mostrar atención o esqueleto con una línea, sin saltos al cargar. La referencia es `src/core/fx.md`; el ejemplo, `demos/fx/ejemplo-cdn/`.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/<repo de la app>` | `/root/work/transversales/<repo de la app>` |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en la app. La segunda es el kit que publica los efectos.

## Pasos

1. Ejecuta: `git ls-remote https://github.com/Jeff-Aporta/is-webcomponents refs/heads/main`
   - Verifica: da un SHA de 40 caracteres: va en cada dirección, nunca `main`.
   - Si falla: sin red no sigas: no inventes un SHA.
2. Ejecuta: `curl -sI https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/fx.min.css`
   - Verifica: 200.
   - Si falla: 404: ese commit no tiene `dist/`; usa el commit de `dist` más reciente.
3. Ejecuta: enlaza esa hoja en la página, si no carga ya `is-base`
   - Verifica: un elemento con `iswc-fx-pulse` se anima.
   - Si falla: con «menos movimiento» activado queda quieto a propósito.
4. Ejecuta: dentro de un componente, `import { useFx } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/fx.min.mjs'` y `useFx(this.shadowRoot)`
   - Verifica: el efecto se ve también dentro.
   - Si falla: si `run` no gira, falta esa llamada.
5. Ejecuta: al pintar, `shapeOf('<app>:<empresa>:<vista>', porDefecto)` dice cuántas cajas mostrar; al llegar los datos, `rememberShape(clave, n)` (de `forma.min.mjs`)
   - Verifica: al recargar salen tantas cajas como filas había, y `localStorage` solo guarda un número en `iswc:shape:*`.
   - Si falla: si salta, la clave no es la misma en las dos llamadas.
6. Ejecuta: pon `aria-busy="true"` en el contenedor y `aria-hidden="true"` en cada caja
   - Verifica: se ven bien en claro y en oscuro.
   - Si falla: usa las clases del kit, no colores propios.

## Informe

```
RUNBOOK: usar-efectos-fx
NODO: <PC|VPS>
PASOS: <n ok>/6
RESULTADO: <OK|FALLO>
DETALLE: <vista> · <efectos> · <SHA>
```
