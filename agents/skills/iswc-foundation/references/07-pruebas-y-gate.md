---
title: 07 — Pruebas y gate
tags: [iswc-base, skills]
aliases: [pruebas-y-gate]
---

<!-- @vendor 2026-10-14T01:16:34.698Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/07-pruebas-y-gate.md -->
# 07 — Pruebas y gate

Cómo se escriben specs y pruebas WHAT: [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/templates/specs/especificar-what|especificar-what.md]].

## Sistema común del kit (`shared/testing/pruebas.ts`)

Todo lo de esta referencia se vendoriza desde `dist/cdn/vendor-distributions/shared/testing/` (perfil `shared`: lo
baja un server o un client): `pruebas.ts` (incluye el modo hijo `--hijo <json>` que antes era `pruebas-hijo.ts`),
`test-cooldown.ts` (incluye la cola estándar `runQueue`/`testConcurrency` que antes era `test-queue.ts`), `deno-test.ts`,
y sus contratos en el `shared/schemas.ts` único (secciones `pruebas`, `test-cooldown`, `deno-test`; `vendor.ts` lo poda).
Sin IA de pago en las pruebas (ni Stagehand ni jueces LLM). El juez semántico local opcional: [[12-jueces|12-jueces.md]].

- Todas las pruebas en `agents/tests/<area>/*.test.ts`; cada archivo `export default definirPruebas([...], hooks?)`.
- Prueba: `{ nombre (id único, incluye su [W-*]), categoria: 'what'|'how', correr(ctx), timeoutMs?, nivel?: 'error'|'aviso', saltar? }`.
- `ctx`: `expect(etiqueta, ok, detalle?)`, `eq(etiqueta, actual, esperado)`, `aviso`, `diag`, `saltar(motivo)`, `signal`.
- Corren una por una; un id repetido aborta antes de correr; un archivo que no carga es rojo.
- **Cooldown x1440** (un día por minuto, 2026-10-12): verde de 1 min → 24 h sin repetirse, 30 s → 12 h; rojo corre siempre.
  **REGLA DURA, sin excepciones: el cooldown no se salta jamás** (ni una persona ni un agente). `TEST_COOLDOWN=0` y `--sin-cooldown` paran la corrida
  con un error, y no hay ninguna bandera ni variable que lo apague.
- **La memoria** (cooldown y tiempos) es el plugin `iswc-salud` del kit, guardado con DER: un SQLite por equipo y repo
  (`~/.cooldown/<repo>.sqlite`), común a todas las carpetas de trabajo y a todos los agentes. La app no lleva SQL ni copia
  del plugin: lo consume por CDN (bloque de instalación de más abajo). El JSON de antes solo se lee una vez al migrar y
  luego queda con su nombre de migrado (`.migrado`): no queda ningún JSON de cooldown vivo.
- **Lo que acabas de cambiar se suelta solo**: con cada verde se guarda la **huella** del archivo de la prueba; si el
  archivo cambia, su huella deja de valer y la prueba corre de nuevo. No hay que tocar la memoria ni pasar banderas.
- **La clave** lleva el subproyecto (`front-crm/...`, `api-crm/...`): dos subproyectos del mismo repo no se chocan.
- **`factorCooldown`** (opcional en la `Prueba`, default 1, número > 0): multiplica la ventana del verde de ESA prueba.
  Con 3, 1 min verde = 72 h en vez de 24 h. Uso estándar: las pruebas que
  gastan tokens de OpenAI (directo o a través del host) llevan `factorCooldown: FACTOR_OPENAI` (= 3, constante en
  `agents/tests/_shared/` de cada app); las que pueden apuntar a MiniMax (cliente OpenAI-compatible armado en el test) van
  x1. El override de proveedor vive solo en los tests, nunca en `src/`.
