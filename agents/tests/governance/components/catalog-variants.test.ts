// @contexto INDICE.md · agents/tests/README.md
// agents/tests/governance/components/catalog-variants.test.ts
//
// Guardián del catálogo común de variants (QUÉ, no CÓMO): el spec
// `agents/specs/catalogo-variants.md` audita qué componentes aceptan `variant` y con qué catálogo.
//
// Lo que se comprueba aquí (lo que el kit PUEDE comprobar, sin red y sin los repos de las LIBs):
//   - V1 los componentes que el spec da por «ya cumplen» existen en el ECOSISTEMA: o en el manifest
//     del núcleo (`src/manifest.ts`) o en el registro de plugins del kit (`agents/scripts/quality/plugins.json`,
//     que es quien dice de qué repo sale cada tag). Un spec que nombra un componente inexistente es
//     un spec que miente.
//   - V2 el spec declara una fila por componente con superficie propia y esa lista es la que se cita:
//     el guardián mira el spec, no una copia de él.
//
// Lo que NO se comprueba aquí (lo corre cada LIB en su propia gate): que cada componente acepte de
// verdad el catálogo. Eso lo verifica el guardián de la LIB que lo trae.
//
// Uso: deno test -A --no-check agents/tests/governance/components/catalog-variants.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const SPEC = join(ROOT, 'agents', 'specs', 'catalogo-variants.md');

/** Los tags del núcleo (`src/manifest.ts`), leídos como texto (no se ejecuta nada). */
function tagsDelNucleo(): Set<string> {
  const fuente = readFileSync(join(ROOT, 'src', 'manifest.ts'), 'utf8');
  return new Set([...fuente.matchAll(/tag: '(iswc-[^']+)'/g)].map((m) => m[1]!));
}

/** Los tags que traen las LIBs (el registro de plugins del kit). */
function tagsDeLasLibs(): Set<string> {
  const registro = JSON.parse(readFileSync(join(ROOT, 'agents', 'scripts', 'quality', 'plugins.json'), 'utf8')) as {
    plugins?: Array<{ tags?: string[] }>;
  };
  const out = new Set<string>();
  for (const p of registro.plugins ?? []) for (const t of p.tags ?? []) out.add(t);
  return out;
}

/** La sección «Ya cumplen» del spec: los componentes que el audit da por buenos. */
function yaCumplen(spec: string): string[] {
  const seccion = /###\s*Ya cumplen\s*\n([\s\S]*?)(?:\n###|\n##|$)/.exec(spec)?.[1] ?? '';
  return [...seccion.matchAll(/iswc-[a-z0-9-]+/g)].map((m) => m[0]);
}

test('gobernanza/catalogo-variants: los componentes que el spec da por buenos existen en el ecosistema', () => {
  const spec = readFileSync(SPEC, 'utf8');
  const conocidos = new Set([...tagsDelNucleo(), ...tagsDeLasLibs()]);
  const auditados = yaCumplen(spec);
  assert.ok(auditados.length > 0, 'el spec debe listar los componentes que ya cumplen');
  const inexistentes = auditados.filter((t) => !conocidos.has(t));
  assert.deepEqual(inexistentes, [], `el spec nombra componentes que no están en el manifest ni en el registro de plugins: ${inexistentes.join(', ')}`);
});

test('gobernanza/catalogo-variants: el spec declara el catálogo común y su guardián', () => {
  const spec = readFileSync(SPEC, 'utf8');
  for (const variant of ['plain', 'outlined', 'filled', 'filled-outlined', 'accent']) {
    assert.ok(spec.includes(`\`${variant}\``), `el spec debe declarar el variant «${variant}»`);
  }
  assert.ok(
    spec.includes('agents/tests/governance/components/catalog-variants.test.ts'),
    'el spec debe citar a su guardián (agents/tests/governance/components/catalog-variants.test.ts)',
  );
});

export default list();
