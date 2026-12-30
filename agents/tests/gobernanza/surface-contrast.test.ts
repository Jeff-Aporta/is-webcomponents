// @contexto INDICE.md · agents/tests/README.md
/**
 * Superficies: el texto de cada superficie sale de SU fondo (`@mixin superficie`, bg2font) y contrasta
 * en los 4 modos (dark, light, dark+panda, light+panda) para página, papel, papel elevado y barra.
 *   1. Contraste AA (≥ 4.5) de texto, suave, tenue y marca en todas las paletas × modos × superficies.
 *   2. El mixin SCSS usa los mismos porcentajes que la matemática JS (SURFACE_MIX) y bg2font.
 *      Se cumple con CUALQUIER marca sobria, no solo con las del catálogo: las paletas de los plugins también cuentan.
 *   3. is-base aplica la superficie al body (con data-theme) y ofrece data-iswc-surface; papel la incluye.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { PALETTES, checkSurfaceContrast, SURFACE_MIX, SURFACE_PAIRS, BG2FONT_UMBRAL, BG2FONT_CROMA, bg2fontRgb, resolvePalette, contrastRatio, familyText, solidFill, hslToRgb } from '../../../src/styles/palette-build.ts';
import { fillCss } from '../../../src/styles/color-tokens.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const root = join(import.meta.dirname ?? '.', '..', '..', '..');
const leer = (r: string) => readFileSync(join(root, r), 'utf8');

test('superficies: contraste AA en todas las paletas × 4 modos × página/papel/barra', () => {
  const { checked, failures } = checkSurfaceContrast();
  assert.equal(checked, PALETTES.length * 4 * 4 * SURFACE_PAIRS.length);
  assert.deepEqual(failures.map((f) => `${f.palette} ${f.modo} ${f.superficie} ${f.fg} ${f.ratio}<${f.min}`), []);
});

test('superficies: contraste AA con cualquier marca sobria, de casi negra a casi blanca', () => {
  const range = (from: number, to: number, step: number) => Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step);
  const grid = range(0, 330, 30).flatMap((h) => [10, 25, 42].flatMap((s) => range(10, 90, 5).map((b) => ({ ...PALETTES[0]!, value: `h${h}-s${s}-b${b}`, h, s: `${s}%`, b: `${b}%` }))));
  const { checked, failures } = checkSurfaceContrast(grid);
  assert.equal(checked, grid.length * 4 * 4 * SURFACE_PAIRS.length);
  assert.deepEqual(failures.slice(0, 5).map((f) => `${f.palette} ${f.modo} ${f.superficie} ${f.fg} ${f.ratio}<${f.min}`), []);
});

test('superficies: el texto de cada familia contrasta sobre el fondo y sobre su propio tinte', () => {
  const css = leer('src/styles/is-base.scss') + leer('src/styles/palettes.scss');
  const named: Record<string, string> = { crimson: '#dc143c' };
  const families = ['success', 'warning', 'danger', 'info'].flatMap((name) =>
    [...css.matchAll(new RegExp(`--iswc-color-${name}: ([^;]+);`, 'g'))].map((m) => ({ name, hex: named[m[1]!] ?? m[1]! })));
  assert.ok(families.length >= 4, 'las cuatro familias tienen su semilla');
  const failures: string[] = [];
  for (const palette of PALETTES) for (const theme of ['light', 'dark'] as const) {
    const set = resolvePalette(palette, theme);
    for (const { name, hex } of families) {
      const color = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
      const text = familyText(set.bg, color);
      for (const base of [set.bg, set['bg-elev']]) for (const tint of [0, 0.18]) {
        const ratio = contrastRatio(text, base.map((v, i) => v * (1 - tint) + color[i]! * tint) as [number, number, number]);
        if (!(ratio >= 4.5)) failures.push(`${palette.value} ${theme} ${name} tinte ${tint}: ${ratio.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(failures.slice(0, 6), []);
});

test('relleno: la letra contrasta sobre cualquier color, de cualquier tono, viveza y claridad', () => {
  const failures: string[] = [];
  for (let h = 0; h < 360; h += 10) for (let s = 0; s <= 100; s += 10) for (let l = 4; l <= 96; l += 2) {
    const { fill, text } = solidFill(hslToRgb(h, s, l));
    const ratio = contrastRatio(fill, text);
    if (!(ratio >= 4.5)) failures.push(`hsl(${h} ${s}% ${l}%): ${ratio.toFixed(2)}`);
  }
  assert.deepEqual([failures.length, failures.slice(0, 6)], [0, []]);
  const mixins = leer('src/styles/_mixins.scss');
  // El mixin compilado es el mismo CSS que el token del botón de marca.
  const scss = "@use 'mixins' as m; a { b: m.fondo-solido(red, 0.1); }";
  const code = `import * as sass from 'sass'; console.log(sass.compileString(${JSON.stringify(scss)}, { loadPaths: [${JSON.stringify(join(root, 'src', 'styles'))}] }).css);`;
  const css = execFileSync(Deno.execPath(), ['eval', '--no-lock', code], { cwd: root, encoding: 'utf8' });
  assert.ok(css.includes(fillCss('red', '0.1')), `el mixin espeja fillCss: ${css}`);
  assert.ok(mixins.includes(`color-mix(in oklab, #{$color} ${SURFACE_MIX.brand * 100}%, var(--iswc-surface-text`), 'tinta espeja la mezcla de la marca');
});

test('relleno: atenuar un color no le cambia el tono, y el que ya contrasta se queda igual', () => {
  const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const failures: string[] = [];
  for (let h = 0; h < 360; h += 10) for (let s = 10; s <= 100; s += 10) for (let l = 10; l <= 90; l += 4) {
    const color = hslToRgb(h, s, l);
    const { fill } = solidFill(color);
    // Atenuar es multiplicar los tres canales lineales por el mismo factor.
    const strongest = color.indexOf(Math.max(...color));
    const factor = linear(fill[strongest]!) / linear(color[strongest]!);
    const drift = Math.max(...color.map((v, i) => Math.abs(linear(fill[i]!) - linear(v) * factor)));
    if (drift > 0.002 || factor > 1.002) failures.push(`hsl(${h} ${s}% ${l}%): ${drift.toFixed(4)}`);
  }
  assert.deepEqual([failures.length, failures.slice(0, 6)], [0, []]);
  const readable = hslToRgb(130, 40, 30);
  assert.deepEqual(solidFill(readable).fill.map(Math.round), readable.map(Math.round));
});

test('superficies: el mixin SCSS espeja SURFACE_MIX y bg2font', () => {
  const mixins = leer('src/styles/_mixins.scss');
  const bloque = mixins.slice(mixins.indexOf('@mixin superficie'), mixins.indexOf('@mixin papel'));
  const pct = (token: string) => Number(bloque.match(new RegExp(`--iswc-${token}:[^;]*?\\s(\\d+)%`))?.[1]) / 100;
  assert.equal(pct('text-soft'), SURFACE_MIX.soft);
  assert.equal(pct('text-dim'), SURFACE_MIX.dim);
  assert.equal(pct('brand-text'), SURFACE_MIX.brand);
  assert.ok(bloque.includes(`--iswc-#{$family}-text: color-mix(in oklab, var(--iswc-color-#{$family}) ${SURFACE_MIX.family * 100}%, var(--iswc-surface-text))`), 'las familias salen del fondo');
  assert.match(bloque, /--iswc-surface-text: #\{bg2font\(var\(--iswc-surface-bg\)\)\}/);
  assert.match(mixins, new RegExp(`--iswc-bg2font-umbral, ${BG2FONT_UMBRAL}`));
  assert.match(leer('src/styles/is-base.scss'), new RegExp(`--iswc-bg2font-umbral: ${BG2FONT_UMBRAL};`));
  const papel = mixins.slice(mixins.indexOf('@mixin papel'));
  assert.match(papel.slice(0, papel.indexOf('\n}')), /@include superficie\(var\(--iswc-paper-bg\)\)/, 'papel termina con superficie');
});

test('superficies: is-base las aplica al body y a data-iswc-surface', () => {
  const css = leer('dist/cdn/is-base.min.css');
  assert.match(css, /:where\(\[data-theme\]\) body,body:where\(\[data-theme\]\),\[data-iswc-surface=page\]\{--iswc-surface-bg: var\(--iswc-bg-page\)/);
  for (const v of ['paper', 'bar', 'custom']) assert.match(css, new RegExp(`\\[data-iswc-surface=${v}\\]\\{`), v);
  assert.ok(!/(^|[},])(html|body)\s*\{[^}]*background/.test(css), 'is-base no pinta el fondo de html/body');
});

test('bg2font: blanco o negro según L y croma, nunca gris (caso delfín)', () => {
  const blanco = [255, 255, 255], negro = [0, 0, 0];
  const delfin = PALETTES.find((p) => p.value === 'delfin')!;
  // La marca de delfín tiene L ≈ 0.649 (pegada al umbral): con la fórmula vieja salía gris oklch(0.51 0 0).
  assert.deepEqual(bg2fontRgb(resolvePalette(delfin, 'light').brand), blanco, 'delfín en claro: blanco sobre su marca');
  assert.deepEqual(bg2fontRgb(resolvePalette(delfin, 'dark').brand), negro, 'delfín en oscuro: la marca se aclara para despegarse del fondo y lleva negro');
  assert.deepEqual(bg2fontRgb([90, 40, 220]), blanco, 'violeta saturado de tono medio: blanco');
  assert.deepEqual(bg2fontRgb([255, 236, 140]), negro, 'amarillo claro: negro');
  assert.deepEqual(bg2fontRgb([128, 128, 128]), blanco, 'gris medio (L≈0.6): blanco');
  assert.deepEqual(bg2fontRgb([200, 200, 200]), negro, 'gris claro: negro');
  const formula = `clamp(0, round(calc((var(--iswc-bg2font-umbral, ${BG2FONT_UMBRAL}) + c * ${BG2FONT_CROMA} - l) * 1000), 1), 1) 0 0)`;
  assert.ok(leer('src/styles/_mixins.scss').includes(formula), '_mixins.scss: bg2font con croma y round()');
  assert.ok(leer('src/styles/palettes.scss').includes(formula), 'palettes.scss: chart-on con la misma fórmula');
});

export default lista();
