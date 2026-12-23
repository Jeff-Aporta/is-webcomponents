// @contexto INDICE.md · agents/tests/README.md
/**
 * schemas.ts — los tipos y los schemas de `agents/tests/.audit/motor`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * auditor.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const MotorSchemaState = z.object({
  raiz: z.string(),
  options: z.unknown() /* TODO: ref OpcionesRunner */,
  entradas: z.array(z.unknown() /* TODO: ref EntradaCatalogo */),
  componentes: z.array(z.unknown() /* TODO: ref ReporteComponente */),
  inicio: z.number(),
  errorsMotor: z.array(z.unknown() /* TODO: ref Hallazgo */),
  sesion: z.union([z.unknown() /* TODO: ref SesionStagehand */, z.null()]).optional(),
});
export type MotorState = z.infer<typeof MotorSchemaState>;

/**
 * catalog.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const EntradaCatalogoSchema = z.object({
  tag: z.string(),
  titulo: z.string(),
  categoria: z.string(),
  routeJsonAbsoluta: z.union([z.string(), z.null()]),
  routeModuleAbsoluta: z.union([z.string(), z.null()]),
  routeJsonRelativa: z.union([z.string(), z.null()]),
  routeModuleRelativa: z.union([z.string(), z.null()]),
  tieneJson: z.boolean(),
  tieneModule: z.boolean(),
  esPage: z.boolean(),
  tieneBehavior: z.boolean(),
  esModule: z.boolean(),
  origen: z.string().optional(),
});
export type EntradaCatalogo = z.infer<typeof EntradaCatalogoSchema>;

export const EnumeradorSchemaOptions = z.object({
  incluirPages: z.boolean().optional(),
});
export type EnumeradorOptions = z.infer<typeof EnumeradorSchemaOptions>;

export const ManifestItemCrudoSchema = z.object({
  tag: z.string().optional(),
  title: z.string().optional(),
  category: z.string().optional(),
  script: z.string().optional(),
  style: z.string().optional(),
  page: z.string().optional(),
  module: z.boolean().optional(),
  origin: z.string().optional(),
});
export type ManifestItemCrudo = z.infer<typeof ManifestItemCrudoSchema>;

export const CatalogItemCrudoSchema = z.object({
  json: z.string().optional(),
  behavior: z.string().optional(),
  category: z.string().optional(),
});
export type CatalogItemCrudo = z.infer<typeof CatalogItemCrudoSchema>;

/**
 * cli.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ArgSpecSchema = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  tipo: z.union([z.literal('string'), z.literal('boolean'), z.literal('number')]),
  default: z.union([z.string(), z.number(), z.boolean()]).optional(),
});
export type ArgSpec = z.infer<typeof ArgSpecSchema>;

/**
 * reporter.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ReportJsonSchema = z.object({
  schema: z.literal('iswc-audit/v1'),
  corridaId: z.string(),
  inicio: z.string(),
  fin: z.string(),
  duracionMs: z.number(),
  conteo: z.record(z.unknown() /* TODO: ref Severidad */, z.number()),
  total: z.number(),
  estado: z.object({
  ok: z.number(),
  warning: z.number(),
  fail: z.number(),
}),
  componentes: z.array(ReportJsonComponentSchema),
  errorsMotor: z.array(z.unknown() /* TODO: ref Hallazgo */),
});
export type ReportJson = z.infer<typeof ReportJsonSchema>;

export const ReportJsonComponentSchema = z.object({
  tag: z.string(),
  titulo: z.string(),
  categoria: z.string(),
  estado: z.union([z.literal('ok'), z.literal('warning'), z.literal('fail')]),
  routeJson: z.string(),
  routeModule: z.string().optional(),
  conteo: z.record(z.unknown() /* TODO: ref Severidad */, z.number()),
  hallazgos: z.array(z.unknown() /* TODO: ref Hallazgo */),
  metricas: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});
export type ReportJsonComponent = z.infer<typeof ReportJsonComponentSchema>;

/**
 * types.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const SeveridadSchema = z.union([z.literal('fatal'), z.literal('error'), z.literal('warn'), z.literal('info')]);
export type Severidad = z.infer<typeof SeveridadSchema>;

export const CategoryHallazgoSchema = z.union([z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.literal('visual')]);
export type CategoryHallazgo = z.infer<typeof CategoryHallazgoSchema>;

export const HallazgoSchema = z.object({
  categoria: CategoryHallazgoSchema,
  severidad: SeveridadSchema,
  tag: z.union([z.string(), z.null()]),
  route: z.string().optional(),
  mensaje: z.string(),
  detalle: z.unknown().optional(),
  sugerencia: z.string().optional(),
  linea: z.number().optional(),
});
export type Hallazgo = z.infer<typeof HallazgoSchema>;

export const ReportComponentSchema = z.object({
  tag: z.string(),
  categoria: z.string(),
  titulo: z.string(),
  routeJson: z.string(),
  routeModule: z.string().optional(),
  hallazgos: z.array(HallazgoSchema),
  metricas: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
  estado: z.union([z.literal('ok'), z.literal('warning'), z.literal('fail')]),
});
export type ReportComponent = z.infer<typeof ReportComponentSchema>;

export const ReportAuditoriaSchema = z.object({
  motorVersion: z.string(),
  inicio: z.string(),
  fin: z.string(),
  duracionMs: z.number(),
  totalComponents: z.number(),
  conteo: z.record(SeveridadSchema, z.number()),
  componentes: z.array(ReportComponentSchema),
  errorsMotor: z.array(HallazgoSchema),
});
export type ReportAuditoria = z.infer<typeof ReportAuditoriaSchema>;

export const TestSchema = z.object({
  id: z.string(),
  categoria: CategoryHallazgoSchema,
  descripcion: z.string(),
  ejecutar: z.function({ input: [z.unknown() /* TODO: ref TInput */, z.unknown() /* TODO: ref ContextoPrueba */], output: z.array(z.union([z.promise(z.array(z.unknown() /* TODO: ref Hallazgo */)), z.unknown() /* TODO: ref Hallazgo */])) }),
});
export type Test = z.infer<typeof TestSchema>;

export const TestSchemaContext = z.object({
  tag: z.string(),
  categoria: z.string(),
  titulo: z.string(),
  routeJsonAbsoluta: z.string(),
  definicion: z.unknown(),
  sourceJson: z.string(),
  page: z.unknown().optional(),
});
export type TestContext = z.infer<typeof TestSchemaContext>;

export const RunnerSchemaOptions = z.object({
  solo: z.array(z.string()).optional(),
  categorias: z.array(z.string()).optional(),
  limite: z.number().optional(),
  puerto: z.number().optional(),
  urlBase: z.string().optional(),
  saltarE2E: z.boolean().optional(),
  soloJson: z.boolean().optional(),
  salidaJson: z.string().optional(),
  salidaMarkdown: z.string().optional(),
  verbose: z.boolean().optional(),
  fallarInFatal: z.boolean().optional(),
});
export type RunnerOptions = z.infer<typeof RunnerSchemaOptions>;
