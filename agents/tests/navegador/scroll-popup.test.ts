// @contexto INDICE.md · agents/tests/README.md
// scroll-popup.test.ts — el BLOQUEO DE SCROLL de los popups del kit (core/position.ts) en un navegador real
// (Edge headless): por defecto el popup NO bloquea la página, al cerrarlo la página sigue haciendo scroll, dos
// popups bloqueados a la vez sueltan el bloqueo al cerrar el último, y un popup que muere con su componente lo suelta.
//
// El caso que se rompe en la app: abrir el desplegable de un `<iswc-select>` (o del `<iswc-palette-selector>`) y
// cerrarlo dejaba la página sin scroll. Spec: specs/componentes.md (context menu + scroll: «No bloquear scroll por
// defecto») y el popup-dismiss de src/core/position.ts.
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrCasos } from '../_shared/pagina.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/scroll-popup: el bloqueo de scroll de los popups en Edge', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const res = await correrCasos('agents/tests/_shared/paginas/scroll-popup.ts');
  const fallos = Object.entries(res).filter(([, r]) => r !== true).map(([n, r]) => `${n}: ${r}`);
  console.log(`  ${Object.keys(res).length - fallos.length}/${Object.keys(res).length} casos en verde`);
  assert.deepEqual(fallos, []);
});

export default lista();
