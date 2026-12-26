// @contexto INDICE.md · agents/tests/README.md
// superficie-contraste.test.ts — un popover y un md con tabla y código se leen (≥ 4.5:1) en claro y oscuro, con y sin panda.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { TIMEOUT_RENDER_NAVEGADOR } from '../_shared/navegador.ts';
import { correrCasos } from '../_shared/pagina.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const styles = join(import.meta.dirname ?? '.', '..', '..', '..', '.tmp-scss', 'src', 'styles');

test('navegador/superficie: lo que se lee sobre cada superficie contrasta en los cuatro modos', { timeout: TIMEOUT_RENDER_NAVEGADOR }, async () => {
  const css = ['is-base.css', 'palettes.css'].map((name) => readFileSync(join(styles, name), 'utf8')).join('\n');
  const res = await correrCasos('agents/tests/_shared/paginas/superficie-contraste.ts', `<!doctype html><html lang="es" data-palette="olivino"><head><style>${css}</style></head><body></body></html>`);
  assert.equal(Object.keys(res).length, 4, 'cuatro modos');
  assert.deepEqual(Object.entries(res).filter(([, r]) => r !== true), []);
});

export default lista();
