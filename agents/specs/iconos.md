---
title: Spec — Iconos
tags: [iswc-base, specs]
aliases: [iconos]
---

# Spec — Iconos

Resolución de `<iswc-icon>`, íconos versionados del kit y catálogo Iconify.

Diario (errores, entorno): [[lessons|lessons.md]] §Iconos · [[constraints|constraints.md]] §CDN e iconos.

## Contexto

Los iconos usan ids Iconify (`set:nombre`). El kit sirve en local SOLO los que usa de verdad (latencia, sin 429 de la API, `currentColor`) y deja todo lo demás a la API de Iconify. Ninguna colección completa viaja en el repo (decisión del usuario, 4-nov-2026).

## S-I1 API pública

- `<iswc-icon icon="mdi:home">` o `icon="tabler:…"` (prefijo colección).
- `<iswc-icon src="…">` para SVG/imagen custom.
- **Prohibido** `<iconify-icon>` en light DOM del consumidor.

## S-I2 Cadena de resolución

Orden en `src/core/icon-loader.ts` (`resolveIconRaw`):

1. Memoria de la página y localStorage `iswc:icon:<set>:<nombre>` (TTL 15 días): sin fetch.
2. Carpeta publicada `<html data-icons>` + `<set>/<nombre>.svg` (en las páginas del propio kit, `<kit>/assets/iconify/`) y la de cada plugin que **declara** publicar iconos (`globalThis.iswcIconBases`; lo declara su manifiesto: `iconos: "src/assets/iconify/"`). Cada base publica su índice `<base>icons.json` (`["<set>:<nombre>", …]`, lo escribe `deno task icons`): el cargador pide el SVG **solo a la base que lo lista**. Una base **sin índice** no publica iconos: no se le pide nada (ni el índice ni un SVG): cero 404. Un plugin sin la declaración `iconos` tampoco recibe peticiones.
3. `https://api.iconify.design/<set>/<nombre>.svg`; si había base local, un aviso `[iswc-icon] falta en local: <set>:<nombre>`.

## S-I3 SVG inline y color

- `icon.ts` inyecta SVG **inline** (no `<img>`) para `currentColor`.
- `#normalizeInlineSvg()` fuerza `fill`/`stroke: currentColor` en hijos (salvo íconos multicolor).

## S-I4 Íconos versionados

- `assets/iconify/<set>/<nombre>.svg`: los que el kit y las apps usan. Los genera `deno task icons` (`assets/dl.js`): barre `src/components`, y `src/core`, suma `extra` (íconos de las apps del VPS y los que el kit arma en tiempo de ejecución, p. ej. `mdi:close`, `mdi:weather-sunny`) y poda lo que nadie usa.
- **No** se versionan colecciones completas: `dist/assets/icons/` se retiró el 4-nov-2026 (13 635 archivos, ~15 MB del tarball de jsDelivr). Guardián: `agents/tests/gobernanza/assets-copia-unica.test.ts` (falla si reaparece o si `assets/iconify` pasa de 2 000 archivos).
- Por proyecto: cada app tiene su `assets/dl.js` y corre la herramienta `download-iconify.ts` del kit.

## S-I5 Catálogo del explorador

El explorador de la galería (`src/components/media/utils/icon-explorer.preview.ts`) lee todo de la API vía `core/icon-loader`, cacheado en localStorage (`iswc:icon-catalogo:*`, mismo TTL):

| Dato | Endpoint | Función |
|---|---|---|
| Familias y metadatos (filtros) | `/collections` | `listIconFamilies()` |
| Nombres de una familia | `/collection?prefix=<set>` | `listIconNames(prefix)` |
| Búsqueda global | `/search?query=…&prefixes=…` | `searchIconNames(term, prefixes, n)` |
| SVG del grid, POR LOTES (un fetch por página de 240) | `/<set>.json?icons=a,b,c` | `prefetchIcons(prefix, names)` |

Sin API (sin red o caída), el explorador muestra un aviso (`AVISO_SIN_API`) en vez de romperse.

## S-I6 Trampas que ya mordieron

| Trampa | Mitigacion |
|---|---|
| Hardcodear paths absolutos (`/assets/iconify/mdi/home.svg`) | Solo funciona en produccion con `base href` correcto; en local usa `rootFromBaseURI()` o un `<base href>` |
| `cache: 'force-cache'` en el fetch del SVG | El `<img>` no respeta los headers de Cache-Control del fetch programatico: el loader pre-resuelve URLs, no el `<img>` |
| `<iconify-icon>` de Iconify como fallback | Carga ~50 KB de web component solo para ser fallback: primero el `<img>` local |
| Un fallo se recuerda por pagina | El loader cachea el `null` de un icono que no resolvio y no lo reintenta hasta recargar; el mapa de fetches en vuelo evita peticiones concurrentes |
| `<iswc-icon>` en light DOM del consumidor | Prohibido: el componente `<iswc-icon>` es la API; `<iconify-icon>` es interna |

## S-I7 Descarga de iconos

```bash
deno task icons
```

