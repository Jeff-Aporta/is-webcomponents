// @contexto INDICE.md · src/ai/README.md
/** classify.ts — motor de la herramienta `classify`: una pregunta de opción sobre el texto. */
import { Classifier } from 'runonweb/classify';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new Classifier({ onProgress: alProgreso });
  await m.load();
  return {
    async ejecutar(e, o) {
      const criteria = Object.fromEntries((o['categorias'] ?? '').split(',').map((c) => [c.trim(), null]).filter(([c]) => c));
      const { answers } = await m.classify({ state: e as string, questions: { categoria: { type: 'choice', instructions: o['pregunta'] ?? '', criteria } } });
      const r = answers['categoria'] as unknown as { probabilities: Record<string, number> };
      return { barras: Object.entries(r.probabilities).map(([etiqueta, valor]) => ({ etiqueta, valor })).sort((a, b) => b.valor - a.valor) };
    },
    liberar: () => m.dispose(),
  };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
