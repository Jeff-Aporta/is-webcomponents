<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/specs/foundation/70-pruebas-gate-y-sync.md -->
# 70 — Pruebas, gate y sync

> Alcance: el sistema común de pruebas del kit, la batería `test:all` y el sync al entregable.
> Cómo se escriben specs y pruebas: [`../especificar-what.md`](../especificar-what.md).

## 1. Propósito (WHAT)

Ningún cambio llega al entregable sin la batería COMPLETA en verde. Las pruebas son la especificación
ejecutable: si `src/` y `view/` se reconstruyen, el catálogo de la sección 6 dice qué debe seguir siendo verdad.

## 2. Requisitos WHAT

- [W-GATE-01] Una orden «probar todo» corre build, typecheck, pines, pruebas de salud y e2e; por defecto corre todo y sale con el peor código; existe una variante que corta en el primer rojo.
- [W-GATE-02] Una prueba en verde reciente no se repite durante un tiempo proporcional a lo que tardó (x600); un rojo se repite siempre.
- [W-GATE-03] El build se repite aunque esté en cooldown si cambió cualquiera de sus entradas.
- [W-SYNC-01] La única vía para actualizar el entregable es el sync, y su única autorización es el gate en verde (sin bypass).
- [W-SYNC-02] Viajan solo artefactos de la app (código publicable, build, HTML, vistas sin demos ni e2e, README); nunca pruebas ni specs.

## 3. Guía HOW WEAK

- [HW-GATE-01] Caja negra: la UI con Stagehand determinista; API y datos con los controladores de cliente; guardianes de estructura declarados como tales.

## 4. Contratos HOW STRONG

- [HS-PRU-01] Tools vendorizadas del kit en `src/vendor/iswc-base/tools/` (`pruebas`, `test-cooldown`, `sync-entregable`, `pin-update`, `detectar-vendor-controllers`), al SHA del pin.
- [HS-PRU-02] Pruebas en `agents/tests/<area>/*.test.ts`, cada archivo `export default definirPruebas([...])`; `nombre` único (incluye el `[W-*]`), `categoria: 'what'|'how'`.
- [HS-PRU-03] `test:all` = `agents/scripts/gate/run-test-all.mjs` (build → check → pin → test:health → test:e2e) con `gate-cooldown.mjs` (huella de entradas en `.tmp/gate-huellas.json`).
- [HS-PRU-04] E2E: `agents/scripts/gate/e2e/run.ts` (autoservidor 8851+, reusa solo el de ESTE checkout) + `harness.ts` (Stagehand 4.1, atraviesa shadow roots, sin LLM en el gate). El servidor de los e2e tiene UNA sola implementación, en el kit: la app lo vendoriza del pin en `src/vendor/iswc-base/tools/servidor-e2e.ts` (no lleva copia propia).
- [HS-PRU-05] El servidor de los e2e publica su SELLO (la ruta absoluta de la raíz y un hash corto) en `/.e2e-raiz`: un puerto que lo sirva otro checkout (otra app, otro worktree, otro agente) NO se reusa; se levanta el servidor propio en el puerto siguiente y nunca se mata el ajeno. El sello se lee por socket crudo (el proxy de la maquina responde 502 a los puertos sin servidor y `fetch` no lo distingue).
- [HS-PRU-05] El trigger del gate: `agents/scripts/gate/trigger-dsh.mjs` (marca, contexto y llamada), `agents/scripts/gate/plantilla-tests-dsh.ts` (la plantilla del contexto, una función pura que la app personaliza) y `agents/scripts/gate/triaje-refactor.ts` (el umbral, como función pura). El texto del triaje: `specs/TRIAJE-REFACTOR.md`.
- [HS-SYNC-01] `deno task sync:entregable` (`--check` drift, `--dry-run` plan) sobre `sync-entregable.ts`; gate `sync-protocolo.mjs`; checkpoint commit+push del mirror; el entregable nunca recibe commits automáticos.

## 5. Casos borde y errores

- [W-GATE-04] Un archivo de pruebas que no carga o no exporta su lista es rojo; un id repetido aborta antes de correr nada.
- [W-GATE-05] El gate acepta `--trigger`: si sale rojo escribe el contexto del agente (`.tmp/trigger-tests.md`: app, repo, rama y SHA, los rojos con su salida, los specs y tests implicados, los últimos commits y el diff desde el último verde) y llama a `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`; si sale verde marca el último verde (`.tmp/ultimo-verde.json`). Sin `--trigger` el gate se comporta igual que antes.
- [W-GATE-06] El agente que recibe el contexto hace **triaje de refactor** antes de corregir: más del 40 % de rojos **y** (renombres o movidos de módulos públicos **o** más de 30 archivos de `src/` tocados) = refactor masivo → protocolo de borrado; si no, corregir el código o el test sin bajar la cobertura. El protocolo vive en [`../TRIAJE-REFACTOR.md`](../TRIAJE-REFACTOR.md).

## 6. Pruebas (WHAT / HOW WEAK)

- [W-GATE-05] Cada `[W-*]` de las specs fundación tiene al menos una prueba que lo nombra.

## 7. Notas

La app recién creada trae los casos base: `agents/tests/e2e/00.bienvenida` (Stagehand determinista),
`agents/tests/e2e/01.bienvenida-llm` (mismo flujo con `act()` de MiniMax; se salta sin `dev-token.json`) y
`agents/tests/vistas/bienvenida` (dominio). Cada requisito nuevo suma su prueba con el mismo formato.

`agents/tests/gobernanza/vendor-controllers.test.ts` es otro caso base: el gate del front. Corre el detector
de vendor del kit (vendorizado en `src/vendor/iswc-base/tools/detectar-vendor-controllers.ts`) sobre el
código de la app y falla si encuentra controllers de DER vendorizados, un import directo de DER o
schemas que redeclaran entidades del contrato. El front consume los módulos que sirve su API
(`GET public-controllers`), así que no puede traer los controllers de DER.
