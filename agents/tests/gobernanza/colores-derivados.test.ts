// @contexto INDICE.md · agents/tests/README.md
/**
 * Estándar de color: en el SCSS de `src/` ningún color va quemado. Todo sale de la paleta como
 * variación `oklch(from …)` / `hsl(from …)` / `rgb(from …)` (luz, croma, giro de tono, alpha).
 * Fuera: las semillas `--iswc-color-<semantico>`, las máscaras, `@supports` y los comentarios.
 * Auditoría y arreglo: agents/scripts/colores-derivados.mjs (`--fix` convierte al mismo color).
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
// @ts-ignore: módulo .mjs sin tipos
import { quemados, derivado } from '../../scripts/colores-derivados.mjs';

const { test, lista } = coleccionPruebas({ categoria: 'how' });
const root = join(import.meta.dirname ?? '.', '..', '..', '..');

function* scss(dir: string): Generator<string> {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e.startsWith('.') || e === 'vendor') continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* scss(p);
    else if (e.endsWith('.scss')) yield p;
  }
}

test('colores: el SCSS de src/ no tiene colores quemados', () => {
  const malos: string[] = [];
  for (const f of scss(join(root, 'src'))) {
    for (const q of quemados(readFileSync(f, 'utf8'))) malos.push(`${relative(root, f).replaceAll('\\', '/')}:${q.linea} ${q.literal}`);
  }
  assert.deepEqual(malos, [], 'arreglo: deno run -A agents/scripts/colores-derivados.mjs . --fix');
});

test('colores: el guardián detecta los quemados y respeta las excepciones', () => {
  const lits = (s: string) => quemados(s).map((q: { literal: string }) => q.literal);
  assert.deepEqual(lits('a { color: #fff; background: rgb(0 0 0 / 5%); border-color: white; }'), ['#fff', 'rgb(0 0 0 / 5%)', 'white']);
  assert.deepEqual(lits('a { color: hsl(200 50% 40%); }'), ['hsl(200 50% 40%)']);
  assert.deepEqual(lits('  --iswc-color-success: #40c057;'), [], 'semilla');
  assert.deepEqual(lits('a { mask: linear-gradient(black, transparent); }'), [], 'máscara');
  assert.deepEqual(lits('a { color: rgb(from var(--iswc-accent) r g b / 18%); white-space: nowrap; }'), [], 'relativo y white-space');
  assert.deepEqual(lits('/* contra white/black */ a { color: currentColor; }'), [], 'comentario');
  assert.deepEqual(lits('@supports (color: contrast-color(red)) {'), [], '@supports');
  assert.deepEqual(lits(':host([color="red"]) { color: var(--iswc-text); }'), [], 'valor de atributo');
});

test('colores: la conversión escribe el mismo color como variación del neutral', () => {
  assert.equal(derivado('#fff'), 'oklch(from var(--iswc-color-neutral) 1 0 0)');
  assert.equal(derivado('black'), 'oklch(from var(--iswc-color-neutral) 0 0 0)');
  assert.equal(derivado('rgb(0 0 0 / 25%)'), 'oklch(from var(--iswc-color-neutral) 0 0 0 / 25%)');
  assert.match(derivado('#0b0d10'), /^oklch\(from var\(--iswc-color-neutral\) 0\.158\d* 0\.00\d+ 25\d\.\d\)$/);
});

export default lista();
