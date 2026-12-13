// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT del MÓDULO COMPARTIDO `deno-utils` (repo público `Jeff-Aporta/deno-utils`) en este repo:
 *   P1 el PIN queda declarado: repo, SHA de 40 caracteres y los módulos que se consumen (`reintentos`, `ficheros`).
 *   P2 NO hay copia en este repo (el módulo se consume por CDN): no existe carpeta `vendor/` y los tipos
 *      del módulo están declarados aparte (`src/types/deno-utils.d.ts`).
 *   P3 el reintento con espera creciente y la escritura atómica NO se duplican aquí: el código importa el
 *      módulo compartido por CDN con su pin y no queda copia propia (ni espera a mano ni temporal con `renameSync`).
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
/** Los ficheros del kit que consumen el módulo compartido. */
const USOS = [
  { archivo: join(RAIZ, 'src/vendor-distributions/shared/testing/test-cooldown.ts'), modulo: 'ficheros' },
  { archivo: join(RAIZ, 'src/vendor-distributions/client/testing/stagehand.ts'), modulo: 'reintentos' },
];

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
  // Los dos módulos que usa el kit: el reintento (`reintentos`) y la escritura atómica (`ficheros`).
  for (const modulo of ['reintentos', 'ficheros']) {
    assert(DENO_UTILS_MODULOS.includes(modulo as never), `el módulo \`${modulo}\` se consume con su pin`);
  }
  assert.deepEqual([...DENO_UTILS_FICHEROS].sort(), ['ficheros/atomico.mjs', 'reintentos/reintentar.mjs'], 'los ficheros que se consumen');
});

test('gobernanza/deno-utils-pin: P2 no hay copia del módulo en este repo (se consume por CDN)', () => {
  assert(!existsSync(join(RAIZ, 'vendor')), 'el repo no tiene carpeta `vendor/`: el módulo se consume por CDN');
  // Los tipos los declaramos nosotros (el módulo es JS remoto): sin ellos el typecheck estricto no resolvería.
  assert(existsSync(TIPOS), 'faltan las declaraciones de tipos del módulo');
  const tipos = readFileSync(TIPOS, 'utf8');
  for (const f of DENO_UTILS_FICHEROS) {
    assert(tipos.includes(`${DENO_UTILS_BASE}${f}`), `los tipos no declaran el módulo: ${f}`);
  }
});

test('gobernanza/deno-utils-pin: P3 el reintento y la escritura atómica NO se duplican (viven en el módulo)', () => {
  const stagehand = readFileSync(USOS[1]!.archivo, 'utf8');
  const cooldown = readFileSync(USOS[0]!.archivo, 'utf8');
  // El generador de Stagehand usa el reintento del módulo compartido, por CDN con su pin.
  assert(stagehand.includes(`${DENO_UTILS_BASE}reintentos/reintentar.mjs`), 'el generador importa el módulo compartido por CDN');
  assert(stagehand.includes('reintentar('), 'el generador llama a `reintentar`');
  assert(!/\*\s*intento/.test(stagehand), 'no queda la espera a mano en el generador');
  // El cooldown usa la escritura atómica del módulo compartido, por CDN con su pin.
  assert(cooldown.includes(`${DENO_UTILS_BASE}ficheros/atomico.mjs`), 'el cooldown importa el módulo compartido por CDN');
  assert(cooldown.includes('escribirAtomico('), 'el cooldown llama a `escribirAtomico`');
  assert(!/\brenameSync\b/.test(cooldown), 'no queda la escritura atómica propia en el cooldown');
  assert(!/\bwriteFileSync\(tmp\b/.test(cooldown), 'no queda el temporal propio en el cooldown');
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
