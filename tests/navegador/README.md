---
title: tests/navegador — lo que pasa en el navegador
tags: [iswc-base, tests]
aliases: [README, readme]
---

# tests/navegador — lo que pasa en el navegador

Las pruebas que necesitan un navegador de verdad: el DOM real, el foco, el teclado y el
scroll. Se ejecutan en Edge headless.

## Como se escriben

- El harness esta en `tests/.audit/e2e/`.
- Cada prueba abre la pagina, hace algo y mira lo que quedo.
- Lo que se mide es el resultado observable, no el estado interno.

## Donde viven los tipos

Los tipos de estas pruebas viven SOLO en `schemas/*.schemas.ts` (el fichero de prueba los importa con
`import type`); el guardián `deno task tipado` los cuenta aparte:

| Fichero | Que contracta |
| --- | --- |
| `schemas/entorno-navegador.schemas.ts` | El dev server que levantan las pruebas y el log de red que inyecta el init script de Stagehand. |
| `schemas/demo-json.schemas.ts` | El JSON de las demos (secciones, bloques, controles): lo que miran W22, W25, W29 y W42. |
| `schemas/medir-carga.schemas.ts` | El resumen de `scripts/medir-carga.mjs` (la galeria local en frio). |
| `schemas/loader-rafagas.schemas.ts` | La medida de las rafagas del cierre del lote. |
