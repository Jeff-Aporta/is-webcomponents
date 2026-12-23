// @contexto INDICE.md · agents/tests/README.md
// agents/tests/gobernanza/palettes-contrast.test.ts
//
// Contrato de las paletas del catálogo (src/styles/palettes.json). El número sale del CATÁLOGO
// (la fuente): el catálogo manda, y el CSS y el `app-init` tienen que coincidir con él.
//   1. palettes.scss es exactamente palettesScss() (lo escribe agents/scripts/gen-palettes.mjs).
//   2. Contraste AA: todas las paletas × claro/oscuro (con panda la página usa el juego contrario, ya cubierto), texto/fondo ≥ 4.5,
//      on-brand/main ≥ 3 (UI y negrita). La matemática espeja las recetas CSS.
//   3. Los nombres viejos de paleta (marcas) no vuelven al CSS ni al catálogo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { MARCA_VIEJA, traeMarcaEjemplo } from './_identidad.mjs';
import { PALETTES, DEFAULT_PALETTE, palettesScss, checkPaletteContrast, PALETTE_FAMILIES } from '../../../src/styles/palette-build.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const root = join(import.meta.dirname ?? '.', '..', '..', '..');
/** El catálogo de paletas (la fuente de verdad): su número, sus valores y sus etiquetas. */
const catalogo = JSON.parse(readFileSync(join(root, 'src', 'styles', 'palettes.json'), 'utf8')) as Array<{ value: string; label: string }>;
/** Cuántas paletas hay (del catálogo). */
const TOTAL = catalogo.length;

test('palettes: las paletas del catalogo tienen valores unicos, familia valida y delfin por defecto', () => {
  assert.equal(PALETTES.length, TOTAL);
  assert.equal(new Set(PALETTES.map((p) => p.value)).size, TOTAL);
  const familias = new Set(PALETTE_FAMILIES.map((f) => f.value));
  for (const p of PALETTES) {
    assert.match(p.value, /^[a-z]+$/, `${p.value}: slug sin tildes`);
    assert.ok(familias.has(p.family), `${p.value}: familia ${p.family}`);
    assert.ok(p.origin && p.mood, `${p.value}: origen y ánimo`);
  }
  assert.equal(DEFAULT_PALETTE, 'delfin');
  assert.equal(PALETTES[0].value, 'delfin');
});

test('palettes: core/app-init reconoce las del kit sin lista fija (esPaleta lee palettes.json y el catalogo unico)', async () => {
  const init = await import('../../../src/core/app-init.ts');
  assert.equal((init as Record<string, unknown>).PALETAS, undefined, 'app-init ya no exporta una lista fija de paletas');
  for (const p of PALETTES) assert.ok(init.esPaleta(p.value), `${p.value} debe ser paleta`);
  assert.equal(init.esPaleta('no-existe-nadie'), false);
});

test('palettes: palettes.scss generado desde palettes.json', () => {
  const actual = readFileSync(join(root, 'src', 'styles', 'palettes.scss'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(actual, palettesScss(), 'palettes.scss desactualizado: deno run -A --no-check agents/scripts/gen-palettes.mjs');
});

test('palettes: contraste AA en todas las paletas × claro/oscuro × panda', () => {
  const { checked, failures } = checkPaletteContrast();
  // 15 pares del contrato: el de `on-brand` ahora mira la MARCA y hay otro para `brand-strong`.
  assert.equal(checked, TOTAL * 2 * 15);
  assert.deepEqual(failures.map((f) => `${f.palette} ${f.theme}${f.panda ? '+panda' : ''} ${f.fg}/${f.bg} ${f.ratio}<${f.min}`), []);
});

test('palettes: sin nombres de marca en el catálogo de paletas', () => {
  // OJO: los archivos de estilos llevan los tokens `--iswc-*`, que son la marca viva del kit
  // (no un nombre de paleta). Lo que no puede aparecer es una PALETA que se llame como una
  // marca: lo que se mira es el catálogo (id y etiqueta de cada paleta).
  assert.equal(catalogo.length, TOTAL);
  const conMarca = catalogo.filter((p) => MARCA_VIEJA.test(p.value) || MARCA_VIEJA.test(p.label) || traeMarcaEjemplo(p.value) || traeMarcaEjemplo(p.label));
  assert.deepEqual(conMarca.map((p) => p.value), [], 'ninguna paleta se llama como una marca');
});

export default lista();
