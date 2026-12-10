// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/clean` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface CleanOptions {
  onProgress?: ProgressCallback;
}

export interface CleanRunOptions {
  styling?: "formal" | "semi-formal" | "casual";
  structure?: "prose" | "outline" | "notes";
  onPartial?: (text: string) => void;
}

export interface CleanResult {
  text: string;
}

export declare class TranscriptCleaner {
  constructor(options?: CleanOptions);
  load(): Promise<void>;
  clean(text: string, options?: CleanRunOptions): Promise<CleanResult>;
  dispose(): void;
}
