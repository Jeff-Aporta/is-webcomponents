// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/ocr` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface OCROptions {
  size?: "tiny" | "small" | "medium";
  onProgress?: ProgressCallback;
}

export interface OCRBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
}

export interface OCRLine {
  text: string;
  score: number;
  box: OCRBox;
}

export interface OCRResult {
  text: string;
  lines: OCRLine[];
}

export declare class OCR {
  constructor(options?: OCROptions);
  load(): Promise<void>;
  read(image: Blob): Promise<OCRResult>;
  dispose(): void;
}
