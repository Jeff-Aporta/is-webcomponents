// @contexto INDICE.md · entregables/apps/cuestralo-v2/tests/contrato/README.md
/**
 * contrato-rendimiento.schemas.ts — los tipos de `contrato-rendimiento.ts` (Zod + `z.infer`).
 */

export type Manifiesto = {
  schema?: string;
  app?: string;
  repo?: string;
  prefijo?: string;
  loader?: string;
  tags?: Record<string, string>;
  deps?: Record<string, string[]>;
  chunks?: string[];
  hashes?: Record<string, string>;
  paletas?: { nombre: string; ruta: string }[];
};
