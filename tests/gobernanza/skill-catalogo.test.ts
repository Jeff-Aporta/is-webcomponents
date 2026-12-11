// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * Guardián WHAT: la skill principal enruta TODO componente publicado. Cada tag del manifest tiene su
 * fila en `agents/skills/iswc-base/catalog.md` (así un agente sabe qué componente usar) y la ficha `.md`
 * que esa fila nombra existe en `src/components/`.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });


const RAIZ = join(import.meta.dirname ?? '.', '..', '..');
const catalogo = readFileSync(join(RAIZ, 'agents', 'skills', 'iswc-base', 'catalog.md'), 'utf8');
const manifest = readFileSync(join(RAIZ, 'src', 'manifest.ts'), 'utf8');
const tags = [...new Set([...manifest.matchAll(/tag:\s*'(iswc-[a-z0-9-]+)'/g)].map((m) => m[1]))];

test('skill: todo tag del manifest tiene fila en catalog.md', () => {
  const faltan = tags.filter((t) => !catalogo.includes(`\`<${t}>\``));
  assert.deepEqual(faltan, [], `tags sin fila en agents/skills/iswc-base/catalog.md:\n${faltan.join('\n')}`);
});

test('skill: toda ficha que nombra catalog.md existe', () => {
  const fichas = [...new Set([...catalogo.matchAll(/^\| `([a-z-]+\/[a-z0-9-]+\.md)` \|/gm)].map((m) => m[1]))];
  const rotas = fichas.filter((f) => !existsSync(join(RAIZ, 'src', 'components', f)));
  assert.deepEqual(rotas, [], `fichas que no existen:\n${rotas.join('\n')}`);
});

export default lista();
