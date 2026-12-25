// @contexto INDICE.md · agents/tests/README.md
// storage-isolated.test.ts — QUÉ garantiza que el almacén de las pruebas NO es el real de Deno.
//   A1 cada proceso de pruebas tiene SU almacén: `localStorage` y `sessionStorage` son dobles
//      (propiedad de dato), no el SQLite real de Deno (`DENO_DIR/location_data`), que se comparte
//      entre archivos y entre corridas (un ícono persistido por una prueba lo encuentra otra:
//      rojo intermitente en `icon-indice`).
//   A2 la entrada de los hijos (`agents/scripts/prueba-hijo.ts`) llama a `isolateStores()`:
//      si se quita esa llamada, el aislamiento se pierde y el rojo vuelve.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('storage-isolated: cada proceso de pruebas tiene su almacen (no el SQLite real de Deno)', () => {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    assert.ok(descriptor, `«${name}» no existe: el proceso no puede guardar estado`);
    assert.equal(
      typeof descriptor.get,
      'undefined',
      `«${name}» sigue siendo el accesor real de Deno: se comparte entre archivos y corridas`,
    );
    assert.ok(descriptor.value, `«${name}» no tiene un almacen en memoria`);
  }
  localStorage.setItem('iswc:probe-aislado', '1');
  assert.equal(localStorage.getItem('iswc:probe-aislado'), '1');
  localStorage.removeItem('iswc:probe-aislado');
  assert.equal(localStorage.getItem('iswc:probe-aislado'), null);
});

test('storage-isolated: la entrada de los hijos instala el aislamiento', () => {
  const root = join(import.meta.dirname!, '..', '..', '..');
  const entry = join(root, 'agents', 'scripts', 'prueba-hijo.ts');
  assert.ok(existsSync(entry), 'falta la entrada de los procesos hijo de pruebas');
  const text = readFileSync(entry, 'utf8');
  assert.ok(
    text.includes('isolateStores()'),
    'la entrada de los hijos ya no aísla el almacen: los archivos de pruebas volverian a compartirlo',
  );
  assert.ok(
    existsSync(join(root, 'agents', 'tests', '_shared', 'storage-fake.ts')),
    'falta el ayudante del almacen en memoria',
  );
});

export default lista();
