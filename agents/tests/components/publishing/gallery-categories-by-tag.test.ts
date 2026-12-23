// @contexto INDICE.md · agents/tests/README.md
// gallery-categories-by-tag.test.ts — la galería agrupa por el grupo que manda la app (categoriasPorTag).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categoryOf } from '../../../../src/previews/doc-demo/categoria-galeria.ts';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'what' });

const RAIZ = join(import.meta.dirname!, '..', '..', '..');

test('galería: el grupo de una ficha es el que manda la app y, si no, el de la ficha', () => {
  assert.equal(categoryOf({ tag: 'iswc-cart', category: 'cart' }, { 'iswc-cart': 'ventas' }), 'ventas');
  assert.equal(categoryOf({ tag: 'iswc-cart', category: 'cart' }), 'cart');
  assert.equal(categoryOf({ tag: 'iswc-cart' }), '');
  assert.equal(categoryOf({ tag: 'iswc-cart', category: 'cart' }, { 'otro': 'ventas' }), 'cart');
});

test('galería: la galería usa el grupo de la app al montar los grupos del nav', () => {
  const fuente = readFileSync(join(RAIZ, 'src', 'previews', 'doc-demo', 'doc-demo-galeria.ts'), 'utf8');
  assert.match(fuente, /categoryOf\(def, categoriasPorTag\)/);
  assert.match(fuente, /categoriasPorTag = \{\}/);
  const schemas = readFileSync(join(RAIZ, 'src', 'previews', 'doc-demo', 'schemas.ts'), 'utf8');
  assert.match(schemas, /categoriasPorTag\?: Record<string, string>/);
});

export default list();
