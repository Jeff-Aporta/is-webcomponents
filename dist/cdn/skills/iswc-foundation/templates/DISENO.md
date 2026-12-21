# DISENO.md — __TITULO__

Lineamientos de diseño de esta app. La versión **canónica** vive en el kit y manda sobre esta:
[`agents/specs/diseno.md`](https://raw.githubusercontent.com/__REPO__/main/agents/specs/diseno.md).
Aquí solo va lo propio de la app; todo lo demás se hereda tal cual.

## Lo que se hereda del kit (resumen)

1. **Color**: nada quemado; todo es variación `oklch(from …)` / `color-mix()` de los tokens de la paleta.
2. **Texto**: sale de `bg2font` por superficie (`data-iswc-surface` / `@include papel`); nunca un color de letra fijo.
3. **Tema y Panda**: claro y oscuro igual de cuidados; Panda solo invierte el fondo de la página.
4. **Movimiento**: con `prefers-reduced-motion: reduce` nada decorativo anima y todo el contenido se ve.
5. **Imágenes**: `ratio` en `iswc-figure` / `iswc-theme-img`; nada salta al cargar.
6. **Reuso**: kit por CDN con SHA de 40; paletas propias como plugin; lo repetido sube al kit o a DER.
7. **Responsive y compartir**: desde 375 px sin scroll horizontal; OG y Twitter con imagen 1200×630.

## Lo propio de __TITULO__

- Tokens propios (`--__PREFIJO__-*`): solo derivan de la paleta. Lista: _(completar)_.
- Efectos decorativos propios y cómo se apagan con reducción de movimiento: _(completar)_.
- Imagen OG: _(ruta y qué datos lleva)_.

## Comprobar antes de entregar

- [ ] `deno run -A <kit>/agents/scripts/colores-derivados.mjs .` y `movimiento-reducido.mjs .` en verde.
- [ ] Oscuro, claro, oscuro + panda y claro + panda, con delfín y otra paleta.
- [ ] 375 px sin scroll horizontal.
