// @contexto INDICE.md · src/styles/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/styles`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * color-tokens.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const IswcColorVariantSchema = z.enum(['paler', 'pale', 'strong', 'stronger', 'strongest']);
export type IswcColorVariant = z.infer<typeof IswcColorVariantSchema>;

const ColorMixSpecSchema = z.object({
  target: z.enum(['white', 'black']),
  pct: z.number(),
});
export type ColorMixSpec = z.infer<typeof ColorMixSpecSchema>;

const IswcColorMixFamilySchema = z.enum(['success', 'warning', 'danger', 'info', 'error', 'neutral']);
export type IswcColorMixFamily = z.infer<typeof IswcColorMixFamilySchema>;

/**
 * palette-build.ts — Zod schemas de las paletas del kit (palettes.json).
 */

const PaletteFamilySchema = z.enum(['rojos', 'calidos', 'verdes', 'azules', 'violetas', 'neutros']);
export type PaletteFamily = z.infer<typeof PaletteFamilySchema>;

const PaletteConfigSchema = z.object({
  value: z.string(),
  label: z.string(),
  family: PaletteFamilySchema,
  origin: z.string(),
  mood: z.string(),
  h: z.number(),
  s: z.string(),
  b: z.string(),
  contrastH: z.number().optional(),
  contrastS: z.string().optional(),
  contrastL: z.string().optional(),
  tint: z.number().optional(),
  fontTint: z.number().optional(),
});
export type PaletteConfig = z.infer<typeof PaletteConfigSchema>;

/** Lo mínimo para derivar una paleta: h/s/b; el resto de semillas es opcional. */
const PaletteSeedInputSchema = PaletteConfigSchema.partial().required({ h: true, s: true, b: true });
export type PaletteSeedInput = z.infer<typeof PaletteSeedInputSchema>;

const SurfaceRecipeSchema = z.object({
  token: z.string(),
  from: z.enum(['brand', 'bright']),
  pct: z.number(),
  base: z.string(),
  tint: z.enum(['tint', 'font']),
});
export type SurfaceRecipe = z.infer<typeof SurfaceRecipeSchema>;

/** Color sRGB 0–255 (matemática del contrato de contraste). */
const RgbSchema = z.tuple([z.number(), z.number(), z.number()]);
export type Rgb = z.infer<typeof RgbSchema>;

/** Colores resueltos de una paleta en un juego de superficies. */
const ResolvedSurfacesSchema = z.record(z.string(), RgbSchema);
export type ResolvedSurfaces = z.infer<typeof ResolvedSurfacesSchema>;

/** Un par texto/fondo que no llega al mínimo de contraste. */
const ContrastFailureSchema = z.object({
  palette: z.string(),
  theme: z.enum(['light', 'dark']),
  panda: z.boolean(),
  fg: z.string(),
  bg: z.string(),
  ratio: z.number(),
  min: z.number(),
});
export type ContrastFailure = z.infer<typeof ContrastFailureSchema>;

/** Los textos que `@mixin superficie` deriva del fondo de una superficie. */
const SurfaceTextSchema = z.enum(['text', 'text-soft', 'text-dim', 'brand-text']);
export type SurfaceText = z.infer<typeof SurfaceTextSchema>;

/** Un texto de superficie que no llega al mínimo de contraste en un modo (tema ± panda). */
const SurfaceFailureSchema = z.object({
  palette: z.string(),
  modo: z.string(),
  superficie: z.string(),
  fg: SurfaceTextSchema,
  ratio: z.number(),
  min: z.number(),
});
export type SurfaceFailure = z.infer<typeof SurfaceFailureSchema>;

/**
 * palette-registry.schemas.ts — Zod schemas del registro de paletas de plugins (`palette-registry.ts`).
 */

/** Paleta de un plugin, ya normalizada (semillas del kit + datos del selector). */
const PaletaExternaSchema = z.object({
  value: z.string(),
  label: z.string(),
  family: z.string(),
  origin: z.string(),
  mood: z.string(),
  h: z.number(),
  s: z.string(),
  b: z.string(),
  contrastH: z.number().optional(),
  contrastS: z.string().optional(),
  contrastL: z.string().optional(),
  tint: z.number().optional(),
  fontTint: z.number().optional(),
  /** Dueño (`usuario/repo`); lo pone el registro. */
  origenPlugin: z.string().optional(),
});
export type PaletaExterna = z.infer<typeof PaletaExternaSchema>;

/** Estado compartido en `globalThis` (selector y loader son bundles distintos). */
export type EstadoPaletas = { paletas: Map<string, PaletaExterna>; defecto: string; style: HTMLStyleElement | null; oyentes: Set<(values: string[]) => void>; };

/** Semillas de una paleta (lo que la define): las claves de `SEMILLAS` de palette-registry.ts. */
export type Semillas = Partial<Record<'h' | 's' | 'b' | 'contrastH' | 'contrastS' | 'contrastL' | 'tint' | 'fontTint', string | number>>;
