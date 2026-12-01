// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * deno-dir.test.ts — las pruebas del gate corren con un `DENO_DIR` escribible.
 *
 * El `localStorage` de Deno es una base SQLite dentro del `DENO_DIR`. Si esa carpeta no se
 * puede escribir (en un VPS la caché del usuario puede ser de solo lectura), las pruebas
 * que guardan estado fallan con «attempt to write a readonly database» o «Permission denied
 * (os error 13)»: es del entorno, no del código. El runner deja el `DENO_DIR` en verde
 * antes de lanzar los archivos de pruebas (que heredan el entorno).
 *
 * Lo que se exige (el QUÉ, no el cómo):
 *   S-DD1 si el `DENO_DIR` actual se puede escribir, se usa tal cual (no se toca nada).
 *   S-DD2 si no se puede, las pruebas reciben uno escribible (dentro del proyecto).
 *
 * Uso: deno task test -- --solo=deno-dir
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { denoDirEscribible } from '../_shared/deno-dir.ts';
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

test('deno-dir: S-DD1 con el DENO_DIR actual escribible no se cambia', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'deno-dir-'));
  const bueno = join(raiz, 'cache');
  mkdirSync(bueno, { recursive: true });
  const antes = process.env['DENO_DIR'];
  process.env['DENO_DIR'] = bueno;
  try {
    assert.equal(denoDirEscribible(raiz), bueno, 'con una caché escribible se usa tal cual');
  } finally {
    if (antes === undefined) delete process.env['DENO_DIR'];
    else process.env['DENO_DIR'] = antes;
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('deno-dir: S-DD2 sin un DENO_DIR escribible, las pruebas reciben uno', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'deno-dir-'));
  const antes = process.env['DENO_DIR'];
  // Una ruta que no existe: no se puede escribir ahi.
  process.env['DENO_DIR'] = join(raiz, 'no-existe');
  try {
    const denoDir = denoDirEscribible(raiz);
    assert.ok(denoDir, 'debería preparar un DENO_DIR escribible');
    assert.equal(escribible(denoDir!), true, 'el DENO_DIR preparado tiene que ser escribible');
  } finally {
    if (antes === undefined) delete process.env['DENO_DIR'];
    else process.env['DENO_DIR'] = antes;
    rmSync(raiz, { recursive: true, force: true });
  }
});

export default lista();
