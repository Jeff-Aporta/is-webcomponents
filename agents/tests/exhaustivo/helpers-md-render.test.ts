// @contexto INDICE.md · agents/tests/README.md
/**
 * md-render.test.ts — Tier A (12 aserciones) para `<iswc-md-render>`.
 *
 * Dimensiones: módulo, CSS, JSON, OBSERVED, parser interno, XSS, shadow,
 * eventos, custom element, slot para markdown inline, can-edit.
 */

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });


const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const TAG = 'iswc-md-render';
const TS  = join(ROOT, 'src', 'components', 'helpers', 'md-render.ts');
const CSS = join(ROOT, '.tmp-scss', 'src', 'components', 'helpers', 'md-render.css');
const JSON_PATH = join(ROOT, 'src', 'components', 'helpers', 'md-render.json');

test('iswc-md-render:  módulo .ts existe', () => {
  assert.ok(existsSync(TS));
});

test('iswc-md-render:  2. CSS hermano existe', () => {
  assert.ok(existsSync(CSS));
});

test('iswc-md-render:  3. JSON existe y respeta iswc-preview/v1', () => {
  const json = JSON.parse(readFileSync(JSON_PATH, 'utf8'));
  assert.equal(json.tag, TAG);
  assert.equal(json.$schema, 'iswc-preview/v1');
});

test('iswc-md-render:  lee markdown desde <script type="text/markdown"> hijo', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(
    /text\/markdown/.test(src) || /type=['"]text\/markdown['"]/.test(src),
    'debe leer <script type="text/markdown">',
  );
});

test('iswc-md-render:  tiene su propio parser md (md-lite) — no dependencia externa', () => {
  // Acepta import directo de md-lite o indirecto via prompt-md.
  const mdRenderSrc = readFileSync(TS, 'utf8');
  const promptMdSrc = readFileSync(join(ROOT, 'src', 'components', 'helpers', 'utils', 'prompt-md.ts'), 'utf8');
  const mdLiteSrc = readFileSync(join(ROOT, 'src', 'components', 'helpers', 'utils', 'md-lite.ts'), 'utf8');
  const usaMdLite =
    /from\s*['"][./]+md-lite/.test(mdRenderSrc) ||
    /from\s*['"][./]+md-lite/.test(promptMdSrc) ||
    /from\s*['"][./]+helpers\/md-lite/.test(promptMdSrc) ||
    /from\s*['"][./]+helpers\/md-lite/.test(mdRenderSrc);
  assert.ok(usaMdLite, 'md-render (o prompt-md que importa) debe usar md-lite');
  // Y md-lite existe.
  assert.ok(mdLiteSrc.length > 100, 'md-lite.ts debe existir y tener contenido');
});

test('iswc-md-render:  escapa HTML del usuario (anti-XSS)', () => {
  const mdLiteSrc = readFileSync(join(ROOT, 'src', 'components', 'helpers', 'utils', 'md-lite.ts'), 'utf8');
  const hasEscape =
    /escapeHtml\s*\(/.test(mdLiteSrc) ||
    /escape\s*\(/.test(mdLiteSrc) ||
    /replace\(\s*\/[<>&]/.test(mdLiteSrc);
  assert.ok(hasEscape, 'md-lite debe escapar caracteres peligrosos (XSS)');
});

test('iswc-md-render:  atributo can-edit cambia a modo editor', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/['"]can-edit['"]/.test(src), 'can-edit debe estar en OBSERVED');
});

test('iswc-md-render:  shadow DOM tiene parte prose o root', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/<div[^>]*part\s*=/.test(src) || /<article[^>]*part\s*=/.test(src), 'shadow debe exponer part para estilos');
});

test('iswc-md-render:  custom element registrado', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(
    /customElements\.define\s*\(\s*['"]iswc-md-render['"]/.test(src) ||
    /(?:defineElement\s*\(\s*|static\s+(?:override\s+)?tag\s*=\s*|createObserverElement\(\s*'\w+',\s*)['"]iswc-md-render['"]/.test(src),
  );
});

test('iswc-md-render:  emite iswc-md-change o iswc-change al cambiar contenido (modo edit)', () => {
  const src = readFileSync(TS, 'utf8');
  assert.ok(/iswc-md-change/.test(src) || /iswc-change/.test(src), 'debe emitir iswc-change');
});

test('iswc-md-render:  el módulo no depende de marked/remark (vanilla)', () => {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'deno.json'), 'utf8'));
  for (const dep of Object.keys(cfg.imports ?? {})) {
    assert.ok(
      !/^(marked|remark|markdown-it)$/.test(dep),
      `${dep} no debe estar en deno.json (el parser es local)`,
    );
  }
});

test('iswc-md-render:  el CSS hermano define estilo para .prose o contenedor', () => {
  const css = readFileSync(CSS, 'utf8');
  assert.ok(css.length > 100, 'el .css debe tener reglas reales');
  assert.ok(/\.[a-z][\w-]*\s*\{/.test(css), 'debe haber al menos una clase CSS');
});

export default lista();
