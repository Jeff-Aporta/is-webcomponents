// @contexto INDICE.md · scripts/README.md
/**
 * shas.schemas.ts — los tipos de `shas.ts` (Zod + `z.infer`).
 *
 * Los schemas viven aquí (no en la lógica): `shas.ts` los importa y valida el
 * `scripts/plugins.json` con ellos.
 */
import { z } from 'zod';

/** Un repo del que se mira el HEAD. */
export const RepoSchema = z.object({ repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/), rama: z.string().default('main') });
export type Repo = z.infer<typeof RepoSchema>;

/** Un plugin registrado (app que se distribuye aparte). */
export const PluginSchema = RepoSchema.extend({ app: z.string(), prefijo: z.string(), privado: z.boolean().optional() });
export type Plugin = z.infer<typeof PluginSchema>;

/** Un consumidor: dónde está su pin y con qué comando se actualiza. */
export const ConsumidorSchema = z.object({ repo: z.string(), archivo: z.string(), pinea: z.string(), comando: z.string() });
export type Consumidor = z.infer<typeof ConsumidorSchema>;

/** La configuración completa (`scripts/plugins.json`). */
export const ConfigSchema = z.object({
  kit: RepoSchema,
  plugins: z.array(PluginSchema),
  consumidores: z.array(ConsumidorSchema),
});
export type Config = z.infer<typeof ConfigSchema>;
