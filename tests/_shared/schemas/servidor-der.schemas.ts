// @contexto INDICE.md · tests/_shared/README.md
/**
 * servidor-der.schemas.ts — los tipos de `servidor-der.ts` (Zod + `z.infer`).
 */

export interface ServidorPrueba {
  /** La base del API (con su `basePath`). */
  base: string;
  /** Cuántas veces se pidió el manifiesto. */
  manifiestos: number;
  /** Cuántas veces se pidieron los archivos con hash (núcleo y módulos). */
  archivos: number;
  /** Cambia el módulo (y con él la versión): simula un despliegue del API. */
  cambiaVersion(): Promise<void>;
  /** Apaga el servidor. */
  para(): void;
}
