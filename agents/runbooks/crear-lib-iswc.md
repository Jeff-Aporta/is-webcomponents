---
name: crear-lib-iswc
description: "Crear una LIB (plugin) ISWC con create-iswc-lib, moverle dominios del núcleo con migrar-a-plugin y comparar su estructura."
disparadores:
  - "crear una lib ISWC"
  - "nueva libreria ISWC"
  - "crear un plugin ISWC"
  - "sacar componentes de iswc-base"
  - "migrar un dominio a un plugin"
  - "migrar-a-plugin"
  - "create-iswc-lib"
  - "comparar-estructura"
---

# Runbook: crear una LIB (plugin) ISWC

Para sacar componentes a su propio repo. Para una app con vistas se usa `create-iswc-app`, de la skill `iswc-foundation`.

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `<BAUL>/transversales/<repo de la LIB>` | `/root/work/transversales/<repo de la LIB>` |

La LIB es una carpeta hermana del núcleo, nunca dentro. `<sha40>` es un commit publicado del núcleo, nunca `main`.

## Pasos

1. Ejecuta: `deno run -A https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/skills/iswc-foundation/tools/create-iswc-lib.mjs <carpeta-lib> --prefijo=<prefijo> --titulo="<título>" --repo-lib=<dueño/repo>`
   - Verifica: existen `deno.json`, `src/js/kit-tags.ts`, `view/demo/manifest.json` y `agents/`.
   - Si falla: PARA con la salida: no armes el esqueleto a mano. `--repo` es otra cosa (el repo del núcleo).
2. Ejecuta: en la LIB, `deno install`, `deno task build` y `deno task test:all`
   - Verifica: `peor exit = 0` y ninguna saltada.
   - Si falla: si faltan íconos, `deno task icons`; si no, arregla el primer error.
3. Ejecuta: solo si hay que mover componentes: `deno run -A https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/skills/iswc-foundation/tools/migrar-a-plugin.mjs --base <núcleo> --plugin <carpeta-lib> --dominios <a,b> --simular`
   - Verifica: el JSON dice `ok: true` y `errores: []`.
   - Si falla: revisa a mano `subcomponentes` y `avisos`: el núcleo no puede importar un plugin.
4. Ejecuta: repite el paso 3 sin `--simular`, en un worktree propio del núcleo
   - Verifica: `deno task typecheck` del núcleo sale en PASS.
   - Si falla: sigue [preparar-nucleo-para-plugins](preparar-nucleo-para-plugins.md) para los cruces que queden.
5. Ejecuta: `deno run -A https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<sha40>/dist/cdn/skills/iswc-foundation/tools/comparar-estructura.mjs --referencia <LIB de referencia> --candidato <carpeta-lib>`
   - Verifica: «VERDE: la arquitectura coincide».
   - Si falla: crea o quita lo que diga la lista.
6. Ejecuta: `deno task test:all` en la LIB y, si moviste algo, también en el núcleo
   - Verifica: los dos en verde y sin saltadas.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md).
7. Ejecuta: pide al autor el visto bueno para crear el repo público y publicarlo
   - Verifica: hay un sí para ese repo.
   - Si falla: sin él, deja la LIB confirmada en local e infórmalo.

## Informe

```
RUNBOOK: crear-lib-iswc
NODO: <PC|VPS>
PASOS: <n ok>/7
RESULTADO: <OK|FALLO>
DETALLE: <LIB y prefijo> · <componentes movidos> · <pruebas> · <publicada|pendiente del visto bueno>
```
