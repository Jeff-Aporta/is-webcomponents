// @contexto INDICE.md · src/ai/README.md
/**
 * Tipos del subpath `runonweb/core` (el paquete `runonweb@0.1.0` publica su
 * TypeScript SIN compilar y usa `GPU`/`WorkerGlobalScope`, que no están en la
 * `lib` de `tsconfig.json`: tsc no puede comprobarlo).
 *
 * Este fichero es la frontera tipada con ese módulo: declara SOLO la API que
 * consume el kit (`src/ai/motores/`). El runtime sigue usando el paquete real
 * (`npm:runonweb@0.1.0` en `deno.json`).
 */
export type ProgressInfo = {
  status: string;
  progress?: number;
  file?: string;
  loaded?: number;
  total?: number;
};

export type ProgressCallback = (info: ProgressInfo) => void;
