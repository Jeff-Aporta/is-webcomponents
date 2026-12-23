// @contexto INDICE.md · demos/README.md
// icon.visual.test.mjs — verificaciones de calidad visual (rubric
// determinista, sin IA).
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report } from '../../../_testing/lib/harness.mjs';

const DEMOS = [
  { url: `${BASE_URL}/demos/media/Icon/icon.html`, readyAttr: 'data-icon-ready', name: 'icon' },
];

const results = [];

async function checkDeterministic(page, demo) {
  // Esperar a que se resuelvan los iconos (fetch asíncrono).
  await page.waitForTimeout(2000);

  const data = await page.evaluate(() => {
    const icons = [...document.querySelectorAll('main iswc-icon')];
    return icons.map((el, idx) => {
      const shadow = el.shadowRoot;
      const wrap = shadow.querySelector('.wrap');
      const wrapRect = wrap?.getBoundingClientRect();
      const svg = shadow.querySelector('.inline svg');
      const hidden = shadow.querySelector('.inline').hasAttribute('hidden');
      const isMulticolor = shadow.querySelector('.inline').classList.contains('iswc-multicolor');
      const cs = svg ? getComputedStyle(svg) : null;
      return {
        idx,
        iconAttr: el.getAttribute('icon') || `${el.getAttribute('library') || 'mdi'}:${el.getAttribute('name')}`,
        wrapRect,
        hasSvg: !!svg,
        hidden,
        hasMissing: el.hasAttribute('data-missing'),
        isMulticolor,
        fill: cs?.fill || '',
        width: svg?.getAttribute('width'),
        height: svg?.getAttribute('height'),
      };
    });
  });

  for (const i of data) {
    const tag = `${demo.name}#${i.idx}(${i.iconAttr})`;

    // (1) El wrap del icono tiene tamaño no nulo (escala 1em × 1em).
    assert.ok(i.wrapRect && i.wrapRect.width > 0 && i.wrapRect.height > 0, `${tag}: wrap debe tener tamaño (w=${i.wrapRect?.width}, h=${i.wrapRect?.height})`);

    // (2) Si está cargado, width/height son 1em y no está oculto.
    if (i.hasSvg && !i.hidden && !i.hasMissing) {
      assert.equal(i.width, '1em', `${tag}: width debe ser 1em, got "${i.width}"`);
      assert.equal(i.height, '1em', `${tag}: height debe ser 1em, got "${i.height}"`);
      // Si NO es multicolor, debe usar currentColor (fill resuelto).
      if (!i.isMulticolor) {
        // fill computado debe coincidir con el color del contexto (no negro puro).
        assert.notEqual(i.fill, 'rgb(0, 0, 0)', `${tag}: fill debe usar currentColor (got "${i.fill}")`);
      }
    }
  }
}

for (const demo of DEMOS) {
  const { browser, page } = await newPage();
  try {
    await page.goto(demo.url, { waitUntil: 'domcontentloaded' });
    await waitReady(page, demo.readyAttr);
    await checkDeterministic(page, demo);
    console.log(`  ✓ ${demo.name}: rubric determinista PASS (iconos escalan, currentColor OK)`);
    results.push({ name: demo.name, skipped: false });
  } catch (err) {
    console.error(`  ✗ ${demo.name}: ${String(err?.message ?? err)}`);
    try { await screenshot(page, `fail-${demo.name}`); } catch {}
    results.push({ name: demo.name, error: String(err?.message ?? err) });
  } finally {
    await close({ browser, page });
  }
}

const hardFailures = results.filter((r) => r.error).length;
report('icon-visual', hardFailures === 0, { total: results.length, failures: hardFailures, results });
