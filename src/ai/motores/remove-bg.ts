// @contexto INDICE.md · src/ai/README.md
/**
 * remove-bg.ts — motor de la herramienta `remove-bg`. Va en WASM: BEN2 solo existe en fp16 y onnxruntime-web 1.30–1.31-dev
 * rompe su sombreador `LayerNorm` en WebGPU (microsoft/onnxruntime#32627).
 */
import { RemoveBackground } from 'runonweb/remove-bg';
import type { Create } from '@jeff-aporta/iswc-base/ai/schemas.ts';

export const create: Create = async (_o, alProgreso) => {
  const m = new RemoveBackground({ device: 'wasm', onProgress: alProgreso });
  await m.load();
  return { ejecutar: async (e) => ({ imagen: await m.remove(e as Blob) }), liberar: () => m.dispose() };
};


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `create` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const crear = create;
