// @contexto INDICE.md · src/ai/README.md
/** tts.ts — motor de la herramienta `tts`: `multi` es el único tamaño que habla español. */
import { TextToSpeech } from 'runonweb/tts';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new TextToSpeech({ size: 'multi', voice: 'st_f1', language: 'es', onProgress: alProgreso });
  await m.load();
  return { ejecutar: async (e, o) => ({ audio: await m.speakToBlob(e as string, { voice: o['voz'] ?? 'st_f1', language: o['idioma'] ?? 'es' }) }), liberar: () => m.dispose() };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
