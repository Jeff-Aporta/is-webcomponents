// @contexto INDICE.md · tests/_shared/README.md
/**
 * compartido.schemas.ts — los contratos (tipos) de los ayudantes de `tests/_shared/`.
 *
 * Los tipos viven aqui y no en la logica: `deno-test.ts` (el registrador), `enlaces.ts` (los enlaces
 * de un markdown) y `rafagas.ts` (las peticiones medidas) los importan con `import type`.
 */
import type { CuerpoT, OpcionesT } from '../../../src/vendor-distributions/shared/schemas.ts';

/** Una peticion medida: URL, inicio y fin en ms desde el arranque de la medicion. */
export type Peticion = { url: string; inicio: number; fin: number | null };

/** Un enlace tal como sale del markdown, con su forma todavia sin resolver. */
export interface Enlace {
  /** El destino tal cual sale en el markdown. */
  destino: string;
  /** `markdown` para `[](...)`, `wikilink` para `[[...]]`. */
  forma: 'markdown' | 'wikilink';
  /** El alias de un wikilink (`[[destino|alias]]`): a veces es la ruta que se ve. */
  alias?: string;
}

/** El registrador comun de pruebas (`coleccionPruebas`), con la firma que espera `denoTestCon`. */
export type Registrar = (nombre: string, a?: OpcionesT | CuerpoT, b?: CuerpoT) => void;

/** La forma `Deno.test(...)` que acepta `denoTestCon`. `timeout` (ms) es propio del registrador comun (no de Deno.test): el de la prueba, en vez del del archivo. */
export interface DenoDef {
  name: string;
  fn: CuerpoT;
  ignore?: boolean;
  timeout?: number;
  sanitizeOps?: boolean;
  sanitizeResources?: boolean;
  sanitizeExit?: boolean;
}
