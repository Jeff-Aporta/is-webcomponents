// @contexto INDICE.md · tests/navegador/README.md
// velo-modal.test.ts — el velo de `<iswc-drawer>` y `<iswc-dialog>` en un navegador real (Edge headless):
// está en todas las posiciones y modos, `no-backdrop` lo quita, el clic en el velo cierra y el scroll del
// fondo queda bloqueado mientras el modal está abierto.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrCasos } from '../_shared/pagina.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/velo-modal: velo del drawer y del dialog, no-backdrop y scroll bloqueado', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos('tests/_shared/paginas/velo-modal.ts');
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

console.log('navegador/velo-modal.test.ts: PASS — velo en drawer y dialog + no-backdrop + scroll bloqueado');

export default lista();
