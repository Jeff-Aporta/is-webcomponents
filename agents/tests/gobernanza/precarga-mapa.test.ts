// @contexto INDICE.md · src/cdn/build/README.md
/**
 * La precarga de `boot.js` y el import map de la página (`src/cdn/build/precarga-boot.ts`).
 *
 *   P1 con `boot.js` ANTES del mapa, los módulos con nombre propio (`zod`) arrancan aunque el mapa tarde en llegar.
 *      Precargarlos antes los resuelve sin mapa: el navegador recuerda el fallo y la página se queda en blanco.
 *   P2 la precarga de módulos se pone igual, una vez procesado el mapa.
 *   P3 con `boot.js` después del mapa se pone en el acto.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { guionPrecarga } from '../../../src/cdn/build/precarga-boot.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { cerrarChromium, lanzarChromium } from '../_shared/navegador.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how', timeoutMs: 180000 });

const PAGE = { modulos: ['~js/app.mjs', '~js/dep.mjs'], datos: [], hojas: ['~base.css'] };
const BOOT_TAG = '<script src="/dist/cdn/boot.js"></script>';
const MAP_TAG = '<script type="importmap">{"imports":{"dep-inventada":"/dist/cdn/js/dep.mjs"}}</script>';
const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const FILES: Record<string, [string, string]> = {
  '/dist/cdn/boot.js': ['text/javascript', guionPrecarga({ 'antes.html': PAGE, 'despues.html': PAGE }, '../../')],
  '/dist/cdn/js/app.mjs': ['text/javascript', `import { value } from 'dep-inventada'; document.documentElement.dataset.started = value;`],
  '/dist/cdn/js/dep.mjs': ['text/javascript', `export const value = 'si';`],
  '/dist/cdn/base.css': ['text/css', 'body { margin: 0 }'],
};

/** Sitio mínimo: en `antes.html` el mapa llega 400 ms después que `boot.js`. */
async function serve(): Promise<{ origin: string; close(): void }> {
  const server = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0]!;
    const file = FILES[path];
    if (file) {
      res.writeHead(200, { 'content-type': file[0], 'cache-control': 'max-age=600' });
      res.end(file[1]);
      return;
    }
    const before = path === '/antes.html';
    if (!before && path !== '/despues.html') {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    // Relleno: el navegador empieza a interpretar sin esperar al resto.
    res.write(`<!doctype html><html><head><!--${' '.repeat(2048)}-->${before ? BOOT_TAG : MAP_TAG}`);
    void wait(400).then(() => res.end(`${before ? MAP_TAG : BOOT_TAG}<script type="module" src="/dist/cdn/js/app.mjs"></script></head><body></body></html>`));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('sin puerto');
  return { origin: `http://127.0.0.1:${address.port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

test('gobernanza/precarga-mapa: la precarga de modulos nunca se adelanta al import map', async (t) => {
  const site = await serve();
  t.after(() => site.close());
  const browser = await lanzarChromium();
  t.after(() => cerrarChromium(browser));
  const page = await browser.newPage();
  const failures: string[] = [];
  page.on('pageerror', (e) => failures.push(String(e)));
  for (const name of ['antes', 'despues']) {
    // Varias cargas: con la caché caliente los módulos se resuelven antes.
    for (let i = 0; i < 3; i++) {
      await page.goto(`${site.origin}/${name}.html`, { waitUntil: 'load' });
      const state = await page.evaluate(`({ started: document.documentElement.dataset.started ?? 'no', preloads: document.querySelectorAll('link[rel=modulepreload]').length, sheets: document.querySelectorAll('link[rel=stylesheet]').length })`);
      assert.deepEqual(state, { started: 'si', preloads: 2, sheets: 1 }, `${name}.html, carga ${i + 1}: ${failures.join(' | ')}`);
    }
  }
  assert.deepEqual(failures, [], 'errores en la página');
});

export default lista();
