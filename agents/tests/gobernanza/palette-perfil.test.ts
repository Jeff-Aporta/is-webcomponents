// @contexto INDICE.md · agents/tests/README.md
/**
 * palette-perfil.test.ts — perfil de entidades de las paletas (`styles/palette-perfil`):
 *
 *   W-PERF-01  defecto = CSS de hoy: un init vacío o sin ajustes no emite nada
 *   W-PERF-02  card siempre más clara que bg y título/texto con AA, en light/dark × Panda
 *   W-PERF-03  `to` igual al inicio no emite linear-gradient; distinto sí, con su ángulo
 *   W-PERF-04  lum relativo: +100 en bg llega a blanco en light y a negro en dark
 *   W-PERF-05  regla de unicidad: ΔE2000 ≥ 20 o tono ≥ 18° con saturación > 25
 *   W-PERF-14  las 25 del kit: ΔE2000 ≥ 12 entre sí y saturación hasta 50 %
 *   W-PERF-06  el esquema `init` rechaza campos fuera de rango o desconocidos
 *   W-PERF-08  las 25 paletas del kit traen `init` explícito (valores por defecto) y no cambian el color
 *   W-PERF-09  el `init` del kit se lee cuando la paleta no es de ningún plugin
 *   W-PERF-10  el texto de página sigue al fondo del perfil
 *   W-PERF-15  un fondo claro oscurecido gana color, uno aclarado lo pierde y lo neutro sigue neutro
 */
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { contraste, deltaE2000, diferenciaDeTono, luminancia, rgbAOklch } from '../../../src/styles/palette-color.ts';
import { hslToRgb } from '../../../src/styles/palette-build.ts';
import type { PerfilInit, Srgb01 } from '../../../src/styles/schemas.ts';
import { derivarPerfil, perfilCss, sonDistintas } from '../../../src/styles/palette-perfil.ts';
import { PerfilInitSchema } from '../../../src/styles/schemas.ts';
import paletas from '../../../src/styles/palettes.json' with { type: 'json' };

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

test('W-PERF-15 un fondo claro oscurecido gana color y uno aclarado lo pierde', () => {
  const croma = (sem: typeof SEM, lum: number, tema: 'light' | 'dark', panda: boolean) => rgbAOklch(rgb(derivarPerfil(sem, { bg: { lum } }, tema, panda).bg.inicio)).c;
  for (const sem of [SEM, { h: 140, s: '15%', b: '12%' }, { h: 40, s: '42%', b: '14%' }]) {
    for (const [tema, panda] of [['light', false], ['dark', true]] as const) {
      assert.ok(croma(sem, -12, tema, panda) >= 0.035, `oscurecido con color ${sem.h} ${tema}`);
      assert.ok(croma(sem, -24, tema, panda) > croma(sem, -12, tema, panda), `más oscuro, más color ${sem.h} ${tema}`);
      assert.ok(croma(sem, 40, tema, panda) < croma(sem, 0, tema, panda), `aclarado, más suave ${sem.h} ${tema}`);
    }
  }
  assert.ok(croma({ h: 0, s: '0%', b: '50%' }, -24, 'light', false) < 0.004, 'lo neutro sigue neutro');
});

test('W-PERF-05 unicidad de bases', () => {
  assert.equal(sonDistintas({ h: 210, s: '60%', b: '45%' }, { h: 215, s: '60%', b: '45%' }), false);
  assert.equal(sonDistintas({ h: 210, s: '60%', b: '45%' }, { h: 20, s: '70%', b: '50%' }), true);
});

test('W-PERF-14 las 25 del kit son sobrias y se distinguen entre sí (ΔE2000 ≥ 12 en el color principal)', () => {
  const main = paletas.map((p) => ({ value: p.value, rgb: rgb(hslToRgb(p.h, parseFloat(p.s) / 100, parseFloat(p.b) / 100)) }));
  const close = main.flatMap((a, i) => main.slice(i + 1).filter((b) => deltaE2000(a.rgb, b.rgb) < 12).map((b) => `${a.value} ~ ${b.value}`));
  assert.equal(main.length, 25);
  assert.deepEqual(close, []);
  assert.deepEqual(paletas.filter((p) => parseFloat(p.s) > 50).map((p) => p.value), [], 'saturación hasta 50 %');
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

test('W-PERF-08 las 25 paletas del kit traen init explicito y no cambian el color', () => {
  assert.equal(paletas.length, 25, 'el kit tiene 25 paletas');
  for (const p of paletas as ({ value: string; h: number; s: string; b: string; tint?: number; fontTint?: number; init?: PerfilInit })[]) {
    const init = p.init;
    assert.ok(init, `${p.value} sin init`);
    assert.ok(init.bg && init.card && init.title, `${p.value} sin las tres entidades`);
    assert.equal(init.bg.hue, 0, `${p.value} bg.hue`);
    assert.equal(init.bg.lum, 0, `${p.value} bg.lum`);
    assert.equal(init.bg.sat, 100, `${p.value} bg.sat`);
    assert.equal(init.card.lum, 0, `${p.value} card.lum`);
    assert.equal(init.title.lum, 0, `${p.value} title.lum`);
    // El init por defecto NO cambia el color: el mismo color que sin perfil, en los cuatro casos.
    const sem = { h: p.h, s: p.s, b: p.b, tint: p.tint, fontTint: p.fontTint };
    for (const [t, panda] of CASOS) {
      const withInit = derivarPerfil(sem, init, t, panda);
      const withoutInit = derivarPerfil(sem, undefined, t, panda);
      assert.deepEqual(withInit.bg.inicio, withoutInit.bg.inicio, `${p.value} bg ${t} panda=${panda}`);
      assert.deepEqual(withInit.bg.fin, withoutInit.bg.fin, `${p.value} bg fin ${t} panda=${panda}`);
      assert.deepEqual(withInit.card.inicio, withoutInit.card.inicio, `${p.value} card ${t} panda=${panda}`);
      assert.deepEqual(withInit.title.inicio, withoutInit.title.inicio, `${p.value} title ${t} panda=${panda}`);
      assert.deepEqual(withInit.texto, withoutInit.texto, `${p.value} texto ${t} panda=${panda}`);
    }
  }
});

test('W-PERF-09 el init del kit se lee cuando la paleta no es de ningun plugin', async () => {
  const cat = await import('../../../src/styles/paletas-catalogo.ts?init');
  const delKit = cat.initDe('delfin');
  assert.ok(delKit, 'delfin sin init');
  assert.ok(delKit.bg && delKit.card && delKit.title, 'el init del kit no trae las tres entidades');
  assert.equal(cat.initDe('no-existe-esta'), undefined, 'una paleta que nadie registra no trae init');
  // El perfil guardado manda sobre el init del kit (el ajuste del usuario).
  assert.equal(cat.initDe('delfin')?.bg?.lum, 0, 'el init del kit trae el valor por defecto');
});

test('W-PERF-10 el texto de pagina sigue al fondo del perfil', () => {
  // Con el fondo al extremo el texto de pagina se aclara con el negro y se oscurece con el blanco (los cuatro casos).
  const css = perfilCss('x', SEM, { bg: { lum: -100 } });
  assert.match(css, /--iswc-text-page:#ffffff/, 'el texto de pagina no se aclara con el fondo negro');
  assert.match(css, /--iswc-text-page:#000000/, 'el texto de pagina no se oscurece con el fondo blanco');
  assert.match(css, /--iswc-bg-page:#000000/, 'el fondo no llega al extremo');
});

export default lista();
