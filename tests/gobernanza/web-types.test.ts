// @contexto INDICE.md · tests/gobernanza/README.md
﻿// web-types.test.ts — los metadatos del kit para los editores.
//
// VS Code (y los que leen su formato) y JetBrains (WebStorm) quieren saber de cada componente sus
// props, sus slots, sus CSS parts y sus eventos. Eso sale de las fuentes, asi que se genera:
//
//   dist/cdn/vscode.html-custom-data.json
//   dist/cdn/web-types.json
//
// Los dos se descargan al abrir el editor: van minificados (B.3).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import type { VscodeCustomData, WebTypes } from './schemas/web-types.schemas.js';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(dirname(here));
const CDN = join(ROOT, 'dist', 'cdn');
const VSCODE = join(CDN, 'vscode.html-custom-data.json');
const WEBTYPES = join(CDN, 'web-types.json');

/**
 * Los tags del manifest. Un componente de PLUGIN no se publica por el kit (lo publica su LIB), asi que no
 * tiene metadatos de editor aqui: se excluye (protocolo 17).
 */
function tagsDelManifiesto(): string[] {
  const texto = readFileSync(join(ROOT, 'src', 'manifest.ts'), 'utf8');
  return [...texto.matchAll(/^\s*\{ tag: '(iswc-[a-z0-9-]+)'([^\n]*)$/gm)]
    .filter((m) => !/plugin: \{/.test(m[2] ?? ''))
    .map((m) => m[1]!);
}

test('gobernanza/web-types: los dos archivos se publican', () => {
  if (!existsSync(CDN)) {
    console.log('  dist/cdn no existe: se salta (corre `deno task build` antes del gate)');
    return;
  }
  assert.ok(existsSync(VSCODE), 'falta dist/cdn/vscode.html-custom-data.json');
  assert.ok(existsSync(WEBTYPES), 'falta dist/cdn/web-types.json');
});

test('gobernanza/web-types: van minificados', () => {
  if (!existsSync(VSCODE)) return;
  for (const p of [VSCODE, WEBTYPES]) {
    const x = readFileSync(p, 'utf8');
    assert.equal(x, JSON.stringify(JSON.parse(x)), p + ' no va minificado');
  }
});

test('gobernanza/web-types: sale un tag por cada componente del manifest', () => {
  if (!existsSync(VSCODE)) return;
  const vscode: VscodeCustomData = JSON.parse(readFileSync(VSCODE, 'utf8'));
  const webtypes: WebTypes = JSON.parse(readFileSync(WEBTYPES, 'utf8'));
  const tags = tagsDelManifiesto();
  // El umbral baja con cada dominio que sale a una LIB: los 8 dominios de interfaz se fueron a
  // `iswc-ui` (protocolo 17) y con ellos sus tags. En el núcleo quedan los 23 componentes
  // propios (helpers/, media/ y preview/): los de las LIBs los publica su LIB.
  assert.ok(tags.length > 15, 'el manifiesto debe listar los componentes');
  const enVscode = new Set(vscode.tags.map((t) => t.name));
  const enWebtypes = new Set(webtypes.contributions.html.elements.map((e) => e.name));
  const faltan = tags.filter((t) => !enVscode.has(t) || !enWebtypes.has(t));
  assert.deepEqual(faltan, [], 'estos componentes no estan en los metadatos del editor');
});

test('gobernanza/web-types: las props vienen de los @prop de verdad', () => {
  if (!existsSync(VSCODE)) return;
  const vscode: VscodeCustomData = JSON.parse(readFileSync(VSCODE, 'utf8'));
  // En el núcleo ya no queda ningún componente con `@prop` (los de interfaz se fueron a `iswc-ui`),
  // pero la regla sigue viva: toda prop publicada dice su tipo.
  for (const t of vscode.tags) {
    assert.ok(t.attributes.every((a) => a.description), `${t.name}: toda prop dice su tipo`);
  }
});

test('gobernanza/web-types: los eventos y los slots tambien estan', () => {
  if (!existsSync(VSCODE)) return;
  const vscode: VscodeCustomData = JSON.parse(readFileSync(VSCODE, 'utf8'));
  // `iswc-input` se fue a la LIB `iswc-ui`; en el nucleo el componente con eventos, slots y parts es el visor.
  const entrada = vscode.tags.find((t) => t.name === 'iswc-lightbox');
  assert.ok(entrada, 'iswc-lightbox debe estar');
  assert.ok(entrada.events.length > 0, 'iswc-lightbox declara eventos');
  assert.ok(entrada.slots.length > 0, 'iswc-lightbox declara slots');
  assert.ok(entrada.cssProperties.length > 0, 'iswc-lightbox declara CSS parts');
});

export default lista();
