---
title: iswc-base · Documentación
description: "El índice de la documentación del kit: qué hay en cada sección de docs/ y para qué sirve cada documento."
Estado: vigente
Autor: Jeff Aporta
tags: [docs, indice]
aliases: [README, readme]
---

# iswc-base · Documentación

Galería de [Web Components](https://developer.mozilla.org/en-US/docs/Web/API/Web_components) vanilla de ISWC (`iswc-*`), sin frameworks, con Shadow DOM, empaquetada con esbuild y servida por CDN jsDelivr.

> El estándar de esta carpeta vive en el repo `dsh-homogenize`: `agents/specs/estandar-homogenizacion.md`.
> Cada sección va numerada (`NN-Nombre/`); `999-Adjuntos/` es lo que no es guía de uso.
> El visor de la carpeta es [`index.html`](index.html) (estático, sin dependencias ni red).

## Secciones

| Sección | Qué contiene |
|---|---|
| [010-General](010-General/) | Qué es el kit, cómo se usa y cómo se prueba. |
| [999-Adjuntos](999-Adjuntos/) | Handoffs, capturas y adjuntos: lo que NO es guía de uso. |

## Documentos

| Documento | Para qué sirve |
|---|---|
| [010-General/010-Que-es.md](010-General/010-Que-es.md) | Qué es el kit, las tareas de Deno que lo construyen y lo prueban, y qué reglas mandan. |

## También en la raíz del repo

| Documento | Para qué sirve |
|---|---|
| [../README.md](../README.md) | La presentación del kit: qué es, cómo se usa por CDN y cómo se instala. |
| [../AGENTS.md](../AGENTS.md) | El índice maestro de todos los `.md` del repo (cero huérfanos) y las reglas que no se rompen. |
