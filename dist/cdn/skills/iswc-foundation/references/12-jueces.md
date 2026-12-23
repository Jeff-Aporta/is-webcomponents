---
title: "Juez semántico local (determinista, sin IA de pago)"
tags: [iswc-base, skills]
aliases: [jueces]
---

# Juez semántico local (determinista, sin IA de pago)

Capa EXTRA de control de calidad para las pruebas de todas las apps del kit (ISS, ISW, el propio kit). La base de toda prueba es determinista. El juez semántico solo refina lo que una regex no juzga bien, y es **local y gratis**: embeddings en el equipo, sin red, sin llaves, sin saldo.

## Regla

1. **Primero lo simple.** Si una regex, un conteo, una estructura o una igualdad resuelven el criterio, se usa eso. El juez nunca reemplaza una aserción determinista: se suma.
2. **El juez es para lo abstracto.** Pertinencia de una respuesta, orientación de un mensaje, cercanía de un texto a una opción.
3. **Sin modelo, la prueba se salta con motivo.** Nunca queda verde por omisión.
4. **Prohibida la IA de pago en las pruebas.** No hay jueces LLM ni JEV, ni Stagehand, ni llaves de proveedores: las pruebas son deterministas (Playwright, Edge). La IA local y gratis sí se permite.
5. **Nunca en el entregable.** El juez vive en `agents/tests/` (o `src-experimental`) de cada app; lo que el sync copia a `_entregable` no lo importa ni lo nombra.

## Piezas del kit (`src/vendor-distributions/shared/testing/`, perfil `shared`: sin navegador, sirven a server y client)

| Archivo | Qué da |
|---|---|
| `semantica.ts` | Juez semántico DETERMINISTA (embeddings locales, sin red ni llaves): `semanticaDisponible`, `similitud`, `coincide`, `prefiere`, `masCercana` |
| `test-cooldown.ts` | El cooldown de pruebas (x1440) y la cola estándar |
| `../schemas.ts` | Contratos (secciones `semantica`, `test-cooldown`; `vendor.ts` lo poda) |

## Dos capas de juicio, en este orden

1. **Lo simple primero**: igualdad, regex, `expect`/`eq` sobre lo observable. Determinista, sin dependencias.
2. **Semántica local** (`semantica.ts`): embeddings deterministas con `multilingual-e5-base` (ONNX cuantizado) vía
   `@huggingface/transformers` (devDependency del consumidor; en Deno `npm:@huggingface/transformers`). El modelo sale
   SOLO del cache de Hugging Face del equipo (`~/.cache/huggingface/hub`) o de `TEST_E5_MODEL_DIR`; **nunca se descarga**.
   Sin modelo, `semanticaDisponible()` es `false`, las funciones lanzan un error claro y la prueba que las use se
   salta con ese motivo. Umbrales calibrados (`UMBRAL_COINCIDE` 0,84; `MARGEN_PREFIERE` 0,02):
   `coincide` (umbral absoluto) y `prefiere` (contraste: la orientación deseada le gana a la contraria; la forma robusta
   para respuestas largas). Las orientaciones se escriben como textos PLAUSIBLES del asistente, nunca meta-descripciones.
   Calibración: ISS `tests/unit/74-semantica-what.test.ts` y kit `meta/semantica.test.ts` (se salta con motivo sin modelo).

## Vendor

Cada app baja estos archivos con su `vendor.ts` (pin por fecha ISO). Compiten el checkout local del kit y el HEAD remoto, y gana el más reciente. Los imports relativos viajan juntos: `semantica.ts` necesita el `schemas.ts` único (que `vendor.ts` poda a `comun` y `semantica`).

## Guardianes

- Kit `agents/tests/gobernanza/semantica.test.ts`: calibración e5 y salto con motivo sin modelo.
- Kit `agents/tests/gobernanza/solo-edge.test.ts`: ni Stagehand ni Chrome en las pruebas.
