// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/remove-bg` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface RemoveBackgroundOptions {
  device?: "wasm" | "webgpu";
  onProgress?: ProgressCallback;
}

export declare class RemoveBackground {
  constructor(options?: RemoveBackgroundOptions);
  load(): Promise<void>;
  remove(image: Blob): Promise<Blob>;
  dispose(): void;
}
