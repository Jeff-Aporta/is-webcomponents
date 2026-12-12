// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/tests/e2e/01.bienvenida-llm.test.ts
// @contexto INDICE.md · agents/skills/README.md
// 01.bienvenida-llm.test.ts — el mismo flujo del modal pero dicho en lenguaje natural con Stagehand
// `act()` (modelo MiniMax). Muestra cómo se usa el LLM cuando un paso es difícil de localizar; el gate
// no depende de él: sin `dev-token.json` (ignorado por git; formato {"minimax":{"apiKey":"…"}}) se salta.
//
//   W-CAT-03   el usuario pide abrir la explicación y el modal se abre
import { definirPruebas } from '../../../src/vendor/iswc-base/tools/pruebas.ts';
import { abrir, esperar } from '../../scripts/gate/e2e/harness.ts';
import { credencialesMiniMax } from '../../scripts/gate/e2e/minimax.ts';

const llm = credencialesMiniMax();

export default definirPruebas([
  {
    nombre: 'bienvenida W-CAT-03 act() abre el modal en lenguaje natural',
    categoria: 'what',
    timeoutMs: 120_000,
    ...(llm ? {} : { saltar: 'sin dev-token.json con la clave de MiniMax ({"minimax":{"apiKey":"…"}})' }),
    async correr({ expect }) {
      const s = await abrir('index.html', { llm: llm! });
      try {
        await s.stagehand.act('Haz clic en el botón «Ver cómo está hecha»');
        await esperar(s.page, () => !!document.querySelector('__PREFIJO__-app')?.shadowRoot?.querySelector('__PREFIJO__-hola')?.shadowRoot?.querySelector('#modal[open]'), 30_000);
        expect('modal abierto', true);
      } finally {
        await s.cerrar();
      }
    },
  },
]);
