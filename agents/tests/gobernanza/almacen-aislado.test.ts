// @contexto INDICE.md · agents/tests/README.md
// almacen-aislado.test.ts — QUÉ garantiza que el almacén de las pruebas NO es el real de Deno.
//   A1 cada proceso de pruebas tiene SU almacén: `localStorage` y `sessionStorage` son dobles
//      (propiedad de dato), no el SQLite real de Deno (`DENO_DIR/location_data`), que se comparte
//      entre archivos y entre corridas (un ícono persistido por una prueba lo encuentra otra:
//      rojo intermitente en `icon-indice`).
//   A2 la entrada de los hijos (`agents/scripts/prueba-hijo.ts`) llama a `aislarAlmacenes()`:
//      si se quita esa llamada, el aislamiento se pierde y el rojo vuelve.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('almacen-aislado: cada proceso de pruebas tiene su almacen (no el SQLite real de Deno)', () => {
  for (const nombre of ['localStorage', 'sessionStorage'] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, nombre);
    assert.ok(descriptor, `«${nombre}» no existe: el proceso no puede guardar estado`);
    assert.equal(
      typeof descriptor.get,
      'undefined',
      `«${nombre}» sigue siendo el accesor real de Deno: se comparte entre archivos y corridas`,
    );
    assert.ok(descriptor.value, `«${nombre}» no tiene un almacen en memoria`);
  }
  localStorage.setItem('iswc:probe-aislado', '1');
  assert.equal(localStorage.getItem('iswc:probe-aislado'), '1');
  localStorage.removeItem('iswc:probe-aislado');
  assert.equal(localStorage.getItem('iswc:probe-aislado'), null);
});

test('almacen-aislado: la entrada de los hijos instala el aislamiento', () => {
  const raiz = join(import.meta.dirname!, '..', '..', '..');
  const entrada = join(raiz, 'agents', 'scripts', 'prueba-hijo.ts');
  assert.ok(existsSync(entrada), 'falta la entrada de los procesos hijo de pruebas');
  const texto = readFileSync(entrada, 'utf8');
  assert.ok(
    texto.includes('aislarAlmacenes()'),
    'la entrada de los hijos ya no aísla el almacen: los archivos de pruebas volverian a compartirlo',
  );
  assert.ok(
    existsSync(join(raiz, 'agents', 'tests', '_shared', 'almacen-falso.ts')),
    'falta el ayudante del almacen en memoria',
  );
});

export default lista();
