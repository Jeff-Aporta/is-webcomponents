// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/depth` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface DepthOptions {
  onProgress?: ProgressCallback;
}

export interface DepthResult {
  depth: Blob;
}

export declare class DepthEstimator {
  constructor(options?: DepthOptions);
  load(): Promise<void>;
  estimate(image: Blob): Promise<DepthResult>;
  dispose(): void;
}
