---
name: e2e-de-la-paleta-de-plugin
description: "Montar o reparar la prueba de navegador que comprueba que la paleta de un plugin sobrevive a la recarga y al registro tardío."
disparadores:
  - "e2e de paletas"
  - "paleta de plugin"
  - "registro tardío"
  - "W-CFG-07"
---

# Runbook: la prueba de navegador de la paleta de un plugin

Comprueba que la paleta elegida de un plugin sigue tras recargar, y que un plugin que registra tarde no la borra. Ya existe en el kit
(`agents/tests/navegador/paletas-plugin.test.ts`, `W-CFG-07` a `W-CFG-10`): sirve para repararla o llevarla a otro repo con el loader.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Pasos

1. Ejecuta: revisa el plugin de ejemplo, `agents/tests/navegador/fixtures/paletas-plugin/plugin-demo/`: `plugin.json` con su `prefijo` y `palettes.json`
   - Verifica: el `value` de cada paleta empieza por ese prefijo.
   - Si falla: cámbialo: el loader rechaza el archivo entero.
2. Ejecuta: revisa la página `agents/tests/navegador/fixtures/paletas-plugin/index.html`: carga el loader local y llama a `cargarPlugin` con `host`, `tags: []` y `paletas: ['*']`
   - Verifica: con `?tardio=1` el plugin registra 1,2 segundos después.
   - Si falla: `host` es la carpeta del plugin: con él, el loader no va al CDN.
3. Ejecuta: `deno task build`
   - Verifica: existe `dist/cdn/core/loader.min.mjs`.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md).
4. Ejecuta: `deno task test -- --solo=W-CFG-07,W-CFG-08,W-CFG-09,W-CFG-10`
   - Verifica: 4 verdes y ninguna saltada.
   - Si falla: mira «Trampas».
5. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.

## Trampas

- Tiempo agotado esperando `data-app-ready`: la página no encontró el loader. Está cinco niveles por debajo de la raíz; un `../` de más da un 404 sin aviso.
- «no publica la paleta X»: falta en `palettes.json` o no lleva el prefijo.
- Verde solo si antes corrió otra prueba: el almacén falso no se instaló. En Deno hay que usar `Object.defineProperty`, no una asignación.
- `cooldown` no es un rojo: esa prueba ya estaba verde hace poco.

## Informe

```
RUNBOOK: e2e-de-la-paleta-de-plugin
NODO: <PC|VPS>
PASOS: <n ok>/5
RESULTADO: <OK|FALLO>
DETALLE: <qué se reparó> · <pruebas>
```
