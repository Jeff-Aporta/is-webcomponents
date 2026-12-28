// @contexto INDICE.md · agents/tests/README.md
// memoria-de-forma.test.ts — QUÉ guarda `rememberShape` / `shapeOf` (src/core/forma.ts).
//   F1 guarda un entero de 0 a 200 bajo `iswc:shape:<app>:<empresa>:<vista>` y lo devuelve.
//   F2 lo que no encaja (fracción, negativo, > 200, NaN, texto) no se guarda y `shapeOf` devuelve el valor por defecto.
//   F3 con basura ya guardada (texto, JSON, número fuera de rango, con espacios) `shapeOf` usa el valor por defecto y no lanza.
//   F4 con el almacenamiento bloqueado (lanza al leer y al escribir) o ausente, usa el valor por defecto y no falla.
//   F5 `clearIswcStorage()` (lo que hace `<iswc-prefs-clear>`) la borra sin nada más; lo ajeno al kit no se toca.
//   F6 solo guarda la forma: nada que no sea un entero llega al almacenamiento.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });
const denoTest = denoTestCon(test);

/** Storage en memoria: el localStorage real de Deno se comparte entre archivos de test en paralelo. */
function storageEnMemoria(inicial: Record<string, string> = {}): Storage {
  const m = new Map<string, string>(Object.entries(inicial));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: (k: string) => { m.delete(k); },
    clear: () => m.clear(),
  };
}
const instalar = (local: Storage | undefined) => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: local });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, writable: true, value: storageEnMemoria() });
};
const llaves = (s: Storage) => Array.from({ length: s.length }, (_, i) => s.key(i) ?? '').sort();

const local = storageEnMemoria({ ajena: '1' });
instalar(local);
const { clearIswcStorage } = await import('../../../src/core/iswc-storage.ts');
const { rememberShape, shapeOf, SHAPE_MAX } = await import('../../../src/core/forma.ts');
const CLAVE = 'crm:empresa-1:mesas';

denoTest('forma: F1 guarda un entero de 0 a 200 con el prefijo iswc:shape: y lo devuelve', () => {
  assertEquals(SHAPE_MAX, 200);
  assertEquals(shapeOf(CLAVE, 6), 6, 'sin nada guardado, el valor por defecto');
  for (const n of [0, 1, 12, 200]) {
    assert(rememberShape(CLAVE, n));
    assertEquals(local.getItem(`iswc:shape:${CLAVE}`), String(n));
    assertEquals(shapeOf(CLAVE, 6), n);
  }
});

denoTest('forma: F2 lo que no encaja no se guarda', () => {
  assert(rememberShape(CLAVE, 9));
  for (const malo of [1.5, -1, 201, 1e9, Number.NaN, Infinity, '7' as unknown as number, null as unknown as number]) {
    assertEquals(rememberShape(CLAVE, malo), false, `no se guarda ${String(malo)}`);
  }
  assertEquals(rememberShape('', 3), false, 'sin clave no se guarda');
  assertEquals(shapeOf(CLAVE, 6), 9, 'sigue el último valor bueno');
});

denoTest('forma: F3 con basura guardada usa el valor por defecto y no falla', () => {
  for (const basura of ['abc', '{"n":3}', '[3]', '-4', '201', '3.5', '1e2', ' 5', '5 ', '', 'NaN', '0x10', '99999', '<b>5</b>']) {
    local.setItem(`iswc:shape:${CLAVE}`, basura);
    assertEquals(shapeOf(CLAVE, 6), 6, `«${basura}» se ignora`);
  }
  assertEquals(shapeOf('', 4), 4);
});

denoTest('forma: F4 con el almacenamiento bloqueado usa el valor por defecto y no falla', () => {
  const bloqueado = {
    get length(): number { throw new DOMException('bloqueado', 'SecurityError'); },
    key: () => { throw new DOMException('bloqueado', 'SecurityError'); },
    getItem: () => { throw new DOMException('bloqueado', 'SecurityError'); },
    setItem: () => { throw new DOMException('cuota', 'QuotaExceededError'); },
    removeItem: () => { throw new DOMException('bloqueado', 'SecurityError'); },
    clear: () => { throw new DOMException('bloqueado', 'SecurityError'); },
  } as unknown as Storage;
  instalar(bloqueado);
  assertEquals(rememberShape(CLAVE, 5), false);
  assertEquals(shapeOf(CLAVE, 6), 6);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError'); } });
  assertEquals(rememberShape(CLAVE, 5), false);
  assertEquals(shapeOf(CLAVE, 6), 6);
  instalar(undefined);
  assertEquals(shapeOf(CLAVE, 7), 7);
  instalar(local);
});

denoTest('forma: F5 clearIswcStorage (iswc-prefs-clear) la borra sin nada más', () => {
  assert(rememberShape(CLAVE, 8));
  assert(rememberShape('crm:empresa-1:filas', 20));
  assert(llaves(local).includes(`iswc:shape:${CLAVE}`));
  const r = clearIswcStorage();
  assert(r.local.includes(`iswc:shape:${CLAVE}`) && r.local.includes('iswc:shape:crm:empresa-1:filas'));
  assertEquals(shapeOf(CLAVE, 6), 6);
  assertEquals(llaves(local), ['ajena']);
});

denoTest('forma: F6 solo se guarda la forma (un entero), nunca datos', () => {
  assert(rememberShape(CLAVE, 3));
  const guardado = llaves(local).filter((k) => k.startsWith('iswc:'));
  assertEquals(guardado, [`iswc:shape:${CLAVE}`]);
  assert(/^\d{1,3}$/.test(local.getItem(guardado[0]!)!));
});

export default lista();
