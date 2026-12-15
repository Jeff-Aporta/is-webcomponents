// @contexto INDICE.md · agents/tests/README.md
// galeria-categorias-por-tag.test.ts — la galería agrupa por el grupo que manda la app (categoriasPorTag).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categoriaDe } from '../../../src/previews/doc-demo/categoria-galeria.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const RAIZ = join(import.meta.dirname!, '..', '..', '..');

test('galería: el grupo de una ficha es el que manda la app y, si no, el de la ficha', () => {
  assert.equal(categoriaDe({ tag: 'iswc-cart', category: 'cart' }, { 'iswc-cart': 'ventas' }), 'ventas');
  assert.equal(categoriaDe({ tag: 'iswc-cart', category: 'cart' }), 'cart');
  assert.equal(categoriaDe({ tag: 'iswc-cart' }), '');
  assert.equal(categoriaDe({ tag: 'iswc-cart', category: 'cart' }, { 'otro': 'ventas' }), 'cart');
});

test('galería: la galería usa el grupo de la app al montar los grupos del nav', () => {
  const fuente = readFileSync(join(RAIZ, 'src', 'previews', 'doc-demo', 'doc-demo-galeria.ts'), 'utf8');
  assert.match(fuente, /categoriaDe\(def, categoriasPorTag\)/);
  assert.match(fuente, /categoriasPorTag = \{\}/);
  const schemas = readFileSync(join(RAIZ, 'src', 'previews', 'doc-demo', 'schemas.ts'), 'utf8');
  assert.match(schemas, /categoriasPorTag\?: Record<string, string>/);
});

export default lista();
