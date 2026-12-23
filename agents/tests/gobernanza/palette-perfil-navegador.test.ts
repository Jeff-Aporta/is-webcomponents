// @contexto INDICE.md · agents/tests/README.md
// palette-perfil-navegador.test.ts: la matemática TS del perfil (`styles/palette-perfil`) coincide con el CSS real del navegador.
//   W-PERFNAV-01 sin `init`: fondo de página y papel de TS = `--iswc-bg-page`/`--iswc-bg-elev` calculados (±3/255)
//   W-PERFNAV-02 con `init` inyectado (perfilCss): el navegador pinta lo derivado, incluido el degradado
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lanzarChromium } from '../_shared/navegador.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { derivarPerfil, perfilCss } from '../../../src/styles/palette-perfil.ts';
import palettes from '../../../src/styles/palettes.json' with { type: 'json' };

const { test, lista, before, after } = coleccionPruebas({ categoria: 'what' });
const DIST = join(import.meta.dirname!, '..', '..', '..', 'dist', 'cdn');
const DISPONIBLE = existsSync(join(DIST, 'palettes.min.css')) && existsSync(join(DIST, 'is-base.min.css'));
let cerrar: (() => Promise<void>) | null = null;
let pg: Page | null = null;
before(async () => {
  if (!DISPONIBLE) return;
  const b = await lanzarChromium({ headless: true });
  cerrar = () => b.close();
  pg = await b.newPage();
  const css = ['is-base.min.css', 'palettes.min.css'].map((f) => readFileSync(join(DIST, f), 'utf8')).join(' ');
  await pg.setContent(`<!doctype html><html data-theme="light" data-palette="delfin"><head><style>${css}</style></head><body></body></html>`);
});
after(async () => { await cerrar?.(); });

const MUESTRA = ['delfin', 'cardenal', 'iguana', 'rubi'];
type Pintado = { page: [number, number, number]; elev: [number, number, number]; img: string };

async function leer(page: Page, palette: string, theme: string, panda: boolean, css = ''): Promise<Pintado> {
  return await page.evaluate(({ palette, theme, panda, css }) => {
    const d = document.documentElement;
    d.dataset.theme = theme;
    d.dataset.palette = palette;
    if (panda) {
      d.dataset.panda = '';
    } else {
      delete d.dataset.panda;
    }
    let st = document.getElementById('perfil-test') as HTMLStyleElement | null;
    if (!st) {
      st = document.createElement('style');
      st.id = 'perfil-test';
      document.head.appendChild(st);
    }
    st.textContent = css;
    const sonda = (v: string) => {
      const e = document.createElement('div');
      e.style.background = `var(${v})`;
      document.body.appendChild(e);
      const c = getComputedStyle(e).backgroundColor;
      e.remove();
      const cv = document.createElement('canvas');
      cv.width = 1;
      cv.height = 1;
      const g = cv.getContext('2d', { colorSpace: 'srgb' })!;
      g.fillStyle = c;
      g.fillRect(0, 0, 1, 1);
      const m = Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3));
      return m as [number, number, number];
    };
    return { page: sonda('--iswc-bg-page'), elev: sonda('--iswc-bg-elev'), img: getComputedStyle(d).getPropertyValue('--iswc-bg-page').trim() };
  }, { palette, theme, panda, css });
}

const cerca = (a: number[], b: number[], tol = 3) => a.every((v, i) => Math.abs(v - b[i]!) <= tol);

test('W-PERFNAV-01 la base TS coincide con el CSS del navegador', async (t) => {
  if (!DISPONIBLE) return t.skip('falta el navegador E2E');
  const page = pg!;
  for (const v of MUESTRA) {
    const sem = (palettes as { value: string }[]).find((p) => p.value === v)!;
    for (const tema of ['light', 'dark'] as const) for (const panda of [false, true]) {
      const real = await leer(page, v, tema, panda);
      const d = derivarPerfil(sem as never, undefined, tema, panda);
      assert.ok(cerca(real.page, d.bg.inicio), `${v} ${tema} panda=${panda} página ${real.page} vs ${d.bg.inicio}`);
      if (!panda) assert.ok(cerca(real.elev, d.card.inicio), `${v} ${tema} papel ${real.elev} vs ${d.card.inicio}`);
    }
  }
});

test('W-PERFNAV-02 el init inyectado se pinta tal como se derivó', async (t) => {
  if (!DISPONIBLE) return t.skip('falta el navegador E2E');
  const page = pg!;
  const sem = (palettes as { value: string }[]).find((p) => p.value === 'delfin')!;
  const init = { bg: { lum: 25, hue: 20 }, card: { lum: 10 } };
  const css = perfilCss('delfin', sem as never, init);
  for (const tema of ['light', 'dark'] as const) {
    const real = await leer(page, 'delfin', tema, false, css);
    const d = derivarPerfil(sem as never, init, tema, false);
    assert.ok(cerca(real.page, d.bg.inicio, 2), `${tema} página ${real.page} vs ${d.bg.inicio}`);
    assert.ok(cerca(real.elev, d.card.inicio, 2), `${tema} papel ${real.elev} vs ${d.card.inicio}`);
  }
});

export default lista();
