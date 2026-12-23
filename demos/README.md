---
title: demos — las demos
tags: [iswc-base, demos]
aliases: [README, readme]
---

# demos — las demos

Una demo por componente o por familia. Cada `demos/<cat>/<nombre>/<nombre>.html` es una pagina
que se puede abrir y que usa el kit como lo usaria una app.

## Reglas

- Una demo usa el kit por el CDN con SHA: no por rutas a `src/`.
- Una demo es autocontenida: si necesita datos, los trae en el HTML.
- El armazon (`docs-chrome`, `demo-code`) se carga desde `dist/scripts/`, no en linea.
- La demo se carga en el armazon de la galeria con un `?demo=` de la ficha.
- Solo tokens `--iswc-*` y medidas en `em`: la demo reacciona a `<html data-palette>` y
  `<html data-theme>`.

## El pie (la paleta y el modo)

El pie es el MISMO en todas las paginas del kit (las demos, la documentacion y la galeria):

- `_footer.js` lo marca (`<footer class="iswc-pie" data-iswc-pie>`) y pone dentro los controles del
  kit: `<iswc-palette-selector scope="root">` e `<iswc-theme-toggle scope="root">`. Con
  `scope="root"` la paleta y el modo se escriben en `<html>`: cambia la pagina entera.
- `_footer.css` lo pinta (tokens `--iswc-*`, medidas en `em`).
- `_demo.css` es SOLO el fondo y el texto de la pagina de demo.
- Los controles se cargan por su tag: el loader los enruta con el REGISTRO del kit
  (`agents/scripts/quality/plugins.json` -> `dist/cdn/plugins.json`), que dice de que repo y SHA sale cada
  tag. El SHA no vive en la demo.
- `_plugin.js` es la implementacion UNICA de «cargar un plugin y avisar de donde sale»: las demos de
  diagramas y de datos re-exportan sus funciones.

Una demo nueva hereda el pie: basta con enlazar `_footer.css` y `_footer.js` (no se escribe el pie a mano).

El pie se pinta ANTES de cargar el loader: `_footer.js` importa `_plugin.js` de forma dinamica (dentro del
`try`), asi el pie (y sus controles) estan en la pagina aunque la CDN del plugin tarde o falle.
Igual con las demos que piden un plugin: si la carga falla, la demo sigue viva (el `try` avisa y el
resto de la pagina continua).