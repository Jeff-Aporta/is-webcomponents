// @contexto INDICE.md · demos/README.md
// swimlane.visual.test.mjs — test visual del demo swimlane.html.
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report, checkVisualDeterminista } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/swimlane/swimlane.html`;

const { browser, page } = await newPage();
let fallos = [];
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 'data-swimlane-ready');
  await page.waitForTimeout(400);
  fallos = await checkVisualDeterminista(page);
} finally {
  await close({ browser, page });
}
if (!fallos.length) console.log('  ✓ swimlane: visual determinista');
else console.error('  ✗ swimlane: ' + fallos.join(', '));
report('swimlane-visual', fallos.length === 0, { fallos });
