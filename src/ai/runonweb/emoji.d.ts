// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/emoji` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface EmojifyOptions {
  onProgress?: ProgressCallback;
}

export interface EmojifyResult {
  text: string;
}

export declare class Emojifier {
  constructor(options?: EmojifyOptions);
  load(): Promise<void>;
  emojify(text: string): Promise<EmojifyResult>;
  dispose(): void;
}
