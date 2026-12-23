---
title: Plan — los 16 `<is-X-editor>` del dominio de diagramas
description: "El plan ya cerrado de los 16 editores de diagramas (las 13 decisiones tomadas, el contrato canonico, los gates por nivel y el reparto de ficheros por worktree): sigue pendiente de la luz verde del autor y ahora vive en la LIB de datos."
tags: [iswc-base, specs]
aliases: [plan-editors, editors, editors-spec, iswc-editors]
---

# Plan — los 16 `<is-X-editor>` del dominio de diagramas

**Estado**: plan consolidado, **pendiente solo de la luz verde del autor**.
**Origen**: el handoff de la campaña `types-strong-2026` (cerrada), donde este plan vivía como
checkpoint. Se rescató aquí para que las decisiones ya tomadas no se vuelvan a discutir.

> **Dónde se implementa**: el dominio de diagramas ya no vive en este repo (protocolo 17): la LIB de
> datos (`iswc-data-kit`) es la que publica los 16 tipos de diagrama. Los `<is-X-editor>` se
> construyen **allí**, y este plan se trasplanta a la LIB que corresponda cuando arranque el trabajo.
> Las rutas `src/components/diagrams/...` que se citan abajo son las del kit antes del reparto.

## §0 — 13 decisiones bloqueadas (cerradas con el autor, no se reabren)

| ID | Decisión |
|---|---|
| `architecture` | 16 wrappers `<is-X-editor>` (uno por diagrama) |
| `persistence` | Solo el evento `iswc-state-change` (sin auto-storage) |
| `gantt-deps` | `dependsOn: string[]` en la spec de Gantt |
| `org-photo` | `photo` acepta URL o data URL (base64) |
| `self-loop` | Configurable por diagrama; por defecto `reject`; se permite con `allow-self-loop="true"` |
| `cycles` | Permitidos en UML (class, state); rechazados en mindmap |
| `ui-actions` | Toolbar (canvas) + panel lateral |
| `demos` | 16 demos, una por editor (`demos/diagramas/<kind>/<kind>-editor.html`) |
| `nesting-scope` | 12 de 16 admiten nesting; los 4 posicionales no |
| `nesting-trigger` | Doble click + botón de lupa en la toolbar |
| `nesting-anim` | CSS de `viewBox` animado + crossfade, respetando `prefers-reduced-motion` |
| `nesting-editor` | Modal overlay recursivo |
| `nesting-depth` | 5 niveles como máximo |

## §3 — Árbol de worktrees (binario, profundidad ≤ 4)

```
iswc-wc-wt-root-editors-2026 (root)
├── WT-0001 (master orchestrator)
│   ├── WT-0011 (infra: shell de edición de diagramas + contrato)
│   │   ├── WT-00111 (panel lateral)
│   │   └── WT-00112 (toolbar unificada)
│   └── WT-0012 (campaña de 12 editores con nesting)
│       ├── WT-00121 (er, class y state: UML)
│       └── WT-00122 (mindmap, org-chart y journey: jerárquicos)
├── WT-0002 (campaña de 4 posicionales: flowchart, sequence, gantt y swimlane)
│   ├── WT-0021 (flowchart + sequence)
│   └── WT-0022 (gantt + swimlane)
```

9 worktrees, profundidad 4 (raíz → nivel 1 → nivel 2 → nivel 3).

## §5 — Contrato canónico del editor

- `<is-X-editor>` extiende `<is-X-diagram>` (modo lite) y le añade:
  - Toolbar (canvas): botones add/delete/connect/undo/redo/zoom-in-out/fit.
  - Panel lateral: lista de nodos + props del nodo seleccionado.
  - Evento `iswc-state-change` con la carga `{ spec: Spec }`.
  - Atributo `mode="view" | "edit"` (por defecto `edit`).
  - Slot oculto `<slot>` para el JSON inicial (igual que el lite).
- Doble click en un nodo → drill-down (si admite nesting).
- `prefers-reduced-motion` desactiva las animaciones de drill-down.
- Round-trip del JSON determinista (byte a byte idéntico).

## §6 — Diagramas anidados (12 de 16 admiten nesting)

| Admiten nesting | No admiten |
|---|---|
| er, class, state, mindmap, org-chart, journey, sankey, venn, gantt, quadrant, use-case, component | flowchart, sequence, swimlane, timeline |

El modelo de datos: cada nodo puede tener `children?: Node[]` (tipo recursivo). El visor solo
renderiza; el editor permite drill-down en modal recursivo (máximo 5 niveles).

