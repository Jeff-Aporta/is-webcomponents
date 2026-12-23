// @contexto INDICE.md · agents/tests/README.md
/**
 * deno-dir.ts — un `DENO_DIR` escribible para las pruebas del gate.
 *
 * El `localStorage` de Deno es una base SQLite dentro del `DENO_DIR`. Si esa carpeta no se
 * puede escribir (en un VPS la caché del usuario puede ser de solo lectura), las pruebas
 * que guardan estado fallan con «attempt to write a readonly database» o «Permission denied
 * (os error 13)»: **no es un fallo del código**, es del entorno.
 *
 * Este ayudante deja el gate igual en los dos casos:
 *
 *   - si el `DENO_DIR` actual se puede escribir, no se toca nada;
 *   - si no, se prepara uno escribible DENTRO del proyecto (`.tmp/deno-dir`, ignorado por
 *     git) y se reutilizan por enlace las cachés pesadas del original (npm, remote, gen):
 *     así no se vuelve a descargar nada.
 *
 * El runner (`agents/tests/.audit/run.ts`) lo aplica a `process.env.DENO_DIR` ANTES de lanzar cada
 * archivo de pruebas en su propio proceso: los hijos heredan el entorno.
 */
import { existsSync, mkdirSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

/** Lo que NO se reutiliza del `DENO_DIR` original: caches de posicion y de estado de Deno. */
const NO_REUTILIZAR = new Set([
  'location_data',
  'check_cache_v2',
  'dep_analysis_cache_v2',
  'fast_check_cache_v2',
  'latest.txt',
  'lint_incremental_cache_v2',
  'node_analysis_cache_v2',
  'v8_code_cache_v2',
]);

/** ¿Se puede escribir en esta carpeta? (prueba real: un fichero temporal). */
function escribible(dir: string): boolean {
  if (!existsSync(dir)) return false;
  try {
    const sonda = join(dir, `.probe-${process.pid}`);
    writeFileSync(sonda, 'x');
    return true;
  } catch {
    return false;
  }
}

/** El `DENO_DIR` actual (el de la variable de entorno o el del usuario). */
function denoDirCurrent(): string {
  return process.env['DENO_DIR']?.trim() || join(homedir(), '.cache', 'deno');
}

/**
 * Un `DENO_DIR` escribible, o `null` si no se puede preparar uno.
 * Si el actual sirve, se devuelve tal cual (no se toca nada).
 */
export function denoDirEscribible(raiz: string): string | null {
  const actual = denoDirCurrent();
  if (escribible(actual)) return actual;
  // Destino: dentro del proyecto (ignorado por git) o, si tampoco se puede, en el tmp.
  const destinations = [join(raiz, '.tmp', 'deno-dir'), join(tmpdir(), 'deno-dir-iswc')];
  for (const destino of destinations) {
    try {
      mkdirSync(destino, { recursive: true });
      if (existsSync(actual)) {
        for (const nombre of readdirSync(actual)) {
          if (NO_REUTILIZAR.has(nombre)) continue;
          const origen = join(actual, nombre);
          const enlace = join(destino, nombre);
          if (existsSync(enlace)) continue;
          try {
            const esDir = statSync(origen).isDirectory();
            symlinkSync(origen, enlace, esDir ? 'dir' : 'file');
          } catch {
            // Si no se puede enlazar (o el origen no es una carpeta), se deja el destino vacio:
            // Deno rehara alli lo que necesite.
          }
        }
      }
      if (escribible(destino)) return destino;
    } catch {
      // Este destino no vale: se prueba el siguiente.
    }
  }
  return null;
}
