// @contexto INDICE.md · agents/tests/README.md
/**
 * arranque-minimo.test.ts — el GUARDIÁN del ESTÁNDAR de arranque mínimo.
 *
 * Las plantillas de `agents/skills/iswc-foundation/templates` son la referencia que copian las apps al re-pinar:
 * si el estándar se rompe ahí, se propaga a cada app nueva. Se comprueba que:
 *
 *   (a) toda página que usa el loader carga lo que pide, deja que el autoloader vea el resto y marca `data-app-ready`;
 *   (b) no hay estilos sueltos del kit (el CSS base y la paleta los ponen el loader o el bloque de precarga);
 *   (c) el arranque NO baja el kit entero: la app pide sus tags y los de la vista inicial, no todas las vistas;
 *   (d) la skill documenta el estándar (references/15-spa-y-paginas-sueltas.md § 3.4).
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const SKILL = join(RAIZ, 'agents', 'skills', 'iswc-foundation');
const PLANTILLAS = join(SKILL, 'templates');

/** HTMLs de una carpeta (recursivo). */
function htmls(dir: string): string[] {
  const salida: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) salida.push(...htmls(p));
    else if (e.name.endsWith('.html')) salida.push(p);
  }
  return salida;
}

const REL = (p: string): string => p.slice(PLANTILLAS.length + 1);
const PAGINAS = htmls(PLANTILLAS);
const CON_LOADER = PAGINAS.filter((p) => readFileSync(p, 'utf8').includes('iswcLoader'));

test('las plantillas que usan el loader arrancan con el autoloader y la marca de lista', () => {
  assert.ok(CON_LOADER.length > 0, 'hay plantillas con loader');
  for (const p of CON_LOADER) {
    const t = readFileSync(p, 'utf8');
    assert.ok(t.includes('cargarDeclarativos('), `${REL(p)}: carga los plugins declarados`);
    assert.ok(t.includes('observar()'), `${REL(p)}: el autoloader ve el resto del DOM`);
    assert.ok(t.includes('data-app-ready'), `${REL(p)}: marca la página como lista`);
  }
});

test('las plantillas no piden a mano las hojas del kit', () => {
  for (const p of PAGINAS) {
    const t = readFileSync(p, 'utf8');
    for (const hoja of ['is-base.min.css', 'palettes.min.css']) {
      const sueltas = t
        .split('\n')
        .filter((l) => l.includes(hoja) && l.includes('rel="stylesheet"') && !l.includes('noscript'));
      assert.deepEqual(sueltas, [], `${REL(p)}: ${hoja} no se pide a mano (las hojas base las pone el loader)`);
    }
  }
});

test('el arranque no baja el kit entero: tags de la app y de la vista inicial', () => {
  const t = readFileSync(join(PLANTILLAS, 'src', 'js', 'kit-tags.ts'), 'utf8');
  assert.ok(t.includes('VISTA_INICIAL'), 'kit-tags declara la vista inicial');
  const arranque = /export const tagsArranque[^;]*;/.exec(t)?.[0] ?? '';
  assert.ok(arranque.length > 0, 'kit-tags declara los tags del arranque');
  assert.ok(arranque.includes('VIEW_TAGS[VISTA_INICIAL]'), 'el arranque pide la vista inicial');
  assert.ok(!arranque.includes('.flat()'), 'el arranque no pide todas las vistas');
});

test('la skill documenta el arranque mínimo', () => {
  const t = readFileSync(join(SKILL, 'references', '15-spa-y-paginas-sueltas.md'), 'utf8');
  assert.ok(t.includes('El arranque mínimo'), 'la referencia explica el estándar');
  assert.ok(t.includes('cargarDeclarativos()'), 'la referencia explica cargarDeclarativos()');
  assert.ok(t.includes('observar()'), 'la referencia explica observar()');
});

export default lista();
