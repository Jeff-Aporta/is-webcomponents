---
name: preparar-nucleo-para-plugins
description: Preparar iswc-base para repartirse en plugins (protocolo 17): que el núcleo deje de importar los dominios que se van, que los pida por tag (static deps) y que el loader sepa de qué plugin sale cada tag (registro del kit).
disparadores:
  - separar componentes en un plugin
  - preparar el núcleo para plugins
  - mover dominios a un plugin
  - sección 2 del protocolo 17
  - el núcleo importa un dominio que se va
  - static deps de un plugin
  - registrar un plugin en el kit
  - plugins.json del kit
  - L.load de un tag de plugin
  - iswc-datos
  - iswc-medios
---

# Runbook: preparar el núcleo para un plugin

Que el núcleo no importe los dominios que se van a un plugin y que el loader sepa de qué plugin sale cada tag. Es la sección 2 del
protocolo de plugins (`agents/skills/iswc-foundation/references/17-protocolo-plugins.md`).

## Rutas

`<BAUL>` es la carpeta de trabajo del PC (la carpeta `VPS` del disco `D:`).

| PC | VPS |
| --- | --- |
| `<BAUL>/transversales/iswc-full/base/is-webcomponents` | `/root/work/transversales/iswc-full/base/is-webcomponents` |
| `<BAUL>/transversales/<repo del plugin>` | `/root/work/transversales/<repo del plugin>` |

Los pasos se corren en un worktree propio de la primera.

## Reglas

- El núcleo nunca importa un plugin: pide el tag con `static deps`, o con `pedirTag('<tag>')` si es perezoso.
- Los tags no cambian de nombre al mudarse.
- El SHA de un plugin vive en un solo sitio: `agents/scripts/plugins.json`.
- Un plugin importa el núcleo por su ruta publicada (`core/<x>.min.mjs`): la de fuente da 404 en el CDN.

## Pasos

1. Ejecuta: `node agents/runbooks/scripts/preparar-nucleo-para-plugins/cruces.mjs --base . --dominios <a,b>`
   - Verifica: `"cruces": []`. Las excepciones que lista son correctas.
   - Si falla: quita ese `import` y declara el tag en `static override deps`. Si hay que reescribir lógica, PARA.
2. Ejecuta: si sale un dominio nuevo, añádelo a `DOMINIOS_MOVIDOS` en la prueba `nucleo-fronteras` y corre `deno task test -- --solo=nucleo-fronteras`
   - Verifica: verde.
   - Si falla: lista el cruce que queda: vuelve al paso 1.
3. Ejecuta: comprueba que el plugin está publicado: `git ls-remote https://github.com/<dueño>/<repo> refs/heads/main`
   - Verifica: da el SHA de 40 caracteres que vas a fijar.
   - Si falla: PARA: con un SHA sin publicar, el CDN da 404. Crear el repo pide el visto bueno del autor.
4. Ejecuta: pon en `agents/scripts/plugins.json` su `sha` y sus `tags`, los mismos y en el mismo orden que `plugin.registra` de su `src/utils/build.ts`; corre `deno task build`
   - Verifica: `node agents/runbooks/scripts/preparar-nucleo-para-plugins/registro.mjs --base . --repo <repo>` da `"ok": true`.
   - Si falla: el campo `falta` dice qué tag no coincide.
5. Ejecuta: `deno task test -- --solo=loader-plugin-tags`
   - Verifica: verde.
   - Si falla: si nombra un tag que falta, el plugin no lo registra: se arregla en el plugin.
6. Ejecuta: `deno task build` y después `deno task test:all` (en el VPS, `turno-pesado deno task test:all`; en el PC, en el turno compartido)
   - Verifica: `typecheck`, `test` y `audit` en PASS, `rojos=0` y ninguna saltada.
   - Si falla: sigue [gate-verde-iswc-base](gate-verde-iswc-base.md). Las que salen como `cooldown` ya estaban verdes: no se fuerzan.
7. Ejecuta: confirma con `git add -- <rutas>` y publica: `git fetch origin`; si main avanzó, `git merge origin/main` y repite el paso anterior; después, `git push origin HEAD:main`
   - Verifica: `git rev-parse HEAD origin/main` da dos veces el mismo SHA.
   - Si falla: si GitHub no responde por el proxy, PARA: el dominio lo permite el autor. Nunca rebase ni push forzado. `dist/` no se confirma: lo regenera el sistema.

## Informe

```
RUNBOOK: preparar-nucleo-para-plugins
NODO: <PC|VPS>
PASOS: <n ok>/7
RESULTADO: <OK|FALLO>
DETALLE: <cruces quitados> · <plugin, SHA y tags> · <pruebas> · <SHA>
```
