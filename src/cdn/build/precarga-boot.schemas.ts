// @contexto INDICE.md · src/cdn/build/README.md
/** precarga-boot.schemas.ts — la precarga de cada página que `construirApp` deja en `boot.js`. */
import { z } from 'zod';

export const ZPrecargaPagina = z.object({
  /** Módulos (`modulepreload`): el cierre del kit y el de la app. */
  modulos: z.array(z.string()),
  /** Hojas de componente que se piden por `fetch`. */
  datos: z.array(z.string()),
  /** Hojas base, sin bloquear el pintado. */
  hojas: z.array(z.string()),
});
export type PrecargaPagina = z.infer<typeof ZPrecargaPagina>;

/** Por ruta del HTML relativa a la raíz de la app. */
export const ZPrecargaPaginas = z.record(z.string(), ZPrecargaPagina);
export type PrecargaPaginas = z.infer<typeof ZPrecargaPaginas>;
