// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * npm-cache.test.ts — las pruebas del gate corren con una caché de npm escribible.
 *
 * La prueba del tarball (`npm pack` + `npm i`) escribe en la caché de npm. Si esa carpeta no
 * se puede escribir (o tiene ficheros de otro usuario), npm falla con «npm error code
 * EACCES» y la prueba sale en rojo: es del entorno, no del código. El runner deja una caché
 * escribible antes de lanzar las pruebas (que heredan el entorno).
 *
 * Lo que se exige (el QUÉ, no el cómo):
 *   S-NP1 con la caché actual escribible no se cambia.
 *   S-NP2 sin una caché escribible, las pruebas reciben una.
 *
 * Uso: deno task test -- --solo=npm-cache
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { npmCacheEscribible } from '../_shared/npm-cache.ts';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

/** ¿Se puede escribir en esta carpeta? (prueba real: un fichero temporal). */
function escribible(dir: string): boolean {
  if (!existsSync(dir)) return false;
  try {
    writeFileSync(join(dir, `.probe-${process.pid}`), 'x');
    return true;
  } catch {
    return false;
  }
}

test('npm-cache: S-NP1 con la caché actual escribible no se cambia', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'npm-cache-'));
  const buena = join(raiz, 'cache');
  mkdirSync(buena, { recursive: true });
  const antes = process.env['npm_config_cache'];
  process.env['npm_config_cache'] = buena;
  try {
    assert.equal(npmCacheEscribible(raiz), buena, 'con una caché escribible se usa tal cual');
  } finally {
    if (antes === undefined) delete process.env['npm_config_cache'];
    else process.env['npm_config_cache'] = antes;
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('npm-cache: S-NP2 sin una caché escribible, las pruebas reciben una', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'npm-cache-'));
  const antes = process.env['npm_config_cache'];
  // Una ruta que no existe: no se puede escribir ahi.
  process.env['npm_config_cache'] = join(raiz, 'no-existe');
  try {
    const cache = npmCacheEscribible(raiz);
    assert.ok(cache, 'debería preparar una caché escribible');
    assert.equal(escribible(cache!), true, 'la caché preparada tiene que ser escribible');
  } finally {
    if (antes === undefined) delete process.env['npm_config_cache'];
    else process.env['npm_config_cache'] = antes;
    rmSync(raiz, { recursive: true, force: true });
  }
});

export default lista();
