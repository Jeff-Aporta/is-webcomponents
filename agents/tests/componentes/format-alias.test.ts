// @contexto INDICE.md · agents/tests/README.md
/**
 * format-alias.test.ts — QUÉ: los formateadores del núcleo son UNA sola pieza.
 *
 * `iswc-format` implementa los cinco tipos (date|number|bytes|relative|text) y los
 * otros cuatro tags (`iswc-format-date`, `iswc-format-number`, `iswc-format-bytes`
 * e `iswc-relative-time`) son alias que delegan en él con su tipo fijo.
 *
 * Este guardián mira el QUÉ (quién es el dueño de la implementación y qué tags
 * existen), no el CÓMO (la clase, el render o el Intl de cada rama).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { extraerObservados } from '../_shared/exhaustivo.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Los alias y el tipo que cada uno fija. */
const ALIAS: readonly [string, string, readonly string[]][] = [
  ['format-date', 'date', ['date', 'locale', 'label', 'live']],
  ['format-number', 'number', ['value', 'type', 'currency', 'locale']],
  ['format-bytes', 'bytes', ['value', 'unit', 'display', 'autofit']],
  ['relative-time', 'relative', ['date', 'format', 'numeric', 'sync']],
];

const leer = (ruta: string): string => readFileSync(join(raiz, ruta), 'utf8');

/** El código sin comentarios (los ejemplos del JSDoc no cuentan). */
const soloCodigo = (fuente: string): string => fuente
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');

test('los formateadores del núcleo son UNA sola pieza: iswc-format implementa los cinco tipos', () => {
  const src = leer('src/components/helpers/format.ts');
  assert.match(src, /export class FormatElement\b/, 'el núcleo exporta la clase que implementa el formato');
  for (const tipo of ['date', 'number', 'bytes', 'relative', 'text']) {
    assert.ok(src.includes(`'${tipo}'`), `el núcleo debe conocer el tipo "${tipo}"`);
  }
});

test('cada alias delega en el núcleo y fija su tipo', () => {
  for (const [nombre, tipo] of ALIAS) {
    const src = leer(`src/components/helpers/${nombre}.ts`);
    assert.match(src, /from '\.\/format\.js'/, `${nombre} debe delegar en el núcleo (format.js)`);
    assert.ok(src.includes(`createFormatElement('${tipo}')`), `${nombre} debe fijar el tipo "${tipo}"`);
  }
});

test('cada alias registra su propio tag público', () => {
  for (const [nombre] of ALIAS) {
    const src = leer(`src/components/helpers/${nombre}.ts`);
    const tag = nombre === 'relative-time' ? 'iswc-relative-time' : `iswc-${nombre}`;
    assert.ok(src.includes(`'${tag}'`), `${nombre} debe registrar el tag ${tag}`);
  }
});

test('ningún alias reimplementa el formateo (la implementación es del núcleo)', () => {
  for (const [nombre] of ALIAS) {
    const codigo = soloCodigo(leer(`src/components/helpers/${nombre}.ts`));
    assert.doesNotMatch(codigo, /Intl\./, `${nombre} no debe usar Intl: el formateo vive en el núcleo`);
    assert.doesNotMatch(codigo, /new Intl/, `${nombre} no debe crear formateadores: el formateo vive en el núcleo`);
  }
});

test('cada alias declara los atributos de su API', () => {
  for (const [nombre, , atributos] of ALIAS) {
    const observados = extraerObservados(join(raiz, 'src/components/helpers', `${nombre}.ts`));
    for (const atributo of atributos) {
      assert.ok(observados.includes(atributo), `${nombre} debe observar "${atributo}"`);
    }
  }
});

test('cada alias conserva sus cuatro ficheros y su demo', () => {
  for (const [nombre] of ALIAS) {
    for (const ext of ['.ts', '.scss', '.md', '.json']) {
      const ruta = `src/components/helpers/${nombre}${ext}`;
      assert.ok(existsSync(join(raiz, ruta)), `debe existir ${ruta}`);
    }
    const json = JSON.parse(leer(`src/components/helpers/${nombre}.json`));
    assert.equal(json.$schema, 'iswc-preview/v1', `${nombre}.json debe respetar el esquema del preview`);
    assert.ok(Array.isArray(json.sections) && json.sections.length > 0, `${nombre}.json debe traer su demo`);
  }
});

test('el manifiesto del kit sigue declarando los cinco tags', () => {
  const manifiesto = leer('src/manifest.ts');
  for (const tag of ['iswc-format', 'iswc-format-date', 'iswc-format-number', 'iswc-format-bytes', 'iswc-relative-time']) {
    assert.ok(manifiesto.includes(`tag: '${tag}'`), `el manifiesto debe declarar ${tag}`);
  }
});

export default lista();
