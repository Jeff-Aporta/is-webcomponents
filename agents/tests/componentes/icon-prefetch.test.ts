// @contexto INDICE.md · agents/tests/README.md
/**
 * icon-loader sin prefetch de índices ni mapa: localStorage → web publicada de la app (`data-icons`) → API de Iconify.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const loader = readFileSync(join(root, 'src/core/icon-loader.ts'), 'utf8');

test('icon-loader: data-icons o API de Iconify, sin prefetch de índices, sin mapa ni CDN del kit', () => {
  // Ya no hay índices <set>.json que precargar, ni mapa, ni bases del kit por CDN: la app declara su
  // web publicada en <html data-icons> y todo lo demás sale de la API.
  assert.doesNotMatch(loader, /requestIdleCallback/);
  assert.doesNotMatch(loader, /jsdelivr|githack|github\.io/);
  assert.match(loader, /api\.iconify\.design/);
  assert.match(loader, /dataset\.icons/);
  assert.doesNotMatch(loader, /__ISWC_ICONS__|iconify\.json|registerIcons/);
});

// `iswc-preview-component` se fue con el dominio `layout` a la LIB `iswc-ui`: sus guardas
// (remember-scroll sin storage-key y la dependencia perezosa de `iswc-icon`) viajan con el
// componente. Aquí queda el cargador de iconos del núcleo (`core/icon-loader.ts`).

export default lista();
