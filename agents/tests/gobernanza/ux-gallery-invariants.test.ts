// @contexto INDICE.md · agents/tests/README.md
/**
 * ux-gallery-invariants.test.ts
 *
 * Caza regresiones de la auditoría UX (6-ago-2026):
 *  - toast.preview.ts debe crear #toaster si el JSON no lo trae
 *  - IswcComponentPreview.on tolera target null
 *  - url-nav solo escribe ?s= (no params sueltos)
 *  - format-bytes tiene autofit
 *
 * Extensión: *.test.mjs (no .ts). agents/tests/ se commitea.
 */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });


const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

// El behavior del toast se fue con el dominio feedback/ a la LIB `iswc-ui` (protocolo 17): su
// guardián (que crea #toaster si el JSON no lo trae) vive alli.

test('IswcComponentPreview.on no crashea con target null', () => {
  const src = read('src/previews/_kit/component-preview.ts');
  // Firma TS multilínea: on(target: HTMLElement, …) — el guard es lo que importa.
  assert.match(src, /\bon\(\s*target\b/);
  assert.match(src, /!target|target\s*==\s*null|typeof target\.addEventListener/);
});

// El url-nav se fue con el dominio navigation/ a la LIB `iswc-ui` (protocolo 17): su guardián
// (escribe solo dentro de ?s=) vive alli.

test('format-bytes autofit', () => {
  // El autofit de bytes vive en el núcleo (iswc-format): el alias eswc-format-bytes
  // delega en él. Su guardián (format-alias) lo verifica con el QUÉ.
  const nucleo = read('src/components/helpers/format.ts');
  assert.match(nucleo, /autofit/);
  assert.match(nucleo, /n\s*\/\s*1024\s*>=\s*1|scaleAutofit/);

  // El <iswc-cdn-snippet> (que no debe traer el tamano del CDN) se fue a la LIB `iswc-ui`:
  // su guardián vive alli.
});

test('galería mergea keys de ?s= al cambiar component', () => {
  // La lógica del state vive en el bundle del SPA (app/app.ts), no inline
  // en index.html (la migración del inline JS al bundle cambió dónde están
  // los marcadores — el guardián se actualiza al nuevo contrato).
  const gallery = read('src/app/app.ts');
  assert.match(gallery, /readStateParam\(\)\s*\|\|\s*\{\}/);
  // Mergea: parte de una copia de prev y solo pisa `component`.
  assert.match(gallery, /const next(?::\s*\w+)?\s*=\s*\{\s*\.\.\.prev\s*\};/);
  assert.match(gallery, /next\.component\s*=\s*component\.tag;/);
});

test('ux-audit harness existe y no se confunde con .test.ts', () => {
  assert.ok(existsSync(join(root, 'agents/scripts/sondas/ux-audit.ts')));
  const src = read('agents/scripts/sondas/ux-audit.ts');
  assert.match(src, /pageerror|console/);
  assert.match(src, /screenshot/);
});

// Los behaviors de los dominios de interfaz (btn-ref, catalogo-gen) se fueron a la LIB `iswc-ui`
// (protocolo 17): sus guardiánes (asignan controller, el catalog apunta a su bundle) viven alli.

// El behavior del speed-dial se fue con el dominio actions/ a la LIB `iswc-ui` (protocolo 17):
// su guardián vive alli.

export default lista();
