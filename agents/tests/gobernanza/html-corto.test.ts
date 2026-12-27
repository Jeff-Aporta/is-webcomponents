// @contexto INDICE.md · agents/tests/README.md
/**
 * html-corto.test.ts — toda página HTML del repo cabe en 40 líneas y no lleva estilos en línea.
 *
 * Una página solo declara: metadatos, `boot.js`, sus hojas, sus módulos y la etiqueta de la vista. Los estilos y los
 * scripts van en ficheros (los comentarios los mira `html-sin-comentarios.test.ts`). Quedan fuera las que genera el build (`dist/`) y las de EXCEPCIONES, cada una con su motivo.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TOPE = 40;
/** ruta → motivo. Un documento para imprimir o un correo; una página normal no entra aquí. */
const EXCEPCIONES: Record<string, string> = {};

const largo = (texto: string): number => texto.trimEnd().split('\n').length;

function incumplimientos(ruta: string, texto: string): string[] {
  const fallos: string[] = [];
  if (largo(texto) > TOPE) fallos.push(`${ruta}: ${largo(texto)} líneas (tope ${TOPE})`);
  if (/<style[\s>]/i.test(texto)) fallos.push(`${ruta}: lleva <style> en línea`);
  return fallos;
}

test('gobernanza/html-corto: el control ve una página larga y una con <style>', () => {
  assert.deepEqual(incumplimientos('a.html', '<p>\n'.repeat(TOPE)), []);
  assert.equal(incumplimientos('a.html', '<p>\n'.repeat(TOPE + 1)).length, 1);
  assert.equal(incumplimientos('a.html', '<style>p{}</style>').length, 1);
});

test(`gobernanza/html-corto: las páginas del repo caben en ${TOPE} líneas`, () => {
  const paginas = execFileSync('git', ['ls-files', '*.html'], { cwd: RAIZ, encoding: 'utf8' })
    .split('\n')
    .filter((f) => f && !/(^|\/)(dist|vendor|node_modules)\//.test(f));
  assert.ok(paginas.length > 40, `solo se vieron ${paginas.length} páginas`);
  for (const ruta of Object.keys(EXCEPCIONES)) assert.ok(paginas.includes(ruta), `excepción de una página que no existe: ${ruta}`);
  const fallos = paginas.filter((f) => !(f in EXCEPCIONES)).flatMap((f) => incumplimientos(f, readFileSync(join(RAIZ, f), 'utf8')));
  assert.deepEqual(fallos, [], `\n${fallos.join('\n')}`);
});

/** Los archivos de al lado que carga una página (`./x.css`, `./x.js`), relativos a la raíz. Lo de `dist/` lo hace el build de cada app. */
const vecinos = (ruta: string, texto: string): string[] => [...texto.matchAll(/\s(?:src|href)="\.\/([^"?#]+\.(?:js|css))(?:\?[^"]*)?"/g)].map((m) => join(dirname(ruta), m[1]!).replaceAll('\\', '/'));

test('gobernanza/html-corto: lo que carga cada página está en git (un .gitignore no se lo come)', () => {
  assert.deepEqual(vecinos('a/b.html', '<link href="./b.css?v=1"><script src="./b.js"></script><a href="./otra/"></a>'), ['a/b.css', 'a/b.js']);
  const versionados = new Set(execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }).split('\n'));
  const paginas = [...versionados].filter((f) => f.endsWith('.html') && !/(^|\/)(dist|vendor|node_modules)\//.test(f));
  const faltan = paginas.flatMap((f) => vecinos(f, readFileSync(join(RAIZ, f), 'utf8')).filter((v) => !v.includes('dist/') && !versionados.has(v)).map((v) => `${f} → ${v}`));
  assert.deepEqual(faltan, [], `\n${faltan.join('\n')}`);
});

export default lista();
