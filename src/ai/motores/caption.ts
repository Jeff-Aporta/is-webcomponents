// @contexto INDICE.md · src/ai/README.md
/** caption.ts — motor de la herramienta `caption`. Los topes de runonweb cortan el español a media frase (48 fichas en `short`). */
import { ImageCaptioner } from 'runonweb/caption';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

const FICHAS: Record<string, number> = { short: 96, detailed: 192, more: 400 };

export const create: Create = async (_o, alProgreso) => {
  const m = new ImageCaptioner({ onProgress: alProgreso });
  await m.load();
  return {
    ejecutar: async (e, o, parcial) => ({ text: (await m.caption(e as Blob, { language: o['idioma'] ?? 'es', detail: (o['detalle'] ?? 'short') as 'short', maxNewTokens: FICHAS[o['detalle'] ?? 'short'], onPartial: parcial })).text }),
    liberar: () => m.dispose(),
  };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
