---
title: Triaje de refactor — el paso 0 del agente que arregla tests rojos
tags: [iswc-base, skills]
aliases: [triaje-refactor]
---

<!-- @vendor 2026-12-02T22:55:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/TRIAJE-REFACTOR.md -->
# Triaje de refactor — el paso 0 (obligatorio)

> Para quién: el agente dsh al que `deno task test:all --trigger` lanza cuando el gate sale rojo.
> Este texto se **antepone** a su contexto: `dsh-trigger` lo antepone cuando el origen es `test-all`.
> El plan maestro que lo manda es «PLAN-TRIGGERS-AGENTES» §3.3 (punto 3).

## Dónde vive este texto (para que `dsh-trigger` lo encuentre)

| Dónde | Ruta |
| --- | --- |
| En el kit (`iswc-base`) | `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md` |
| En una app creada con `create-iswc-app` | `specs/TRIAJE-REFACTOR.md` (lo deja la propia app; es este mismo texto) |

`dsh-trigger` lo busca en este orden y antepone el primero que encuentre:

1. `<repo>/specs/TRIAJE-REFACTOR.md` (la app).
2. `<repo>/skills/iswc-foundation/TRIAJE-REFACTOR.md` (el kit).
3. El del kit en el pin del repo: `https://raw.githubusercontent.com/<repo>/<sha40>/skills/iswc-foundation/TRIAJE-REFACTOR.md`.

## Los 4 pasos

### 1. Medir desde el último verde

- **Archivos tocados** desde la marca del último verde (`.tmp/ultimo-verde.json`; si no hay marca, se decide con `git log`).
- **Renombres o movidos** de módulos públicos.
- **Proporción de tests rojos**: rojos ÷ total de la corrida.

### 2. Decidir si es un refactor masivo

Es **refactor masivo** si se cumple **las dos** cosas:

- los rojos son **más del 40 %** del total, **y**
- hay **renombres o movidos de módulos públicos** **o** más de **30** archivos de `src/` tocados.

Si **no** hay marca del último verde, decide con `git log` (los commits desde el último verde).

### 3. Si es refactor masivo: protocolo de borrado

1. **Mover** los tests no básicos a `.tmp/tests-retirados-<fecha>/` — **dentro del commit**: queda constancia de qué se retiró y por qué.
2. **Dejar solo los tests de humo**: typecheck, arranque, y una ruta o un componente por módulo.
3. **Dejar `test:all` en verde** y **commitear** (el commit va con los tests retirados dentro).
4. **Regenerar** los tests adaptados al refactor, **uno por módulo**, hasta volver a la cobertura previa.
5. **Contarlo todo en el informe**: qué se retiró, qué se volvió a escribir y qué cobertura falta (si queda alguna).

### 4. Si no es refactor masivo

Corregir **el código o el test**, según el caso, **sin bajar la cobertura**. Nada de salto, nada de cuarentena: si un test está roto porque el proyecto cambió a propósito, se borra y se vuelve a sembrar el mínimo que le corresponde (ver la regla del autor sobre pruebas en rojo).

## La misma regla, como código

Para que el agente y las pruebas decidan igual, el umbral vive en una función pura:

`agents/skills/iswc-foundation/templates/agents/scripts/gate/triaje-refactor.ts` (en la app: `scripts/gate/triaje-refactor.ts`)

```ts
export const UMBRAL_PROPORCION_ROJOS = 0.4;  // más del 40 %
export const UMBRAL_ARCHIVOS_SRC = 30;        // más de 30 archivos de src/
export function esRefactorMasivo(m: MedidaTriaje): boolean;
```

Un **fallo aislado no es refactor masivo**: no pasa el 40 % y no hay cambio estructural.
