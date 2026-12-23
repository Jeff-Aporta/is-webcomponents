// @contexto INDICE.md · agents/tests/README.md
/**
 * formato-codigo.test.ts — las reglas de FORMATO del autor (11-dic-2026) se cumplen SOLAS.
 *
 * Las tres reglas (obligatorias para todo el código del ecosistema):
 *   1. `una-sentencia-por-linea` — una línea, una sentencia (la más importante).
 *   2. `un-type-por-linea` — un tipo por línea: cada declaración en su propia línea.
 *   3. `type-en-vez-de-interface` — `type`, nunca `interface`.
 *
 * El detector vive en el repo (`agents/scripts/check-formato.mjs`, Node puro, sin
 * dependencias) y este test lo llama sobre la raíz del repo: si alguien vuelve a
 * romper las reglas, la prueba sale en ROJO sola.
 *
 * Spec: [`agents/specs/repo/spec.md`](../../specs/repo/spec.md).
 */
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { analizarRepo } from '../../scripts/check-formato.mjs';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(here, '..', '..', '..');

test('formato: el repo cumple las tres reglas de formato del autor', () => {
  const r = analizarRepo(RAIZ);
  const detalle = r.violaciones.map((v) => `  ${v.archivo}:${v.linea} [${v.regla}] ${v.detalle}`).join('\n');
  assert.equal(r.violaciones.length, 0, `violaciones de formato en ${r.ficheros} ficheros:\n${detalle}`);
});

export default lista();
