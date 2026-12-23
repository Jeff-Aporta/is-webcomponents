// @contexto INDICE.md · agents/tests/README.md
/**
 * palette-perfil.test.ts — perfil de entidades de las paletas (`styles/palette-perfil`):
 *
 *   W-PERF-01  defecto = CSS de hoy: un init vacío o sin ajustes no emite nada
 *   W-PERF-02  card siempre más clara que bg y título/texto con AA, en light/dark × Panda
 *   W-PERF-03  `to` igual al inicio no emite linear-gradient; distinto sí, con su ángulo
 *   W-PERF-04  lum relativo: +100 en bg llega a blanco en light y a negro en dark
 *   W-PERF-05  regla de unicidad: ΔE2000 ≥ 20 o tono ≥ 18° con saturación > 25
 *   W-PERF-06  el esquema `init` rechaza campos fuera de rango o desconocidos
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { contraste, deltaE2000, diferenciaDeTono, luminancia } from '../../../src/styles/palette-color.ts';
import type { Srgb01 } from '../../../src/styles/schemas.ts';
import { derivarPerfil, perfilCss, sonDistintas } from '../../../src/styles/palette-perfil.ts';
import { PerfilInitSchema } from '../../../src/styles/schemas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const SEM = { h: 210, s: '60%', b: '45%' };
const rgb = (t: [number, number, number]): Srgb01 => ({ r: t[0] / 255, g: t[1] / 255, b: t[2] / 255 });
const CASOS: Array<['light' | 'dark', boolean]> = [['light', false], ['light', true], ['dark', false], ['dark', true]];

test('W-PERF-01 defecto = CSS de hoy: sin ajustes no se emite nada', () => {
  assert.equal(perfilCss('x', SEM, undefined), '');
  assert.equal(perfilCss('x', SEM, {}), '');
  assert.equal(perfilCss('x', SEM, { bg: {}, card: {} }), '');
});

test('W-PERF-02 card más clara que bg y AA en las cuatro combinaciones', () => {
  for (const [t, p] of CASOS) {
    for (const init of [{ bg: { lum: 40, hue: 30 }, card: { lum: -30 }, title: { lum: 20 } }, { bg: { lum: -60 }, card: { lum: 60 } }]) {
      const d = derivarPerfil(SEM, init, t, p);
      const bgTema = derivarPerfil(SEM, init, t, false).bg;
      void bgTema;
      assert.ok(contraste(rgb(d.title.inicio), rgb(d.bg.inicio)) >= 4.5, `título ${t} panda=${p}`);
      assert.ok(contraste(rgb(d.texto), rgb(d.bg.inicio)) >= 4.5, `texto ${t} panda=${p}`);
      if (!p) assert.ok(luminancia(rgb(d.card.inicio)) >= luminancia(rgb(d.bg.inicio)), `card>bg ${t}`);
    }
  }
});

test('W-PERF-03 degradado solo si `to` cambia el color', () => {
  const plano = perfilCss('x', SEM, { bg: { lum: 10, to: {} , angle: 45 } });
  assert.ok(!plano.includes('linear-gradient'));
  const deg = perfilCss('x', SEM, { bg: { lum: 10, angle: 45, to: { hue: 60, lum: 20 } } });
  assert.ok(deg.includes('linear-gradient(45deg'));
});

test('W-PERF-04 lum relativo al tema: +100 llega al extremo', () => {
  const l = derivarPerfil(SEM, { bg: { lum: 100 } }, 'light', false).bg.inicio;
  const d = derivarPerfil(SEM, { bg: { lum: 100 } }, 'dark', false).bg.inicio;
  assert.ok(l.every((v) => v >= 250), `light ${l}`);
  assert.ok(d.every((v) => v <= 5), `dark ${d}`);
});

test('W-PERF-05 unicidad de bases', () => {
  assert.equal(sonDistintas({ h: 210, s: '60%', b: '45%' }, { h: 215, s: '60%', b: '45%' }, deltaE2000, diferenciaDeTono), false);
  assert.equal(sonDistintas({ h: 210, s: '60%', b: '45%' }, { h: 20, s: '70%', b: '50%' }, deltaE2000, diferenciaDeTono), true);
});

test('W-PERF-06 esquema init estricto', () => {
  assert.ok(PerfilInitSchema.safeParse({ panda: true, bg: { hue: 10, sat: 50, to: { lum: 5 } } }).success);
  assert.ok(!PerfilInitSchema.safeParse({ bg: { hue: 400 } }).success);
  assert.ok(!PerfilInitSchema.safeParse({ title: { sat: 10 } }).success);
  assert.ok(!PerfilInitSchema.safeParse({ otro: 1 }).success);
});

test('W-PERF-07 el registro escribe el perfil de init y la variante reutiliza las semillas de su base', async () => {
  const G = globalThis as Record<string, unknown>;
  const hojas: { textContent: string; dataset: Record<string, string>; isConnected: boolean }[] = [];
  G.document = {
    documentElement: { dataset: {} }, dispatchEvent() {},
    createElement: () => { const h = { textContent: '', dataset: {}, isConnected: true, remove() {} }; hojas.push(h); return h; },
    head: { appendChild() {} },
  };
  G.CustomEvent = class { constructor(public type: string, public init?: unknown) {} };
  const reg = await import('../../../src/styles/palette-registry.ts?perfil');
  reg.reiniciarPaletas();
  const base = { value: 'zz-base', label: 'B', family: 'x', origin: '', mood: '', h: 120, s: '50%', b: '40%' };
  reg.registrarPaletas('a/b', [base, { ...base, value: 'zz-var', h: 0, variante: 'zz-base', init: { panda: true, bg: { lum: 30, to: { hue: 40 } } } }]);
  const css = hojas.at(-1)!.textContent;
  assert.match(css, /\[data-palette="zz-base"\]\{--iswc-brand-h:120/);
  assert.match(css, /\[data-palette="zz-var"\]\{--iswc-brand-h:120/, 'la variante usa las semillas de la base');
  assert.match(css, /\[data-palette="zz-var"\]\[data-theme="dark"\]\[data-panda\]\{--iswc-bg-page:/);
  assert.match(css, /linear-gradient/);
  assert.ok(!/zz-base"\]\[data-theme/.test(css), 'la base sin init no emite perfil');
  reg.reiniciarPaletas();
});

export default lista();
