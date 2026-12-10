// @contexto INDICE.md · scripts/README.md
/**
 * ast-comunes.ts — Lo que comparten los codemods que reescriben ficheros de TypeScript.
 *
 * POR QUÉ. Todos ellos terminan igual: reescriben el texto, lo vuelven a meter en el
 * parser y preguntan si el parser se quejó. Esa pregunta usa `parseDiagnostics`, que
 * es una API **interna** de TypeScript (no está en el tipo público), y por eso
 * el acceso se hacía con `as unknown as …`. Aquí se resuelve de una vez, con la
 * forma real declarada y sin castear a `unknown`.
 */
import ts from 'typescript';

/**
 * Diagnósticos de sintaxis de un fichero parseado.
 *
 * `parseDiagnostics` no está en el tipo público de `ts.SourceFile`, así que se lee
 * por reflexión y se estrecha a algo que se pueda usar: la lista de diagnósticos
 * (vacía cuando el fichero no tiene errores de sintaxis).
 */
export function diagnosticosDe(sf: ts.SourceFile): readonly unknown[] {
  const crudo: unknown = Reflect.get(sf, 'parseDiagnostics');
  if (!Array.isArray(crudo)) return [];
  const lista: readonly unknown[] = crudo;
  return lista;
}

/** ¿El fichero parseado tiene errores de sintaxis? */
export function tieneErroresDeSintaxis(sf: ts.SourceFile): boolean {
  return diagnosticosDe(sf).length > 0;
}
