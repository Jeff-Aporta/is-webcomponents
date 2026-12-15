---
title: agents/tests/gobernanza — las reglas del repo
tags: [iswc-base, tests]
aliases: [README, readme]
---

# agents/tests/gobernanza — las reglas del repo

Cada archivo vigila una regla: lo que el repo no deja que se rompa. Un rojo aqui es un
problema de forma, no de funcion.

## Como se escriben

- Un guardián por regla, con su nombre en el mensaje.
- Si un guardián exige un archivo que se renombra, se actualiza en el MISMO commit.
- Los patrones se arman con trozos cuando el guardián tiene que buscar su propia marca.
- Un guardián nuevo se registra aqui.

## Los guardianes

- `identidad.test.ts` — la marca del kit y la que ya no tiene.
- `indice-md.test.ts` — el indice de todos los md.
- `registro-consumidores.test.ts` — el registro de plugins del kit vigila los pines de todo el ecosistema: cada plugin dice de donde viene y con que pin, cada consumidor declara a quien pinnea, donde y con que comando, y el pin de cada consumidor es un SHA de 40 hex (agents/specs/ecosistema/spec.md S-E10).
- `create-iswc-lib.test.ts` — la herramienta que crea LIBs (plugins) del kit deja el estándar `agents/` (specs, runbooks, scripts, skills), el pin del kit a SHA de 40 hex, y es determinista.
- `cabecera-contexto.test.ts` — la cabecera `@contexto` en las fuentes.
- `scss-simple.test.ts` — el SCSS simple: un modulo, sin `@import`, sin copias.
- `json-minificado.test.ts` — lo publicado, minificado.
- `sin-codigo-muerto.test.ts` — nada sin importador ni export sin consumidor.
- `brand-casing.test.ts` — la marca se escribe siempre igual.
- `loader-autoload.test.ts` — el autoloader opcional del loader: `observar()` y `listos()` viven en la capa 2 y el núcleo los pide con `import()`.
- `atributos-constructor.test.ts` — ningún constructor de `src/components` escribe atributos: un custom element creado por script no puede traerlos (Blink los descarta y avisa con un NotSupportedError). Los atributos se escriben al conectar.
- `contrato-rendimiento.test.ts` — el contrato de rendimiento de una app o un plugin (src/cdn/loader.md §CONTRATO de rendimiento): sin hash de contenido, sin precarga del cierre o con cascadas, el guardián (`src/cdn/build/contrato-rendimiento.ts`) falla.
- `schemas-consolidado.test.ts` — los tipos y schemas de una categoría viven en UN solo `schemas.ts`: R1 no hay ninguna carpeta `schemas/` en el repo (tampoco en el `dist/` versionado) y R2 ningún import apunta a una ruta vieja (`.../schemas/<x>.schemas.ts`).
- `pruebas-borradas.test.ts` — el INVENTARIO de las pruebas que el repo borró: si el historial borró un fichero de prueba que no está en `agents/runbooks/pruebas-borradas.md`, el gate se pone en rojo (spec: `agents/specs/testing.md` S-T10). No entra en cooldown: tiene que mirar en cada corrida.
