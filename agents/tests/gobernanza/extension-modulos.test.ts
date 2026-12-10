// @contexto INDICE.md · agents/tests/README.md
/**
 * extension-modulos.test.ts — la extensión declara el tipo (plan D2, fase F3): `.mjs` = módulo ES, `.js` = clásico.
 *
 *   (a) en dist/cdn todo módulo ES termina en `.min.mjs` o está en `_chunks/*.mjs`; los únicos `.js` permitidos son
 *       la copia compat `core/loader.min.js` (F5 la retira) y los artefactos clásicos `*.classic.js`;
 *   (b) en src/**, agents/skills/**, agents/specs/** y README.md no queda `<módulo del kit>.min.js` (misma detección que el codemod
 *       agents/scripts/codemods/min-mjs.mjs; sus excepciones: terceros, galería, pines SHA, líneas de compat, historia);
 *   (c) deps.json (índice) y deps/<cat>.json no nombran ningún `.js`.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { pendientes } from '../../scripts/codemods/min-mjs.mjs';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const DIST = join(RAIZ, 'dist', 'cdn');

/** Carpetas de dist/cdn que no son módulos del kit: copias de fuentes para vendorizar y documentación. */
const NO_MODULOS = /^(skills|agents\/skills|vendor-distributions|build)\//;

/** `.js` permitidos en dist/cdn. */
const JS_PERMITIDO = (ruta: string) => ruta === 'core/loader.min.js' || ruta.endsWith('.classic.js');

test('gobernanza/extension-modulos: en dist/cdn los módulos ES son .min.mjs o _chunks/*.mjs', () => {
  if (!existsSync(DIST)) return;
  const rutas = readdirSync(DIST, { recursive: true }).map((r) => String(r).replaceAll('\\', '/')).filter((r) => !NO_MODULOS.test(r));
  const malos: string[] = [];
  for (const r of rutas) {
    if (r.endsWith('.js') && !JS_PERMITIDO(r)) malos.push(r);
    if (r.endsWith('.mjs') && !r.endsWith('.min.mjs') && !/^_chunks\/[^/]+\.mjs$/.test(r) && r !== 'loader.min.mjs') malos.push(r);
  }
  assert.deepEqual(malos, [], `módulos con extensión fuera de la regla D2: ${malos.slice(0, 10).join(', ')}`);
  assert.ok(rutas.some((r) => r.startsWith('_chunks/')), 'dist/cdn/_chunks/ vacío: ¿build único sin splitting?');
});

test('gobernanza/extension-modulos: sin .min.js del kit en src, agents/skills, agents/specs y README', () => {
  const quedan = pendientes(['src', 'agents/skills', 'agents/specs', 'README.md'], RAIZ);
  assert.deepEqual(quedan, {}, `quedan .min.js del kit (corre agents/scripts/codemods/min-mjs.mjs): ${JSON.stringify(quedan)}`);
});

test('gobernanza/extension-modulos: deps.json y deps/<cat>.json no nombran .js', () => {
  if (!existsSync(join(DIST, 'deps.json'))) return;
  const partes = existsSync(join(DIST, 'deps')) ? readdirSync(join(DIST, 'deps')).map((n) => join('deps', n)) : [];
  for (const rel of ['deps.json', ...partes]) {
    const texto = readFileSync(join(DIST, rel), 'utf8');
    assert.doesNotMatch(texto, /\.js"/, `${rel} debe nombrar solo .mjs`);
  }
});

export default lista();
