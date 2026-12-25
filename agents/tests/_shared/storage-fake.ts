// @contexto INDICE.md · agents/tests/README.md
/**
 * storage-fake.ts — el almacén EN MEMORIA de las pruebas, AISLADO por proceso.
 *
 * QUÉ HACE:
 *   - `inMemoryStorage()`: un `Storage` de mentira (`getItem`, `setItem`, `removeItem`, `clear`,
 *     `key` y `length`), con las reglas del `Storage` de verdad (los valores son cadenas).
 *   - `isolateStores()`: sustituye `localStorage` y `sessionStorage` por SI de verdad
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
 *   llama a `isolateStores()` ANTES de importar el archivo de pruebas: cada archivo se queda
 *   con su almacén y ninguno ve el estado de otro.
 */

/** Almacén en memoria con la interfaz de `Storage`. */
export function inMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length(): number {
      return entries.size;
    },
    key(index: number): string | null {
      return [...entries.keys()][index] ?? null;
    },
    getItem(key: string): string | null {
      return entries.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      entries.set(key, String(value));
    },
    removeItem(key: string): void {
      entries.delete(key);
    },
    clear(): void {
      entries.clear();
    },
  };
}

/**
 * Sustituye `localStorage` y `sessionStorage` por almacenes EN MEMORIA.
 * Es idempotente: si ya están sustituidos (una prueba que define su propio doble), no se tocan.
 */
export function isolateStores(): void {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    const current = Object.getOwnPropertyDescriptor(globalThis, name);
    if (current && !current.get && !current.set) continue; // ya es un dato (doble de la prueba)
    Object.defineProperty(globalThis, name, { value: inMemoryStorage(), configurable: true, writable: true });
  }
}
