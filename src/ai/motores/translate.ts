// @contexto INDICE.md · src/ai/README.md
/** translate.ts — motor de la herramienta `translate`: un modelo por par de idiomas. */
import { Translator } from 'runonweb/translate';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (o, alProgreso) => {
  const m = new Translator({ from: o['de'], to: o['a'], onProgress: alProgreso });
  await m.load();
  return { ejecutar: async (e) => ({ text: (await m.translate(e as string)).text }), liberar: () => m.dispose() };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
