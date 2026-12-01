// @contexto INDICE.md · src/components/layout/README.md
/**
 * demo-compartida.schemas.ts — contratos de la demo compartida (`demo-compartida.ts`).
 *
 * W54: los tipos top-level viven aquí, no en el módulo. El tipo de las opciones sale del de la
 * galería (`doc-demo-galeria.schemas.ts`), que es el mismo armazón.
 */
import type { OpcionesGaleria } from './doc-demo-galeria.schemas.js';

/** Lo mínimo del loader que usa la demo compartida (`iswcLoader` del kit). */
export type LoaderLike = {
  load(...tags: string[]): Promise<unknown>;
  getAppComponents?(): Record<string, unknown>;
};

/** Opciones de `montarDemoCompartida`. */
export type OpcionesDemoCompartida = OpcionesGaleria & {
  /** Precarga los tags del manifiesto mientras se monta la galería. Por defecto, sí. */
  precargar?: boolean;
};