- **Aislar** (`aislar: { comando }`): cada archivo en su proceso; el hijo es el mismo `pruebas.ts` con `--hijo <json>`.
- **Reintento**: una prueba roja se re-corre una vez (`reintentos`, default 1; `TEST_REINTENTOS=0` lo apaga). Si pasa queda verde con el aviso `intermitente` en el reporte (red, LLM, streaming); un fallo real falla las dos veces y bloquea.
  `deno-test.ts` (`denoTest`, unidad = archivo) hace lo mismo: los archivos rojos a la primera se re-corren de a uno
  (`reintentos`/`TEST_REINTENTOS`); solo el verde final entra en cooldown.

## Instalar la memoria de pruebas (Deno)

La memoria la pone el plugin `iswc-salud` del kit (DER + SQLite), por CDN y con el SHA pineado. No hay SQL en la app,
ni copias en `vendor/`, ni banderas: el cooldown no se salta jamás.

Copia estas **8 líneas**: las seis primeras en el `deno.json` de la app (en `imports`; los `__SHA__` los pone la
herramienta al crear la app) y las dos últimas en `agents/scripts/memoria.ts`.

```json
"@iswc/salud/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@__SHA__/agents/plugins/iswc-salud/",
"@iswc/pruebas/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@__SHA__/dist/cdn/vendor-distributions/shared/testing/",
"@Jeff-Aporta/DER/": "https://cdn.jsdelivr.net/gh/Jeff-Aporta/DER@c0f12ed82e18fa1b2fcf37c4084bcd862ded6906/",
"@Jeff-Aporta/wc-base/": "https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/de72fa6916b42d91ee3e8bfecfbcbeb67c97114d/src/vendor-distributions/shared/",
"zod": "npm:zod@4.4.3",
"kysely": "npm:kysely@0.28.17"
```

```ts
import { usarMemoria } from "@iswc/salud/memoria.ts";
export const memoria = usarMemoria("mi-app");
```

Cada guion que lance pruebas importa ese `memoria.ts` (una vez): `pruebas.ts` y `deno-test.ts` toman la memoria solos.
Si nadie la puso, el corredor la abre con el nombre del repo: no hay camino sin memoria.

El DER, la llave de su módulo compartido y `zod`/`kysely` van pineados por SHA: son los que usa el plugin por
debajo (el `zod` del DER, no el de la app). Sin esas cuatro líneas, el plugin no carga: la memoria no es un extra,
es la base.

## Capas (caja negra)

| Qué | Cómo |
| --- | --- |
| Dominio puro (`utils/`, `core/`, `dominio/`) | importar el módulo **publicado** (`dist/cdn/…`) |
| API / datos sin UI | controladores de cliente de la app (fachada tipada), nunca `fetch` a mano |
| UI | Playwright determinista (Edge): `scripts/gate/e2e/harness.ts` |
| Estructura (anatomía, pines, tokens) | guardianes de fuente declarados como tales (`categoria: 'how'`) |
| Los cuatro archivos de cada componente | `tests/vistas/contrato-componentes.test.ts`, que nace con la app y lee `kit-tags.ts` |
| La demo de la app con el armazón del kit | `tests/vistas/demo-compartida.test.ts` (nace con la app): `W-DEMO-01..04`; también `deno task demo:verificar` |
| El front no vendoriza controllers de DER | `tests/gobernanza/vendor-controllers.test.ts` (nace con la app): el detector de vendor del kit, vendorizado |

## El front no vendoriza controllers de DER

El front de una app consume los módulos que sirve su API (`GET public-controllers`), así que su código
no puede traer los controllers de DER: ni una copia en `vendor/der/`, ni un cliente de DER
vendorizado, ni un import directo del paquete (o de su CDN), ni un `*.schemas.ts` que redeclare
entidades del contrato.

Eso lo vigila el **detector de vendor del kit**, que las apps vendorizan con el resto de herramientas
(`src/vendor/iswc-base/tools/detectar-vendor-controllers.ts`, con sus contratos en
`detectar-vendor-controllers.schemas.ts`; lo baja `deno task vendor:ISWC` al pin de la app):

```sh
deno run -A src/vendor/iswc-base/tools/detectar-vendor-controllers.ts --front . [--contrato <manifiesto|url>]
```

