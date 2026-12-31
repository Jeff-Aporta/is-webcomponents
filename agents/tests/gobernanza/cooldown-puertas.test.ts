// @contexto INDICE.md · agents/tests/README.md
// cooldown-puertas.test.ts — guardián: en el kit NO hay ninguna forma de saltarse el cooldown.
//   P1 ninguna puerta quedó viva: ni variable, ni opción, ni función suelta.
//   P2 las banderas viejas solo se nombran para explicar que paran la corrida.
//   P3 la memoria es del plugin (SQLite): el corredor no escribe JSON ni SQL a mano.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const KIT = join(import.meta.dirname!, '..', '..', '..');
const ESTE = relative(KIT, import.meta.filename!).replaceAll('\\', '/');
const SALTAR = new Set(['node_modules', 'dist', 'vendor', '.git', '.tmp']);

/** Los ficheros del repo que se miran (nada de generados ni de carpetas ocultas). */
function archivos(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    if (SALTAR.has(n) || n.startsWith('.')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { archivos(p, out); continue; }
    if (/\.(ts|mts|mjs|js|md|json)$/.test(n)) out.push(p);
  }
  return out;
}

/** Las puertas que no pueden quedar: nombres de variable, opción o función para apagar el cooldown. */
const PUERTAS = ['COOLDOWN_SUELTA', 'createTestCooldown', 'sueltaCooldown', 'sinCooldown', 'TEST_COOLDOWN_DB', 'test-cooldown.json'];

test('cooldown: P1 no queda ninguna puerta para saltarse el cooldown', () => {
  const malos: string[] = [];
  for (const p of archivos(KIT)) {
    const rel = relative(KIT, p).replaceAll('\\', '/');
    if (rel === ESTE) continue;
    const codigo = readFileSync(p, 'utf8');
    for (const puerta of PUERTAS) {
      if (codigo.includes(puerta)) malos.push(`${rel}: ${puerta}`);
    }
  }
  assertEquals(malos, [], `puertas vivas del cooldown:\n${malos.join('\n')}`);
});

test('cooldown: P2 las banderas viejas solo se nombran para explicar que paran la corrida', () => {
  const malos: string[] = [];
  for (const p of archivos(KIT)) {
    const rel = relative(KIT, p).replaceAll('\\', '/');
    if (rel === ESTE) continue;
    const codigo = readFileSync(p, 'utf8');
    if (!codigo.includes('--sin-cooldown') && !codigo.includes('TEST_COOLDOWN=0')) continue;
    if (!/no se salta/i.test(codigo)) malos.push(rel);
  }
  assertEquals(malos, [], `se nombran sin explicar que paran la corrida:\n${malos.join('\n')}`);
});

test('cooldown: P3 la memoria la guarda el plugin: el corredor no escribe JSON ni SQL a mano', () => {
  const shared = archivos(join(KIT, 'src', 'vendor-distributions', 'shared', 'testing'));
  assert(shared.length > 0, 'P3 hay ficheros del corredor');
  for (const p of shared) {
    const codigo = readFileSync(p, 'utf8');
    const rel = relative(KIT, p).replaceAll('\\', '/');
    assert(!/INSERT\s+INTO|CREATE\s+TABLE|SELECT\s+/i.test(codigo), `P3 ${rel} escribe SQL a mano`);
    assert(!/writeFileSync|writeFile\(/.test(codigo), `P3 ${rel} escribe ficheros (la memoria la guarda el plugin)`);
  }
  const plugin = archivos(join(KIT, 'agents', 'plugins', 'iswc-salud'));
  assert(plugin.length > 0, 'P3 el plugin existe');
  for (const p of plugin) {
    const codigo = readFileSync(p, 'utf8');
    const rel = relative(KIT, p).replaceAll('\\', '/');
    assert(!/INSERT\s+INTO|CREATE\s+TABLE|SELECT\s+/i.test(codigo), `P3 ${rel} escribe SQL a mano`);
  }
});

export default lista();
