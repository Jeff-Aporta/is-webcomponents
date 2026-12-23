// @contexto INDICE.md · agents/tests/README.md
// floating-position.test.ts — motor de posición en Edge headless a 390 px y a 1280 px.
//
// Qué afirma: un panel flotante pegado a cualquier borde de la ventana queda COMPLETO dentro del viewport
// (con su margen) y, si es más alto que la ventana, se recorta y hace scroll interno.
// Spec: agents/specs/floating-position/spec.md.
import assert from 'node:assert/strict';
import { coleccionTests } from '../../../src/vendor-distributions/shared/testing/tests.ts';
import { correrCasosInVentanas } from '../_shared/page.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, list } = coleccionTests({ categoria: 'what' });

const VENTANAS = [
  { width: 390, height: 844 },
  { width: 1280, height: 800 },
];

test('navegador/floating-position: el panel queda entero dentro del viewport', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasosInVentanas('agents/tests/_shared/floating-position.ts', VENTANAS);
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

export default list();
