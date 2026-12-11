// @contexto INDICE.md · tests/gobernanza/README.md
/**
 * loader-plugin-externo.schemas.ts — los tipos de `loader-plugin-externo.ts` (Zod + `z.infer`).
 */
import type { PluginExternoDeps } from '../../../src/cdn/schemas/plugin-externo.schemas.ts';
import type { PluginOpts } from '../../../src/cdn/schemas/plugin.schemas.ts';

/** El mundo simulado del test: lo que el doble de red cuenta, sirve y deja registrado. */
export type Mundo = {
  /** Las URL pedidas (una por fetch). */
  pedidos: string[];
  /** Los módulos importados (una URL por import). */
  importados: string[];
  /** Los plugins cargados (una peticion por carga). */
  cargas: PluginOpts[];
  /** Las respuestas que el doble de red sirve, por URL. */
  respuestas: Record<string, unknown>;
  /** Las dependencias que ve el loader (fetch, import y loadPlugin simulados). */
  deps: PluginExternoDeps;
};
