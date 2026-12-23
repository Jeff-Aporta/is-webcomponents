// @contexto INDICE.md · agents/tests/README.md
// deno-test.ts — adapta la forma `Deno.test(...)` al registrador común (`coleccionPruebas`).
//
//   const { test, lista } = coleccionPruebas({ categoria: 'what' });
//   const denoTest = denoTestCon(test);
//   denoTest({ name: 'x', ignore: !chromium, fn() { … } });
//   export default lista();
//
// category: "how"
import type { BodyT, TOptions } from '../../../src/vendor-distributions/shared/schemas.ts';

type Register = (nombre: string, a?: TOptions | BodyT, b?: BodyT) => void;
/** `timeout` (ms) es propio del registrador común (no de Deno.test): el de la prueba, en vez del del archivo. */
type DenoDef = { name: string; fn: BodyT; ignore?: boolean; timeout?: number; sanitizeOps?: boolean; sanitizeResources?: boolean; sanitizeExit?: boolean };

export function denoTestWith(test: Register) {
  return (a: string | DenoDef, b?: BodyT | { ignore?: boolean }, c?: BodyT): void => {
    if (typeof a !== 'string') {
      if (a.ignore) test(a.name, { skip: 'ignore' }, a.fn);
      else test(a.name, a.timeout ? { timeout: a.timeout } : {}, a.fn);
      return;
    }
    if (typeof b === 'function') {
      test(a, b);
      return;
    }
    if (b?.ignore) test(a, { skip: 'ignore' }, c);
    else test(a, c);
  };
}
