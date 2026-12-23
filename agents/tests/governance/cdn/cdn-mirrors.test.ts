// @contexto INDICE.md · agents/tests/README.md
/**
 * cdn-mirrors.test.ts — espejos viven en cdn-ref; el panel CDN es loader copy-paste.
 *
 *   deno test -A --no-check tests/cdn-mirrors.test.ts
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });


const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// WHAT: la URL de Pages ya no está escrita literal en cdn-ref.ts (sale de
// GH_REPO: el repo desde el que corre el módulo, o Jeff-Aporta/is-webcomponents por
// defecto). Se afirma sobre lo que devuelven las funciones exportadas.
test('cdn-ref declara jsDelivr + GitHub Pages', async () => {
  const ref = await import('../../../../src/core/app/cdn-ref.ts');
  const ids = ref.MIRRORS.map((m) => m.id);
  assert.ok(ids.includes('jsdelivr') && ids.includes('pages'), `MIRRORS: ${ids}`);
  assert.equal(ref.pagesBase(), 'https://jeff-aporta.github.io/is-webcomponents/dist/cdn');
  const bases = ref.fallbackBases('abc123');
  assert.equal(bases[0], 'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@abc123/dist/cdn');
  assert.equal(bases.at(-1), 'https://jeff-aporta.github.io/is-webcomponents/dist/cdn');
});

// WHAT (D8): el host de arranque solo es jsDelivr@sha si el loader vino de jsDelivr o githack.
// Desde Pages/local/file:/vendor copiado prefiere su carpeta (self): Pages no depende de que el
// SHA quemado exista en GitHub (pasó con `dd1bc805`, reescrito → galería muerta).
test('esOrigenCdn: jsDelivr y githack sí; Pages, localhost, file: y otros no', async () => {
  const { esOrigenCdn } = await import('../../../../src/core/app/cdn-ref.ts');
  assert.equal(esOrigenCdn('https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@abc1234/dist/cdn/core/loader.min.js'), true);
  assert.equal(esOrigenCdn('https://raw.githack.com/Jeff-Aporta/is-webcomponents/abc1234/dist/cdn/core/loader.min.js'), true);
  assert.equal(esOrigenCdn('https://jeff-aporta.github.io/is-webcomponents/dist/cdn/core/loader.min.mjs'), false);
  assert.equal(esOrigenCdn('http://localhost:4305/dist/cdn/core/loader.min.mjs'), false);
  assert.equal(esOrigenCdn('file:///D:/app/vendor/iswc/core/loader.min.mjs'), false);
  assert.equal(esOrigenCdn('https://mi-app.example/vendor/iswc/core/loader.min.mjs'), false);
  assert.equal(esOrigenCdn('no es url'), false);
});

test('loader: BOOT_HOST decide por esOrigenCdn(import.meta.url); fuera de CDN host=null y preferSelf', async () => {
  const code = await readFile(join(raiz, 'src/cdn/loader.ts'), 'utf8');
  assert.match(code, /const BOOT_HOST = \(esOrigenCdn\(import\.meta\.url\) && BOOT_PIN\)/);
  assert.doesNotMatch(code, /isLocalKitRoot/);
  const g = globalThis as Record<string, unknown>;
  g.__IS_LOADER_CATALOG__ ??= { tags: {}, categories: {}, aliases: {} };
  g.__IS_ASSET_HASHES__ ??= {};
  g.__IS_BUILD_SHA__ ??= 'test';
  // En los tests el loader corre desde file: → origen no CDN.
  const { iswcLoader: L } = await import('../../../../src/cdn/loader.ts');
  assert.equal(L.host, null, 'file: no fuerza jsDelivr');
  const bases = await L.listBases();
  const propia = /\/core\/$/.test(L.selfBase) ? new URL('../', L.selfBase).href : L.selfBase;
  assert.equal(bases[0], propia, 'primera base = su propia carpeta (self)');
  assert.ok(bases.slice(1).some((b) => /cdn\.jsdelivr\.net/.test(b)), 'espejos siguen como fallback');
});

// El <iswc-cdn-snippet> (loader copy-paste, L.load del tag, sin radio de alcance, sin mirrors ni
// all.min) ya NO vive en el núcleo: lo publica la LIB `iswc-ui` (protocolo 17). Su contrato lo
// vigila la LIB; en el núcleo, el panel que lo monta (`agents/scripts/dev/cdn-panel.js`) se vigila en
// `llm-links` (le pasa los enlaces por `config`).

test('listSources expone ambos espejos', async () => {
  const src = await readFile(join(raiz, 'src/utils/cdn-sources.ts'), 'utf8');
  assert.match(src, /MIRRORS/);
  assert.match(src, /listSources/);
});

export default list();
