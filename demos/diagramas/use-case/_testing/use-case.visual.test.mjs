// @contexto INDICE.md · demos/README.md
// use-case.visual.test.mjs — test visual determinista del demo use-case.html.
//
// Las cinco preguntas del rubric visual se responden con Playwright puro
// (getBoundingClientRect + atributos del SVG). Cero IA: la prueba no pide
// credenciales, no llama a ningún modelo y no depende de la red para juzgar.
//
//   actors_outside    — los actores quedan FUERA del recuadro del sistema
//   cases_as_ellipses — los casos de uso se dibujan como elipses
//   system_box        — hay recuadro del sistema con su nombre
//   relations_legible — cada relación tiene trazo visible y su estereotipo
//   in_viewport       — el diagrama no se recorta (ni en horizontal ni al
//                       scroll vertical de la página)
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/use-case/use-case.html`;
const READY_ATTR = 'data-use-case-ready';

const CHECKS = ['actors_outside', 'cases_as_ellipses', 'system_box', 'relations_legible', 'in_viewport'];

async function readDiagram(page) {
  await page.waitForTimeout(200);
  return await page.evaluate(() => {
    const host = document.querySelector('main iswd-use-case-diagram');
    const shadow = host?.shadowRoot;
    const svg = shadow?.querySelector('svg.uc-svg');
    const rect = (el) => {
      const r = el?.getBoundingClientRect();
      if (!r) return null;
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const systemBox = shadow?.querySelector('rect.uc-system__box');
    const actors = [...(shadow?.querySelectorAll('.uc-actor') ?? [])].map((g) => ({
      id: g.dataset.nodeId ?? '',
      rect: rect(g),
    }));
    const cases = [...(shadow?.querySelectorAll('.uc-case') ?? [])].map((g) => {
      const shape = g.querySelector('ellipse.uc-case__shape');
      return {
        id: g.dataset.nodeId ?? '',
        hasEllipse: !!shape,
        rx: Number(shape?.getAttribute('rx') ?? 0),
        ry: Number(shape?.getAttribute('ry') ?? 0),
        rect: rect(shape),
      };
    });
    const links = [...(shadow?.querySelectorAll('.uc-link') ?? [])].map((g) => {
      const path = g.querySelector('path.uc-link__path');
      const chip = g.querySelector('rect.uc-link__chip');
      const chipText = chip?.parentElement?.querySelector('text')?.textContent?.trim() ?? '';
      return {
        id: g.dataset.linkId ?? '',
        kind: [...g.classList].find((c) => c.startsWith('uc-link--')) ?? '',
        d: path?.getAttribute('d') ?? '',
        stroke: path?.getAttribute('stroke') ?? '',
        hasChip: !!chip,
        chipText,
      };
    });
    return {
      found: !!svg,
      svgRect: rect(svg),
      systemRect: rect(systemBox),
      systemLabel: shadow?.querySelector('text.uc-system__label')?.textContent?.trim() ?? '',
      actors,
      cases,
      links,
      ellipseCount: shadow?.querySelectorAll('ellipse').length ?? 0,
      innerWidth: window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
    };
  });
}

function overlaps(a, b) {
  if (!a || !b) return false;
  const ox = a.x < b.x + b.w && b.x < a.x + a.w;
  const oy = a.y < b.y + b.h && b.y < a.y + a.h;
  return ox && oy;
}

function inside(inner, outer, tol = 1) {
  if (!inner || !outer) return false;
  return inner.x >= outer.x - tol
    && inner.y >= outer.y - tol
    && inner.x + inner.w <= outer.x + outer.w + tol
    && inner.y + inner.h <= outer.y + outer.h + tol;
}

const { browser, page } = await newPage();
const results = [];
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page, READY_ATTR);
  const data = await readDiagram(page);
  assert.ok(data.found, 'no se encontró el <svg class="uc-svg"> del demo');

  // (1) ACTORES FUERA DEL RECUADRO.
  const insideSystem = data.actors.filter((a) => overlaps(a.rect, data.systemRect));
  results.push({
    item: 'actors_outside',
    ok: data.actors.length > 0 && insideSystem.length === 0,
    detail: `actores=${data.actors.length} dentro del recuadro=${insideSystem.length}`,
  });

  // (2) CASOS COMO ELIPSES.
  const notEllipse = data.cases.filter((c) => !c.hasEllipse || c.rx <= 0 || c.ry <= 0);
  results.push({
    item: 'cases_as_ellipses',
    ok: data.cases.length > 0 && notEllipse.length === 0 && data.ellipseCount === data.cases.length,
    detail: `casos=${data.cases.length} elipses=${data.ellipseCount} sin elipse=${notEllipse.length}`,
  });

  // (3) RECUADRO DEL SISTEMA.
  const hasBox = !!data.systemRect && data.systemRect.w > 0 && data.systemRect.h > 0;
  results.push({
    item: 'system_box',
    ok: hasBox && data.systemLabel.length > 0,
    detail: `recuadro=${hasBox ? `${data.systemRect.w}x${data.systemRect.h}` : 'ausente'} etiqueta="${data.systemLabel}"`,
  });

  // (4) RELACIONES LEGIBLES.
  const broken = data.links.filter((l) => l.d.length < 5 || l.stroke.length === 0);
  const stereotyped = data.links.filter((l) => l.kind === 'uc-link--include' || l.kind === 'uc-link--extend');
  const badStereotype = stereotyped.filter((l) => !l.hasChip || l.chipText.length === 0);
  results.push({
    item: 'relations_legible',
    ok: data.links.length > 0 && broken.length === 0 && badStereotype.length === 0,
    detail: `enlaces=${data.links.length} sin trazo=${broken.length} estereotipo ilegible=${badStereotype.length}`,
  });

  // (5) ENCAJA EN VIEWPORT (sin recortes).
  const svg = data.svgRect;
  const noCrop = svg.x >= -1 && svg.x + svg.w <= data.innerWidth + 1 && svg.y + svg.h <= data.scrollHeight + 1;
  const contentInside = data.actors.every((a) => inside(a.rect, svg))
    && data.cases.every((c) => inside(c.rect, svg));
  results.push({
    item: 'in_viewport',
    ok: noCrop && contentInside,
    detail: `svg=${svg.w}x${svg.h} anchoVentana=${data.innerWidth} altoPagina=${data.scrollHeight} contenidoDentro=${contentInside}`,
  });

  for (const r of results) {
    assert.ok(r.ok, `use-case: la comprobación "${r.item}" FALLA (${r.detail})`);
    console.log(`  ✓ use-case: ${r.item} (${r.detail})`);
  }
} catch (err) {
  console.error(`  ✗ use-case: ${String(err?.message ?? err)}`);
  try { await screenshot(page, 'fail-use-case'); } catch {}
  results.push({ item: 'suite', ok: false, detail: String(err?.message ?? err) });
} finally {
  await close({ browser, page });
}

const failures = results.filter((r) => !r.ok).length;
report('use-case-visual', failures === 0, { total: results.length, failures, results });
