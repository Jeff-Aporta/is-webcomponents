// @contexto INDICE.md · src/previews/README.md
// anatomia.schemas.ts: contratos de tipos de anatomia.ts.
import { type Anatomia, type PreviewBlock } from './schemas.ts';

export type DefinicionConAnatomia = {
  tag: string;
  anatomy?: Anatomia | undefined;
  sections?: Array<{ blocks?: PreviewBlock[] | undefined }> | undefined;
};
