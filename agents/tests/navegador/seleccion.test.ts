// @contexto INDICE.md · agents/tests/README.md
// seleccion.test.ts — la utilidad común de selección en un navegador real (shadow, punteros, foco y MutationObserver):
// casos S1 a S9. Ficha: src/core/seleccion.md.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrCasos } from '../_shared/pagina.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/seleccion: casos S1 a S9 de la selección común', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos('agents/tests/_shared/paginas/seleccion.ts');
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

export default lista();
