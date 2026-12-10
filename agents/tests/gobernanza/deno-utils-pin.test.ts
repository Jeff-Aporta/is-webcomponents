// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT del MÓDULO COMPARTIDO `deno-utils` (repo público `Jeff-Aporta/deno-utils`) en este repo:
 *   P1 el PIN queda declarado: repo, SHA de 40 caracteres y los módulos vendorizados (`reintentos`, `ficheros`).
 *   P2 la copia vendorizada está (los ficheros que el manifiesto declara) y sus tipos están declarados.
 *   P3 el reintento con espera creciente y la escritura atómica NO se duplican aquí: el código usa el
 *      módulo compartido y no queda copia propia (ni espera a mano ni temporal con `renameSync`).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const VENDOR = join(RAIZ, 'vendor', 'deno-utils');
const MANIFIESTO = join(VENDOR, 'vendor.json');

type Pin = { repo?: string; sha?: string; modulos?: string[]; ficheros?: string[] };

const pin = (): Pin => JSON.parse(readFileSync(MANIFIESTO, 'utf8')) as Pin;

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
  const p = pin();
  assert.equal(p.repo, 'Jeff-Aporta/deno-utils', 'el repo del módulo compartido');
  assert.match(String(p.sha), /^[0-9a-f]{40}$/, 'el pin es un SHA de 40 caracteres');
  // Los dos módulos que usa el kit: el reintento (`reintentos`) y la escritura atómica (`ficheros`).
  for (const modulo of ['reintentos', 'ficheros']) {
    assert((p.modulos ?? []).includes(modulo), `el módulo \`${modulo}\` está vendorizado con su pin`);
  }
});

test('gobernanza/deno-utils-pin: P2 la copia vendorizada está (y sus tipos declarados)', () => {
  const p = pin();
  for (const f of p.ficheros ?? []) {
    const ruta = join(VENDOR, f);
    assert(existsSync(ruta), `falta la copia vendorizada: ${f}`);
    assert(readFileSync(ruta, 'utf8').length > 0, `la copia está vacía: ${f}`);
  }
  // Los tipos los declaramos nosotros (el módulo es JS): sin ellos el typecheck estricto no resolvería.
  for (const d of ['reintentos/reintentar.d.mts', 'ficheros/atomico.d.mts']) {
    assert(existsSync(join(VENDOR, d)), `faltan las declaraciones de tipos: ${d}`);
  }
});

test('gobernanza/deno-utils-pin: P3 el reintento y la escritura atómica NO se duplican (viven en el módulo)', () => {
  const stagehand = readFileSync(join(RAIZ, 'src/vendor-distributions/client/testing/stagehand.ts'), 'utf8');
  const cooldown = readFileSync(join(RAIZ, 'src/vendor-distributions/shared/testing/test-cooldown.ts'), 'utf8');
  // El generador de Stagehand usa el reintento del módulo compartido.
  assert(stagehand.includes('vendor/deno-utils/reintentos/reintentar.mjs'), 'el generador importa el módulo compartido');
  assert(stagehand.includes('reintentar('), 'el generador llama a `reintentar`');
  assert(!/\*\s*intento/.test(stagehand), 'no queda la espera a mano en el generador');
  // El cooldown usa la escritura atómica del módulo compartido.
  assert(cooldown.includes('vendor/deno-utils/ficheros/atomico.mjs'), 'el cooldown importa el módulo compartido');
  assert(cooldown.includes('escribirAtomico('), 'el cooldown llama a `escribirAtomico`');
  assert(!/\brenameSync\b/.test(cooldown), 'no queda la escritura atómica propia en el cooldown');
  assert(!/\bwriteFileSync\(tmp\b/.test(cooldown), 'no queda el temporal propio en el cooldown');
  // Una sola implementación: nadie más define el reintento ni la escritura atómica en el repo.
  const definiciones: string[] = [];
  for (const f of codigoDe(join(RAIZ, 'src'))) {
    const t = readFileSync(f, 'utf8');
    if (/export\s+(async\s+)?function\s+(reintentar|escribirAtomico|escribirJsonAtomico)\b/.test(t)) definiciones.push(f);
  }
  assert.deepEqual(definiciones, [], 'el reintento y la escritura atómica solo viven en el módulo compartido');
});

export default lista();
