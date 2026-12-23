// @contexto INDICE.md · agents/tests/README.md
// alias.ts — resolver de especificadores para las pruebas que leen fuentes como texto.
// Un import del kit es relativo (misma carpeta) o por alias `@jeff-aporta/iswc-base/<ruta>` (→ `src/<ruta>`,
// agents/specs/typescript/spec.md S-TS2b). Devuelve la ruta absoluta en disco (`.js` → `.ts` si hace falta) o null.
import { join } from 'node:path';

const ALIAS_KIT = '@jeff-aporta/iswc-base/';

const SRC = join(import.meta.dirname!, '..', '..', '..', 'src');

/** Ruta sin comprobar existencia: alias → `src/<ruta>`, relativo → contra `dir`; null si es un paquete. */
export function routeOfEspecificador(dir: string, spec: string): string | null {
  if (spec.startsWith(ALIAS_KIT)) return join(SRC, spec.slice(ALIAS_KIT.length));
  if (spec.startsWith('.')) return join(dir, spec);
  return null;
}
