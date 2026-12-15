// @contexto INDICE.md · demos/README.md
// sequence.visual.test.mjs — test visual del demo sequence.html.
import assert from 'node:assert/strict';
import { BASE_URL, newPage, close, waitReady, screenshot, report, checkVisualDeterminista } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/sequence/sequence.html`;

const { browser, page } = await newPage();
let fallos = [];
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 'data-sequence-ready');
  await page.waitForTimeout(400);
  fallos = await checkVisualDeterminista(page);
} finally {
  await close({ browser, page });
}
if (!fallos.length) console.log('  ✓ sequence: visual determinista');
else console.error('  ✗ sequence: ' + fallos.join(', '));
report('sequence-visual', fallos.length === 0, { fallos });
