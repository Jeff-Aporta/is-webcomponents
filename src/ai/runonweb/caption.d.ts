// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/caption` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface CaptionOptions {
  onProgress?: ProgressCallback;
}

export interface CaptionRunOptions {
  language?: string;
  detail?: 'short' | 'detailed' | 'more';
  maxNewTokens?: number;
  onPartial?: (text: string) => void;
}

export interface CaptionResult {
  text: string;
}

export declare class ImageCaptioner {
  constructor(options?: CaptionOptions);
  load(): Promise<void>;
  caption(image: Blob, options?: CaptionRunOptions): Promise<CaptionResult>;
  dispose(): void;
}
