// @contexto INDICE.md · src/utils/system/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/utils/system`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';
import { type PreviewBlock } from '@jeff-aporta/iswc-base/previews/_kit/schemas.ts';

/**
 * controles.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const TipoControlSchema = z.union([z.literal('text'), z.literal('color'), z.literal('number'), z.literal('select'), z.literal('boolean'), z.literal('range'), z.literal('json')]);
type TipoControl = z.infer<typeof TipoControlSchema>;

const OpcionSelectSchema = z.union([z.string(), z.object({
  value: z.union([z.string(), z.number(), z.boolean()]),
  label: z.string(),
  icon: z.string().optional(),
  html: z.string().optional(),
  description: z.string().optional(),
  placeholder: z.boolean().optional(),
})]);
type OpcionSelect = z.infer<typeof OpcionSelectSchema>;

const PanelInfoDefSchema = z.object({
  description: z.string().optional(),
  type: z.string().optional(),
  default: z.string().optional(),
  values: z.array(z.string()).optional(),
  example: z.string().optional(),
});
type PanelInfoDef = z.infer<typeof PanelInfoDefSchema>;

const ControlDefSchema = z.object({
  control: TipoControlSchema,
  prop: z.string(),
  label: z.string(),
  group: z.string().optional(),
  default: z.unknown().optional(),
  options: z.array(OpcionSelectSchema).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  placeholder: z.string().optional(),
  info: PanelInfoDefSchema.optional(),
});
export type ControlDef = z.infer<typeof ControlDefSchema>;

const ControlesDeDemoSchema = z.object({
  target: z.string().optional(),
  group: z.string().optional(),
  controls: z.array(ControlDefSchema),
});
type ControlesDeDemo = z.infer<typeof ControlesDeDemoSchema>;

const BloqueConControlesSchema = z.intersection(z.object({
  kind: z.union([z.literal('demo'), z.literal('html')]),
  html: z.string().optional(),
}), ControlesDeDemoSchema);
export type BloqueConControles = z.infer<typeof BloqueConControlesSchema>;

const PanelConSpecSchema = z.object({
  spec: z.array(z.unknown()),
});
export type PanelConSpec = z.infer<typeof PanelConSpecSchema>;

const PreviewDefinitionShallowSchema = z.object({
  tag: z.string(),
  sections: z.array(z.object({
  id: z.string().optional(),
  blocks: z.array(z.custom<PreviewBlock>()).optional(),
})).optional(),
});
export type PreviewDefinitionShallow = z.infer<typeof PreviewDefinitionShallowSchema>;

const PreviewMountCtxShallowSchema = z.object({
  main: z.union([z.unknown() /* TODO: ref HTMLElement */, z.null()]).optional(),
  root: z.union([z.unknown() /* TODO: ref HTMLElement */, z.null()]).optional(),
});
export type PreviewMountCtxShallow = z.infer<typeof PreviewMountCtxShallowSchema>;

/**
 * toons.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ToonTextoSchema = z.object({
  texto: z.string(),
  variantes: z.array(z.string()).optional(),
});

const ToonControlSchema = z.object({
  control: z.string(),
  prop: z.string(),
  label: z.string(),
});

const ToonDocSchema = z.object({
  /* TODO: member $schema: 'toon/v1' */
  tag: z.string(),
  textos: z.record(z.string(), ToonTextoSchema).optional(),
  config: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  controles: z.array(ToonControlSchema).optional(),
});
export type ToonDoc = z.infer<typeof ToonDocSchema>;
