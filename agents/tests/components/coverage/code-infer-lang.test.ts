// @contexto INDICE.md · agents/tests/README.md
/**
 * Inferencia de lang + softFormat para snippets de demos.
 */
import assert from 'node:assert/strict';
import { inferLanguage, resolveLanguage, softFormat, softFormatMode } from '../../../../src/core/format/code.ts';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'what' });


test('code-infer-lang: HTML de demos se infiere como html (no javascript)', () => {
  const snippet = '<iswc-button color="success">Aprobado</iswc-button>\n'
    + '<iswc-button color="danger" variant="outlined">Eliminar</iswc-button>';
  assert.equal(inferLanguage(snippet), 'html');
});

test('code-infer-lang: curl se infiere como shell', () => {
  assert.equal(
    inferLanguage('curl -X PUT \'https://api.example/api/x\' \\\n  -H \'Authorization: Bearer TOKEN\''),
    'shell',
  );
});

test('code-infer-lang: JS se sigue infiriendo como javascript', () => {
  assert.equal(inferLanguage('const x = 1;\nexport function f() {}'), 'javascript');
});

test('code-infer-lang: CSS se infiere como css', () => {
  assert.equal(inferLanguage(':root { --x: 1; }\n.foo { color: red; }'), 'css');
});

test('code-infer-lang: softFormat separa tags HTML en líneas', () => {
  const raw = '<iswc-button color="success">Aprobado</iswc-button> <iswc-button color="danger">X</iswc-button>';
  const out = softFormat(raw, softFormatMode('html'));
  assert.match(out, /\n/);
  assert.match(out, /iswc-button/);
});

test('code-infer-lang: alias curl resuelve al lenguaje shell', () => {
  assert.equal(resolveLanguage('curl')?.id, 'shell');
  assert.equal(resolveLanguage('bash')?.id, 'shell');
});

// `formatCode` vivía en `src/components/code/utils/` (dominio `code`): se fue con su dominio a la
// LIB `iswc-ui`. Aquí queda el motor del núcleo (`src/core/format/code.ts`).

export default list();
