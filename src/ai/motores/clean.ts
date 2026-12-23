// @contexto INDICE.md · src/ai/README.md
/** clean.ts — motor de la herramienta `clean`. */
import { TranscriptCleaner } from 'runonweb/clean';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new TranscriptCleaner({ onProgress: alProgreso });
  await m.load();
  return {
    ejecutar: async (e, o, parcial) => ({ text: (await m.clean(e as string, { styling: (o['estilo'] ?? 'semi-formal') as 'formal', structure: (o['forma'] ?? 'prose') as 'prose', onPartial: parcial })).text }),
    liberar: () => m.dispose(),
  };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
