---
title: Checkpoint — tipado-iswc-kit fase 1 (pausa del autor 9-dic-2026)
tags: [iswc-base, specs]
aliases: [tipado-iswc-kit-fase1]
---

# Checkpoint — tipado-iswc-kit, fase 1 (pausa global del autor, 9-dic-2026)

> El autor suspendió el trabajo globalmente el 9-dic-2026. Este documento deja el
> estado exacto para retomar sin perder nada. Rama: `wt-tipado` (worktree
> `/root/work/_wt-tipado`), base `origin/main` = `4567b90c9a`.

## Qué quedó verde en esta fase (medido, no estimado)

| Medida | Antes | Después | Cómo |
|---|---|---|---|
| `deno task typecheck` (tsc `--strict`) | 67 errores | **0** | `deno task typecheck` |
| `deno check` de `src/` | 20 errores en 6 ficheros | **0** | `deno check -q $(git ls-files 'src/**/*.ts')` |
| `deno check` de TODO el repo | 639 errores TS | pendiente del último job | `deno check -q` sobre los `.ts` versionados |
| `any` (implícito o explícito) | 58 | **0** | `deno task tipado` |
| `@ts-ignore` / `@ts-nocheck` | 1 | **0** | `deno task tipado` |
| `return await` | 20 | **0** | `deno task tipado` |
| varias sentencias en una línea | 231 | **0** | `deno task tipado` |
| `as unknown` | 138 | 103 | `deno task tipado` |
| declaraciones de tipo fuera de `*.schemas.ts` | 104 | 83 | `deno task tipado` |

## Cambios de configuración

