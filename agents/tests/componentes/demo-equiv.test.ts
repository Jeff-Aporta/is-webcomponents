// @contexto INDICE.md · agents/tests/README.md
/**
 * demo-equiv.test.ts — el bloque «HTML puro equivalente» ya no se pinta.
 * Los campos equiv* pueden seguir en el JSON (datos), pero render no los muestra.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('tipos aún declaran equivHtml / equivNote / equivFlow (opcionales)', async () => {
  const src = await readFile(join(raiz, 'src/previews/_kit/schemas/preview.schemas.ts'), 'utf8');
  assert.match(src, /equivHtml\?:/);
  assert.match(src, /equivNote\?:/);
  assert.match(src, /equivFlow\?:/);
});

test('render NO pinta HTML puro equivalente ni .demo-equiv', async () => {
  const src = await readFile(join(raiz, 'src/previews/_kit/render.ts'), 'utf8');
  assert.doesNotMatch(src, /HTML puro equivalente/);
  assert.doesNotMatch(src, /renderDemoEquiv/);
  assert.doesNotMatch(src, /demo-equiv/);
  assert.match(src, /demo-block/);
});

test('bloques code no marcan data-cm prematuro (deja paint/inferir lang)', async () => {
  const src = await readFile(join(raiz, 'src/previews/_kit/render.ts'), 'utf8');
  const codeCase = src.slice(src.indexOf("case 'code':"), src.indexOf("case 'html':"));
  assert.doesNotMatch(codeCase, /dataset\.cm\s*=/);
  assert.match(codeCase, /iswc-code/);
});

test('demo-code monta iswc-code solo al abrir, con snippet ya cargado', async () => {
  const src = await readFile(join(raiz, 'agents/scripts/demo-code.js'), 'utf8');
  assert.doesNotMatch(src, /<iswc-code class="code demo-code-pop__pre/,
    'no crear iswc-code vacío en el innerHTML del popover');
  assert.match(src, /mountCodeEl/);
  assert.match(src, /dataset\.src/);
});

test('demo-code excluye chrome de galería del snippet copiable', async () => {
  const src = await readFile(join(raiz, 'agents/scripts/demo-code.js'), 'utf8');
  assert.match(src, /demo-sources-btn/);
  assert.match(src, /demo-label/);
  assert.match(src, /stripSnippetChrome/);
  assert.match(src, /SNIPPET_CHROME_SEL/);
});

test('demo-snippet-styles incluye CSS de matrix cuando hay cell-label', async () => {
  const { buildDemoSnippetStyles } = await import('../../../src/previews/_kit/demo-snippet-styles.ts');
  const html = '<div class="matrix"><span class="cell-label">Fill</span></div>';
  const css = buildDemoSnippetStyles(html, '');
  assert.match(css, /\.matrix\s*\{/);
  assert.match(css, /\.cell-label/);
});

test('demo-snippet-styles incluye styles del preview cuando aplica', async () => {
  const { buildDemoSnippetStyles } = await import('../../../src/previews/_kit/demo-snippet-styles.ts');
  const previewStyles = '.panel-demo { height: 100%; }\n.panel-demo--alt { opacity: 0.9; }';
  const html = '<div class="panel-demo panel-demo--alt">A</div>';
  const css = buildDemoSnippetStyles(html, previewStyles);
  assert.match(css, /\.panel-demo\s*\{/);
  assert.match(css, /\.panel-demo--alt/);
});

test('demo-code NO inyecta bloque style en el snippet (Phase E: minimal)', async () => {
  // Phase E: el snippet debe ser minimalista, sin bloques <style> con utility
  // classes. El markup se pega con los estilos por default de los componentes.
  // Strip comentarios JSDoc antes de mirar — el comentario documenta el
  // contrato usando la cadena `<style>`.
  const raw = await readFile(join(raiz, 'agents/scripts/demo-code.js'), 'utf8');
  const src = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(src, /buildDemoSnippetStyles/);
  assert.doesNotMatch(src, /<style>/);
  assert.doesNotMatch(src, /preview\?\.definition\?\.styles/);
  // El título del popover debe decir "snippet" (no "loader.min.mjs")
  assert.match(raw, /demo-code-pop__hint">snippet</);
});

export default lista();
