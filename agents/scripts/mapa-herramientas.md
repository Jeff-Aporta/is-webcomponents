---
title: scripts — las herramientas del repo
tags: [iswc-base, scripts]
aliases: [README, readme]
---

# scripts — las herramientas del repo

Lo que construye, mide, sirve y vigila el kit. Ninguna de estas herramientas se publica.

## El mapa del ecosistema

`agents/scripts/ecosistema.json` es la fuente unica del mapa del ecosistema ISWC: que skill cubre cada md,
que libs y que apps hay, y donde vive cada una. De ahi salen `INDICE.md` y el bloque «Los md que
cubre» de cada `SKILL.md`: **no se escribe a mano**. Ver `agents/specs/ecosistema/spec.md`.

## Construir

- `build.mjs` — el build: alias, bundles, hojas, sellos y el `dist/`.
- `build-scss.mjs` — el SCSS a CSS (Dart Sass).
- `staging.mjs` — el staging de SCSS→CSS (`.tmp-scss/src/`): compila la hoja que falte y publica
  hoja a hoja (nunca deja el staging a medias).
- `lock.mjs` — el cerrojo del repo (`.tmp/build.lock`): build y gate se esperan para que uno no
  rehaga `dist/cdn/` mientras el otro lo lee.
- `bundle-scripts.mjs` — los bundles de la galeria (paginas, fichas, scripts).
- `build-classic.mjs`, `build-lote.mjs`, `build-online.mjs` — las otras salidas.
- `gen-palettes.mjs` — genera `src/styles/palettes.scss`.
- `indice-md.mjs` — genera `INDICE.md` (el inventario de md y el mapa del ecosistema).
- `sincronizar-ecosistema.mjs` — escribe el bloque «Los md que cubre» en cada `SKILL.md` y el indice
  de `agents/skills/README.md` (`deno task skills:ecosistema`).
- `verificar-ecosistema.mjs` — comprueba que el mapa (`agents/scripts/ecosistema.json`) sigue siendo cierto:
  que las rutas existen en el repo y en los repos hermanos, y que el indice y las skills estan al dia
  (`deno task verificar:ecosistema`).
- `readmes-componentes.mjs` — genera el README de cada categoria de componentes.
- `watch.mjs` — rebuild incremental de `dist/` al tocar `src/`, y escribe `dist/cdn/reload-pin`
  para que el cliente de auto-reload (`dev-reload.js`) recargue el navegador (`deno task watch`).
- `lab-componente.mjs` — monta un componente del kit en otro proyecto para verlo aislado
  (`deno task lab src/components/helpers/md-render.ts <carpeta>`).

## El gate y sus triggers

- `triggers/test-all.mjs` — el gate del kit (`deno task test:all` y sus variantes): los mismos pasos
  que la antigua cadena `deno task typecheck && deno task test && deno task audit`, y con `--trigger`
  escribe el contexto del agente (`.tmp/trigger-tests.md`) y llama a `dsh-trigger` cuando sale rojo.
  Las piezas compartidas con las apps viven en
  `agents/skills/iswc-foundation/templates/agents/scripts/gate/` (la plantilla `plantillaTestsDsh`, el umbral del
  triaje `triaje-refactor.ts` y el IO `trigger-dsh.mjs`).
  Detalle: `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md` y
  `agents/skills/iswc-foundation/references/19-triggers-testall.md`.

## Medir y servir

- `medir-carga.mjs` — la cascada de carga de una pagina en Edge headless (`deno task medir`).
- `serve.mjs`, `serve-demos.mjs` — servidores locales.
- `typecheck.mjs` — el typecheck con su linea base.

## Sondas

- `sondas/css-equivalente.mjs` — comprueba que el SCSS compila al mismo CSS (`deno task css:equivalente`).
- `sondas/eventos.ts` — el barrido de eventos pendientes.
- `sondas/ux-audit.ts` — la auditoria de UX.
- `sondas/sync-skill-catalog.mjs` — sincroniza el catalogo de skills.
- `sondas/previews-catalog.ts` — genera `src/previews/catalog.ts` desde las fichas reales
  (`deno task previews:catalog`).

## Vigilar

- `inventario-pruebas-borradas.mjs` — recorre el historial y lista **cada fichero de prueba que el
  repo borró** (ruta, commit y líneas), marca si su equivalente vive hoy en el kit o en la LIB
  `iswc-ui-kit` (`MIGRADO` / `NO_MIGRADO`) y escribe (o comprueba) el inventario
  `agents/runbooks/pruebas-borradas.md`. Es idempotente y determinista. Su prueba:
  `inventario-pruebas-borradas_test.mjs`; su guardián (el que pone el gate en rojo si un commit
  borra pruebas sin registrarlas): `agents/tests/gobernanza/pruebas-borradas.test.ts`.
  Tarea: `deno task inventario:pruebas` (con `--escribir`, `--verificar` o `--json`).

## Reglas

- Cada script tiene su tarea en `deno.json` (o se cita en un md): si no, el guardián de codigo
  muerto lo marca.
- Un script no imprime secretos ni escribe rutas absolutas.
- Nada de `git add -A` ni de reescribir historia desde un script.
