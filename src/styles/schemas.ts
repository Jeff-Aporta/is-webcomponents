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

/**
 * Cuánto puede cambiar el brillo de la marca, en puntos de luminosidad oklch (0–100): `darker` hacia oscuro y `lighter`
 * hacia claro. Es un tope sobre el color de la paleta, no una meta: solo se usa lo que hace falta. Con 0 el color es exacto.
 */
export const PaletteBrightnessSchema = z.object({ darker: z.number().min(0).max(100), lighter: z.number().min(0).max(100) }).strict();
export type PaletteBrightness = z.infer<typeof PaletteBrightnessSchema>;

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
  brightness: PaletteBrightnessSchema.optional(),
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

/**
 * Perfil de una entidad de la página (`bg` fondo, `card` superficies, `title` texto de títulos). Todo opcional: los
 * defectos dan el CSS de hoy. `lum` es RELATIVO al tema (ver `palette-perfil.ts`); `sat` solo existe en `bg` y `card`.
 */
const AjusteColorSchema = z.object({
  hue: z.number().min(-180).max(180).optional(),
  lum: z.number().min(-100).max(100).optional(),
  sat: z.number().min(0).max(100).optional(),
}).strict();
export type AjusteColor = z.infer<typeof AjusteColorSchema>;

const PerfilEntidadBase = z.object({
  hue: z.number().min(-180).max(180).optional(),
  lum: z.number().min(-100).max(100).optional(),
  angle: z.number().min(0).max(360).optional(),
  /** Color final del degradado: variación del color de la propia entidad (no un color libre). */
  to: AjusteColorSchema.optional(),
});
/** `bg` y `card` admiten `sat` (barra de desaturación: 100 = color de hoy, 0 = gris). */
const PerfilSuperficieSchema = PerfilEntidadBase.extend({ sat: z.number().min(0).max(100).optional() }).strict();
/** `title` no tiene `sat`. */
const PerfilTituloSchema = PerfilEntidadBase.strict();
export type PerfilSuperficie = z.infer<typeof PerfilSuperficieSchema>;
export type PerfilTitulo = z.infer<typeof PerfilTituloSchema>;

/** `init` de una paleta (`palettes.json`): Panda y el perfil de las tres entidades. */
export const PerfilInitSchema = z.object({
  panda: z.boolean().optional(),
  bg: PerfilSuperficieSchema.optional(),
  card: PerfilSuperficieSchema.optional(),
  title: PerfilTituloSchema.optional(),
}).strict();
export type PerfilInit = z.infer<typeof PerfilInitSchema>;

/** Una entidad derivada para un tema (+ Panda): colores 0..255, degradado y CSS listo. */
export type EntidadDerivada = { inicio: [number, number, number]; fin: [number, number, number]; degradado: boolean; css: string; };
export type PerfilDerivado = { bg: EntidadDerivada; card: EntidadDerivada; title: EntidadDerivada; texto: [number, number, number]; };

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
  /** Configuración inicial: Panda y perfil de entidades (`init` de `palettes.json`). */
  init: PerfilInitSchema.optional(),
  /** Variante: `value` de la base cuyas semillas y CSS reutiliza; solo cambia `init`. */
  variante: z.string().optional(),
  /** Dueño (`usuario/repo`); lo pone el registro. */
  origenPlugin: z.string().optional(),
});
export type PaletaExterna = z.infer<typeof PaletaExternaSchema>;

/** Estado compartido en `globalThis` (selector y loader son bundles distintos). */
export type EstadoPaletas = { paletas: Map<string, PaletaExterna>; defecto: string; style: HTMLStyleElement | null; oyentes: Set<(values: string[]) => void>; };

/** Semillas de una paleta (lo que la define): las claves de `SEMILLAS` de palette-registry.ts. */
export type Semillas = Partial<Record<'h' | 's' | 'b' | 'contrastH' | 'contrastS' | 'contrastL' | 'tint' | 'fontTint', string | number>>;

/** Color sRGB con canales 0..1 (`palette-color.ts`). */
export type Srgb01 = { r: number; g: number; b: number };
/** Color OKLCH (`palette-color.ts`). */
export type Oklch = { l: number; c: number; h: number };
/** Inicio y fin de una entidad con degradado (`palette-perfil.ts`). */
export type Pareja = { inicio: Srgb01; fin: Srgb01 };
