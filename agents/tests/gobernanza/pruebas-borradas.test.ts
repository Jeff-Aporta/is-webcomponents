// @contexto INDICE.md · agents/tests/README.md
/**
 * pruebas-borradas.test.ts — guardián del INVENTARIO de pruebas borradas.
 *
 * Constitution C-4 ("ningún cambio de comportamiento entra sin spec y sin guardián") y
 * `agents/specs/testing.md` S-T10: borrar pruebas sin dejar constancia de a dónde migraron es
 * perder cobertura EN SILENCIO. El commit `b61a072` borró 336 ficheros de prueba (49.735
 * líneas) sin inventario; este guardián es lo que lo impide a partir de ahora.
 *
 * Qué mira (todo sale de `agents/scripts/inventario-pruebas-borradas.mjs`, la fuente única):
 *
 *   P1 el script del inventario y su prueba pasan;
 *   P2 el inventario (`agents/runbooks/pruebas-borradas.md`) registra TODAS las pruebas que el
 *      historial borró, y solo esas (nada de filas que el historial no pueda justificar);
 *   P3 el veredicto (MIGRADO / NO_MIGRADO) y el recuento de líneas de cada fila son los de verdad;
 *   P4 el manifiesto de la LIB (`agents/scripts/inventario-pruebas-borradas.lib.json`) está al
 *      día con el pin que registra el repo (`agents/scripts/plugins.json`).
 *
 * Un rojo aquí significa: o el inventario está viejo, o alguien borró pruebas sin registrarlas.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { definirPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { correrPruebas } from '../../scripts/inventario-pruebas-borradas_test.mjs';
import {
  RAIZ,
  RUTA_DOC,
  RUTA_LIB,
  compararInventarios,
  construirInventario,
  leerArbolKit,
  leerBorradasDePruebas,
  leerManifiestoLib,
  leerPinLib,
  mdAInventario,
} from '../../scripts/inventario-pruebas-borradas.mjs';

type Entrada = { ruta: string; commit: string; fecha: string; asunto: string; lineas: number; estado: string; equivalente: string };
type Inventario = { entradas: Entrada[]; resumen: { commit: string; fecha: string; asunto: string; ficheros: number; lineas: number; migrados: number; noMigrados: number }[] };

/**
 * El factor de cooldown de este guardián: `0` (casi) para que CORRA en cada gate.
 *
 * El cooldown estándar dejaría este guardián 19 h fuera tras un verde (48 s × 1440): justo el
 * tiempo que tardaría un commit en borrar pruebas sin que nadie se entere. Un guardián que solo
 * mira de vez en cuando no vigila nada, así que aquí el cooldown se deja en cero.
 */
const SIEMPRE = 0.001;

/** El inventario recalculado (se calcula una vez por corrida: el escaneo del historial es caro). */
let cache: Inventario | null = null;

/** El inventario que el repo dice ahora mismo (el del historial, el del árbol y el de la LIB). */
function inventario(): Inventario {
  if (cache) return cache;
  const borradas = leerBorradasDePruebas(RAIZ);
  const arbolKit = leerArbolKit(RAIZ);
  const manifiestoLib = leerManifiestoLib(RAIZ);
  cache = construirInventario(borradas, arbolKit, manifiestoLib.pruebas) as Inventario;
  return cache;
}

export default definirPruebas([
  {
    nombre: 'gobernanza/pruebas-borradas: P1 la prueba del script del inventario pasa',
    categoria: 'how',
    factorCooldown: SIEMPRE,
    correr() {
      const r = correrPruebas();
      assert.deepEqual(r.fallos, [], 'fallos en la prueba del script:\n' + r.fallos.join('\n'));
      assert.ok(r.total > 0, 'la prueba del script tiene casos');
    },
  },
  {
    nombre: 'gobernanza/pruebas-borradas: P2 el inventario registra todas las pruebas que el historial borró',
    categoria: 'how',
    factorCooldown: SIEMPRE,
    timeoutMs: 600000,
    correr() {
      const rutaDoc = join(RAIZ, RUTA_DOC);
      assert.ok(existsSync(rutaDoc), 'no existe el inventario ' + RUTA_DOC + ' (genéralo con el script)');
      const filas = mdAInventario(readFileSync(rutaDoc, 'utf8'));
      assert.ok(filas.length > 0, 'el inventario no tiene filas');
      const inv = inventario();
      const cmp = compararInventarios(filas, inv);
      assert.deepEqual(cmp.faltan, [], 'pruebas borradas por el historial que el inventario NO registra');
      assert.deepEqual(cmp.sobran, [], 'filas del inventario que el historial no puede justificar');
    },
  },
  {
    nombre: 'gobernanza/pruebas-borradas: P3 el veredicto y las líneas de cada fila son los de verdad',
    categoria: 'how',
    factorCooldown: SIEMPRE,
    timeoutMs: 600000,
    correr() {
      const rutaDoc = join(RAIZ, RUTA_DOC);
      const filas = mdAInventario(readFileSync(rutaDoc, 'utf8'));
      const inv = inventario();
      const cmp = compararInventarios(filas, inv);
      assert.deepEqual(cmp.veredictos, [], 'veredictos desfasados (MIGRADO / NO_MIGRADO)');
      assert.deepEqual(cmp.lineas, [], 'recuentos de líneas desfasados');
    },
  },
  {
    nombre: 'gobernanza/pruebas-borradas: P4 el manifiesto de la LIB está al día con el pin del repo',
    categoria: 'how',
    factorCooldown: SIEMPRE,
    correr() {
      const pin = leerPinLib(RAIZ);
      assert.match(pin, /^[0-9a-f]{40}$/, 'el repo no registra el pin de la LIB');
      const manifiesto = leerManifiestoLib(RAIZ);
      assert.ok(existsSync(join(RAIZ, RUTA_LIB)), 'no existe el manifiesto de la LIB ' + RUTA_LIB);
      assert.equal(
        manifiesto.sha,
        pin,
        'el manifiesto de la LIB está viejo: refresca con `node agents/scripts/inventario-pruebas-borradas.mjs --refrescar-lib --lib=<ruta>`',
      );
      assert.ok(manifiesto.pruebas.length > 0, 'el manifiesto de la LIB no lista sus pruebas');
    },
  },
]);