- `tsconfig.json`: `module: esnext` (habilita los atributos de import: `with { type: 'json' }`),
  `noImplicitReturns: true`, `resolveJsonModule: true`, y `paths` para los 14 subpaths de
  `runonweb` (el paquete publica TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`,
  que no están en la `lib` del navegador: tsc no lo podía comprobar).
- `deno.json`: `typecheckBaseline: 67 → 0`; tareas nuevas `lint` (solo `no-explicit-any` y
  `ban-ts-comment`) y `tipado` (el guardián propio, ver abajo); `check` = typecheck + lint + tipado.
- `scripts/tipado.mjs` (NUEVO): el guardián del estándar, propio del repo. Comprueba `any`,
  `@ts-ignore`/`@ts-nocheck`, `as unknown`, `return await`, las varias sentencias por línea y
  las declaraciones de tipo fuera de `*.schemas.ts`. Es la versión local del
  `herramientas/check-tipado.mjs` del repo dsh-agentes, pero con el alcance del kit y
  con `*.schemas.ts` como nombre válido de fichero de schemas.

## Ficheros nuevos

- `src/ai/runonweb/*.d.ts` (14): los tipos de la frontera con `runonweb@0.1.0`.
- `src/types/deno.d.ts`: `import.meta.main` (Deno) para el typecheck del navegador.
- `src/vendor-distributions/shared/tools/pin-update.d.mts`: tipos del CLI de pines (`.mjs`).
- `tests/exhaustivo/schemas/template.schemas.ts`, `tests/e2e/schemas/*.ts`,
  `tests/_shared/schemas/*.ts`, `scripts/*.schemas.ts`: contratos de las pruebas y scripts.
- `scripts/tipado.mjs`: el guardián.

## Lo que FALTA (fase 2), por fichero

### `as unknown` (103) — los 12 ficheros con más

| Fichero | Nº | Qué hacer |
|---|---|---|
| `tests/e2e/06-modales.test.ts` | 10 | `page.evaluate` devuelve `unknown`: Narrowing con `instanceof` o esquema Zod del resultado. |
| `src/core/iswc-reactive.ts` | 6 | `Symbol.metadata`, `JSON.parse` y `this`indexado: guardas de tipo (`v is Record<string, unknown>`) en vez del cast doble. |
| `src/core/iswc-element.ts` | 6 | `this.constructor` (estáticas) y `window[name]`: un `interface` propio en `src/core/schemas/iswc-element.schemas.ts` + narrowing. |
| `tests/core/url-corta.test.ts` | 6 | JSON de la respuesta: esquema Zod. |
| `tests/core/f8b.test.ts` | 5 | idem. |
| `tests/.audit/e2e/harness.ts` | 5 | idem. |
| `src/utils/system/controles.ts` | 5 | `el as unknown as Record<string, unknown>`: guardar `esRegistro(el)`. |
| `src/components/preview/playground.ts` | 4 | `.spec` del host: interfaz en `src/components/preview/schemas/playground.schemas.ts`. |
| `src/components/helpers/floating.ts` | 4 | `el.shadowRoot`: `el instanceof Element ? el.shadowRoot : null`. |
| `agents/skills/iswc-foundation/tools/migrar-a-plugin.ts` | 4 | idem. |
| `tests/e2e/04-controles.test.ts` | 3 | idem. |
| `tests/gobernanza/pruebas.test.ts` | 3 | idem. |
| `src/components/preview/examples-carousel.ts` | 3 | idem. |
| `src/components/helpers/utils/response-cache.ts` | 3 | idem. |
| resto | ≤2 cada uno | los 25 ficheros restantes, 1-2 casts cada uno. |

### Declaraciones de tipo fuera de `*.schemas.ts` (83) — los 8 ficheros con más

| Fichero | Nº | Qué hacer |
|---|---|---|
| `src/components/media/utils/icon-explorer.preview.ts` | 19 | mover a `src/components/media/utils/schemas/icon-explorer.preview.schemas.ts`. |
| `tests/e2e/04-controles.test.ts` | 4 | mover a `tests/e2e/schemas/`. |
| `agents/skills/iswc-foundation/templates/scripts/gate/plantilla-tests-dsh.ts` | 4 | mover a `.../gate/schemas/`. |
| `tests/core/url-corta.test.ts` | 3 | mover a `tests/core/schemas/`. |
| `tests/gobernanza/registro-consumidores.test.ts` | 3 | mover a `tests/gobernanza/schemas/`. |
| `src/components/helpers/relative-time.ts` | 2 | mover a `src/components/helpers/schemas/`. |
| `src/components/preview/playground.ts` | 2 | mover a `src/components/preview/schemas/`. |
| `src/vendor-distributions/shared/tools/pin-update.d.mts` | 2 | es un `.d.mts` (tipos de un `.mjs`): NO es lógica; el medidor lo cuenta porque el nombre acaba en `.mts` y no en `schemas.mts`. Excepción a documentar en el medidor. |
| resto | 1 cada uno | 38 ficheros con 1 declaración cada uno. |

### Otras fases

- `noUncheckedIndexedAccess`: 93 errores → fase 3 (por `src/cdn/build/{graph,hash,stamp-hashes}.ts`,
  `src/app/app.ts` y los `Record` de `src/`).
- `exactOptionalPropertyTypes`: 33 errores → fase 3 (mayoría en `src/cdn/loader.ts` y
  `src/components/helpers/observer.ts`).
- `src/styles/palette-build.ts` (TS2823) y `src/styles/palette-registry.ts`: resueltos con
  `module: esnext` + `resolveJsonModule` (ya NO hace falta `@ts-ignore`).

## Cómo retomar

1. `git -C /root/work/_wt-tipado log --oneline -n 3` → el último commit de la fase 1.
2. `cd /root/work/_wt-tipado && deno task check` → typecheck + lint + tipado del repo.
3. `deno check -q $(git ls-files '*.ts' | grep -v ...)` → el `deno check` global.
4. Fase 2: `as unknown` y declaraciones fuera de schemas (la tabla de arriba).
5. Fase 3: `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`.
6. Al final: `deno task test:all` (gate completo) y merge a `main` SOLO en verde.

## Pruebas

Línea base (antes de tocar nada): `deno task test` → `rc=1` con 31 ROJO (falta `INDICE.md` en el
worktree, `dist/` sin construir, rutas locales en md versionado: son fallos de ENTORNO del worktree,
no del código). Con red y `dist/` construido, el gate es el que manda.
