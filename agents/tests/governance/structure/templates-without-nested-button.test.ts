// @contexto INDICE.md · agents/tests/README.md
// agents/tests/governance/structure/templates-without-nested-button.test.ts
//
// Regla de accesibilidad que sigue vigente en el núcleo: ninguna plantilla de componente
// mete un <button> dentro de otro <button> (el botón interior no es alcanzable con el teclado
// y los lectores de pantalla lo anuncian dos veces).
//
// Antes este guardián vivía en `contrato-estructura.test.ts`, que además vigilaba el
// contrato de estructura de layout/ y navigation/: esos dominios se fueron a la LIB
// `iswc-ui` (protocolo 17), así que aquí solo queda la regla que el núcleo todavía puede
// comprobar sobre sus propios componentes (helpers/, media/ y preview/).
//
// Uso: deno run -A --no-check agents/tests/governance/structure/templates-without-nested-button.test.ts
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
/** Las carpetas de componente que quedan en el núcleo (las demás viven en la LIB iswc-ui). */
const Folders = ['helpers', 'media', 'preview'];

test('gobernanza/templates-sin-boton-anidado', () => {
  const fallos: string[] = [];
  for (const carpeta of Folders) {
    const dir = join(ROOT, 'src', 'components', carpeta);
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
      const fuente = readFileSync(join(dir, f), 'utf8');
      if (/<button\b(?:(?!<\/button>)[\s\S])*?<button\b/.test(fuente)) fallos.push(`${carpeta}/${f}: <button> dentro de <button>`);
    }
  }
  assert.deepEqual(fallos, []);
});

export default list();
