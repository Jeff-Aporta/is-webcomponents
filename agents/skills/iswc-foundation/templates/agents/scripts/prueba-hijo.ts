// @contexto INDICE.md · agents/scripts/README.md
/**
 * prueba-hijo.ts — la ENTRADA de cada proceso hijo de pruebas de esta app.
 *
 * Registra el motor SQLite (importando el guion que lo hace) y arranca el runner comun del kit, que
 * corre UN archivo de pruebas y entrega su reporte al padre. El padre la usa con `ISWC_TEST_ENTRY`.
 */
import "./sqlite-driver.ts";
import "../../src/vendor/iswc-base/tools/pruebas.ts";
