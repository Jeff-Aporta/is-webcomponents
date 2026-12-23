// @contexto INDICE.md · agents/tests/README.md
/**
 * skills-cdn.test.ts — skills de agentes publicadas en dist/cdn/skills/.
 *
 *   deno test -A --no-check tests/skills-cdn.test.ts
 */
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });


const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

test('existe skill is-cdn-install en fuente', async () => {
  const skill = join(raiz, 'agents/skills/is-cdn-install/SKILL.md');
  await access(skill);
  const src = await readFile(skill, 'utf8');
  assert.match(src, /^name:\s*is-cdn-install/m);
  assert.match(src, /sin npm ni npx/i);
  assert.match(src, /is-base\.min\.css/);
  assert.match(src, /Boot con fallback|MIRRORS/);
  assert.match(src, /dist\/cdn\/skills\/is-cdn-install/);
});

test('build.mjs copia agents/skills/ → dist/cdn/skills', async () => {
  const build = await readFile(join(raiz, 'agents/scripts/build/build.mjs'), 'utf8');
  assert.match(build, /skillsSrc|dist\/cdn\/skills|skillsOut/);
  assert.match(build, /is-cdn-install/);
});

test('el panel de CDN pide la Skill simple al snippet (enlaces + ver), sin visor MD', async () => {
  // El <iswc-cdn-snippet> ya no vive en el nucleo (lo publica la LIB `iswc-ui`, protocolo 17):
  // aqui lo que se vigila es el PANEL del nucleo, que es quien lo pinta: le pasa los enlaces
  // por `config` (la Skill simple) y no embebe un visor MD ni un prompt LLM.
  const src = await readFile(join(raiz, 'agents/scripts/dev/cdn-panel.js'), 'utf8');
  assert.match(src, /setAttribute\('config'/);
  assert.match(src, /docs:/);
  assert.doesNotMatch(src, /iswc-md-editor|data-slot="llm-prompt"/);
  // El contenido de SKILL_DOCS (la lista de enlaces de la Skill) vive ya en la LIB, junto al
  // snippet que lo pinta: lo vigila la LIB.
});

test('cdn-panel solo aporta el MD del módulo (skill general vive en SKILL_DOCS)', async () => {
  const src = await readFile(join(raiz, 'agents/scripts/dev/cdn-panel.js'), 'utf8');
  assert.match(src, /label:\s*'Módulo'/);
  assert.doesNotMatch(src, /is-cdn-install|Índice global|specs\/componentes/);
});

export default list();
