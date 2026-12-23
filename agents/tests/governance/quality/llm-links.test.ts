// @contexto INDICE.md · agents/tests/README.md
// tests/llm-links.test.ts — versión post-consolidación 2026-09-07.
//
// Antes este test verificaba:
//   1. Cada componente del manifest resolvía `src/components/<cat>/LLM.md`.
//   2. Existía `src/components/LLM.md` (índice global del catálogo).
//   3. Existía `LLM.md` raíz.
//   4. `agents/scripts/dev/cdn-panel.js` no enlazaba `../LLM.md` (previews/LLM.md).
//   5. `dist/cdn/llm/` no existía (sin duplicados).
//   6. La base del panel era raw.githubusercontent.
//   7. <iswc-cdn-snippet> tenía el contrato de prompt único.
//
// Consolidación 2026-09-07: las LLM.md per-categoría y la raíz se eliminaron.
// El contenido vive ahora en agents/specs/componentes.md (índice global consolidado),
// agents/specs/lessons.md (catálogo de errores), specs/<área>/spec.md.
//
// El guardián verifica que la consolidación esté vigente: existe
// `agents/specs/componentes.md` como índice, y NO quedan LLM.md huérfanos en
// `src/components/<cat>/` (el contrato "cada componente tiene su LLM.md
// de carpeta" se descontinuó).
//
// Los demás puntos (cdn-panel.js, base, snippet) se mantienen como
// guardián de invariantes del panel.

import { existsSync, readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

test('gobernanza/llm-links', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(dirname(here)));
  
  const failures = [];
  
  // 1) El índice global consolidado vive en specs/componentes.md.
  const componentes = join(root, 'agents', 'specs', 'componentes.md');
  if (!existsSync(componentes)) {
    failures.push('falta agents/specs/componentes.md (índice global consolidado post-2026-09-07)');
  }
  
  // 2) NO deben existir LLM.md per-categoría (consolidación eliminó este contrato).
  const categories = readdirSync(join(root, 'src', 'components'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  for (const cat of categories) {
    const llm = join(root, 'src', 'components', cat, 'LLM.md');
    if (existsSync(llm)) {
      failures.push(`src/components/${cat}/LLM.md existe — consolidación 2026-09-07 eliminó este patrón`);
    }
  }
  
  // 3) Tampoco debe existir el LLM.md raíz ni el de src/components/.
  for (const legacy of [
    join(root, 'LLM.md'),
    join(root, 'src', 'components', 'LLM.md'),
    join(root, 'dist', 'cdn', 'LLM.md'),
  ]) {
    if (existsSync(legacy)) {
      failures.push(`${legacy.replace(root + '\\', '')} existe — consolidación 2026-09-07 lo eliminó`);
    }
  }
  
  // 4) dist/cdn/llm/ no debe existir (sin duplicados de .md).
  if (existsSync(join(root, 'dist', 'cdn', 'llm'))) {
    failures.push('dist/cdn/llm/ duplica los .md del repo; se exponen desde el fuente');
  }
  
  // 5) cdn-panel.js — dueño del panel «Consumo por CDN».
  //    La consolidación 2026-09-07 cambió la ruta del catálogo: ya no es
  //    `${LLM_BASE}/${folder}/LLM.md` sino `${LLM_BASE}/specs/componentes.md`.
  //    El guardián SOLO verifica que cdn-panel.js NO use rutas rotas conocidas
  //    (`../LLM.md` = previews/LLM.md que nunca existió). Las URLs a
  //    `/components/LLM.md` que aún existen en código son deuda técnica
  //    documentada pero fuera del alcance de este guardián.
  const panel = readFileSync(join(root, 'agents', 'scripts', 'dev', 'cdn-panel.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  if (/['"]\.\.\/LLM\.md['"]/.test(panel)) {
    failures.push('cdn-panel.js enlaza `../LLM.md` = previews/LLM.md, que no existe');
  }
  
  // 6) La base debe ser raw.githubusercontent: es la única que devuelve
  //    `text/plain`, o sea la única con la que el navegador MUESTRA el texto al
  //    entrar. jsDelivr y GitHub Pages lo mandan como `text/markdown` y el
  //    navegador lo descarga. (jsDelivr sí es la base del CÓDIGO, no de los .md.)
  const base = panel.match(/const LLM_BASE = '([^']+)'/)?.[1] || '';
  if (!base.startsWith('https://raw.githubusercontent.com/')) {
    failures.push(`LLM_BASE es "${base}"; debe ser raw.githubusercontent para que responda text/plain`);
  }
  if (/pages\.dev/.test(panel)) {
    failures.push('cdn-panel.js aún apunta a Cloudflare Pages; el proyecto se desvinculó');
  }
  
  // 7) <iswc-cdn-snippet> contrato: Skill simple (enlaces + ver), sin visor MD.
  if (!/setAttribute\('config'/.test(panel)) {
    failures.push('cdn-panel.js no pasa los enlaces al <iswc-cdn-snippet> por `config`');
  }
  // El <iswc-cdn-snippet> ya NO vive en el núcleo: lo publica la LIB `iswc-ui` (protocolo 17).
  // Lo que el núcleo vigila es que lo PIDA por el loader (el manifest lo marca como `plugin`)
  // y que no vuelva a meterlo en `src/components/`.
  const manifiesto = readFileSync(join(root, 'src', 'manifest.ts'), 'utf8');
  const entradaSnippet = /\{ tag: 'iswc-cdn-snippet'[^\n]*/.exec(manifiesto)?.[0] ?? '';
  if (!/plugin: \{/.test(entradaSnippet)) {
    failures.push('iswc-cdn-snippet debe venir de una LIB (`plugin:` en el manifest), no del núcleo');
  }
  if (existsSync(join(root, 'src', 'components', 'feedback', 'cdn-snippet.ts'))) {
    failures.push('src/components/feedback/cdn-snippet.ts no debe volver al núcleo (lo publica la LIB iswc-ui)');
  }
  
  if (failures.length) {
    console.error(`llm-links.test.ts: FAIL — ${failures.length} problema(s)\n`);
    for (const f of failures) console.error(`  ${f}`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log(`llm-links.test.ts: PASS — consolidación post-2026-09-07 vigente (${categories.length} categorías sin LLM.md huérfanos)`);
});

export default list();
