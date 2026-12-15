// @contexto INDICE.md · demos/README.md
// state.visual.test.mjs — test visual determinista del demo state.html.
//
// Las seis preguntas del rubric visual se responden con Playwright puro: el
// payload declara el tipo de cada estado (start/normal/choice/end) y el SVG
// dibuja su forma; la prueba compara una cosa con la otra. Cero IA.
//
//   start_filled_circle  — el estado inicial es un círculo relleno
//   end_bullseye         — el estado final es un círculo con otro dentro
//   states_as_rects      — los estados normales son rectángulos
//   decisions_as_diamonds — las decisiones son rombos
//   transitions_legible  — cada transición tiene trazo, flecha y etiqueta
//   in_viewport          — el diagrama no se recorta
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/state/state.html`;
const READY_ATTR = 'data-state-ready';

const CHECKS = [
  'start_filled_circle',
  'end_bullseye',
  'states_as_rects',
  'decisions_as_diamonds',
  'transitions_legible',
  'in_viewport',
];

/** Cuenta los comandos de línea (L) de un `d` de path. */
function countCommands(d, letter) {
  return (d.match(new RegExp(letter, 'g')) ?? []).length;
}

/** Extrae los números de un `d` de path (pares x,y). */
function points(d) {
  const nums = (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const out = [];
  for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i], y: nums[i + 1] });
  return out;
}

const { browser, page } = await newPage();
const results = [];
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page, READY_ATTR);
  await page.waitForTimeout(200);

  const data = await page.evaluate(() => {
    const host = document.querySelector('main iswd-state-diagram');
    const shadow = host?.shadowRoot;
    const svg = shadow?.querySelector('svg.st-svg');
    const rect = (el) => {
      const r = el?.getBoundingClientRect();
      if (!r) return null;
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    const nodes = [...(shadow?.querySelectorAll('.st-node') ?? [])].map((g) => {
      const box = g.querySelector('.st-node__box');
      const inner = [...g.querySelectorAll('circle')].filter((c) => c !== box);
      return {
        id: g.dataset.nodeId ?? '',
        tag: box?.tagName?.toLowerCase() ?? '',
        d: box?.getAttribute('d') ?? '',
        fill: box?.getAttribute('fill') ?? '',
        stroke: box?.getAttribute('stroke') ?? '',
        cx: Number(box?.getAttribute('cx') ?? 0),
        cy: Number(box?.getAttribute('cy') ?? 0),
        r: Number(box?.getAttribute('r') ?? 0),
        innerCircles: inner.map((c) => ({
          cx: Number(c.getAttribute('cx') ?? 0),
          cy: Number(c.getAttribute('cy') ?? 0),
          r: Number(c.getAttribute('r') ?? 0),
          fill: c.getAttribute('fill') ?? '',
        })),
        label: g.querySelector('text')?.textContent?.trim() ?? '',
        rect: rect(box),
      };
    });
    const transitions = [...(shadow?.querySelectorAll('.st-trans') ?? [])].map((g) => {
      const path = g.querySelector('path.st-trans__path');
      const chip = g.querySelector('rect.st-trans__chip');
      return {
        id: g.dataset.edgeId ?? '',
        d: path?.getAttribute('d') ?? '',
        stroke: path?.getAttribute('stroke') ?? '',
        hasHead: !!g.querySelector('polygon.st-trans__head'),
        chipText: chip ? (g.querySelector('text')?.textContent?.trim() ?? '') : '',
      };
    });
    const svgRect = rect(svg);
    return {
      found: !!svg,
      payload: host?.payload?.stateDiagram ?? null,
      nodes,
      transitions,
      svgRect,
      innerWidth: window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
    };
  });

  assert.ok(data.found, 'no se encontró el <svg class="st-svg"> del demo');
  const declared = data.payload?.states ?? [];
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const nodeOf = (state) => byId.get(state.id);

  // (1) START COMO CÍRCULO RELLENO.
  const startStates = declared.filter((s) => s.kind === 'start');
  const startOk = startStates.length > 0 && startStates.every((s) => {
    const n = nodeOf(s);
    if (!n) return false;
    const isCirclePath = n.tag === 'path' && /a[\d.\s,-]+/i.test(n.d);
    const solid = n.fill !== '' && n.fill !== 'none' && n.fill !== 'transparent';
    return isCirclePath && solid;
  });
  results.push({
    item: 'start_filled_circle',
    ok: startOk,
    detail: `estados start=${startStates.length} círculos rellenos=${data.nodes.filter((n) => n.tag === 'path' && /a[\d.\s,-]+/i.test(n.d) && n.fill !== 'none').length}`,
  });

  // (2) END COMO CÍRCULO CONCENTRADO.
  const endStates = declared.filter((s) => s.kind === 'end');
  const endOk = endStates.length > 0 && endStates.every((s) => {
    const n = nodeOf(s);
    if (!n || n.tag !== 'circle') return false;
    const outer = n.innerCircles[0];
    if (!outer) return false;
    const concentric = Math.abs(outer.cx - n.cx) < 0.5 && Math.abs(outer.cy - n.cy) < 0.5;
    const smaller = outer.r < n.r;
    const solid = outer.fill !== '' && outer.fill !== 'none' && outer.fill !== 'transparent';
    return concentric && smaller && solid;
  });
  results.push({
    item: 'end_bullseye',
    ok: endOk,
    detail: `estados end=${endStates.length} dianas=${data.nodes.filter((n) => n.tag === 'circle' && n.innerCircles.length > 0).length}`,
  });

  // (3) ESTADOS COMO RECTÁNGULOS.
  const normalStates = declared.filter((s) => s.kind === 'normal');
  const badRects = normalStates.filter((s) => {
    const n = nodeOf(s);
    if (!n) return true;
    const rounded = countCommands(n.d, 'Q') >= 4;
    const wider = !!n.rect && n.rect.w > n.rect.h;
    return !(rounded && wider);
  });
  results.push({
    item: 'states_as_rects',
    ok: normalStates.length > 0 && badRects.length === 0,
    detail: `estados normal=${normalStates.length} no rectangulares=${badRects.length}`,
  });

  // (4) DECISIONES COMO ROMBOS.
  const choices = declared.filter((s) => s.kind === 'choice');
  const badDiamonds = choices.filter((s) => {
    const n = nodeOf(s);
    if (!n) return true;
    // El rombo se dibuja con 3 líneas explícitas + el cierre (Z): 4 vértices.
    const lines = countCommands(n.d, 'L');
    const quads = countCommands(n.d, 'Q');
    const pts = points(n.d);
    if (lines < 3 || lines > 4 || quads !== 0 || pts.length !== 4) return true;
    const rhombus = Math.abs(pts[0].x - pts[2].x) < 0.5 && Math.abs(pts[1].y - pts[3].y) < 0.5;
    return !rhombus;
  });
  results.push({
    item: 'decisions_as_diamonds',
    ok: choices.length > 0 && badDiamonds.length === 0,
    detail: `decisiones=${choices.length} no rombo=${badDiamonds.length}`,
  });

  // (5) FLECHAS LEGIBLES.
  const declaredTrans = data.payload?.transitions ?? [];
  const badArrows = data.transitions.filter((t) => t.d.length < 5 || t.stroke.length === 0 || !t.hasHead);
  const labelled = declaredTrans.filter((t) => t.label);
  const badLabels = labelled.filter((t) => {
    const rendered = data.transitions[declaredTrans.indexOf(t)];
    return !rendered || rendered.chipText !== t.label;
  });
  results.push({
    item: 'transitions_legible',
    ok: data.transitions.length > 0 && badArrows.length === 0 && badLabels.length === 0,
    detail: `transiciones=${data.transitions.length} sin flecha=${badArrows.length} etiquetas=${labelled.length} etiquetasDistintas=${badLabels.length}`,
  });

  // (6) ENCAJA EN VIEWPORT (sin recortes).
  const svg = data.svgRect;
  const noCrop = svg.x >= -1 && svg.x + svg.w <= data.innerWidth + 1 && svg.y + svg.h <= data.scrollHeight + 1;
  const contentInside = data.nodes.every((n) => !n.rect
    || (n.rect.x >= svg.x - 1 && n.rect.y >= svg.y - 1
      && n.rect.x + n.rect.w <= svg.x + svg.w + 1 && n.rect.y + n.rect.h <= svg.y + svg.h + 1));
  results.push({
    item: 'in_viewport',
    ok: noCrop && contentInside,
    detail: `svg=${svg.w}x${svg.h} anchoVentana=${data.innerWidth} altoPagina=${data.scrollHeight} contenidoDentro=${contentInside}`,
  });

  for (const r of results) {
    assert.ok(r.ok, `state: la comprobación "${r.item}" FALLA (${r.detail})`);
    console.log(`  ✓ state: ${r.item} (${r.detail})`);
  }
} catch (err) {
  console.error(`  ✗ state: ${String(err?.message ?? err)}`);
  try { await screenshot(page, 'fail-state'); } catch {}
  results.push({ item: 'suite', ok: false, detail: String(err?.message ?? err) });
} finally {
  await close({ browser, page });
}

const failures = results.filter((r) => !r.ok).length;
report('state-visual', failures === 0, { total: results.length, failures, results });
