// @contexto INDICE.md · src/ai/README.md
/** stt.ts — motor de la herramienta `stt`. El modelo por defecto de runonweb solo oye inglés: este es multilingüe. */
import { SpeechToText } from 'runonweb/stt';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new SpeechToText({ model: 'onnx-community/whisper-tiny', onProgress: alProgreso });
  await m.load();
  return {
    ejecutar: async (e, o, parcial) => ({ text: (await m.transcribe(e as Blob, { language: o['idioma'] ?? 'es', onPartial: parcial })).text }),
    liberar: () => m.dispose(),
  };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
