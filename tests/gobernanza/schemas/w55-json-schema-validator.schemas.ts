// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * w55-json-schema-validator.schemas.ts — los tipos de `w55-json-schema-validator.ts` (Zod + `z.infer`).
 */

export interface Hallazgo {
  ruta: string;
  issues: string[];
}

export interface Reporte {
  total: number;
  validados: string[];
  noValidados: Hallazgo[];
  otrasSchemas: { ruta: string; schema: string }[];
}
