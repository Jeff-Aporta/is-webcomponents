// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT de las descripciones de las fichas (`src/components/**\/*.json`, `iswc-preview/v1`):
 *   D1 (determinista) ninguna descripción es la plantilla «Documentación y demos del componente…»,
 *      ni está vacía, ni repite solo el tag.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });


const RAIZ = join(import.meta.dirname, '..', '..', '..');
const PLANTILLA = /^Documentaci[oó]n y demos del componente/i;

function fichas(dir: string, out: Array<{ tag: string; descripcion: string; archivo: string }> = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) fichas(p, out);
    else if (e.name.endsWith('.json') && !e.name.includes('schemas')) {
      try {
        const j: unknown = JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));
        if (j && typeof j === 'object' && (j as { $schema?: unknown }).$schema === 'iswc-preview/v1') {
          const o = j as { tag?: unknown; description?: unknown };
          out.push({ tag: String(o.tag ?? ''), descripcion: String(o.description ?? '').trim(), archivo: p });
        }
      } catch { /* no es ficha */ }
    }
  }
  return out;
}

const TODAS = fichas(join(RAIZ, 'src', 'components'));

test('fichas: D1 ninguna descripción es plantilla, vacía o solo el tag', () => {
  // El umbral baja con cada dominio que sale a una LIB (aquí la interfaz a `iswc-ui`).
  assert.ok(TODAS.length > 15, `pocas fichas: ${TODAS.length}`);
  const malas = TODAS.filter((f) => !f.descripcion || PLANTILLA.test(f.descripcion) || f.descripcion.replace(/[<>&;lgt]/g, '').trim() === f.tag);
  assert.deepEqual(malas.map((f) => f.tag), [], `descripciones sin contenido: ${malas.map((f) => `${f.tag} (${f.descripcion.slice(0, 60)})`).join(' | ')}`);
});

export default lista();
