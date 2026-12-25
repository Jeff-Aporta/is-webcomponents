// @contexto INDICE.md · agents/scripts/README.md
/**
 * prueba-hijo.ts — la ENTRADA de cada proceso hijo de pruebas del kit.
 *
 * El codigo compartido del kit (`pruebas.ts`, `test-cooldown.ts`) no importa `node:sqlite`: el
 * motor lo pone el consumidor. Este envoltorio lo registra (Node 22.5+ / Deno 2.2+) y arranca el
 * runner comun, que corre UN archivo de pruebas y entrega su reporte al padre.
 *
 * El padre lo usa con `ISWC_TEST_ENTRY` (ver `agents/tests/.audit/run.ts`).
 *
 * Además, AISLA el almacén del proceso: en Deno el `localStorage` real es un SQLite en
 * `DENO_DIR/location_data`, compartido entre procesos y entre corridas (una prueba que
 * persiste un ícono se lo encuentra otra y sale un rojo intermitente). Cada archivo de
 * pruebas se queda con su almacén en memoria (`agents/tests/_shared/almacen-falso.ts`).
 */
import { DatabaseSync } from "node:sqlite";
import type { TSqliteDb } from "@jeff-aporta/iswc-base/vendor-distributions/shared/schemas.ts";
import { aislarAlmacenes } from "../tests/_shared/almacen-falso.ts";

globalThis.__iswcAbrirSqlite = (rutaSqlite: string): TSqliteDb => new DatabaseSync(rutaSqlite);

aislarAlmacenes();

await import("@jeff-aporta/iswc-base/vendor-distributions/shared/testing/pruebas.ts");
