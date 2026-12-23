// @contexto INDICE.md · agents/tests/README.md
/**
 * npm-cache.ts — una caché de npm escribible para las pruebas del gate.
 *
 * La prueba del tarball (`npm pack` + `npm i`) escribe en la caché de npm. Si esa carpeta no
 * se puede escribir (o tiene ficheros de otro usuario), npm falla con «npm error code
 * EACCES» y la prueba sale en rojo: **es del entorno, no del código**.
 *
 * Este ayudante deja la caché escribible antes de lanzar las pruebas (que heredan el
 * entorno): si la actual sirve, no se toca nada.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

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
/** La caché de npm actual (la variable de entorno o la del usuario). */
function npmCacheCurrent(): string {
  return process.env['npm_config_cache']?.trim() || join(homedir(), '.npm');
}

/**
 * Una caché de npm escribible, o `null` si no se puede preparar una.
 * Si la actual sirve, se devuelve tal cual (no se toca nada).
 */
export function npmCacheEscribible(raiz: string): string | null {
  const actual = npmCacheCurrent();
  if (escribible(actual)) return actual;
  const destinations = [join(raiz, '.tmp', 'npm-cache'), join(tmpdir(), 'npm-cache-iswc')];
  for (const destino of destinations) {
    try {
      mkdirSync(destino, { recursive: true });
      if (escribible(destino)) return destino;
    } catch {
      // Este destino no vale: se prueba el siguiente.
    }
  }
  return null;
}
