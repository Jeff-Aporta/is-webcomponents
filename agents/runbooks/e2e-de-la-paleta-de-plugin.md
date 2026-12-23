---
title: Runbook — e2e de la paleta de plugin (configuración única de paletas)
tags: [iswc-base, runbook, paletas, e2e]
aliases: [e2e-paleta-plugin, paleta-plugin-e2e]
---

# Runbook: e2e de la paleta de plugin (elegida, recargada y con registro tardío)

> Encargo repetible: comprobar en el navegador que la configuración ÚNICA de paletas
> (`src/styles/palette-registry.ts` + sus tres piezas) mantiene la elección de una paleta de
> PLUGIN entre recargas, y que un plugin que registra tarde no borra esa elección.
> Sirve para el kit (`is-webcomponents`) y para cualquier repo ISWC que tenga el loader.

## Rutas

| Qué | PC | VPS |
| --- | --- | --- |
| Kit (núcleo + loader) | `D:/VPS/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| Módulo único de paletas | `<kit>/src/styles/palette-registry.ts` (+ `paletas-catalogo.ts`, `paletas-eleccion.ts`, `paletas-aplicar.ts`) | el mismo |
| Ficha del módulo | `<kit>/src/styles/paletas-cfg.md` | el mismo |
| Pruebas del QUÉ | `<kit>/agents/tests/gobernanza/paletas-cfg.test.ts` (`W-CFG-01..06`) y `<kit>/agents/tests/navegador/paletas-plugin.test.ts` (`W-CFG-07..10`) | el mismo |

## Lo que ya está hecho (NO rehacerlo)

1. El módulo único ya existe y el loader, `core/app-init` y el selector lo consumen: no hay
   listas fijas de paletas.
2. Las pruebas del QUÉ (`W-CFG-01..06`) viven en `agents/tests/gobernanza/paletas-cfg.test.ts`.
3. El e2e del navegador (`W-CFG-07..10`) y su página de prueba viven en
   `agents/tests/navegador/paletas-plugin.test.ts` y `agents/tests/navegador/fixtures/paletas-plugin/`.

Este runbook explica CÓMO se monta el e2e (para rearmarlo en otro repo) y QUÉ trampas tiene.

## Pasos (uno por acción, con su verificación)

1. **Plugin de ejemplo** (el que publica las paletas de prueba):
   `agents/tests/navegador/fixtures/paletas-plugin/plugin-demo/plugin.json` (manifiesto
   `iswc-plugin/v1`, `prefijo: "demo-"`, sin `loader` ni `tags`) y su `palettes.json` (array con
   `value` `demo-peligro`, `demo-brisa`).
   Verificación: el `value` de toda paleta de plugin empieza por el prefijo del manifiesto
   (lo exige `loader-plugin-externo.ts`); las del kit son la excepción.

2. **Página de prueba**: `.../fixtures/paletas-plugin/index.html` carga el loader LOCAL del kit
   (`../../../../../dist/cdn/core/loader.min.mjs`, cinco niveles arriba) y llama a
   `iswcLoader.cargarPlugin({ usuario, repo, sha, host: <URL de la carpeta del plugin>, tags: [], paletas: ['*'] })`.
   Verificación: con `?tardio=1` el plugin registra 1,2 s después (registro tardío).

3. **`host` = raíz alterna**: el loader acepta `host` (http/https) y entonces pide
   `<host>plugin.json` y `<host>palettes.json` en vez de jsDelivr. Es lo que permite probar el
   plugin en LOCAL. `tags: []` = entrada de solo paletas (no intenta importar el loader del plugin).

4. **Servidor**: `deno run -A --no-check agents/scripts/serve.mjs <puerto>` con
   `SERVE_ROOT` = la carpeta PADRE del repo (la app vive en `/<carpeta-del-repo>/`).
   Verificación: el log dice `ISWC en http://127.0.0.1:<puerto>/`.

5. **Prueba**: `agents/tests/navegador/paletas-plugin.test.ts` (Edge del sistema, `channel: 'msedge'`).
   Corre con `deno task test` (el runner la recoge; se filtra por nombre:
   `deno task test -- --solo=W-CFG-07,W-CFG-08,W-CFG-09,W-CFG-10`).
   Verificación: 4/4 en verde y 0 saltadas.

6. **Gate**: `deno task test:all` (typecheck + test + audit + demos-visual).
   Verificación: los cuatro pasos en `PASS`.

## Trampas (las que mas cuestan)

1. **El `localStorage` de Deno IGNORA la asignación**: `globalThis.localStorage = {...}` no instala
   nada (es un accessor con setter que descarta el valor). Para un almacén en memoria hay que
   **redefinir la propiedad**: `Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: almacen })`
   (como en `agents/tests/gobernanza/app-init.test.ts` e `icon-localstorage.test.ts`).
   Sin esto, una prueba que "guarda y vuelve a leer" lee el almacén real de Deno (SQLite en el
   `DENO_DIR`, compartido entre procesos) y pasa o falla según el orden de ejecución: el síntoma
   típico es «verde solo si el caso anterior corrió antes».

2. **El gate pide artefactos que no están en el repo**: sin `deno task build` (falta
   `.tmp/metafile-kit.json` → rojo en `zod-compartido`) y sin `deno task indice` (falta `INDICE.md`
   → rojo en `indice-md` y en `hermeticidad`). Los dos son artefactos locales, no se versionan.

3. **El `dist/` NO se commitea en este encargo**: lo regenera el sistema al publicar. Si el build
   ensucia `dist/`, `demos/` o `package.json`, se revierte (`git checkout --`) antes de commitear.

4. **Rutas de la página**: la página de prueba está a cinco niveles del repo; un `../` de más
  apunta a `/…/agents/dist/...` y sale un 404 silencioso (el `data-app-ready` nunca se pone).

5. **El cooldown manda**: `deno task test` salta lo verde hace < 24 h. Un caso que solo se ha
   probado en la tanda completa puede salir «cooldown» y dar la falsa impresión de que no corrió.

## Qué hacer si falla

- **Timeout esperando `data-app-ready`**: la página no cargó el loader o el plugin falló. Mirar la
  consola del navegador: `404` en `dist/cdn/core/loader.min.mjs` (ruta relativa mal) o `PAGEERROR`
  en `cargarPlugin` (el manifiesto del plugin no cumple `iswc-plugin/v1`).
- **`no publica la paleta X`**: el `paletas.json` del fixture no la trae o el `value` no empieza por
  el prefijo del manifiesto.
- **Rojo en `W-CFG-02` (u otro que guarde y relea)**: el almacén en memoria no está instalado
  (trampa 1).
- **Rojo por red** (jsDelivr, iconos): es el entorno, no el cambio; se anota y se sigue.

## Informe (formato fijo)

- RESULTADO: `verde` | `rojo` | `parcial` — y por qué, en una línea.
- Ficheros tocados (página de prueba, plugin de ejemplo, prueba, ficha, plan).
- Qué prueba se añadió y qué prueba se corrigió (y por qué NO es una aserción floja).
- Push: rama `dsh/<encargo>` y su SHA.
