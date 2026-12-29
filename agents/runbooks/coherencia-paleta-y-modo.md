---
name: coherencia-paleta-y-modo
description: Comprobar, en Edge headless, que una app ISWC mantiene la coherencia de paleta y modo (25 paletas × dark/light = 50 combinaciones): que ninguna superficie se queda con un color fijo ajeno al tema, que el texto llega a 4.5:1, que la marca sigue a la paleta y que la app acepta data-palette y data-theme.
disparadores:
  - coherencia de paleta
  - coherencia de modo
  - paleta y modo
  - color fijo en light
  - color fijo en dark
  - el tema no cambia
  - la marca no cambia de paleta
  - contraste de la app
  - revisar las 25 paletas
  - tool de paleta
---

# Runbook: comprobar la coherencia de paleta y modo de una app

Recorre las 25 paletas del kit en claro y en oscuro (50 combinaciones) con Edge sin ventana y falla si una superficie no acompaña al
tema. La herramienta es `agents/scripts/coherencia-paleta.mjs`; no gasta cuota.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |

Los pasos se corren en un worktree propio de la primera, nunca en el checkout compartido.

## Las cinco reglas

| Regla | Qué exige | Por qué |
|---|---|---|
| (a) coherencia de modo | una superficie NO mantiene el mismo fondo en dark y en light | un color fijo (fuera de los tokens) no acompaña al tema |
| (b) modo | ninguna superficie queda con fondo fijo oscuro (luminancia < 0.2) en light, ni con fondo fijo claro (> 0.85) en dark | un panel negro en modo claro (o blanco en oscuro) no se lee |
| (c) contraste | el texto de una superficie llega a 4.5:1 contra su fondo | WCAG AA para texto normal |
| (d) marca | `--iswc-color-brand` (reserva `--iswc-accent`) cambia al cambiar de paleta | si dos paletas dan la misma marca, la marca no sigue a la paleta |
| (e) aceptación | `<html>` conserva `data-palette` y `data-theme`, y el modo cambia de verdad el fondo | la app tiene que aceptar los atributos |

Excepción documentada: una superficie cuyo fondo es EXACTAMENTE el color de marca de la paleta activa (los botones
primarios) se salta (a) y (b): la marca sigue a la paleta, no al modo.

## Pasos

1. Ejecuta: `deno task dev` (o ten a mano la dirección de la app que vas a mirar)
   - Verifica: «ISWC en http://localhost:8391/».
   - Si falla: si el puerto está ocupado, `deno run -A --no-check agents/scripts/serve.mjs <otro>`.
2. Ejecuta: `deno task coherencia --url=<dirección> --paletas=delfin --modos=dark,light --salida=.tmp/coherencia-paleta`
   - Verifica: «combinaciones comprobadas: 2» y un `VEREDICTO`.
   - Si falla: el código 2 es un dato mal puesto o que no hay navegador: el mensaje dice cuál.
3. Ejecuta: `deno task coherencia --url=<dirección> --salida=.tmp/coherencia-paleta`
   - Verifica: «combinaciones comprobadas: 50» y veredicto verde.
   - Si falla: cada línea trae la regla, el selector y el color: arréglalo con «Qué cambiar» y repite. Hay una captura por fallo.
4. Ejecuta: si tocaste la herramienta, `deno task test -- --solo=coherencia-paleta`
   - Verifica: verde.
   - Si falla: corrige la herramienta, no la prueba.
5. Ejecuta: para el servidor que abriste y borra `.tmp/coherencia-paleta`
   - Verifica: la carpeta ya no está.
   - Si falla: borra solo lo que creó esta corrida.

## Qué cambiar en la app

| Regla | Arreglo |
| --- | --- |
| (a) y (b) | cambia el color fijo por el token de su superficie: `--iswc-bg`, `--iswc-bg-soft`, `--iswc-bg-elev`, `--iswc-control-bg`, `--iswc-border` |
| (c) | usa `--iswc-text`, `--iswc-text-soft` o `--iswc-text-dim` según el peso del texto |
| (d) | carga `palettes.min.css` y no definas `--iswc-color-brand` a mano |
| (e) | el arranque conserva `data-palette` y `data-theme` en `<html>` |

## Informe

```
RUNBOOK: coherencia-paleta-y-modo
NODO: <PC|VPS>
PASOS: <n ok>/5
RESULTADO: <OK|FALLO>
DETALLE: <dirección> · <combinaciones> · fallos a/b/c/d/e · <arreglos>
```
