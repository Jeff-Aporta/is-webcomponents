// @contexto INDICE.md · agents/tests/README.md
// nombre-estilo-diagrama.test.ts — el nombre del estilo visual de los diagramas.
//
// QUÉ exige este guardián (no CÓMO se pinta):
//
//   N1  El estilo se pide por su nombre canónico: `paradigm` (el de Visual Paradigm).
//       Los editables del kit (agents/tests/fixtures) no piden el nombre viejo.
//   N2  La skill de diagramas dice cuál es el nombre canónico y que el nombre viejo
//       (`insoft`) queda como alias deprecado (avisa y se retira).
//   N3  El visor del kit pide el estilo por el nombre canónico.
//
// El nombre viejo `insoft` es la marca que el kit ya no tiene: el guardián de
// identidad (identidad.test.ts, I1) la prohíbe; este guardián vigila
// el otro extremo, que los editables no LO PIDAN (conservan nombres propios del
// ISS, como `npm @ingenieria_insoft`, y esos no son el estilo).
//
// Uso:  deno test -A agents/tests/gobernanza/nombre-estilo-diagrama.test.ts
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** El nombre canónico del estilo (el de Visual Paradigm). */
const CANONICO = 'paradigm';

/** El nombre viejo: sigue valiendo por alias, pero avisa (deprecado). */
const VIEJO = 'insoft';

/** Variantes del nombre canónico que se piden según el tipo de diagrama. */
const VARIANTES = new Set([CANONICO, `${CANONICO}-cd`, `${CANONICO}-class`, `${CANONICO}-seq`, `${CANONICO}-flow`]);

/** Solo el valor de un atributo/campo: `"insoft"`, `'insoft-cd'`. */
const VALOR_VIEJO = new RegExp(`(['"\`])${VIEJO}(-[a-z]+)?\\1`, 'g');

/** Ficheros de texto que pueden pedir un estilo. */
const TEXTO = /\.(json|mjs|html)$/;

function ficheros(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) ficheros(p, out);
    else if (TEXTO.test(e.name)) out.push(p);
  }
  return out;
}

test('gobernanza/nombre-estilo-diagrama: N1 los editables piden el estilo por su nombre canónico', () => {
  const ofensores: string[] = [];
  for (const p of ficheros(join(RAIZ, 'agents', 'tests', 'fixtures'))) {
    const texto = readFileSync(p, 'utf8');
    for (const m of texto.matchAll(VALOR_VIEJO)) {
      const linea = texto.slice(0, m.index).split('\n').length;
      ofensores.push(`${p.slice(RAIZ.length + 1)}:${linea}`);
    }
  }
  assert.deepEqual(
    ofensores,
    [],
    `los editables piden el estilo "${CANONICO}", no el nombre viejo "${VIEJO}" (alias deprecado):\n  ${ofensores.join('\n  ')}`,
  );
});

test('gobernanza/nombre-estilo-diagrama: N2 la skill dice el nombre canónico y el alias deprecado', () => {
  const skill = readFileSync(join(RAIZ, 'agents', 'skills', 'iswc-diagramas-enriquecidos', 'SKILL.md'), 'utf8');
  assert.ok(skill.includes(`\`${CANONICO}\``), `la skill nombra el estilo ${CANONICO}`);
  assert.ok(skill.includes(VIEJO), `la skill menciona el alias ${VIEJO}`);
  assert.ok(
    /deprecad/i.test(skill),
    `la skill avisa de que el alias ${VIEJO} está deprecado`,
  );
});

test('gobernanza/nombre-estilo-diagrama: N3 el visor del kit pide el estilo canónico', () => {
  // El visor del kit (`server-api-docs`) se fue a la LIB iswc-ui. En el núcleo queda el
  // renderizador de lotes (los editables del kit), que también pide el estilo por su nombre
  // canónico: ese es el punto del núcleo que este guardián sigue vigilando.
  const visor = readFileSync(join(RAIZ, 'src', 'vendor-distributions', 'client', 'tools', 'render-lab.ts'), 'utf8');
  assert.ok(
    new RegExp(`['"]diagram-style['"]\\s*:\\s*['"]${CANONICO}['"]`).test(visor),
    `el visor pide diagram-style="${CANONICO}"`,
  );
  assert.ok(
    !new RegExp(`['"]diagram-style['"]\\s*:\\s*['"]${VIEJO}`).test(visor),
    'el visor no pide el nombre viejo',
  );
});

test('gobernanza/nombre-estilo-diagrama: los ficheros de tema del plugin son los cinco canónicos', () => {
  // Los temas (los cinco JSON) viven en el plugin de diagramas (repo iswc-diagrams):
  // en el kit solo queda el nombre. Si el kit los recupera, tienen que ser los cinco.
  const dir = join(RAIZ, 'src', 'components', 'diagrams', 'utils', 'themes');
  let hay = true;
  try {
    hay = statSync(dir).isDirectory();
  } catch {
    hay = false;
  }
  if (!hay) return; // los estilos viven en el plugin: aquí no hay nada que mirar
  const nombres = readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => n.replace(/\.json$/, ''));
  assert.deepEqual(nombres.sort(), [...VARIANTES].sort(), 'los estilos de diagrama son los cinco del kit');
});

export default lista();
