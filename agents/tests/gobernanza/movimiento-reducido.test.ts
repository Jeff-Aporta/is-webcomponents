// @contexto INDICE.md · agents/tests/README.md
/**
 * Movimiento (agents/specs/diseno.md §4): con `prefers-reduced-motion: reduce` ningún efecto decorativo anima.
 * Cada hoja del SCSS de `src/` que declara una animación dice qué pasa con reducción de movimiento (la apaga, la
 * deja quieta, la frena si es un indicador de estado, o solo anima con `no-preference`).
 * Auditoría de cualquier repo: agents/scripts/movimiento-reducido.mjs <raiz>.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
// @ts-ignore: módulo .mjs sin tipos
import { sinReduccion } from '../../scripts/movimiento-reducido.mjs';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const root = join(import.meta.dirname ?? '.', '..', '..', '..');

function* scss(dir: string): Generator<string> {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e.startsWith('.') || e === 'vendor') continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* scss(p);
    else if (e.endsWith('.scss')) yield p;
  }
}

test('movimiento: con reducción de movimiento ninguna animación del kit queda sin respuesta', () => {
  const malos: string[] = [];
  for (const f of scss(join(root, 'src'))) {
    const linea = sinReduccion(readFileSync(f, 'utf8'));
    if (linea) malos.push(`${relative(root, f).replaceAll('\\', '/')}:${linea}`);
  }
  assert.deepEqual(malos, [], 'cada animación necesita su @media (prefers-reduced-motion: reduce) (specs/diseno.md §4)');
});

test('movimiento: el guardián distingue una animación sin respuesta de una que la tiene', () => {
  assert.equal(sinReduccion('a { animation: x 1s infinite; }'), 1);
  assert.equal(sinReduccion('a { animation: x 1s infinite; @media (prefers-reduced-motion: reduce) { animation: none; } }'), null);
  assert.equal(sinReduccion('@media (prefers-reduced-motion: no-preference) { a { animation: x 1s; } }'), null);
  assert.equal(sinReduccion('a { animation: none; }'), null);
  assert.equal(sinReduccion('/* animation: x 1s; */ a { color: red; }'), null);
});

export default lista();