## §7 — F0 deep-test proposals por hoja

Cada hoja corre F0 (DISCOVER → GROUP → PROPOSE → GATE → IMPLEMENT → ITERATE) antes del merge.
La salida va a `.audit/proposals/g<N>.md`.

## §9 — Tandas (ciclo 1 → N → 1, orden por invasividad)

| Tanda | Invasividad | Worktree |
|---|---|---|
| T0 | preflight | — |
| T1 | #2 (rename) | WT-0001 |
| T2 | #3 (consolidación) | WT-0011, WT-0012 |
| T3 | #4-5 (carpetas + features) | WT-0021, WT-0022 |

## §10 — Gates por nivel

| Gate | Cuándo |
|---|---|
| Pre-worktree | `deno task typecheck`, `deno task test:demos`, auditoría estricta ≤ baseline |
| Pre-merge | F0 cerrado en la hoja, tests ≥ baseline, round-trip preservado |
| Pre-merge a main | un único gate humano |

## §14 — Criterios de éxito

- 16 web components `<is-X-editor>` implementados.
- 16 demos HTML funcionales en `demos/diagramas/<kind>/<kind>-editor.html`.
- ≥ 290 tests (42 de base + 250 nuevos).
- Round-trip del JSON determinista preservado.
- 0 saltadas (regla dura).
- Auditoría estricta ≤ baseline en los ficheros del alcance.

## §16 — Comandos de arranque

```bash
cd <repo>
git status --short  # debe estar limpio
deno task typecheck    # debe pasar
deno task test:demos   # 42/42 PASS
git worktree add <workspace>/WT/iswc-wc-wt-root-editors-2026 -b wt-root-editors-2026 main
```

## §15 — Lo que NO está en el plan

- No se cambia la firma de los lites (`<is-X-diagram>`).
- No se refactoriza el core (`diagram-types.ts`).
- No se migra a un framework (sigue siendo vanilla JS).
- No se introduce un pipeline de build nuevo.
- No se sube a npm.

## Estrategia de integración

**Secuencial**: los dos workstreams (tipado y editores) tocaban `src/components/diagrams/*` y podían
colisionar; el editors arranca cuando el de tipado está cerrado y consolidado.

**Trigger de arranque**: el de tipado cerrado (T10), el worktree raíz consolidado y limpio, y la
pregunta al autor: «¿Arranco los editores o prefieres parar?».

## Reparto de ficheros por worktree (locks del plan)

Los ficheros que cada worktree puede tocar y el modo en que los toma:

| Worktree | Ficheros | Notas |
|---|---|---|
| WT-0001 | `er-editor.ts`, `_editor-base.ts` (nuevo), `_editor-toolbar.ts` (nuevo), `_editor-panel.ts` (nuevo), `_editor-nesting.ts` (nuevo) | Refactor al contrato canónico (§5) |
| WT-0012 | `class-editor.ts` (nuevo), `state-editor.ts` (nuevo) | Extienden `<iswc-class-diagram>` y `<iswc-state-diagram>` + base |
| WT-00121 | `sankey-editor.ts`, `venn-editor.ts`, `gantt-editor.ts`, `quadrant-chart-editor.ts`, `use-case-editor.ts`, `component-editor.ts` (nuevos) | Gantt con `dependsOn[]` |
| WT-00122 | `mindmap-editor.ts`, `org-chart-editor.ts`, `journey-map-editor.md` (nuevos) | Árbol estricto sin ciclos; org-chart con drop de foto |
| WT-0021 | `flowchart-editor.ts`, `sequence-diagram-editor.ts` (nuevos) | Sin nesting |
| WT-0022 | `swimlane-diagram-editor.ts`, `timeline-editor.ts` (nuevos) | Sin nesting |
| WT-final | 16 demos `demos/diagramas/<kind>/<kind>-editor.html`, sus 16 pruebas de `.test.mjs`, sus 16 de `.stagehand.test.mjs` y 16 `*.test.ts` de `src/utils/health/exhaustive/diagrams/` | Patrón: `demos/diagramas/ER/er-editor.html` |

Ficheros **solo lectura** para todo el plan: `diagram-types.ts`, `svg-chart-engine.ts`,
`diagram-element-base.ts`, `diagram-edit.ts` (motor de edición compartido) y `src/previews/_shell.html`.

**Estrategia**: los sub-agentes trabajan en el worktree raíz con reparto de ficheros. **No** se crean
worktrees nuevos por agente (el repo tiene cientos de miles de ficheros: crear uno tarda 15 min).
