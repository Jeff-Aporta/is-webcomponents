// @contexto INDICE.md · agents/tests/README.md
/**
 * imports-publicados.test.ts — GUARDIÁN de las rutas que el kit PUBLICA para sus consumidores.
 *
 * Un plugin (o una app) importa el kit por alias (`@jeff-aporta/iswc-base/<ruta>`) y su build lo
 * reescribe a la URL del pin (`<cdn><ruta>`). Si el kit no publica esa ruta, el CDN responde 404 y el
 * módulo que lo importaba no carga: pasó con `styles/palette-build.js` y `styles/palette-registry.js`
 * (rompieron `<iswc-palette-selector>`) y con `previews/_kit/render.js` y `cdn/collect-iswc-tags.js`.
 *
 *   (a) el kit publica los módulos que sus consumidores piden (`MODULOS_CONSUMIDOR`) y existen en dist/cdn;
 *   (b) ningún módulo publicado del kit pide (por URL o por alias) una ruta que el propio kit no publica;
 *   (c) el guardián `verificar-imports-publicados.ts` DETECTA un import roto (con un fixture) y no
 *       marca como rota una ruta que sí existe (el guardián no miente).
 *
 * Herramienta: `src/cdn/build/verificar-imports-publicados.ts` (publicada en `dist/cdn/build/`).
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { MODULOS_CONSUMIDOR } from '../../../src/cdn/build/bundle-kit.ts';
import { rutasDeUnArchivo, verificar } from '../../../src/cdn/build/verificar-imports-publicados.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const DIST = join(RAIZ, 'dist', 'cdn');

test('gobernanza/imports-publicados: el kit publica los módulos que piden sus consumidores', () => {
  if (!existsSync(DIST)) return;
  for (const [fuente, salida] of MODULOS_CONSUMIDOR) {
    assert.ok(existsSync(join(RAIZ, fuente)), `falta la fuente ${fuente}`);
    const publicado = join(DIST, `${salida}.mjs`);
    assert.ok(existsSync(publicado), `el kit no publica ${salida}.mjs (un import por alias sería un 404)`);
  }
});

test('gobernanza/imports-publicados: ningún módulo publicado pide una ruta que el kit no publica', async () => {
  if (!existsSync(DIST)) return;
  const informe = await verificar(DIST, { kit: DIST, baseAlias: '' });
  const rotas = informe.rotas.map((r) => `${r.ruta} (${r.usos.join(', ')})`);
  assert.deepEqual(rotas, [], `imports a rutas no publicadas:\n${rotas.join('\n')}`);
});

test('gobernanza/imports-publicados: el guardián detecta un import roto y no inventa rotas', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'iswc-rutas-'));
  const kit = join(tmp, 'kit');
  const dist = join(tmp, 'dist');
  // El kit (fixture): publica `core/ok.min.mjs` y NO `core/roto.min.mjs`.
  mkdirSync(join(kit, 'core'), { recursive: true });
  mkdirSync(join(dist, 'js'), { recursive: true });
  writeFileSync(join(kit, 'core', 'ok.min.mjs'), 'export const ok = 1;\n');
  // El consumidor: importa una ruta que existe y otra que no.
  writeFileSync(
    join(dist, 'js', 'app.min.mjs'),
    'import "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@0123456789abcdef0123456789abcdef01234567/dist/cdn/core/ok.min.mjs";\n' +
      'import "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@0123456789abcdef0123456789abcdef01234567/dist/cdn/core/roto.min.mjs";\n',
  );
  const informe = await verificar(dist, { kit });
  assert.equal(informe.rutas, 2, 'deben verse las dos rutas del import');
  assert.deepEqual(informe.rotas.map((r) => r.ruta), ['core/roto.min.mjs'], 'solo la ruta que no existe se marca rota');
  assert.deepEqual(informe.rotas[0]!.usos, ['js/app.min.mjs'], 'el informe dice qué archivo la pide');
});

test('gobernanza/imports-publicados: el guardián lee las rutas del alias y de la URL del CDN', () => {
  const rutas = rutasDeUnArchivo(
    'import "@jeff-aporta/iswc-base/core/dom.min.mjs";\nimport "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@0123456789abcdef0123456789abcdef01234567/dist/cdn/lib/zod.min.mjs";\n',
    'https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@0123456789abcdef0123456789abcdef01234567/dist/cdn/',
  );
  assert.deepEqual(rutas.sort(), ['core/dom.min.mjs', 'lib/zod.min.mjs']);
});

export default lista();