Imprime un hallazgo por línea (tipo TAB archivo TAB detalle) y un resumen; sale con código 1 si hay
hallazgos y 0 si el front está limpio. Los tipos de hallazgo son `vendor-der`, `vendor-cliente`,
`import-der` y `schemas-duplicados` (este último solo con `--contrato`, el manifiesto de
`public-controllers`).

En la app, el gate lo corre solo: `tests/gobernanza/vendor-controllers.test.ts` (nace con la app y lo
recoge `deno task test:health`, que recorre `agents/tests/`). Si el pin de la app es anterior a la
herramienta, la prueba se salta con su motivo.

## E2E con Playwright (`scripts/gate/e2e/`)

- `run.ts`: asegura servidor (`servidor-e2e.ts`, vendorizado del kit en `src/vendor/iswc-base/tools/`:
  `E2E_BASE_URL` externa, o puerto 8851+ — reusa solo el servidor de ESTE checkout, por su sello
  `/.e2e-raiz`; si lo levanta, lo apaga), fija `E2E_BASE_URL` y corre `agents/tests/e2e/*.test.ts`, cada
  archivo en su proceso. `E2E_FILES=a,b` filtra; `E2E_HEADLESS=false` muestra el navegador.
  El servidor de los e2e tiene UNA sola implementación, en el kit
  (`src/vendor-distributions/shared/tools/servidor-e2e.ts`, publicada en
  `dist/cdn/vendor-distributions/shared/tools/servidor-e2e.ts`): la app no lleva su copia, la vendoriza
  al SHA de su pin (`deno task vendor:ISWC`).
- `harness.ts`: `abrir(ruta)` (lanza Edge con Playwright, sin LLM, espera `data-app-ready`, recoge errores de consola), `enSombra(page, [selectores…], 'text'|'existe'|'click')`
  (atraviesa shadow roots), `esperar(page, cond)`.
- Clic en un `iswc-button`: sobre su `<button>` interno (`[…, 'iswc-button', 'button']`).
- `<iswc-preview-component>` pinta en light DOM (`#preview <tag>`), no en un shadow root.
- Nada de LLM de pago: ni `act()` ni `extract()`.

## Gate `deno task test:all` (`scripts/gate/run-test-all.mjs`)

`build` → `check` → `pin` → `test:health` → `test:e2e`. Corre todo y sale con el peor código (resumen
PASS/FAIL por paso); `test:all:halt` corta en el primer rojo. `gate-cooldown.mjs`: los pasos con
entradas (build, check, pin) se repiten si cambió la huella de sus archivos aunque estén en cooldown.

**REGLA DURA: el cooldown no se salta jamás.** No hay bandera, variable ni opción que lo apague: quien pase una bandera
vieja recibe un error que lo explica. Lo que cubre tu cambio se suelta solo: si el archivo de la prueba cambió, su huella
deja de valer y la prueba corre. La memoria (cooldown y tiempos) es una por equipo y app, común a todos los agentes: la
pone `agents/scripts/memoria.ts` con el plugin `iswc-salud`, por CDN y guardada con DER. La app no lleva SQL propio ni copia
el plugin (bloque de instalación más arriba).
Una app con backend añade su `preflight` (exit 2 = no se pudo probar) antes de la batería.

### `--trigger`: el gate sabe llamar al agente que lo arregla

`deno task test:all --trigger` (y `test:all:halt --trigger`): si el gate sale **rojo**, se escribe el
contexto del agente en `.tmp/trigger-tests.md` y se llama a
`dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`; si sale **verde**, se marca el
último verde en `.tmp/ultimo-verde.json`. Sin `--trigger` el gate no cambia en nada.

El contexto lo arma `plantillaTestsDsh(ctx)` (`scripts/gate/plantilla-tests-dsh.ts`, una función pura:
la app la personaliza) y el **paso 0 del agente** es el triaje de refactor
([[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/TRIAJE-REFACTOR|TRIAJE-REFACTOR.md]]).
Detalle: [[19-triggers-testall|19-triggers-testall.md]].
