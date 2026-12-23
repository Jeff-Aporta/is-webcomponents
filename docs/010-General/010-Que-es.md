---
title: Qué es iswc-base
description: "Qué es el kit iswc-base, las tareas de Deno que lo construyen y lo prueban, y qué reglas mandan."
Estado: vigente
Autor: Jeff Aporta
tags: [docs, general]
aliases: [que es, general]
---

# Qué es iswc-base

Galería de [Web Components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components) vanilla de ISWC (`iswc-*`), sin frameworks, con Shadow DOM, empaquetada con esbuild y servida por CDN jsDelivr.

El kit se llama `iswc-base` en prosa, rutas y carpetas; el repo de GitHub conserva por ahora su nombre en las URLs (se renombrará coordinado con las apps), pero fuera de una URL el kit siempre es `iswc-base`.

- Demo: <https://jeff-aporta.github.io/is-webcomponents/>
- Repo: `Jeff-Aporta/is-webcomponents`.
- Las fuentes viven en `src/`; los contratos, en `agents/specs/`; el diario, en `agents/specs/lessons.md`.
- El mapa de todos los documentos del kit lo genera `deno task indice` (`INDICE.md`).

## Cómo se usa

| Comando | Qué hace |
|---|---|
| `deno task dev` | Levanta el servidor local de la galería en `http://127.0.0.1:8391/`. |
| `deno task build` | Compila el kit entero a `dist/cdn/` (íconos, SCSS y bundles). |
| `deno task bundle` | Empaqueta los scripts que se publican por CDN. |
| `deno task medir` | Mide la carga de una página (Edge headless): tiempos, ráfagas, duplicados y web vitals. |
| `deno task lab` | Levanta el laboratorio de un componente (una demo aislada). |
| `deno task dev:demos` | Sirve las demos del repo. |

## Cómo se prueba

| Comando | Qué hace |
|---|---|
| `deno task test:all` | **El gate**: typecheck + pruebas + auditoría. Nada en rojo. |
| `deno task test:all:e2e` | El gate en su variante de recorrido en navegador. |
| `deno task test:all:demos` | El gate en su variante de demos. |
| `deno task test:all:full` | El gate completo (todo lo anterior). |
| `deno task test` | Solo las pruebas del auditor (`tests/.audit/run.ts`). |
| `deno task test:foundation` | Las pruebas del estándar `iswc-foundation` (templates de apps y LIBs). |
| `deno task typecheck` | El typecheck de TypeScript (no puede subir del baseline). |
| `deno task audit` | La auditoría del repo, en JSON. |
| `deno task test -- --solo=<id>` | Filtra las pruebas por id (el cooldown es obligatorio: no se salta). |

## Qué se regenera

| Comando | Qué hace |
|---|---|
| `deno task indice` | Regenera `INDICE.md`, el mapa de todos los documentos del kit. |
| `deno task skills:ecosistema` | Escribe en cada `SKILL.md` los `.md` que cubre. |
| `deno task verificar:ecosistema` | Comprueba que `agents/scripts/quality/ecosistema.json` sigue siendo cierto. |
| `deno task readmes` | Regenera los README de los componentes. |
| `deno task css:equivalente` | Comprueba que un cambio de SCSS no altera el CSS (0 ficheros distintos). |

## Qué manda

- [`AGENTS.md`](../../AGENTS.md): el índice maestro y las reglas que no se rompen.
- [`agents/specs/constitution.md`](../../agents/specs/constitution.md): los invariantes.
- [`agents/specs/testing.md`](../../agents/specs/testing.md): qué hace verde el gate.
- El estándar de estructura de los repos del estudio vive en el repo `dsh-homogenize` (`agents/specs/estandar-homogenizacion.md`): `docs/`, `agents/` y `AGENTS.md`.
- El índice de esta carpeta: [`../README.md`](../README.md).
