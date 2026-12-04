// @vendor 2026-12-02T22:55:00.000Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/scripts/gate/triaje-refactor.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * triaje-refactor.ts — el UMBRAL del triaje de refactor (plan maestro «PLAN-TRIGGERS-AGENTES»
 * §3.3, punto 3): funciones puras, sin ficheros ni git, para que el agente (y las pruebas) decidan
 * con la misma regla.
 *
 * Regla (textual del plan): es refactor masivo si los rojos son **más del 40 %** del total **y** hay
 * renombres o movidos de módulos públicos **o** más de **30** archivos de `src/` tocados. Si no hay
 * marca de último verde, se decide con `git log`.
 *
 * El protocolo completo (qué hacer en cada caso) está en
 * `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md`; este módulo solo decide la puerta de entrada.
 */

/** Proporción de tests rojos a partir de la cual se sospecha un refactor masivo (más del 40 %). */
export const UMBRAL_PROPORCION_ROJOS = 0.4;

/** Archivos de `src/` tocados a partir de los cuales se sospecha un refactor masivo (más de 30). */
export const UMBRAL_ARCHIVOS_SRC = 30;

/** Lo que hay que medir para decidir. */
export interface MedidaTriaje {
  /** Pruebas que corrieron en total (la corrida completa, no solo las rojas). */
  totalPruebas: number;
  /** Cuántas salieron rojas. */
  pruebasRojas: number;
  /** Si hubo renombres o movidos de módulos públicos. */
  renombresOMovidosModulosPublicos: boolean;
  /** Cuántos archivos de `src/` se tocaron desde el último verde. */
  archivosSrcTocados: number;
}

/** Proporción de rojos (0 si no corrieron pruebas). */
export function proporcionRojos(m: MedidaTriaje): number {
  if (!m || m.totalPruebas <= 0) return 0;
  return m.pruebasRojas / m.totalPruebas;
}

/** Si hubo un cambio estructural (renombre/movida de módulo público o muchos archivos de `src/`). */
export function cambioEstructural(m: MedidaTriaje): boolean {
  return Boolean(m?.renombresOMovidosModulosPublicos) || (m?.archivosSrcTocados ?? 0) > UMBRAL_ARCHIVOS_SRC;
}

/**
 * ¿Es un refactor masivo? (la puerta del paso 0 del triaje).
 *
 * - más del 40 % de rojos, **y**
 * - renombres o movidos de módulos públicos **o** más de 30 archivos de `src/` tocados.
 *
 * Un fallo aislado NO es refactor masivo: no cumple ninguna de las dos condiciones.
 */
export function esRefactorMasivo(m: MedidaTriaje): boolean {
  if (!m) return false;
  if (m.totalPruebas <= 0) return false;
  return proporcionRojos(m) > UMBRAL_PROPORCION_ROJOS && cambioEstructural(m);
}

/** Por qué se decidió (para el informe del agente): una frase. */
export function motivoTriaje(m: MedidaTriaje): string {
  const p = proporcionRojos(m);
  const pct = `${(p * 100).toFixed(1)} %`;
  const estructural = m?.renombresOMovidosModulosPublicos
    ? 'hay renombres o movidos de módulos públicos'
    : `${m?.archivosSrcTocados ?? 0} archivos de src/ tocados`;
  if (esRefactorMasivo(m)) {
    return `refactor masivo: ${pct} de rojos (> ${UMBRAL_PROPORCION_ROJOS * 100} %) y ${estructural}`;
  }
  const falta = p <= UMBRAL_PROPORCION_ROJOS
    ? `los rojos son ${pct} (no pasan del ${UMBRAL_PROPORCION_ROJOS * 100} %)`
    : `no hay cambio estructural (${estructural})`;
  return `no es refactor masivo: ${falta}`;
}
