// @contexto INDICE.md · agents/scripts/README.md
/**
 * prueba-hijo.ts — la ENTRADA de cada proceso hijo de pruebas del kit.
 *
 * Arranca el runner común, que corre UN archivo de pruebas y entrega su reporte al padre (que es quien lleva el cooldown).
 *
 * El padre lo usa con `ISWC_TEST_ENTRY` (ver `agents/tests/.audit/run.ts`).
 *
 * Antes, AISLA el almacén del proceso: en Deno el `localStorage` real es un SQLite en
 * `DENO_DIR/location_data`, compartido entre procesos y entre corridas (una prueba que
 * persiste un ícono se lo encuentra otra y sale un rojo intermitente). Cada archivo de
 * pruebas se queda con su almacén en memoria (`agents/tests/_shared/storage-fake.ts`).
 */
import { isolateStores } from "../tests/_shared/storage-fake.ts";

isolateStores();

await import("@jeff-aporta/iswc-base/vendor-distributions/shared/testing/pruebas.ts");
