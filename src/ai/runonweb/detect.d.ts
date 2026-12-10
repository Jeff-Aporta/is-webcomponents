// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/detect` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
import type { ProgressCallback } from "./core.js";

export interface DetectOptions {
  /** Minimum confidence score (0-1). Default 0.5. */
  threshold?: number;
  /** Return boxes as fractions of the image (0-1) instead of pixels. */
  normalized?: boolean;
  onProgress?: ProgressCallback;
}

export interface DetectionBox {
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
}

export interface Detection {
  label: string;
  score: number;
  box: DetectionBox;
}

export declare class ObjectDetector {
  constructor(options?: DetectOptions);
  load(): Promise<void>;
  detect(image: Blob | HTMLImageElement | HTMLCanvasElement): Promise<Detection[]>;
  dispose(): void;
}
