// @contexto INDICE.md · agents/tests/README.md
/**
 * arranque-minimo.test.ts — el GUARDIÁN del ESTÁNDAR de arranque mínimo.
 *
 * Las plantillas de `agents/skills/iswc-foundation/templates` son la referencia que copian las apps al re-pinar:
 * si el estándar se rompe ahí, se propaga a cada app nueva. Se comprueba que:
 *
 *   (a) toda página carga `src/js/arranque.ts`: pide lo suyo, deja que el autoloader vea el resto y marca `data-app-ready`;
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
const CON_LOADER = PAGINAS.filter((p) => readFileSync(p, 'utf8').includes('precarga:inicio'));

test('las plantillas que usan el loader arrancan con el módulo de arranque, y es uno para todas', () => {
  assert.equal(CON_LOADER.length, PAGINAS.length, 'una plantilla no lleva el bloque que escribe el build');
  for (const p of CON_LOADER) {
    const t = readFileSync(p, 'utf8');
    assert.match(t, /<script type="module" src="(?:\.\/|(?:\.\.\/)+)dist\/cdn\/js\/arranque\.min\.mjs"><\/script>/, `${REL(p)}: no carga el arranque`);
    assert.ok(!/<script(?![^>]*\ssrc=)[^>]*>/.test(t), `${REL(p)}: lleva un script en línea`);
  }
  const arranque = readFileSync(join(PLANTILLAS, 'src', 'js', 'arranque.ts'), 'utf8');
  const pasos = ['cargarDeclarativos()', '.load(', '.observar()'].map((paso) => arranque.indexOf(`cargador.${paso.replace(/^\./, '')}`));
  assert.ok(pasos.every((i) => i > 0), 'falta un paso del arranque');
  assert.deepEqual(pasos, [...pasos].sort((a, b) => a - b), 'los plugins declarados van antes de pedir tags, y observar al final');
  assert.ok(arranque.includes("setAttribute('data-app-ready'"), 'no marca la página como lista');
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
