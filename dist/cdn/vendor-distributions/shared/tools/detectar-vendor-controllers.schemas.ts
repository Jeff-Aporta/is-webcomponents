// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
// @contexto INDICE.md · agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
/**
 * detectar-vendor-controllers.schemas.ts — los CONTRATOS (Zod y tipos) del detector de vendor.
 *
 * El detector vive en `detectar-vendor-controllers.ts` (standalone: no importa nada de DER, solo
 * APIs de Node/Deno y `zod`). Aquí viven sus tipos, como manda la regla del repo: los tipos van en
 * `*.schemas.ts`, con Zod para lo complejo.
 *
 * Skill: agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 */
import { z } from 'zod';

/** Los cuatro tipos de hallazgo del detector (los mismos que el detector de DER). */
export const TIPOS_HALLAZGO_VENDOR = ['vendor-der', 'vendor-cliente', 'import-der', 'schemas-duplicados'] as const;
export type TipoHallazgoVendor = (typeof TIPOS_HALLAZGO_VENDOR)[number];
export const ZTipoHallazgoVendor = z.enum(TIPOS_HALLAZGO_VENDOR);

/** Un hallazgo: qué pasó, en qué archivo y por qué. */
export const ZHallazgoVendor = z.object({
  tipo: ZTipoHallazgoVendor,
  archivo: z.string(),
  detalle: z.string(),
});
export type HallazgoVendor = z.infer<typeof ZHallazgoVendor>;

/** Una entidad del contrato (el manifiesto de `public-controllers`): su nombre en singular y plural. */
export const ZEntidadContrato = z.object({
  singular: z.string().optional(),
  plural: z.string().optional(),
});
export type EntidadContrato = z.infer<typeof ZEntidadContrato>;

/** El manifiesto MÍNIMO del contrato que el detector necesita: la lista de entidades. */
export const ZContratoMinimo = z.object({
  entidades: z.array(ZEntidadContrato),
});
export type ContratoMinimo = z.infer<typeof ZContratoMinimo>;
