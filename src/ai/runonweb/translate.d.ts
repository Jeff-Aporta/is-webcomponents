// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/translate` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface TranslateOptions {
  from?: string;
  to?: string;
  onProgress?: ProgressCallback;
}

export interface TranslateRunOptions {
  from?: string;
  to?: string;
}

export interface TranslateResult {
  text: string;
}

export declare class Translator {
  constructor(options?: TranslateOptions);
  load(): Promise<void>;
  translate(text: string, options?: TranslateRunOptions): Promise<TranslateResult>;
  dispose(): void;
}
