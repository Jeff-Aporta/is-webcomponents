// @contexto INDICE.md · src/ai/README.md
/** depth.ts — motor de la herramienta `depth`. */
import { DepthEstimator } from 'runonweb/depth';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new DepthEstimator({ onProgress: alProgreso });
  await m.load();
  return { ejecutar: async (e) => ({ imagen: (await m.estimate(e as Blob)).depth }), liberar: () => m.dispose() };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
