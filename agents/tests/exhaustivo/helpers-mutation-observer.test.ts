// @contexto INDICE.md · agents/tests/README.md
/**
 * mutation-observer.test.ts — Tier A (12 aserciones) para `<iswc-mutation-observer>`.
 *
 * Wrapper legacy que delega en createObserverElement('mutation').
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const TAG = 'iswc-mutation-observer';
const TS  = join(ROOT, 'src', 'components', 'helpers', 'mutation-observer.ts');
const CSS = join(ROOT, '.tmp-scss', 'src', 'components', 'helpers', 'mutation-observer.css');
const JSON_PATH = join(ROOT, 'src', 'components', 'helpers', 'mutation-observer.json');

test('iswc-mutation-observer:  1. módulo existe', () => {
  assert.ok(existsSync(TS));
});

test('iswc-mutation-observer:  2. CSS hermano existe', () => {
  assert.ok(existsSync(CSS));
});

test('iswc-mutation-observer:  3. JSON existe y respeta iswc-preview/v1', () => {
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  assert.equal(json.tag, TAG);
  assert.equal(json.$schema, 'iswc-preview/v1');
});

test('iswc-mutation-observer:  delega en createObserverElement("mutation")', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/createObserverElement\s*\(\s*['"]mutation['"]\s*[,)]/.test(src));
});

test('iswc-mutation-observer:  importa desde ./observer.js', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/from\s*['"][./]+observer(?:\.js)?['"]/.test(src));
});

test('iswc-mutation-observer:  6. está registrado con defineElement', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/(?:defineElement\s*\(\s*|static\s+(?:override\s+)?tag\s*=\s*|createObserverElement\(\s*'\w+',\s*)['"]iswc-mutation-observer['"]/.test(src));
});

test('iswc-mutation-observer:  hereda OBSERVED del factory (no redefinir)', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(!/OBSERVED\s*=\s*\[/.test(src));
});

test('iswc-mutation-observer:  JSDoc documenta atributos de mutation (attr, child-list, character-data)', () => {
  const src = readFileSync(TS, 'utf8');
  for (const a of ['attr', 'child-list', 'character-data']) {
    assert.ok(src.includes(a));
  }
});

test('iswc-mutation-observer:  JSDoc documenta evento iswc-mutate', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/iswc-mutate/.test(src));
});

test('iswc-mutation-observer:  registrado en catalog.ts', () => {
  const cat = readFileSync(join(ROOT, 'src', 'previews', 'catalog.ts'), 'utf8');
  assert.ok(cat.includes(`"iswc-mutation-observer"`));
});

test('iswc-mutation-observer:  CSS host con display:contents', () => {
  const css = readFileSync(CSS, 'utf8');
  assert.ok(/display\s*:\s*contents/.test(css));
});

test('iswc-mutation-observer:  JSON tiene sección de reference o atributos documentados', () => {
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  const todasLasCeldas = JSON.stringify(json).toLowerCase();
  assert.ok(
    todasLasCeldas.includes('attr') || todasLasCeldas.includes('child-list'),
    'JSON debe documentar los attrs mutation',
  );
});

export default lista();
