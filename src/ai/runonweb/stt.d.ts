// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/stt` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface STTOptions {
  model?: string;
  language?: string;
  onProgress?: ProgressCallback;
}

export interface TranscribeOptions {
  language?: string;
  onPartial?: (text: string) => void;
}

export interface STTResult {
  text: string;
  chunks?: { text: string; timestamp: [number, number | null] }[];
}

export declare class SpeechToText {
  constructor(options?: STTOptions);
  load(): Promise<void>;
  transcribe(audio: Blob | ArrayBuffer, options?: TranscribeOptions): Promise<STTResult>;
  dispose(): void;
}
