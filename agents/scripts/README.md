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

## Los scripts

| Script | Qué hace | Cómo se usa |
|---|---|---|
| [`coherencia-paleta.mjs`](coherencia-paleta.mjs) | Comprueba, en Edge headless, que una app ISWC mantiene la **coherencia de paleta y modo**: 25 paletas × (dark, light) = 50 combinaciones. Mide las superficies (paneles, tarjetas, tablas, gráficas) y avisa de las que quedan con un color fijo ajeno al tema, del texto con menos de 4.5:1 de contraste y de la marca que no sigue a la paleta. | `deno task coherencia --url=<url>` (o `deno run -A --no-check agents/scripts/coherencia-paleta.mjs --url=<url>`). Códigos: 0 verde · 1 fallos · 2 uso inválido. Runbook: [`../runbooks/coherencia-paleta-y-modo.md`](../runbooks/coherencia-paleta-y-modo.md). |
