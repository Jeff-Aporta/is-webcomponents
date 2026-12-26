// @contexto INDICE.md · agents/tests/README.md
/**
 * color-ink.test.ts — la letra calculada desde su fondo siempre se lee (WCAG 4.5:1).
 */
import assert from 'node:assert/strict';
import { colorContrast, contrastFontColor, flattenColors, legibleInk } from '../../../src/core/color.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const GRID = Array.from({ length: 6 ** 3 }, (_v, i) => `#${[i % 6, Math.floor(i / 6) % 6, Math.floor(i / 36)].map((n) => (n * 51).toString(16).padStart(2, '0')).join('')}`);

test('W-INK-01: contrastFontColor llega a 4.5:1 sobre cualquier fondo opaco', () => {
  for (const bg of GRID) assert.ok(colorContrast(contrastFontColor(bg), bg) >= 4.5, `${bg} con ${contrastFontColor(bg)}`);
});

test('W-INK-02: legibleInk respeta la tinta que ya contrasta y corrige la que no', () => {
  assert.equal(legibleInk('#0f172a', '#ffffff'), '#0f172a');
  for (const bg of GRID) for (const ink of ['#35a2d4', '#475569', '#ffffff']) assert.ok(colorContrast(legibleInk(ink, bg), bg) >= 4.5, `${ink} sobre ${bg}`);
});

test('W-INK-03: flattenColors aplica la opacidad de cada capa en rgb(), rgba() y hsla()', () => {
  assert.equal(flattenColors('#000000', 'rgb(255 255 255 / 0.5)'), '#808080');
  assert.equal(flattenColors('#000000', 'rgba(255,255,255,0.5)'), '#808080');
  assert.equal(flattenColors('#ffffff', 'hsla(0,0%,0%,0.5)', 'transparent', 'none'), '#808080');
  assert.equal(flattenColors('#ffffff', 'rgb(10, 20, 30)'), '#0a141e');
});

export default lista();
