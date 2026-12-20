// @contexto INDICE.md · agents/tests/README.md
/**
 * Ningún archivo de código en src/ ni en dist/ guarda marcas de conflicto de merge.
 * Un chunk de dist con `<<<<<<<<` rompe la carga entera del kit por CDN (SyntaxError en el navegador).
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const EXT = new Set(['.mjs', '.js', '.ts', '.css', '.scss', '.json', '.html']);
const MARCA = /^(<{7,}|>{7,})(\s|$)/m;

async function* archivos(dir: string): AsyncGenerator<string> {
  let entradas;
  try { entradas = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entradas) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const ruta = join(dir, e.name);
    if (e.isDirectory()) yield* archivos(ruta);
    else if (EXT.has(extname(e.name))) yield ruta;
  }
}

test('src/ y dist/ sin marcas de conflicto de merge', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(dirname(here)));
  const malos: string[] = [];
  for (const base of ['src', 'dist']) {
    for await (const f of archivos(join(root, base))) {
      if (MARCA.test(await readFile(f, 'utf8'))) malos.push(relative(root, f).replaceAll('\\', '/'));
    }
  }
  assert.deepEqual(malos, [], `marcas de conflicto en: ${malos.join(', ')}`);
});

export default lista();
