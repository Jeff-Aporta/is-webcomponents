// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * pruebas.schemas.ts — los tipos de `pruebas.test.ts`.
 */
import type { CtxPrueba } from '../../../src/vendor-distributions/shared/schemas.ts';

/**
 * Una prueba con la forma del contrato pero con datos invalidos (la categoria o el nivel que
 * no existen). El registro la debe rechazar: por eso aqui los valores se aflojan a texto.
 *
 * El tipo afloja `Prueba` a proposito: el caso que se prueba es justo el que NO cumple.
 */
export type PruebaFloja = {
  nombre?: string;
  correr?: (ctx: CtxPrueba) => unknown;
  categoria?: string;
  nivel?: string;
};
