// @contexto INDICE.md · tests/e2e/README.md
/**
 * 05-cobertura-total.schemas.ts — los tipos de `05-cobertura-total.ts` (Zod + `z.infer`).
 */

export type EntradaCatalogo = {
  json: string;
  behavior?: string;
  category: string;
};

export type Resultado = {
  tag: string;
  categoria: string;
  ok: boolean;
  motivo?: string;
  rutaImg: string;
  titulo: string;
  descripcion: string;
  lede: string;
  evidenciaDom: string;
  bytes: number; // conservado para diagnóstico pero ya no se imprime en state.md
};
