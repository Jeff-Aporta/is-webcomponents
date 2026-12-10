// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/classify` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface ClassifyOptions {
  onProgress?: ProgressCallback;
}

export interface ClassifyCriterion {
  type: 'choice' | 'text';
  instructions?: string;
  criteria?: Record<string, unknown>;
}

export interface ClassifyInput {
  state: string;
  questions: Record<string, ClassifyCriterion>;
}

export interface ClassifyResult {
  answers: Record<string, unknown>;
}

export declare class Classifier {
  constructor(options?: ClassifyOptions);
  load(): Promise<void>;
  classify(input: ClassifyInput): Promise<ClassifyResult>;
  dispose(): void;
}
