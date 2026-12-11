// @contexto INDICE.md · agents/scripts/README.md
/**
 * sqlite-driver.ts — REGISTRA el motor SQLite de esta app.
 *
 * El codigo compartido del kit (`pruebas.ts`, `test-cooldown.ts`) no importa `node:sqlite`: el motor
 * lo pone el consumidor. Al importar este fichero, la app queda con su SQLite para los cooldowns y
 * las trazas de tests (el SQLite de logs: contextos `e2e` y `consistencia`).
 *
 * Lo importan: el guion de pruebas (`prueba-hijo.ts`) y los pasos del gate con cooldown.
 */
import { DatabaseSync } from "node:sqlite";
import type { TSqliteDb } from "../../src/vendor/iswc-base/tools/schemas.ts";

globalThis.__iswcAbrirSqlite = (rutaSqlite: string): TSqliteDb => new DatabaseSync(rutaSqlite);
