// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián HOW: los tipos y schemas de una categoría viven en UN solo fichero `schemas.ts`,
 * al lado de los módulos que los usan (decisión del autor, 11-dic-2026).
 *
 *   R1 no hay ninguna carpeta `schemas/` en el repo: la fuente y el `dist/` versionado.
 *   R2 ningún import (ni tipo JSDoc) apunta a una ruta vieja (`.../schemas/<x>.schemas.ts`).
 *
 * R1 vigila también `dist/` a propósito: el `dist/` se versiona y se copia con `cp`, que
 * deja lo que ya no existe en el origen (una carpeta `schemas/` de la plantilla se
 * publicaba como ruta muerta sin que nadie lo notara).
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const RAIZ = dirname(dirname(dirname(here)));

/** Carpetas que no son del repo. */
const EXCLUIDOS = new Set(['node_modules', '.git', '.tmp']);

/** Todos los ficheros del repo (fuente y `dist/` versionado), sin `node_modules/`. */
function* ficheros(dir: string): Generator<string> {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUIDOS.has(entrada.name)) continue;
    const completa = join(dir, entrada.name);
    if (entrada.isDirectory()) yield* ficheros(completa);
    else yield completa;
  }
}

/** Rutas de import (y tipos JSDoc) que apuntan a una carpeta `schemas/`. */
function importsViejos(fuente: string): string[] {
  const salida: string[] = [];
  fuente.split('\n').forEach((linea, i) => {
    const esImport = /^\s*(?:import|export)\b[^;]*?from\s+['"]([^'"]+)['"]/.exec(linea);
    const esTipoJSDoc = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/.exec(linea);
    const rutaImport = esImport?.[1] ?? esTipoJSDoc?.[1];
    if (!rutaImport) return;
    if (!/\/schemas\/[^/]+\.schemas(\.ts)?$/.test(rutaImport)) return;
    salida.push(`${i + 1}: ${rutaImport}`);
  });
  return salida;
}

test('schemas: R1 no hay ninguna carpeta schemas/ en el repo', () => {
  const carpetas = new Set<string>();
  for (const fichero of ficheros(RAIZ)) {
    const relativa = fichero.slice(RAIZ.length + 1);
    const partes = relativa.split('/');
    partes.pop();
    partes.forEach((parte, i) => {
      if (parte === 'schemas') carpetas.add(partes.slice(0, i + 1).join('/'));
    });
  }
  const lista = [...carpetas].sort();
  assert.deepEqual(lista, [], `Carpetas schemas/ (los tipos viven en un schemas.ts junto a sus módulos):\n${lista.join('\n')}`);
});

test('schemas: R2 ningún import apunta a una ruta vieja de schemas/', () => {
  const ofensores: string[] = [];
  for (const fichero of ficheros(RAIZ)) {
    if (!/\.(ts|mts|js|mjs)$/.test(fichero)) continue;
    const relativa = fichero.slice(RAIZ.length + 1);
    const rutas = importsViejos(readFileSync(fichero, 'utf8'));
    for (const ruta of rutas) ofensores.push(`${relativa}:${ruta}`);
  }
  assert.deepEqual(ofensores, [], `Imports a rutas viejas (usa schemas.ts):\n${ofensores.join('\n')}`);
});

export default lista();
