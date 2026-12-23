---
title: tests/shared — los ayudantes de las pruebas
tags: [iswc-base, tests]
aliases: [README, readme]
---

# agents/tests/_shared — los ayudantes de las pruebas

Lo que se puede afirmar de cualquier componente: el contrato, el molde, el CSS compilado.

## Reglas

- Un helper no prueba nada por si mismo: lo usan los archivos de prueba.
- Un helper tolera las variantes del kit (el modificador `override`, los nombres de los tokens).

## Pendiente de mover (2026-11-29)

`png.ts` (comparador de PNG) y `rutas-reales.ts` (payloads de los flujos reales del proyecto de
ejemplo) se quedaron sin consumidor cuando los diagramas salieron del kit al plugin `iswc-data-kit`.
Siguen aquí como excepción con razón (`agents/tests/governance/structure/no-dead-code.test.ts`); lo propio es
borrarlos del kit (`git rm`) cuando el plugin los haya absorbido.
