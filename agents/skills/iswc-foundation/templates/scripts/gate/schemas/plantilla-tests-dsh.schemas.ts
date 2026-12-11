// @contexto INDICE.md · agents/skills/iswc-foundation/templates/scripts/gate/README.md
/**
 * plantilla-tests-dsh.schemas.ts — los tipos de `plantilla-tests-dsh.ts` (Zod + `z.infer`).
 */

export interface PruebaRojaDsh {
  /** Nombre/id de la prueba (el que sale en el reporte). */
  nombre: string;
  /** Archivo de la prueba (relativo a la raíz del repo). */
  archivo?: string;
  /** La salida del fallo (mensaje del reporte). */
  salida?: string;
}

export interface CommitDsh {
  sha: string;
  mensaje: string;
  fecha?: string;
}

export interface UltimoVerdeDsh {
  sha: string;
  rama?: string;
  fecha: string;
}

export interface CtxTestsDsh {
  /** Nombre de la app (lo que va en la huella `tests-<app>-<sha8>`). */
  app: string;
  /** Repositorio (`dueño/nombre` o la ruta local). */
  repo: string;
  /** Rama actual. */
  rama: string;
  /** SHA del commit que se está probando. */
  sha: string;
  /** Pruebas que salieron rojas, con su salida. */
  pruebasRojas: PruebaRojaDsh[];
  /** Pruebas que corrieron en total (para la proporción del triaje). */
  totalPruebas?: number;
  /** Archivos de spec que el encargo tiene que leer. */
  archivosSpec: string[];
  /** Archivos de test implicados. */
  archivosTest: string[];
  /** Últimos commits del repo. */
  commits: CommitDsh[];
  /** Diff resumido desde el último verde (o el texto de que no hay marca). */
  diffResumen?: string;
  /** La marca del último verde, si la hay. */
  ultimoVerde?: UltimoVerdeDsh;
  /** Contexto extra de la app (personalización): API, despliegue, endpoints. */
  extra?: string;
  /** Dónde está el texto del triaje en ESTE repo (ruta relativa). */
  rutaTriaje?: string;
}
