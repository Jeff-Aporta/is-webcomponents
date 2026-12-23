// @contexto INDICE.md · agents/tests/README.md
// hermeticity.test.ts -- WHAT: el proyecto es atómico y hermético (ver _hermeticity.mjs).
import { defineTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';
import { IGNORAR, RAIZ, revisarHermeticidad } from '../repo/_hermeticity.mjs';

export default defineTests([
  {
    nombre: 'W-HERM-01 nada versionado referencia rutas fuera del proyecto',
    categoria: 'what',
    correr() {
      const v = revisarHermeticidad(RAIZ, IGNORAR);
      if (v.length) throw new Error(v.length + ' referencia(s) fuera del proyecto:\n' + v.slice(0, 50).join('\n'));
    },
  },
]);
