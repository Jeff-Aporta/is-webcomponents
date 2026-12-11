// @contexto INDICE.md · tests/navegador/README.md
/**
 * classic-artifact.test.ts — el artefacto clásico opcional (F3, `deno task build:classic`).
 *
 * QUÉ comprueba: que un `<script src>` SIN `type="module"` define el componente y lo pinta
 * (IIFE autosuficiente: core, zod y estilos dentro), y que el loader lo carga como script clásico.
 *
 * El componente es `iswc-md-render` (del kit): `iswc-button` dejó de serlo cuando los componentes
 * de acción pasaron a la LIB `iswc-ui` (protocolo 17), y el artefacto clásico solo se puede
 * construir para los tags que el kit publica.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { cerrarChromium } from '../_shared/navegador.ts';
import { construirClasico } from '../../scripts/build-classic.mjs';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

/** El tag del kit que se empaqueta en el artefacto clásico. */
const TAG = 'iswc-md-render';
/** La ruta del artefacto dentro de `dist/cdn/` (categoría + nombre corto). */
const RUTA = 'helpers/md-render.classic.js';

test('navegador/classic-artifact: <script src> sin módulos define el componente del kit', { timeout: 120_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'iswc-classic-'));
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const [archivo] = await construirClasico({ tags: [TAG], outdir: dir });
    assert.ok(archivo.replaceAll('\\', '/').endsWith(`/${RUTA}`), archivo);
    const codigo = await readFile(archivo, 'utf8');
    assert.doesNotMatch(codigo, /^\s*(import|export)\s/m, 'un script clásico no lleva import/export de nivel superior');

    const page = await browser.newPage();
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(String(e)));
    const base = 'http://iswc-classic.test';
    await page.route(`${base}/**`, (r) => {
      const url = new URL(r.request().url());
      // Con `charset=utf-8`, como el dev server y el CDN: sin él el navegador decodifica el
      // bundle como Latin-1 y rompe las regex con rango unicode (p. ej. los combining marks).
      if (url.pathname === '/componente.classic.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: codigo });
      if (url.pathname === '/') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>clásico</title><script src="/componente.classic.js"></script><${TAG} id="c">Hola</${TAG}>` });
      return r.fulfill({ status: 404, body: '' });
    });
    await page.goto(`${base}/`);
    const estado = await page.evaluate((tag) => {
      const el = document.getElementById('c') as HTMLElement & { shadowRoot: ShadowRoot | null };
      return {
        definido: !!(globalThis as unknown as { customElements?: { get(n: string): unknown } }).customElements?.get(tag),
        modulo: !!document.querySelector('script[type="module"]'),
        shadow: !!el.shadowRoot,
        ancho: el.getBoundingClientRect().width,
      };
    }, TAG);
    assert.deepEqual(errores, [], `errores en la página: ${errores.join(' | ')}`);
    assert.equal(estado.modulo, false, 'la página no usa type="module"');
    assert.equal(estado.definido, true, `${TAG} definido por el script clásico`);
    assert.equal(estado.shadow, true, 'el componente monta su shadow');
    assert.ok(estado.ancho > 0, 'el componente se pinta');
  } finally {
    await cerrarChromium(browser);
    await rm(dir, { recursive: true, force: true });
  }
});

// F4 (D2): el loader infiere el tipo por extensión. `L.load('…/componente.classic.js')` (fuera del catálogo, termina en
// `.js`) va por `<script src>` clásico, no por `import()` (que fallaría: el IIFE no es un módulo ES).
test('navegador/classic-artifact: L.load(…/componente.classic.js) lo carga como script clásico', { timeout: 120_000 }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'iswc-classic-loader-'));
  const dist = join(import.meta.dirname ?? '.', '..', '..', 'dist', 'cdn');
  const browser = await chromium.launch({ headless: true, channel: 'msedge' });
  try {
    const [archivo] = await construirClasico({ tags: [TAG], outdir: dir });
    const codigo = await readFile(archivo, 'utf8');
    const page = await browser.newPage();
    const errores: string[] = [];
    page.on('pageerror', (e) => errores.push(String(e)));
    const base = 'http://iswc-classic.test';
    await page.route(`${base}/**`, async (r) => {
      const url = new URL(r.request().url());
      if (url.pathname === '/x/componente.classic.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: codigo });
      if (url.pathname === '/') return r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>clásico por loader</title><${TAG} id="c">Hola</${TAG}>` });
      if (url.pathname.startsWith('/dist/cdn/')) {
        const ruta = join(dist, ...url.pathname.slice('/dist/cdn/'.length).split('/'));
        try {
          const cuerpo = await readFile(ruta);
          return r.fulfill({ body: cuerpo, contentType: ruta.endsWith('.css') ? 'text/css; charset=utf-8' : ruta.endsWith('.json') ? 'application/json; charset=utf-8' : 'text/javascript; charset=utf-8' });
        } catch { /* 404 */ }
      }
      return r.fulfill({ status: 404, body: '' });
    });
    await page.goto(`${base}/`);
    const estado = await page.evaluate(async (tag) => {
      const { iswcLoader: L } = await import('/dist/cdn/core/loader.min.mjs' as string);
      L.configure({ mirrors: [] });
      await L.load('/x/componente.classic.js');
      const s = [...document.scripts].find((x) => x.src.endsWith('/x/componente.classic.js'));
      return { definido: !!(globalThis as unknown as { customElements?: { get(n: string): unknown } }).customElements?.get(tag), script: !!s, tipo: s?.type ?? null };
    }, TAG);
    assert.deepEqual(errores, [], `errores en la página: ${errores.join(' | ')}`);
    assert.equal(estado.script, true, 'el loader inyectó un <script src>');
    assert.equal(estado.tipo, '', 'sin type="module"');
    assert.equal(estado.definido, true, `${TAG} definido por el script clásico`);
  } finally {
    await cerrarChromium(browser);
    await rm(dir, { recursive: true, force: true });
  }
});

export default lista();
