// @contexto INDICE.md · agents/tests/.audit/motor/README.md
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

export const EstadoMotorSchema = z.object({
  raiz: z.string(),
  opciones: z.unknown() /* TODO: ref OpcionesRunner */,
  entradas: z.array(z.unknown() /* TODO: ref EntradaCatalogo */),
  componentes: z.array(z.unknown() /* TODO: ref ReporteComponente */),
  inicio: z.number(),
  erroresMotor: z.array(z.unknown() /* TODO: ref Hallazgo */),
  sesion: z.union([z.unknown() /* TODO: ref SesionStagehand */, z.null()]).optional(),
});
export type EstadoMotor = z.infer<typeof EstadoMotorSchema>;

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
  rutaJsonAbsoluta: z.union([z.string(), z.null()]),
  rutaModuloAbsoluta: z.union([z.string(), z.null()]),
  rutaJsonRelativa: z.union([z.string(), z.null()]),
  rutaModuloRelativa: z.union([z.string(), z.null()]),
  tieneJson: z.boolean(),
  tieneModulo: z.boolean(),
  esPagina: z.boolean(),
  tieneBehavior: z.boolean(),
  esModulo: z.boolean(),
  origen: z.string().optional(),
});
export type EntradaCatalogo = z.infer<typeof EntradaCatalogoSchema>;

export const OpcionesEnumeradorSchema = z.object({
  incluirPaginas: z.boolean().optional(),
});
export type OpcionesEnumerador = z.infer<typeof OpcionesEnumeradorSchema>;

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

export const ReporteJsonSchema = z.object({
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
  componentes: z.array(ReporteJsonComponenteSchema),
  erroresMotor: z.array(z.unknown() /* TODO: ref Hallazgo */),
});
export type ReporteJson = z.infer<typeof ReporteJsonSchema>;

export const ReporteJsonComponenteSchema = z.object({
  tag: z.string(),
  titulo: z.string(),
  categoria: z.string(),
  estado: z.union([z.literal('ok'), z.literal('warning'), z.literal('fail')]),
  rutaJson: z.string(),
  rutaModulo: z.string().optional(),
  conteo: z.record(z.unknown() /* TODO: ref Severidad */, z.number()),
  hallazgos: z.array(z.unknown() /* TODO: ref Hallazgo */),
  metricas: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});
export type ReporteJsonComponente = z.infer<typeof ReporteJsonComponenteSchema>;

/**
 * types.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const SeveridadSchema = z.union([z.literal('fatal'), z.literal('error'), z.literal('warn'), z.literal('info')]);
export type Severidad = z.infer<typeof SeveridadSchema>;

export const CategoriaHallazgoSchema = z.union([z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.unknown() /* TODO: cannot convert */, z.literal('visual')]);
export type CategoriaHallazgo = z.infer<typeof CategoriaHallazgoSchema>;

export const HallazgoSchema = z.object({
  categoria: CategoriaHallazgoSchema,
  severidad: SeveridadSchema,
  tag: z.union([z.string(), z.null()]),
  ruta: z.string().optional(),
  mensaje: z.string(),
  detalle: z.unknown().optional(),
  sugerencia: z.string().optional(),
  linea: z.number().optional(),
});
export type Hallazgo = z.infer<typeof HallazgoSchema>;

export const ReporteComponenteSchema = z.object({
  tag: z.string(),
  categoria: z.string(),
  titulo: z.string(),
  rutaJson: z.string(),
  rutaModulo: z.string().optional(),
  hallazgos: z.array(HallazgoSchema),
  metricas: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
  estado: z.union([z.literal('ok'), z.literal('warning'), z.literal('fail')]),
});
export type ReporteComponente = z.infer<typeof ReporteComponenteSchema>;

export const ReporteAuditoriaSchema = z.object({
  motorVersion: z.string(),
  inicio: z.string(),
  fin: z.string(),
  duracionMs: z.number(),
  totalComponentes: z.number(),
  conteo: z.record(SeveridadSchema, z.number()),
  componentes: z.array(ReporteComponenteSchema),
  erroresMotor: z.array(HallazgoSchema),
});
export type ReporteAuditoria = z.infer<typeof ReporteAuditoriaSchema>;

export const PruebaSchema = z.object({
  id: z.string(),
  categoria: CategoriaHallazgoSchema,
  descripcion: z.string(),
  ejecutar: z.function({ input: [z.unknown() /* TODO: ref TInput */, z.unknown() /* TODO: ref ContextoPrueba */], output: z.array(z.union([z.promise(z.array(z.unknown() /* TODO: ref Hallazgo */)), z.unknown() /* TODO: ref Hallazgo */])) }),
});
export type Prueba = z.infer<typeof PruebaSchema>;

export const ContextoPruebaSchema = z.object({
  tag: z.string(),
  categoria: z.string(),
  titulo: z.string(),
  rutaJsonAbsoluta: z.string(),
  definicion: z.unknown(),
  fuenteJson: z.string(),
  page: z.unknown().optional(),
});
export type ContextoPrueba = z.infer<typeof ContextoPruebaSchema>;

export const OpcionesRunnerSchema = z.object({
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
  fallarEnFatal: z.boolean().optional(),
});
export type OpcionesRunner = z.infer<typeof OpcionesRunnerSchema>;
