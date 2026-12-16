// @contexto INDICE.md · demos/README.md
// quadrant.visual.test.mjs — render + a11y.
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report, checkVisualDeterminista } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/quadrant/quadrant.html`;
const tests = [];

tests.push({
  name: 'render: 6 puntos y 4 cuadrantes en SVG',
  run: async (page) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 'data-quadrant-ready');
    const info = await page.evaluate(() => {
      const q = document.querySelector('iswd-quadrant-chart');
      const sr = q?.shadowRoot;
      return {
        points: sr?.querySelectorAll('[data-point-id]').length ?? 0,
        quadrants: sr?.querySelectorAll('.qd-quadrant').length ?? 0,
        svg: !!sr?.querySelector('svg'),
      };
    });
    assert.ok(info.svg);
    assert.equal(info.points, 6);
    assert.equal(info.quadrants, 4);
    await screenshot(page, 'quadrant-render');
  },
});

tests.push({
  name: 'a11y: SVG accesible',
  run: async (page) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 'data-quadrant-ready');
    const a11y = await page.evaluate(() => {
      const svg = document.querySelector('iswd-quadrant-chart')?.shadowRoot?.querySelector('svg');
      return { role: svg?.getAttribute('role'), ariaLabel: svg?.getAttribute('aria-label') };
    });
    assert.ok(a11y.role || a11y.ariaLabel);
  },
});

tests.push({
  name: 'reduced-motion: estable',
  run: async (page) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 'data-quadrant-ready');
    const points = await page.evaluate(() => document.querySelector('iswd-quadrant-chart')?.shadowRoot?.querySelectorAll('[data-point-id]').length ?? 0);
    assert.equal(points, 6);
  },
});

tests.push({
  name: 'visual determinista: el SVG cabe, sin desborde y con textos legibles',
  run: async (page) => {
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await waitReady(page, 'data-quadrant-ready');
    await page.waitForTimeout(400);
    const fallos = await checkVisualDeterminista(page);
    assert.deepEqual(fallos, [], 'fallos visuales: ' + fallos.join(', '));
  },
});

let failures = 0;
for (const t of tests) {
  let ok = false;
  const { browser, page } = await newPage();
  try {
    await t.run(page);
    ok = true;
    console.log(`  ✓ ${t.name}`);
  } catch (err) {
    console.error(`  ✗ ${t.name}\n     ${String(err?.message ?? err)}`);
    failures++;
    try { await screenshot(page, `fail-${t.name.replace(/\W+/g, '-')}`); } catch {}
  } finally {
    await close({ browser, page });
  }
}

report('quadrant-visual', failures === 0, { total: tests.length, failures });