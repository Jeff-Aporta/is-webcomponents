// @contexto INDICE.md · agents/tests/README.md
/**
 * Guardián WHAT: el inventario que se lee antes de crear una pieza lista TODAS las que hay, en el kit base y en
 * los plugins, y ninguna que ya no exista.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { differences, expected } from '../../scripts/inventario.mjs';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

const RAIZ = join(import.meta.dirname, '..', '..', '..');
const inventario = readFileSync(join(RAIZ, 'agents', 'skills', 'iswc-base', 'inventario.md'), 'utf8');

test('inventario: están todas las piezas del kit y de los plugins, y ninguna de más', () => {
  assert.deepEqual(differences(inventario), [], 'corre: node agents/scripts/inventario.mjs');
});

test('inventario: una pieza nueva, retirada o mudada de repo se nota', () => {
  const [primero, ...resto] = expected();
  const conNueva = [{ ...primero!, tags: [...primero!.tags, 'iswc-pieza-nueva'] }, ...resto];
  assert.deepEqual(differences(inventario, conNueva), [`falta iswc-pieza-nueva (${primero!.repo})`]);
  const sinUna = [{ ...primero!, tags: primero!.tags.slice(1) }, ...resto];
  assert.deepEqual(differences(inventario, sinUna), [`sobra ${primero!.tags[0]} (${primero!.repo})`]);
});

test('inventario: las fichas del kit base existen', () => {
  const base = `https://raw.githubusercontent.com/${expected()[0]!.repo}/main/`;
  const fichas = [...inventario.matchAll(/\((https:[^)]+)\)/g)].map((m) => m[1]!).filter((u) => u.startsWith(base)).map((u) => u.slice(base.length));
  assert.ok(fichas.length > 0);
  assert.deepEqual(fichas.filter((f) => !existsSync(join(RAIZ, f))), []);
});

export default lista();
