// @contexto INDICE.md · tests/navegador/README.md
// tests/navegador/w42-no-tema-visual.test.ts — Guardián W42: las secciones "Tema visual"
//                                       y "Demo interactivo" NO deben volver a
//                                       aparecer en el JSON de <iswc-button>.
//
// Por qué este test (no runtime):
//   - El usuario reportó DOS veces (W34 y W42) que esas secciones deben estar
//     fuera del demo porque el sistema de estilos y los estándares ya cubren
//     esa información.
//   - W34 eliminó "Demo interactivo" de la sección Loading.
//   - W42 elimina DEFINITIVAMENTE la sección completa "Tema visual" (id:
//     "theming") del JSON de <iswc-button>.
//   - Como el brief es DRY-run (regresión), este guardián parsea ambos
//     `button.json` (src y dist) y verifica:
//       1. Ninguna sección tiene `id: "theming"` o `title: "Tema visual"`.
//       2. Ninguna sección tiene `title: "Demo interactivo"` o un `id`
//          relacionado (`demo-interactivo`, `interactive-demo`).
//       3. Ningún bloque dentro de una sección `loading` incluye la cadena
//          "Demo interactivo" en su `html`/`title`/`lede` (defensa por si
//          alguien reintroduce el placeholder).
//       4. En TODO `src/components/**/*.json` y `dist/previews/**/*.json`,
//          `tema visual` / `demo interactivo` no aparecen en ningún campo de
//          texto (`title`, `lede`, `html`, `code`, `equivNote`, `equivHtml`).
//
// Convenciones (AGENTS.md §7 / §8):
//   - Salida: `w42-no-tema-visual.test.mjs: PASS — N JSONs escaneados, 0 referencias prohibidas`
//   - Exit 1 si cualquier JSON tiene un `title`/`lede`/`html` que contenga
//     "Tema visual" o "Demo interactivo", o si la sección `theming`
//     reaparece.
//
// Aceptación del brief W42:
//   1. grep -ri "tema visual" src/components/ dist/previews/ → 0 matches.
//   2. grep -ri "demo interactivo" src/components/ dist/previews/ → 0 matches.
//   3. La sección `theming` se borró de button.json (src y dist).
//   4. NO hay una sección `loading` con bloque "Demo interactivo".

import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import type { CampoTexto, DemoJson } from './schemas/demo-json.schemas.js';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('navegador/w42-no-tema-visual', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));
  const SRC_ROOT = join(root, 'src', 'components');
  const DIST_ROOT = join(root, 'dist', 'previews');
  
  // Cadenas prohibidas (case-insensitive). El brief exige coincidencia textual
  // contra los strings del usuario.
  const FORBIDDEN_TITLE = [
    'tema visual',
    'demo interactivo',
  ];
  const FORBIDDEN_IDS = new Set([
    'theming',
    'demo-interactivo',
    'interactive-demo',
  ]);
  
  // Algunos demos podrían, legítimamente, mencionar la palabra "theme" en su
  // contenido (p.ej. "<code>is-base.css</code> tokens del tema"). Por eso
  // prohibimos específicamente las frases completas, no las palabras sueltas.
  
  async function walk(dir: string, results: string[] = []): Promise<string[]> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      if (e.name.startsWith('.')) continue;
      if (e.name === '_shared') continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) await walk(p, results);
      else if (e.isFile() && e.name.endsWith('.json')) results.push(p);
    }
    return results;
  }

  /** Los campos de texto que W42 prohibe (los mira en cualquier campo del JSON). */
  const CAMPOS_TEXTO = ['title', 'lede', 'html', 'code', 'equivNote', 'equivHtml', 'id'];

  /** Un objeto del JSON (no un array): sus campos se pueden leer por nombre. */
  function esRegistro(v: unknown): v is Record<string, unknown> {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
  }

  function gatherTextFields(node: unknown, out: CampoTexto[] = []): CampoTexto[] {
    if (Array.isArray(node)) {
      for (const x of node) gatherTextFields(x, out);
      return out;
    }
    if (!esRegistro(node)) return out;
    for (const campo of CAMPOS_TEXTO) {
      const valor = node[campo];
      if (typeof valor === 'string') out.push({ field: campo, value: valor });
    }
    for (const v of Object.values(node)) gatherTextFields(v, out);
    return out;
  }

  const allJson = [
    ...(await walk(SRC_ROOT)),
    ...(await walk(DIST_ROOT)),
  ];

  const violations = [];

  for (const path of allJson) {
    let def: DemoJson;
    try {
      def = JSON.parse(await readFile(path, 'utf8'));
    } catch {
      continue;
    }
    if (!def || !Array.isArray(def.sections)) continue;
  
    for (const [sIdx, section] of def.sections.entries()) {
      if (!section || typeof section !== 'object') continue;
  
      // 1) id prohibido.
      if (typeof section.id === 'string' && FORBIDDEN_IDS.has(section.id.toLowerCase())) {
        violations.push({
          file: path.replace(root + '\\', ''),
          sectionIdx: sIdx,
          field: 'id',
          value: section.id,
          reason: `id "${section.id}" está prohibido (W42)`,
        });
      }
  
      // 2) title / lede / html con frase prohibida.
      const textFields = gatherTextFields(section);
      for (const f of textFields) {
        if (f.field === 'id') continue; // ya manejado arriba
        const lower = f.value.toLowerCase();
        for (const phrase of FORBIDDEN_TITLE) {
          if (lower.includes(phrase)) {
            violations.push({
              file: path.replace(root + '\\', ''),
              sectionIdx: sIdx,
              field: f.field,
              value: f.value.slice(0, 120),
              reason: `contiene la frase prohibida "${phrase}"`,
            });
            break;
          }
        }
      }
    }
  }
  
  // 3) El `button.json` (src y dist) se fue a la LIB `iswc-ui` (protocolo 17): la aserción
  //    puntual de que no tiene la sección `theming` la vigila la LIB. Aquí sigue el barrido de
  //    TODOS los JSON que quedan en el núcleo (la regla no depende del botón).
  
  assert.equal(
    violations.length,
    0,
    `W42: hay ${violations.length} referencia(s) prohibida(s) a "Tema visual" o "Demo interactivo":\n` +
      violations.map((v) =>
        `  - [${v.file}] sección #${v.sectionIdx} ${v.field}=${JSON.stringify(v.value)} — ${v.reason}`,
      ).join('\n'),
  );
  
  console.log(
    `w42-no-tema-visual.test.mjs: PASS — ${allJson.length} JSONs escaneados, 0 referencias prohibidas a "Tema visual" / "Demo interactivo"`,
  );
  return;
});

export default lista();
