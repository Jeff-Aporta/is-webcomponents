// @contexto INDICE.md · agents/tests/README.md
/**
 * Autofit de iswc-format-bytes.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('iswc-format-bytes declara autofit (unidad ≥ 1)', () => {
  const src = readFileSync(join(root, 'src/components/helpers/format-bytes.ts'), 'utf8');
  assert.match(src, /autofit/);
  assert.match(src, /scaleAutofit|n\s*\/\s*1024\s*>=\s*1/);
  assert.match(src, /OBSERVED.*autofit|autofit.*OBSERVED|'autofit'/s);
});

// El panel CDN (`iswc-cdn-snippet`) se fue con el dominio `feedback` a la LIB `iswc-ui`: su guarda
// viaja con el componente. Aquí queda el de `iswc-format-bytes`, que sigue en el núcleo.

export default lista();
