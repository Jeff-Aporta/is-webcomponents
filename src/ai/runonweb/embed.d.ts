// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/embed` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface EmbedOptions {
  model?: string;
  device?: 'wasm' | 'webgpu';
  onProgress?: ProgressCallback;
}

export interface EmbedResult {
  embeddings: Float32Array[];
}

export declare class TextEmbedder {
  constructor(options?: EmbedOptions);
  load(): Promise<void>;
  embed(texts: string[]): Promise<EmbedResult>;
  dispose(): void;
}

export declare function cosineSimilarity(a: Float32Array | number[], b: Float32Array | number[]): number;
