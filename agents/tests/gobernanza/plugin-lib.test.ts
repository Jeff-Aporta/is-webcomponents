// @contexto INDICE.md · agents/tests/README.md
/**
 * plugin-lib.test.ts — lo común del build de los kits que son plugins (`src/cdn/build/plugin-lib.ts`).
 *
 * Qué vigila (el QUÉ, no el CÓMO):
 *   P1 El sello del manifiesto cambia con el contenido y solo con él; un archivo que falta se queda como estaba.
 *   P2 Ningún módulo publicado pide `zod` por su nombre; un texto que solo lo menciona no cambia. Sin kit en `deno.json`, error.
 *   P3 El registrador apunta a `src/assets/iconify/` y su hash nuevo llega al mapa, al manifiesto del plugin y a las páginas.
 *   P4 Repetir cualquiera de los tres pasos no cambia ningún byte.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { hashPorRuta } from '../../../src/cdn/build/hash.ts';
import { baseDeIconos, sellarManifiesto, zodPorUrlAbsoluta } from '../../../src/cdn/build/plugin-lib.ts';

const { test, lista, after } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
const BASE = mkdtempSync(join(RAIZ, '.tmp', 'plugin-lib-'));
after(() => rmSync(BASE, { recursive: true, force: true }));

const KIT = 'https://cdn.example/kit/dist/cdn/';
let copias = 0;

/** Un repo de juguete con estos archivos. */
function repo(archivos: Record<string, string>): string {
  const raiz = join(BASE, String(copias++));
  for (const [ruta, texto] of Object.entries({ 'deno.json': JSON.stringify({ imports: { '@jeff-aporta/iswc-base/': KIT } }), ...archivos })) {
    mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
    writeFileSync(join(raiz, ruta), texto);
  }
  return raiz;
}
const lee = (raiz: string, ruta: string): string => readFileSync(join(raiz, ruta), 'utf8');
const fichas = (raiz: string): string[] => (JSON.parse(lee(raiz, 'view/demo/manifest.json')) as { file: string }[]).map((f) => f.file);

test('P1 el sello del manifiesto sigue al contenido', () => {
  const raiz = repo({
    'view/demo/manifest.json': JSON.stringify([{ tag: 'a', file: './a.json?v=viejo' }, { tag: 'b', file: './falta.json' }]),
    'view/demo/a.json': '{"x":1}',
  });
  sellarManifiesto(raiz);
  const [primero, falta] = fichas(raiz);
  assert.match(primero ?? '', /^\.\/a\.json\?v=[0-9a-f]{8}$/);
  assert.equal(falta, './falta.json');
  const texto = lee(raiz, 'view/demo/manifest.json');
  sellarManifiesto(raiz);
  assert.equal(lee(raiz, 'view/demo/manifest.json'), texto, 'P4: repetir no cambia nada');
  writeFileSync(join(raiz, 'view/demo/a.json'), '{"x":2}');
  sellarManifiesto(raiz);
  assert.notEqual(fichas(raiz)[0], primero);
});

test('P2 zod se pide por la URL del kit', () => {
  const raiz = repo({
    'dist/cdn/js/a.min.mjs': `import{z}from"zod";import'zod';const t="usa zod";import x from"zod-extra";`,
    'dist/cdn/js/hondo/b.min.mjs': `export const b=1;`,
  });
  zodPorUrlAbsoluta(raiz);
  const esperado = `import{z}from"${KIT}lib/zod.min.mjs";import'${KIT}lib/zod.min.mjs';const t="usa zod";import x from"zod-extra";`;
  assert.equal(lee(raiz, 'dist/cdn/js/a.min.mjs'), esperado);
  assert.equal(lee(raiz, 'dist/cdn/js/hondo/b.min.mjs'), `export const b=1;`);
  zodPorUrlAbsoluta(raiz);
  assert.equal(lee(raiz, 'dist/cdn/js/a.min.mjs'), esperado, 'P4: repetir no cambia nada');
  writeFileSync(join(raiz, 'deno.json'), '{}');
  assert.throws(() => zodPorUrlAbsoluta(raiz), /no mapea/);
});

test('P3 la base de los íconos y su hash nuevo', () => {
  const nombre = 'xxLoader.min.mjs';
  const raiz = repo({
    [`dist/cdn/${nombre}`]: `const i="assets/iconify/";`,
    'dist/cdn/asset-hashes.json': JSON.stringify({ files: { [nombre]: 'viejo0', 'otro.mjs': 'igual0' } }),
    'dist/cdn/plugin.json': JSON.stringify({ id: 'xx', hashes: { [nombre]: 'viejo0' } }),
    'view/demo/index.html': `<script src="../../dist/cdn/${nombre}?v=viejo0"></script><script src="otro.mjs?v=igual0"></script>`,
  });
  baseDeIconos(raiz, 'xx');
  const registrador = lee(raiz, `dist/cdn/${nombre}`);
  const hash = hashPorRuta(nombre, registrador);
  assert.equal(registrador, `const i="src/assets/iconify/";`);
  assert.deepEqual(JSON.parse(lee(raiz, 'dist/cdn/asset-hashes.json')), { files: { [nombre]: hash, 'otro.mjs': 'igual0' } });
  assert.deepEqual(JSON.parse(lee(raiz, 'dist/cdn/plugin.json')), { id: 'xx', hashes: { [nombre]: hash } });
  assert.equal(lee(raiz, 'view/demo/index.html'), `<script src="../../dist/cdn/${nombre}?v=${hash}"></script><script src="otro.mjs?v=igual0"></script>`);
  baseDeIconos(raiz, 'xx');
  assert.equal(lee(raiz, `dist/cdn/${nombre}`), registrador, 'P4: repetir no cambia nada');
});

test('sin registrador ni manifiesto no hace nada', () => {
  const raiz = repo({});
  sellarManifiesto(raiz);
  baseDeIconos(raiz, 'xx');
});

export default lista();
