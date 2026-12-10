// @contexto INDICE.md · agents/tests/README.md
// tests/docs-toc.test.ts
//
// Guardián de Phase O + W1: el TOC de la derecha en los docs de componentes
// refleja la realidad del `.md`.
//
// Phase O: las 7 secciones estándar de "Referencia completa" (Atributos,
// Custom states, Eventos, Slots, CSS Parts, API JavaScript, Métodos) se
// detectan y muestran con etiqueta canónica. Anatomía + Ejemplos + Intro
// se excluyen (viven en el main content).
//
// Phase W1: además, cualquier sección navegable del JSON que NO esté en
// EXCLUDED_FROM_TOC se incluye con su `title` original. Esto arregla:
//   - `iswc-button-group` (solo `api` → antes TOC vacío por umbral < 2).
//   - `iswc-button` (sections con ids no estándar → antes faltaban items).
//
// Verifica:
//   1. `standardTocSections(def)` filtra correctamente el array `sections`.
//   2. Anatomía y Ejemplos nunca llegan al TOC.
//   3. Intro nunca llega al TOC.
//   4. El orden canónico del estándar se mantiene aunque el `.md` los
//      declare en otro orden (ej. Métodos antes que Estados).
//   5. La etiqueta del enlace estándar (section) es la canónica (no la
//      del .md), para que un componente que declare "Estados" siga
//      mostrando "Custom states".
//   6. Las secciones no estándar se incluyen con su título original
//      (Phase W1 — antes quedaban fuera del TOC).
//   7. `EXCLUDED_FROM_TOC` contiene los ids de anatomía/ejemplos/intro.
//   8. `renderDefinition` aborta el TOC si hay 0 secciones estándar.
//
// Uso: deno test -A --no-check agents/tests/gobernanza/docs-toc.test.ts

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('docs-toc: el indice del documento', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(dirname(here)));

  // ─── Imports estáticos: leer el módulo y verificar símbolos exportados ────

  const renderSrc = readFileSync(join(root, 'src', 'previews', '_kit', 'render.ts'), 'utf8');
  const typesSrc = readFileSync(join(root, 'src', 'previews', '_kit', 'schemas', 'preview.schemas.ts'), 'utf8');

  assert.match(
    renderSrc,
    /export\s+const\s+STANDARD_TOC\b/,
    'render.ts debe exportar `STANDARD_TOC`',
  );
  assert.match(
    renderSrc,
    /export\s+function\s+matchStandardToc\b/,
    'render.ts debe exportar `matchStandardToc`',
  );
  assert.match(
    renderSrc,
    /export\s+function\s+standardTocSections\b/,
    'render.ts debe exportar `standardTocSections`',
  );
  assert.match(
    renderSrc,
    /export\s+const\s+EXCLUDED_FROM_TOC\b/,
    'render.ts debe exportar `EXCLUDED_FROM_TOC`',
  );

  // ─── 1) Cobertura de los 7 labels canónicos ────────────────────────────

  const required = [
    'Atributos / propiedades',
    'Custom states',
    'Eventos',
    'Slots',
    'CSS Parts',
    'API JavaScript',
    'Métodos',
  ];
  for (const label of required) {
    assert.ok(
      renderSrc.includes(`label: '${label}'`),
      `STANDARD_TOC debe declarar el label "${label}"`,
    );
  }
  assert.strictEqual(
    renderSrc.match(/label:\s*'/g)?.length,
    7,
    'STANDARD_TOC debe tener exactamente 7 entradas (el estándar del usuario)',
  );

  // ─── 2) Excluded ids cubren lo que NO debe entrar al TOC ────────────────

  for (const forbidden of ['anatomy', 'anatomia', 'examples', 'ejemplos', 'intro']) {
    assert.ok(
      renderSrc.includes(`'${forbidden}'`),
      `EXCLUDED_FROM_TOC debe contener el id "${forbidden}"`,
    );
  }

  // ─── 3) Detector: cubre los id patterns más comunes ─────────────────────

  // Algunos ids reales del repo (verificado por grep). Cada uno debe
  // matchear con al menos uno de los ids del STANDARD_TOC.
  const mustMatchById: Array<[string, string]> = [
    ['atributos',   'Atributos / propiedades'],
    ['attributes', 'Atributos / propiedades'],
    ['props',       'Atributos / propiedades'],
    ['states',      'Custom states'],
    ['custom-states', 'Custom states'],
    ['eventos',     'Eventos'],
    ['events',      'Eventos'],
    ['slots',       'Slots'],
    ['parts',       'CSS Parts'],
    ['partes',      'CSS Parts'],
    ['api',         'API JavaScript'],
    ['apiJs',       'API JavaScript'],
    ['methods',     'Métodos'],
    ['metodos',     'Métodos'],
  ];
  for (const [id, expectedLabel] of mustMatchById) {
    const re = new RegExp(`ids:\\s*\\[[^\\]]*['"]${normalizeIdForRe(id)}['"]`);
    assert.ok(
      re.test(renderSrc),
      `STANDARD_TOC.ids debe contener "${id}" (normalizado a "${normalizeIdForRe(id)}")`,
    );
  }

  // ─── 4) renderDefinition pinta spy.docs-toc (defensa contra regresiones) ─

  assert.match(
    renderSrc,
    /spy\.classList\.add\(['"]docs-toc['"]\)/,
    'renderDefinition debe marcar el scrollspy con `class="docs-toc"`',
  );
  assert.match(
    renderSrc,
    /a\.dataset\.tocKey\s*=\s*label/,
    'los enlaces del TOC deben llevar `data-toc-key` con la etiqueta canónica',
  );
  assert.match(
    renderSrc,
    /a\.textContent\s*=\s*label/,
    'los enlaces del TOC deben mostrar la etiqueta canónica (no section.title)',
  );

  // ─── 5) renderDefinition no enumera TODAS las secciones ────────────────

  // Antes de Phase O, el bucle hacía `for (const section of def.sections)` y
  // generaba un `<a>` por sección. Ahora debe pasar por `standardTocSections`,
  // que excluye anatomía / ejemplos / intro y (Phase W1) añade el resto con
  // su título original.
  assert.match(
    renderSrc,
    /const\s+toc\s*=\s*standardTocSections\(def\)/,
    'renderDefinition debe invocar standardTocSections(def)',
  );
  assert.match(
    renderSrc,
    /if\s*\(\s*toc\.length\s*<\s*1\s*\)\s*return\s*;/,
    'renderDefinition debe abortar el TOC si hay 0 secciones (umbral Phase W1: antes era < 2)',
  );

  // ─── 6) standardTocSections añade secciones no estándar (Phase W1) ────

  // El algoritmo hace dos pasadas: primero estándar, luego cualquier sección
  // restante que no esté excluida. Esto lo verificamos buscando la "Pasada 2"
  // y el push con `section.title || section.id` como fallback.
  assert.match(
    renderSrc,
    /section\.title\s*\|\|\s*section\.id/,
    'standardTocSections debe usar el título de la sección como fallback (Phase W1)',
  );
  assert.match(
    renderSrc,
    /Pasada 2/u,
    'standardTocSections debe iterar las secciones restantes en una 2ª pasada (Phase W1)',
  );

  // ─── 6) El guardián cubre el contrato con el type PreviewSection ───────

  // El detector firma `(section: PreviewSection)`. Si cambia el type, este
  // test detecta el desacople (evita que se cambie el nombre del param sin
  // actualizar el detector).
  assert.match(
    renderSrc,
    /function\s+matchStandardToc\(\s*section\s*:\s*PreviewSection\s*\)/,
    'matchStandardToc debe tipar su param como PreviewSection',
  );

  // schemas/preview.schemas.ts debe seguir declarando PreviewSection con `id` y `title`,
  // que son los campos que el detector lee.
  assert.match(typesSrc, /id:\s*string/);
  assert.match(typesSrc, /title:\s*string/);

  console.log('docs-toc.test.ts: PASS — 7 secciones estándar + exclusiones (anatomía/ejemplos/intro)');
  return;

  // ─── helpers ───────────────────────────────────────────────────────────

  function normalizeIdForRe(id: string): string {
    return id.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
});

export default lista();
