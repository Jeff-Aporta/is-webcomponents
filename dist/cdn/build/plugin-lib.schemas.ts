// @contexto INDICE.md · src/cdn/build/README.md
/** plugin-lib.schemas.ts — los JSON que lee y sella `plugin-lib.ts`. */
import { z } from 'zod';

/** `view/demo/manifest.json`: la lista de fichas de la demo. */
export const ZManifiestoDemo = z.array(z.looseObject({ file: z.string() }));
export type ManifiestoDemo = z.infer<typeof ZManifiestoDemo>;

/** Lo que se lee de `deno.json`. */
export const ZMapaImports = z.looseObject({ imports: z.record(z.string(), z.string()).optional() });
export type MapaImports = z.infer<typeof ZMapaImports>;

/** `asset-hashes.json` (`files`) y `plugin.json` (`hashes`): ruta publicada → hash. */
export const ZSellos = z.looseObject({
  files: z.record(z.string(), z.string()).optional(),
  hashes: z.record(z.string(), z.string()).optional(),
});
export type Sellos = z.infer<typeof ZSellos>;
