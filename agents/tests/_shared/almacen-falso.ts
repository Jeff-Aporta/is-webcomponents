// @contexto INDICE.md · agents/tests/README.md
/**
 * almacen-falso.ts — el almacén EN MEMORIA de las pruebas, AISLADO por proceso.
 *
 * QUÉ HACE:
 *   - `storageEnMemoria()`: un `Storage` de mentira (`getItem`, `setItem`, `removeItem`, `clear`,
 *     `key` y `length`), con las reglas del `Storage` de verdad (los valores son cadenas).
 *   - `aislarAlmacenes()`: sustituye `localStorage` y `sessionStorage` por SI de verdad
 *     (`Object.defineProperty`), NO por asignación.
 *
 * POR QUÉ EXISTE (el rojo que lo mourió):
 *   En Deno, `globalThis.localStorage = fake` NO sustituye nada: `localStorage` es un ACCESOR
 *   cuyo setter ignora la asignación. La prueba sigue usando el `localStorage` REAL de la máquina
 *   (un SQLite en `DENO_DIR/location_data`), que se comparte entre procesos y entre corridas: la
 *   prueba que persiste un ícono (`iswc:icon:mdi:home`) se lo encuentra otra prueba que usa el
 *   mismo nombre y falla por un dato ajeno (rojo intermitente: «el icono del segundo plugin»).
 *
 * DÓNDE SE USA: `agents/scripts/prueba-hijo.ts` (la entrada de CADA proceso hijo de pruebas)
 *   llama a `aislarAlmacenes()` ANTES de importar el archivo de pruebas: cada archivo se queda
 *   con su almacén y ninguno ve el estado de otro.
 */

/** Almacén en memoria con la interfaz de `Storage`. */
export function storageEnMemoria(): Storage {
  const datos = new Map<string, string>();
  return {
    get length(): number {
      return datos.size;
    },
    key(indice: number): string | null {
      return [...datos.keys()][indice] ?? null;
    },
    getItem(clave: string): string | null {
      return datos.get(clave) ?? null;
    },
    setItem(clave: string, valor: string): void {
      datos.set(clave, String(valor));
    },
    removeItem(clave: string): void {
      datos.delete(clave);
    },
    clear(): void {
      datos.clear();
    },
  };
}

/**
 * Sustituye `localStorage` y `sessionStorage` por almacenes EN MEMORIA.
 * Es idempotente: si ya están sustituidos (una prueba que define su propio doble), no se tocan.
 */
export function aislarAlmacenes(): void {
  for (const nombre of ['localStorage', 'sessionStorage'] as const) {
    const actual = Object.getOwnPropertyDescriptor(globalThis, nombre);
    if (actual && !actual.get && !actual.set) continue; // ya es un dato (doble de la prueba)
    Object.defineProperty(globalThis, nombre, { value: storageEnMemoria(), configurable: true, writable: true });
  }
}
