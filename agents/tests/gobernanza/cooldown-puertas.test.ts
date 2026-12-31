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
function files(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    if (SALTAR.has(n) || n.startsWith('.')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { files(p, out); continue; }
    if (/\.(ts|mts|mjs|js|md|json)$/.test(n)) out.push(p);
  }
  return out;
}

/** Las puertas que no pueden quedar: nombres de variable, opción o función para apagar el cooldown. */
const GATES = ['COOLDOWN_SUELTA', 'createTestCooldown', 'sueltaCooldown', 'sinCooldown', 'TEST_COOLDOWN_DB', 'test-cooldown.json'];

test('cooldown: P1 no queda ninguna puerta para saltarse el cooldown', () => {
  const bad: string[] = [];
  for (const p of files(KIT)) {
    const rel = relative(KIT, p).replaceAll('\\', '/');
    if (rel === ESTE) continue;
    const code = readFileSync(p, 'utf8');
    for (const gate of GATES) {
      if (code.includes(gate)) bad.push(`${rel}: ${gate}`);
    }
  }
  assertEquals(bad, [], `puertas vivas del cooldown:\n${bad.join('\n')}`);
});

test('cooldown: P2 las banderas viejas solo se nombran para explicar que paran la corrida', () => {
  const bad: string[] = [];
  for (const p of files(KIT)) {
    const rel = relative(KIT, p).replaceAll('\\', '/');
    if (rel === ESTE) continue;
    const code = readFileSync(p, 'utf8');
    if (!code.includes('--sin-cooldown') && !code.includes('TEST_COOLDOWN=0')) continue; // solo se nombran para explicar que la corrida se rechaza
    if (!/no se salta/i.test(code)) bad.push(rel);
  }
  assertEquals(bad, [], `se nombran sin explicar que paran la corrida:\n${bad.join('\n')}`);
});

test('cooldown: P3 la memoria la guarda el plugin: el corredor no escribe JSON ni SQL a mano', () => {
  const shared = files(join(KIT, 'src', 'vendor-distributions', 'shared', 'testing'));
  assert(shared.length > 0, 'P3 hay ficheros del corredor');
  for (const p of shared) {
    const code = readFileSync(p, 'utf8');
    const rel = relative(KIT, p).replaceAll('\\', '/');
    assert(!/INSERT\s+INTO|CREATE\s+TABLE|SELECT\s+/i.test(code), `P3 ${rel} escribe SQL a mano`);
    assert(!/writeFileSync|writeFile\(/.test(code), `P3 ${rel} escribe ficheros (la memoria la guarda el plugin)`);
  }
  const plugin = files(join(KIT, 'agents', 'plugins', 'iswc-salud'));
  assert(plugin.length > 0, 'P3 el plugin existe');
  for (const p of plugin) {
    const code = readFileSync(p, 'utf8');
    const rel = relative(KIT, p).replaceAll('\\', '/');
    assert(!/INSERT\s+INTO|CREATE\s+TABLE|SELECT\s+/i.test(code), `P3 ${rel} escribe SQL a mano`);
  }
});

test('cooldown: P4 ninguna prueba cambia COOLDOWN_DIR a nivel de modulo', () => {
  // El runner importa TODOS los archivos de prueba para armar la lista: si uno de ellos cambia el entorno
  // al importarse, mueve la memoria del gate entero (la pausa no se guarda donde debe).
  const bad: string[] = [];
  for (const p of files(join(KIT, 'agents', 'tests'))) {
    if (!p.endsWith('.test.ts')) continue;
    const rel = relative(KIT, p).replaceAll('\\', '/');
    readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
      if (/^\S/.test(line) && /COOLDOWN_DIR/.test(line) && /env\.(set|delete)/.test(line)) bad.push(`${rel}:${i + 1}`);
    });
  }
  assertEquals(bad, [], `COOLDOWN_DIR a nivel de modulo (mueve la memoria del gate):\n${bad.join('\n')}`);
});

export default lista();
