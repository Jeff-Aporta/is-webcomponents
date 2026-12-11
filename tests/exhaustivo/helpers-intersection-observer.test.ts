// @contexto INDICE.md · tests/exhaustivo/README.md
/**
 * intersection-observer.test.ts — Tier A (12 aserciones) para `<iswc-intersection-observer>`.
 *
 * Wrapper legacy que delega en createObserverElement('intersection').
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import type { PreviewDoc, SeccionPreview } from './schemas/helpers-intersection-observer.schemas.js';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const TAG = 'iswc-intersection-observer';
const TS  = join(ROOT, 'src', 'components', 'helpers', 'intersection-observer.ts');
const CSS = join(ROOT, '.tmp-scss', 'src', 'components', 'helpers', 'intersection-observer.css');
const JSON_PATH = join(ROOT, 'src', 'components', 'helpers', 'intersection-observer.json');

test('iswc-intersection-observer:  1. módulo existe', () => {
  assert.ok(existsSync(TS));
});

test('iswc-intersection-observer:  2. CSS hermano existe', () => {
  assert.ok(existsSync(CSS));
});

test('iswc-intersection-observer:  3. JSON existe y respeta iswc-preview/v1', () => {
  const json: PreviewDoc = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  assert.equal(json.tag, TAG);
  assert.equal(json.$schema, 'iswc-preview/v1');
});

test('iswc-intersection-observer:  delega en createObserverElement("intersection") del factory observer.ts', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(
    /createObserverElement\s*\(\s*['"]intersection['"]\s*[,)]/.test(src),
    'debe invocar createObserverElement("intersection")',
  );
});

test('iswc-intersection-observer:  importa createObserverElement desde ./observer.js', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/from\s*['"][./]+observer(?:\.js)?['"]/.test(src), 'debe importar desde ./observer.js');
});

test('iswc-intersection-observer:  está registrado con defineElement', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/(?:defineElement\s*\(\s*|static\s+(?:override\s+)?tag\s*=\s*|createObserverElement\(\s*'\w+',\s*)['"]iswc-intersection-observer['"]/.test(src));
});

test('iswc-intersection-observer:  hereda OBSERVED del observer genérico', () => {
  const src = readFileSync(TS, 'utf8');
  // Como es wrapper, no debe redefinir OBSERVED — lo toma del factory.
  assert.ok(!/OBSERVED\s*=\s*\[/.test(src), 'no debe redefinir OBSERVED');
});

test('iswc-intersection-observer:  el JSDoc documenta los atributos intersection (intersect-class, once, root, threshold)', () => {
  const src = readFileSync(TS, 'utf8');
  for (const a of ['intersect-class', 'once', 'root', 'threshold']) {
    assert.ok(src.includes(a), `JSDoc debe documentar "${a}"`);
  }
});

test('iswc-intersection-observer:  el JSDoc documenta el evento iswc-intersect', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/iswc-intersect/.test(src));
});

test('iswc-intersection-observer:  el componente existe en el manifest (catalog.ts)', () => {
  const cat = readFileSync(join(ROOT, 'src', 'previews', 'catalog.ts'), 'utf8');
  assert.ok(cat.includes(`"iswc-intersection-observer"`), 'debe estar registrado en catalog.ts');
});

test('iswc-intersection-observer:  CSS tiene regla para display:contents o similar (es transparente)', () => {
  const css = readFileSync(CSS, 'utf8');
  assert.ok(/display\s*:\s*contents/.test(css), 'el host debe ser display:contents (no tiene UI propia)');
});

test('iswc-intersection-observer:  el JSON declara atributos en el panel reference', () => {
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  const secciones: SeccionPreview[] = json.sections || [];
  const tieneRef = secciones.some((s: SeccionPreview) =>
    /reference|referencia|api|atributos|attr/i.test((s.title || '') + ' ' + (s.id || ''))
  );
  assert.ok(tieneRef, 'debe tener una sección con tabla de atributos');
});

export default lista();
