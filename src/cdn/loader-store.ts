// @contexto INDICE.md · src/cdn/loader.md
/**
 * loader-store — capa 2 del loader (plan D7): el `asset-store` (cuerpos por ruta+hash en IndexedDB) y su memoria
 * de hashes en localStorage.
 *
 * Fuera del arranque: el loader ya no guarda hojas en IndexedDB (`is-base.min.css` va por `<link>`). Este módulo
 * solo limpia, en reposo, los cuerpos viejos que dejaron loaders anteriores, y expone el almacén a quien lo use a mano.
 */
import { readIswc } from '@jeff-aporta/iswc-base/core/data/iswc-storage.js';
import { readBody, syncHashMemory, writeBody } from './asset-store.js';

/** Clave de la memoria de hashes del asset-store (misma que `asset-store.ts`). */
const LS_KEY = 'asset-hashes';

export function readBodyFile(route: string, hash: string): Promise<string | null> {
  return readBody(route, hash);
}

export function writeBodyFile(route: string, hash: string, cuerpo: string): Promise<void> {
  return writeBody(route, hash, cuerpo);
}

/** Sincroniza la memoria con `files` y tira los cuerpos viejos. */
export function sincronizar(files: Record<string, string>): void {
  syncHashMemory(files);
}

/** Igual que `sincronizar`, pero solo si un loader anterior dejó memoria (si no, no hay cuerpos que limpiar). */
export function sincronizarSiHabia(files: Record<string, string>): void {
  if (readIswc(LS_KEY) != null) syncHashMemory(files);
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `readBodyFile` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const leerCuerpo = readBodyFile;

/**
 * @deprecated Renombrado a `writeBodyFile` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const escribirCuerpo = writeBodyFile;
