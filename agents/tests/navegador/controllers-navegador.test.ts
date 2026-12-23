// @contexto INDICE.md · agents/tests/README.md
/**
 * controllers-navegador.test.ts — el módulo PUBLICADO del kit carga los controllers del API en un
 * navegador de verdad y hace un `list()` real contra el servidor DER de prueba.
 *
 * Spec: [`agents/specs/public-controllers/spec.md`](../../specs/public-controllers/spec.md).
 *
 *   S-CC7 en el navegador, el `list()` real llega al API (y el módulo publicado sirve)
 *
 * Se sirve el `dist/cdn/` local (el mismo que se publica por CDN), el servidor DER de prueba y
 * una página que importa `core/cargar-controllers.min.mjs`. Si la máquina no tiene navegador
 * (Edge), la prueba se salta con el motivo (no es un fallo del código).
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { servidor } from '../_shared/servidor-der.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

// El servidor DER de prueba compila el núcleo real (≈25 s en un PC lento) antes de abrir Edge: el presupuesto lo incluye.
test('cargar-controllers: S-CC7 en el navegador, el list() real llega al API', { timeout: 90_000 }, async (t) => {
  const s = await servidor({ kit: true });
  let navegador;
  try {
    navegador = await chromium.launch({ channel: 'msedge' });
  } catch {
    t.skip('no hay navegador (Edge) en esta máquina');
    return;
  }
  try {
    const pagina = await navegador.newPage();
    const errores: string[] = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    await pagina.goto(s.base.replace('/api', '/'), { waitUntil: 'load' });
    await pagina.waitForFunction(() => Boolean((globalThis as { __resultado?: unknown }).__resultado), undefined, { timeout: 20_000 });
    const resultado = await pagina.evaluate(() => (globalThis as { __resultado?: { version?: string; total?: number; nombre?: string | null; error?: string } }).__resultado);
    assert.ok(resultado, 'la página termina el flujo');
    assert.equal(resultado?.error, undefined, `la página no falla: ${resultado?.error ?? ''}`);
    assert.equal(resultado?.total, 1, 'el list() real devuelve la fila del API');
    assert.equal(resultado?.nombre, 'limonada');
    assert.ok(resultado?.version, 'la versión del API está cargada');
    assert.deepEqual(errores, [], 'la página no threw');
  } finally {
    await navegador.close();
    s.para();
  }
});

export default lista();