Barre `src/components` y `src/core`, suma `extra` de `assets/dl.js` (iconos de las
apps del VPS y los que el kit arma en tiempo de ejecucion), baja lo que falta a
`assets/iconify/` y poda lo que nadie usa. Es idempotente. **No** bajes colecciones
completas al repo: el guardian `assets-copia-unica` falla si `assets/iconify/` pasa
de 2 000 archivos o si reaparece `dist/assets/icons/`.

Detalle de la app (no del kit): `agents/skills/iswc-foundation/references/10-iconos.md`.
## S-I8 Bench de raices CDN (decision vigente)

Medido el 2026-10-09 con `agents/scripts/bench-iconos-cdn.ts` (kit @eab3227, set `mdi`, Deno 2.9, una
maquina y una red). Cuanto tarda en llegar un **lote** de SVG desde cada raiz candidata, con
varias peticiones en vuelo como haria una pagina: **fria** (URL con `?b=<nonce>`, el borde del CDN
va al origen: lo ve el primer visitante tras publicar) y **tibia** (la misma URL limpia, segunda
vez: el resto).

6 en vuelo, nombres nunca pedidos antes:

| Origen | 25 fria / tibia | 100 fria / tibia | 300 fria / tibia | Errores |
| --- | ---: | ---: | ---: | --- |
| GitHub Pages (web estatica) | 981 / 153 ms | 2.1 s / 682 ms | 6.3 s / 2.1 s | — |
| raw.githubusercontent @SHA | 1.1 s / 185 ms | 3.4 s / 687 ms | 8.9 s / 2.0 s | — |
| rawcdn.githack @SHA | 2.2 s / 467 ms | 8.0 s / 1.7 s | 27.3 s / 5.6 s | — |
| jsDelivr @SHA | 6.9 s / 548 ms | 16.6 s / 2.1 s | 66.1 s / 6.2 s | **403** intermitente (paquete > 50 MB) |
| API Iconify, SVG suelto | 1.1 s / 772 ms | — | — | **429** desde ~25 seguidos (bloqueo por IP) |
| API Iconify, JSON en lote (80/peticion) | 185 / 115 ms | 164 / 159 ms | 210 / 209 ms | — |
| **Pages, 1 JSON con todo** (proxy 135 KB) | 254 / 37 ms | 35 / 31 ms | 38 / 35 ms | — |

Con 24 en vuelo (borde caliente): Pages 71/185/433 ms (25/100/300); raw 69/177/437 ms;
githack 167/414/1153 ms; jsDelivr 193/500/1389 ms (+403).

**Conclusiones (siguen vigentes):**

1. **Flujo de `<iswc-icon>`: local o API, nada mas.** Cada app sirve en local (su propio sitio) los
   iconos que usa y los de todo lo que consume (se bajan al construir); lo demas va a la API. Pages
   fue el origen mas rapido por archivo, sin el limite de 50 MB de jsDelivr ni bloqueos por IP.
2. **No enlazar rutas de otras apps ni del kit por CDN en ejecucion**: jsDelivr es lento en frio y
   da 403 mientras el repo supere 50 MB; githack es lento en frio. Lo de otras apps se resuelve al
   construir (registro de consumos en `dl`).
3. **La API de Iconify, como ultimo recurso en ejecucion y en lote en la descarga**
   (`<set>.json?icons=`): SVG por SVG bloquea por IP (429/1015) en cuanto se piden unas decenas
   seguidas.
4. Un unico JSON con todos los SVG llega en 35–250 ms para cualquier lote. No se incrusta el SVG en
   el mapa por simplicidad (decision 2026-10-09): el mapa solo dice que hay en local.

Como repetir la medicion: `deno run -A agents/scripts/bench-iconos-cdn.ts --semilla=7
--concurrencia=24 --solo=pages,githack,raw`. Los resultados van a `.tmp/bench-iconos-cdn/` (no se
versionan).

## Contratos

| Pieza | Contrato |
|---|---|
| Componente | `src/components/media/icon.ts` |
| Loader | `src/core/icon-loader.ts` |
| Assets | `assets/iconify/` (solo los usados; `deno task icons`) |

## Aceptación

| Caso | Resultado | Verificación |
|---|---|---|
| Referencias icon= en los demos | todas en `assets/iconify` | `agents/tests/componentes/icon-references.test.ts` |
| viewBox de los SVG versionados | presente y válido; grid 24 en mdi/tabler/simple-icons | `agents/tests/componentes/icon-viewbox.test.ts` |
| currentColor en SVG | sin `<img>` para iconify | `agents/tests/componentes/icon-currentcolor.test.ts` |
| Carpeta publicada | los íconos de un demo resuelven por `<html data-icons>` sin API | `agents/tests/gobernanza/cdn-icons.test.ts` (fetch simulado) |
| Explorador | un lote por página, sin fetch tras el lote, API caída sin romper | `agents/tests/componentes/icon-explorer.test.ts` (fetch simulado) |
| Sin colecciones completas | `dist/assets/icons` ausente, `assets/iconify` ≤ 2 000 | `agents/tests/gobernanza/assets-copia-unica.test.ts` |
