// @contexto INDICE.md · demos/README.md
// sankey.visual.test.mjs — test visual del demo sankey.html.
import { BASE_URL, newPage, close, waitReady, screenshot, report, checkVisualDeterminista } from '../../../_testing/lib/harness.mjs';

const URL = `${BASE_URL}/demos/diagramas/sankey/sankey.html`;

const { browser, page } = await newPage();
let fallos = [];
try {
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await waitReady(page, 'data-sankey-ready');
  await page.waitForTimeout(400);
  fallos = await checkVisualDeterminista(page);
} finally {
  await close({ browser, page });
}
if (!fallos.length) console.log('  ✓ sankey: visual determinista');
else console.error('  ✗ sankey: ' + fallos.join(', '));
report('sankey-visual', fallos.length === 0, { fallos });
