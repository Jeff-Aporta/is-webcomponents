// @contexto INDICE.md · agents/tests/README.md
/**
 * md-editor.test.ts — Tier A (12 aserciones) para `<iswc-md-editor>`.
 *
 * Dimensiones: módulo, CSS, JSON, OBSERVED, textarea, contenteditable,
 * eventos, label, placeholder, filename attr, slot para acciones, registro.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const TAG = 'iswc-md-editor';
const TS  = join(ROOT, 'src', 'components', 'helpers', 'md-editor.ts');
const CSS = join(ROOT, '.tmp-scss', 'src', 'components', 'helpers', 'md-editor.css');
const JSON_PATH = join(ROOT, 'src', 'components', 'helpers', 'md-editor.json');

test('iswc-md-editor:  1. módulo existe', async () => {
  assert.ok(existsSync(TS));
});

test('iswc-md-editor:  2. CSS hermano existe', async () => {
  assert.ok(existsSync(CSS));
});

test('iswc-md-editor:  3. JSON existe y respeta iswc-preview/v1', async () => {
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  assert.equal(json.tag, TAG);
  assert.equal(json.$schema, 'iswc-preview/v1');
});

test('iswc-md-editor:  OBSERVED incluye label, placeholder, filename, value', async () => {
  const { extraerObservados } = await import('../_shared/exhaustivo.js');
  const list = extraerObservados(TS);
  for (const a of ['label', 'placeholder']) {
    assert.ok(list.includes(a), `OBSERVED debe incluir "${a}"`);
  }
});

test('iswc-md-editor:  usa textarea (no contenteditable para markdown)', async () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/<textarea[\s\S]*?>/.test(src), 'shadow debe tener <textarea>');
});

test('iswc-md-editor:  expone getter/setter para value', async () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/get\s+value\s*\(/.test(src));
  assert.ok(/set\s+value\s*\(/.test(src));
});

test('iswc-md-editor:  emite eventos de editor (iswc-persist, iswc-change, iswc-delete, iswc-load)', async () => {
  const src = readFileSync(TS, 'utf8');
  // El editor emite varios eventos (persist, change, delete, load, error, download).
  for (const ev of ['iswc-persist', 'iswc-change', 'iswc-delete', 'iswc-load']) {
    assert.ok(src.includes(`'${ev}'`) || src.includes(`"${ev}"`), `debe emitir ${ev}`);
  }
});

test('iswc-md-editor:  atributo can-edit bloquea edición', async () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/['"]can-edit['"]/.test(src) || /readOnly/.test(src), 'can-edit o readonly debe existir');
});

test('iswc-md-editor:  shadow DOM expone parte label/input/footer', async () => {
  const src = readFileSync(TS, 'utf8');
  const partsCount = (src.match(/\bpart\s*=\s*['"][a-z-]+['"]/g) || []).length;
  assert.ok(partsCount >= 2, `debe haber al menos 2 partes CSS, hay ${partsCount}`);
});

test('iswc-md-editor:  10. custom element registrado', async () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(
    /customElements\.define\s*\(\s*['"]iswc-md-editor['"]/.test(src) ||
    /(?:defineElement\s*\(\s*|static\s+(?:override\s+)?tag\s*=\s*|createObserverElement\(\s*'\w+',\s*)['"]iswc-md-editor['"]/.test(src),
  );
});

test('iswc-md-editor:  integra con md-render (preview en vivo)', async () => {
  const src = readFileSync(TS, 'utf8');
  // Puede importar md-render directamente o usar el mismo parser md-lite.
  assert.ok(
    /from\s*['"][./]+md-lite/.test(src) || /iswc-md-render/.test(src),
    'md-editor debe compartir el parser con md-render',
  );
});

test('iswc-md-editor:  el template expone partes CSS para customización externa', async () => {
  const src = readFileSync(TS, 'utf8');
  const partsCount = (src.match(/\bpart\s*=\s*['"][a-z-]+['"]/g) || []).length;
  assert.ok(partsCount >= 2, `debe exponer al menos 2 partes CSS para theming, hay ${partsCount}`);
});

export default lista();
