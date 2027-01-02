// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT del MÓDULO COMPARTIDO `deno-utils` (repo público `Jeff-Aporta/deno-utils`) en este repo:
 *   P1 el PIN queda declarado: repo, SHA de 40 caracteres y los módulos que se consumen (`reintentos`, `ficheros`).
 *   P2 NO hay copia en este repo (el módulo se consume por CDN): no existe carpeta `vendor/` y los tipos
 *      del módulo están declarados aparte (`src/types/deno-utils.d.ts`).
 *   P3 el reintento con espera creciente y la escritura atómica NO se duplican aquí: no queda copia propia
 *      (ni espera a mano ni temporal con `renameSync`). El cooldown ya no escribe ficheros (la memoria la guarda
 *      el plugin, en SQLite), así que el módulo queda solo declarado para los consumidores que lo necesiten.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import {
  DENO_UTILS_BASE,
  DENO_UTILS_FICHEROS,
  DENO_UTILS_MODULOS,
  DENO_UTILS_REPO,
  DENO_UTILS_SHA,
} from '../../../src/vendor-distributions/shared/deno-utils.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const TIPOS = join(RAIZ, 'src', 'types', 'deno-utils.d.ts');
/** El corredor de pruebas: ya no escribe ficheros (la memoria la guarda el plugin, en SQLite). */
const COOLDOWN = join(RAIZ, 'src/vendor-distributions/shared/testing/test-cooldown.ts');

/** Todos los `.ts`/`.mjs` de una carpeta (recursivo). */
function codigoDe(carpeta: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(carpeta, { withFileTypes: true })) {
    const p = join(carpeta, e.name);
    if (e.isDirectory()) out.push(...codigoDe(p));
    else if (/\.(ts|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

test('gobernanza/deno-utils-pin: P1 el pin del módulo compartido queda declarado (repo, SHA y módulos)', () => {
  assert.equal(DENO_UTILS_REPO, 'Jeff-Aporta/deno-utils', 'el repo del módulo compartido');
  assert.match(DENO_UTILS_SHA, /^[0-9a-f]{40}$/, 'el pin es un SHA de 40 caracteres');
  assert.equal(DENO_UTILS_BASE, `https://cdn.jsdelivr.net/gh/${DENO_UTILS_REPO}@${DENO_UTILS_SHA}/`, 'la base del consumo por CDN');
  // Los módulos que declara el pin: el reintento (`reintentos`, para los consumidores del kit) y la escritura atómica (`ficheros`).
  for (const modulo of ['reintentos', 'ficheros']) {
    assert(DENO_UTILS_MODULOS.includes(modulo as never), `el módulo \`${modulo}\` se consume con su pin`);
  }
  assert.deepEqual([...DENO_UTILS_FICHEROS].sort(), ['ficheros/atomico.mjs', 'reintentos/reintentar.mjs'], 'los ficheros que se consumen');
});

test('gobernanza/deno-utils-pin: P2 no hay copia del módulo en este repo (se consume por CDN)', () => {
  assert(!existsSync(join(RAIZ, 'vendor')), 'el repo no tiene carpeta `vendor/`: el módulo se consume por CDN');
  // La app sembrada tampoco lo copia: aquí ya no hay de dónde y crear una app fallaría.
  const siembra = readFileSync(join(RAIZ, 'agents/skills/iswc-foundation/templates/agents/scripts/vendor/vendor-iswc-tools.mjs'), 'utf8');
  assert(!siembra.includes('vendor/deno-utils'), 'la plantilla de apps pide una carpeta que el kit ya no tiene');
  // Los tipos los declaramos nosotros (el módulo es JS remoto): sin ellos el typecheck estricto no resolvería.
  assert(existsSync(TIPOS), 'faltan las declaraciones de tipos del módulo');
  const tipos = readFileSync(TIPOS, 'utf8');
  for (const f of DENO_UTILS_FICHEROS) {
    assert(tipos.includes(`${DENO_UTILS_BASE}${f}`), `los tipos no declaran el módulo: ${f}`);
  }
});

test('gobernanza/deno-utils-pin: P3 el reintento y la escritura atómica NO se duplican (viven en el módulo)', () => {
  const cooldown = readFileSync(COOLDOWN, 'utf8');
  // El cooldown no escribe ficheros: la memoria la guarda el plugin (SQLite) y el JSON viejo solo se renombra.
  assert(!/\bwriteFileSync\b/.test(cooldown), 'el cooldown no escribe ficheros');
  assert(!/\bescribirAtomico\(/.test(cooldown), 'el cooldown no escribe ficheros a mano');
  assert(!/\brenameSync\b/.test(cooldown), 'no queda la escritura atómica propia en el cooldown');
  assert(!cooldown.includes(DENO_UTILS_BASE), 'el corredor ya no consume el módulo: la memoria la guarda el plugin');
  // Una sola implementación: nadie más define el reintento ni la escritura atómica en el repo.
  // (Los tipos del módulo NO cuentan: `src/types/deno-utils.d.ts` solo declara su API.)
  const definiciones: string[] = [];
  for (const f of codigoDe(join(RAIZ, 'src'))) {
    if (f.includes(`${join('src', 'types')}`)) continue;
    const t = readFileSync(f, 'utf8');
    if (/export\s+(async\s+)?function\s+(reintentar|escribirAtomico|escribirJsonAtomico)\b/.test(t)) definiciones.push(f);
  }
  assert.deepEqual(definiciones, [], 'el reintento y la escritura atómica solo viven en el módulo compartido');
});

export default lista();
