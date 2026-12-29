// @contexto INDICE.md · agents/tests/README.md
// componente.test.ts — `core/componente.ts` en un navegador real: plantilla, `crearNodo`, props, repintado y avisos.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrCasos } from '../_shared/pagina.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/componente: la clase base con props y sus avisos', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos('agents/tests/_shared/paginas/componente.ts');
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

export default lista();
