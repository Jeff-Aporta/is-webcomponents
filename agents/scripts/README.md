---
title: Los scripts (las herramientas)
description: "Las herramientas de los agentes del kit: escaneos, verificadores y pins, con --ayuda, salida JSON y códigos 0/1/2."
Estado: vigente
Autor: Jeff Aporta
tags: [agents, scripts]
aliases: [scripts]
---

# Los scripts (las herramientas)

Los **scripts** son las herramientas: escaneos, verificadores y pins. Con `--ayuda`, salida JSON y códigos 0/1/2. Un script que no se puede reejecutar no sirve.

> El estándar completo vive en el repo `dsh-homogenize`: `agents/specs/estandar-homogenizacion.md`.

## Las carpetas de `agents/`

| Carpeta | Qué va ahí |
|---|---|
| `agents/specs/` | el QUÉ: comportamiento, contratos, criterios de aceptación |
| `agents/runbooks/` | el CÓMO: encargos repetibles, paso a paso |
| `agents/scripts/` | las herramientas (este sitio) |

## Qué NO va aquí

- (nada de `scripts/` ni `tests/` en la raíz): el build, el deploy y las pruebas viven en `agents/scripts/` y `agents/tests/`; sus rutas son contrato con el pipeline y con `dist/cdn/`.
- `src/`: el código del kit.

## Las herramientas de esta carpeta

| Script | Qué hace | Cómo se llama |
|---|---|---|
| `bench-iconos-cdn.mjs` | mide cuánto tarda en llegar un **lote** de íconos SVG desde cada raíz candidata (Pages, jsDelivr, githack, raw, API de Iconify), en pasado fría y tibia | `deno run -A agents/scripts/bench-iconos-cdn.mjs [--semilla=N] [--concurrencia=N] [--lotes=25,100,300] [--solo=pages,githack,raw]` |
| `check-format.mjs` | vigila las **tres reglas de formato** del autor (11-dic-2026): una sentencia por línea, un type por línea y `type` en vez de `interface` | `node agents/scripts/quality/check-format.mjs --repo .` |
| `codemod-format.mjs` | **parte** las líneas que tienen dos sentencias (regla 1); no toca la lógica | `node agents/scripts/quality/codemod-format.mjs --repo . [--aplicar]` |
| `codemods/format-types.mjs` | deja cada tipo en **una línea** y convierte `interface` en `type` (reglas 2 y 3) | `node agents/scripts/codemods/format-types.mjs --repo . [--aplicar]` |

Las conclusiones del bench (la decisión de cómo se sirven los íconos) viven en
[`agents/specs/iconos.md`](../specs/iconos.md) § «Bench de raices CDN»; los resultados crudos de cada
corrida van a `.tmp/bench-iconos-cdn/` y no se versionan.

## Pendiente

Aún no hay scripts en esta carpeta. Cuando se escriba uno, se añade a la tabla de abajo y al `AGENTS.md`.
