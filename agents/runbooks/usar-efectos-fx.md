---
title: usar los efectos fx y la memoria de forma desde una app
tags: [iswc-base, runbooks, efectos]
aliases: [usar-efectos-fx]
---

# Usar los efectos `iswc-fx-*` y la memoria de forma desde una app

Para que cualquier app muestre atención o esqueleto con una línea y no salte al cargar. Referencia: `src/core/fx.md`.
Un comando por paso; si la verificación no coincide, PARA y reporta.

## Pasos

1. **Fija el SHA.** Toma el HEAD de `main` del kit: `git ls-remote https://github.com/Jeff-Aporta/is-webcomponents refs/heads/main`.
   Nunca `@main` en producción: el SHA va en cada URL.
2. **En la página**, enlaza la hoja (o deja que `is-base` la traiga, ya lleva los efectos):
   `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/fx.min.css">`.
3. **Dentro de un shadow**: `import { useFx } from 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/core/fx.min.mjs'` y `useFx(this.shadowRoot)`.
4. **Esqueleto sin saltos**: al pintar la vista, `shapeOf('<app>:<empresa>:<vista>', porDefecto)` cuántos esqueletos; al llegar los datos,
   `rememberShape(clave, n)`. Módulo: `.../dist/cdn/core/iswc-storage.min.mjs`. Marca `aria-busy="true"` en el contenedor y `aria-hidden="true"` en cada caja.
5. **Verifica**: `curl -sI <url-de-fx.min.css>` da 200; abre la página, comprueba que la caja se ve gris uniforme en claro y oscuro y
   que `localStorage` solo guarda `iswc:shape:*` con un entero.

## Si falla

- La hoja da 404: el SHA no es de un commit que ya tenga `dist/` (usa el SHA del commit de dist, no el del código).
- `run` no gira dentro de un shadow: falta `useFx` (registra `--giro` en la página).
- Quieres otro ritmo: `--iswc-fx-speed` en el elemento. Con «menos movimiento» todo queda quieto a propósito.

## Ejemplo

`demos/fx/ejemplo-cdn/` carga todo solo por CDN (el SHA va en la URL: `?sha=<sha40>`).

## Limpieza

Nada que limpiar: no deja temporales.
