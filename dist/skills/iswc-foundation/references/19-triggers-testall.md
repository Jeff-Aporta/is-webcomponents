---
title: 19 — Triggers del gate: `test:all --trigger` y el triaje de refactor
tags: [iswc-base, skills]
aliases: [triggers-testall]
---

<!-- @vendor 2026-12-02T22:55:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/references/19-triggers-testall.md -->
# 19 — Triggers del gate: `test:all --trigger` y el triaje de refactor

> Plan maestro: «PLAN-TRIGGERS-AGENTES» §3.3. Los contratos de esa sección son fijos.
> El texto del triaje (el paso 0 del agente) vive en [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/TRIAJE-REFACTOR|TRIAJE-REFACTOR.md]].

## Qué hace

`deno task test:all` (y sus variantes) acepta `--trigger`:

```bash
deno task test:all              # el gate de siempre: typecheck + test + audit
deno task test:all --trigger    # igual, y si sale rojo…
deno task test:all:e2e --trigger   # …las variantes también lo aceptan
```

- **Verde**: se actualiza la marca del último verde (`.tmp/ultimo-verde.json`: SHA, rama y fecha).
- **Rojo**: se escribe el contexto del agente en `.tmp/trigger-tests.md` y se llama a
  `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>` con ese contexto por stdin.

Sin `--trigger` el gate se comporta **exactamente igual que antes**: no escribe nada ni lanza nada.

En el kit, `test:all` es `deno task gate:run` (el runner `agents/scripts/triggers/test-all.mjs`), que corre
los mismos pasos que la antigua cadena `deno task typecheck && deno task test && deno task audit`, con
el mismo atajo (corta en el primer rojo) y el mismo código de salida. Las variantes son
`--variante=e2e|demos|full`.

## El contexto (`.tmp/trigger-tests.md`)

Lo arma la plantilla `plantillaTestsDsh(ctx)`: app, repo, rama y SHA; los tests rojos **con su
salida**; los archivos de spec y de test; los últimos commits; y el diff resumido desde el último
verde (con la marca `.tmp/ultimo-verde.json` como referencia).

En el kit la plantilla vive en
`agents/skills/iswc-foundation/templates/agents/scripts/gate/plantilla-tests-dsh.ts`; en la app, en
`scripts/gate/plantilla-tests-dsh.ts` (la copia que deja `create-iswc-app`).

### Personalizarlo (la app manda)

Es una **función pura**: recibe el contexto y devuelve el markdown. La app lo amplía con lo que el
kit no sabe (su API, sus endpoints, cómo se despliega):

```js
// scripts/gate/run-test-all.mjs (en la app)
import { plantillaTestsDsh } from './plantilla-tests-dsh.ts';
const md = plantillaTestsDsh({ ...ctx, extra: 'API: https://mi-app.deno.dev · DB: Postgres' });
```

## El triaje de refactor (el paso 0)

El agente que recibe el contexto **no arregla nada sin antes triar**. El protocolo (los 4 pasos y los
umbrales) está en [[transversales/iswc-full/base/is-webcomponents/agents/skills/iswc-foundation/TRIAJE-REFACTOR|TRIAJE-REFACTOR.md]]:

- Es **refactor masivo** si los rojos son **más del 40 %** del total **y** hay renombres o movidos de
  módulos públicos **o** más de **30** archivos de `src/` tocados.
- Si es refactor: **protocolo de borrado** (tests no básicos a `.tmp/tests-retirados-<fecha>/`,
  solo los de humo, gate en verde, commit, y luego los tests adaptados, uno por módulo).
- Si no es refactor: corregir el código o el test, sin bajar la cobertura.

La misma regla, como código, está en `scripts/gate/triaje-refactor.ts` (`esRefactorMasivo`), para que
el agente y las pruebas decidan igual.

**Dónde lo encuentra `dsh-trigger`** (lo antepone al contexto cuando el origen es `test-all`):

1. `<repo>/specs/TRIAJE-REFACTOR.md` — la app (lo deja `create-iswc-app`).
2. `<repo>/skills/iswc-foundation/TRIAJE-REFACTOR.md` — el kit.
3. El del kit en el pin del repo: `https://raw.githubusercontent.com/<repo>/<sha40>/skills/iswc-foundation/TRIAJE-REFACTOR.md`.

## `dsh-trigger` todavía no está instalado

Mientras el lanzador no exista (lo instala el encargo `tr-01` del plan maestro), la llamada falla, pero
**el contexto queda escrito** en `.tmp/trigger-tests.md` y el gate **no** se pone rojo por eso.

Para probar el circuito sin el lanzador real, `DSH_TRIGGER_BIN` apunta a otro binario (un stub):

```bash
DSH_TRIGGER_BIN="deno run -A /ruta/stub.ts" deno task test:all --trigger
```

El binario recibe `<repo> --origen test-all --huella tests-<app>-<sha8>` y el contexto por stdin.
