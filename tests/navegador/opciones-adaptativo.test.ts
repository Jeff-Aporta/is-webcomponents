// @contexto INDICE.md · tests/navegador/README.md
// opciones-adaptativo.test.ts — `<iswc-opciones>` en un navegador real (Edge headless): la superficie que
// elige según el ancho (desplegable / hoja inferior / modal), el velo, `confirmar()` (true y false) y el teclado.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrCasos } from '../_shared/pagina.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/opciones-adaptativo: superficie adaptativa, velo, confirmar() y teclado', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos('tests/_shared/paginas/opciones-adaptativo.ts');
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

console.log('navegador/opciones-adaptativo.test.ts: PASS — superficie adaptativa + velo + confirmar() + teclado');

export default lista();
