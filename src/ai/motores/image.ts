// @contexto INDICE.md · src/ai/README.md
/** image.ts — motor de la herramienta `image`. */
import { ImageGenerator } from 'runonweb/image';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new ImageGenerator({ onProgress: alProgreso });
  await m.load();
  return { ejecutar: async (e) => ({ imagen: (await m.generate(e as string)).image }), liberar: () => m.dispose() };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
