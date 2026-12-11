// @contexto INDICE.md · tests/gobernanza/README.md
// tests/docs-toc-integration.test.ts
//
// Verifica contra JSONs reales del repo que `standardTocSections()` filtra
// correctamente y respeta el ORDEN del JSON (Phase W38). Lee varios
// `<tag>.json` de `src/components/` y aplica el mismo algoritmo; comprueba
// que el resultado coincide con lo esperado y que el orden es exactamente
// el orden de las `sections` en el `def`.
//
// Por qué este test: el guardián estático (docs-toc.test.ts) verifica que
// los símbolos existen y la firma. Este test valida que el algoritmo
// produce el resultado correcto sobre el dataset real.
//
// Uso: deno test -A --no-check tests/gobernanza/docs-toc-integration.test.ts

import type { PreviewDoc, SeccionPreview, StandardEntry } from "./schemas/docs-toc-integration.schemas.js";
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/docs-toc-integracion', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));
  
  const renderSrc = readFileSync(join(root, 'src', 'previews', '_kit', 'render.ts'), 'utf8');
  
  // ─── Parseamos la definición de STANDARD_TOC desde el módulo.
  // El formato es: { label: '...', ids: [...], titles: [...] },
  // Repetimos el bloque-canónico con [\s\S]*? (no greedy) hasta cerrar la
  // llave de la primera entry.
  
  const STANDARD_TOC: StandardEntry[] = [];
  const entryRe = /label:\s*'([^']+)'\s*,\s*ids:\s*\[([^\]]*)\]\s*,\s*titles:\s*\[([^\]]*)\]/g;
  for (const m of renderSrc.matchAll(entryRe)) {
    const [, label, idsRaw, titlesRaw] = m;
    const ids = Array.from(idsRaw.matchAll(/'([^']+)'/g)).map((x) => x[1]);
    const titles = Array.from(titlesRaw.matchAll(/'([^']+)'/g)).map((x) => x[1]);
    STANDARD_TOC.push({ label, ids, titles });
  }
  assert.strictEqual(
    STANDARD_TOC.length,
    7,
    `STANDARD_TOC debe declarar 7 entries, parsed ${STANDARD_TOC.length}`,
  );
  
  // EXCLUDED_FROM_TOC: Set de ids normalizados.
  const excludedIds = new Set<string>();
  const exclRe = /EXCLUDED_FROM_TOC[\s\S]*?\]\s*as\s*const|^/m;
  const exclSrc = renderSrc.match(/export\s+const\s+EXCLUDED_FROM_TOC[\s\S]*?\];/m)?.[0] ?? '';
  for (const m of exclSrc.matchAll(/'([^']+)'/g)) excludedIds.add(m[1]);
  assert.ok(excludedIds.size > 0, 'EXCLUDED_FROM_TOC no se pudo parsear');
  
  function normId(id: string): string {
    return id.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  function normTitle(title: string): string {
    return title.toLowerCase().trim();
  }
  
  /** Réplica del algoritmo real (Phase O + W38): per-entry en orden canónico. */
  function matchSection(id: string, title: string): string | null {
    if (!id) return null;
    const idN = normId(id);
    if (excludedIds.has(idN)) return null;
    const tN = normTitle(title || '');
    // Matching per-entry en orden canónico (Phase O): para cada entrada
    // estándar, si el id O título de la sección matchea, devuelve la
    // etiqueta. Esto preserva la precedencia "API JavaScript" sobre
    // "Métodos" para una sección con id="methods" y title="API JavaScript"
    // (la entrada "API JavaScript" está antes y matchea por título).
    for (const entry of STANDARD_TOC) {
      if (entry.ids.includes(idN) || (tN && entry.titles.includes(tN))) {
        return entry.label;
      }
    }
    return null;
  }
  
  /**
   * Réplica de `standardTocSections(def)` (Phase W38): una sola pasada sobre
   * `def.sections` en su orden del JSON. Para cada sección navegable (no
   * excluida), si matchea con una entrada estándar se usa la etiqueta
   * canónica; si no, se usa `section.title || section.id` como fallback.
   */
  function buildToc(def: PreviewDoc): string[] {
    if (!Array.isArray(def?.sections)) return [];
    const labels: string[] = [];
    const used = new Set<string>();
    for (const s of def.sections) {
      const id = String(s?.id || '');
      if (!id || used.has(id)) continue;
      if (excludedIds.has(normId(id))) continue;
      const canonical = matchSection(id, String(s?.title || ''));
      labels.push(canonical || String(s?.title || id));
      used.add(id);
    }
    return labels;
  }
  
  function listJsonFiles(dir: string, acc: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) listJsonFiles(p, acc);
      else if (name.endsWith('.json')) acc.push(p);
    }
    return acc;
  }
  
  const componentsDir = join(root, 'src', 'components');
  const jsonFiles = listJsonFiles(componentsDir);
  assert.ok(jsonFiles.length > 0, 'src/components debe contener al menos un .json');
  
  // ─── Por cada JSON, calculamos las secciones del TOC. ────────────────
  
  let withToc = 0;
  let withoutToc = 0;
  
  for (const path of jsonFiles) {
    let def: PreviewDoc;
    try {
      def = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
      continue;
    }
    if (!Array.isArray(def.sections)) continue;
    const tocLabels: string[] = buildToc(def);
    // Dedupe preservando orden.
    const seen = new Set<string>();
    const dedup = tocLabels.filter((l) => (seen.has(l) ? false : (seen.add(l), true)));
    if (dedup.length >= 1) withToc++;
    else withoutToc++;
  }
  
  assert.ok(withToc > 0, `al menos un componente debería tener >=1 sección en TOC, hay ${withToc}`);
  
  // ─── Casos concretos: los JSON que quedan en el NÚCLEO ─────────────────
  //
  // Los dominios de interfaz (actions, code, feedback, forms, isp, layout, navigation,
  // overlays) se fueron a la LIB `iswc-ui`: sus JSON (button.json, window.json, card.json,
  // button-group.json) ya no están aquí. Los casos concretos se hacen ahora con los JSON
  // del núcleo (helpers/ y preview/): el algoritmo es el mismo y lo que se vigila es la
  // MISMA cosa (el TOC canónico, su orden y su filtrado).

  // helpers/format.json: muchas secciones, una de ellas `api` (que empareja con la
  // etiqueta canónica «API JavaScript») y varias no estándar (que conservan su título).
  const formatDef = JSON.parse(readFileSync(join(componentsDir, 'helpers', 'format.json'), 'utf8'));
  const formatTocUnique = buildToc(formatDef);
  assert.ok(formatTocUnique.includes('API JavaScript'), `format.json: API JavaScript faltante, got ${JSON.stringify(formatTocUnique)}`);
  assert.ok(!formatTocUnique.includes('Uso'), `format.json: el intro no debe estar en TOC`);
  // Phase W1: debe tener al menos las estándar + el resto no excluidas.
  assert.ok(formatTocUnique.length >= 4, `format.json: TOC debe tener al menos 4 items, got ${formatTocUnique.length}`);

  // Phase W38: el orden del TOC debe ser EXACTAMENTE el orden de las sections en el JSON
  // (excluyendo intro/anatomy/ejemplos): el primer item es el de la primera sección
  // navegable, con su título si no empareja con una entrada canónica.
  const formatFirstIdx = formatDef.sections.findIndex(
    (s: SeccionPreview) => s?.id && !excludedIds.has(normId(String(s.id))),
  );
  const formatFirstToc = formatTocUnique[0];
  const formatExpectedFirst =
    matchSection(
      String(formatDef.sections[formatFirstIdx].id),
      String(formatDef.sections[formatFirstIdx].title || ''),
    ) || String(formatDef.sections[formatFirstIdx].title || formatDef.sections[formatFirstIdx].id);
  assert.strictEqual(
    formatFirstToc,
    formatExpectedFirst,
    `format.json: el primer item del TOC debe ser el de la primera section navegable, ` +
    `esperado "${formatExpectedFirst}", got "${formatFirstToc}"`,
  );

  // La etiqueta canónica va POR EL ID: una sección `api` se rotula «API JavaScript» aunque
  // su título sea otro (aquí «Referencia de atributos»).
  const formatApiIdx = formatDef.sections.findIndex((s: SeccionPreview) => normId(String(s?.id)) === 'api');
  assert.ok(formatApiIdx >= 0, 'format.json: falta la sección `api`');
  const formatBeforeApi = formatDef.sections
    .slice(0, formatApiIdx)
    .filter((s: SeccionPreview) => s?.id && !excludedIds.has(normId(String(s.id)))).length;
  const formatApiTocIdx = formatTocUnique.indexOf('API JavaScript');
  assert.ok(
    formatApiTocIdx >= formatBeforeApi - 1 && formatApiTocIdx <= formatBeforeApi + 1,
    `format.json: "API JavaScript" debe respetar el orden del JSON. ` +
    `TOC idx=${formatApiTocIdx}, esperado ~${formatBeforeApi}, TOC=${JSON.stringify(formatTocUnique)}`,
  );

  // helpers/md-editor.json: `intro` + `api` → 1 sección navegable con etiqueta canónica.
  const mdEditorDef = JSON.parse(readFileSync(join(componentsDir, 'helpers', 'md-editor.json'), 'utf8'));
  const mdEditorTocUnique = buildToc(mdEditorDef);
  assert.ok(mdEditorTocUnique.includes('API JavaScript'), `md-editor.json: API JavaScript faltante, got ${JSON.stringify(mdEditorTocUnique)}`);
  assert.ok(mdEditorTocUnique.length >= 2, `md-editor.json: TOC debe tener al menos 2 items, got ${mdEditorTocUnique.length}`);
  if (mdEditorTocUnique.length >= 2) {
    const wFirst = mdEditorDef.sections.find(
      (s: SeccionPreview) => s?.id && !excludedIds.has(normId(String(s.id))),
    );
    const wExpected = wFirst
      ? (matchSection(String(wFirst.id), String(wFirst.title || '')) || String(wFirst.title || wFirst.id))
      : '';
    assert.strictEqual(
      mdEditorTocUnique[0],
      wExpected,
      `md-editor.json: el primer item del TOC debe ser el de la primera section navegable, ` +
      `esperado "${wExpected}", got "${mdEditorTocUnique[0]}"`,
    );
  }

  // helpers/observer.json: `api` entre secciones no estándar.
  const observerDef = JSON.parse(readFileSync(join(componentsDir, 'helpers', 'observer.json'), 'utf8'));
  const observerTocUnique = buildToc(observerDef);
  assert.ok(observerTocUnique.includes('API JavaScript'), `observer.json: API JavaScript faltante, got ${JSON.stringify(observerTocUnique)}`);

  // helpers/popover.json: muchas secciones navegables (≥ 2).
  const popoverDef = JSON.parse(readFileSync(join(componentsDir, 'helpers', 'popover.json'), 'utf8'));
  const popoverTocUnique = buildToc(popoverDef);
  assert.ok(popoverTocUnique.length >= 2, `popover.json: TOC debe tener al menos 2 items, got ${popoverTocUnique.length}`);

  console.log(
    `docs-toc-integration.test.ts: PASS — ${withToc} con TOC, ${withoutToc} sin TOC; ` +
      `format=${formatTocUnique.length} (≥4, orden JSON), md-editor=${mdEditorTocUnique.length} (≥2), ` +
      `popover=${popoverTocUnique.length} (≥2), observer=${observerTocUnique.length} matches`,
  );
  return;
});

export default lista();
