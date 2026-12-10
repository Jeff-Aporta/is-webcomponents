// @contexto INDICE.md · src/app/README.md
/**
 * app.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
import { z } from "zod";
import type { IswcComponentPreviewLike } from '@jeff-aporta/iswc-base/previews/_kit/schemas/preview.schemas.js';

const GalleryStateSchema = z.object({
  theme: z.string().optional(),
  palette: z.string().optional(),
  component: z.string().optional(),
  embed: z.boolean().optional(),
  panelsCompact: z.boolean().optional(),
  /* TODO: parse fail [key: string]: unknown */
});
export type GalleryState = z.infer<typeof GalleryStateSchema>;

const ThemeNameSchema = z.union([z.literal('light'), z.literal('dark')]);
export type ThemeName = z.infer<typeof ThemeNameSchema>;

const PaletteNameSchema = z.enum(['delfin', 'cardenal', 'iguana', 'rubi', 'esmeralda', 'zafiro', 'citrino', 'orquidea', 'turquesa', 'marte', 'granate', 'neptuno', 'peridoto', 'jade', 'aguamarina', 'amatista', 'menta', 'luna', 'jupiter', 'flamenco', 'lapislazuli', 'cobre', 'tanzanita', 'olivino', 'ambar']);
export type PaletteName = z.infer<typeof PaletteNameSchema>;

const CategoryMetaSchema = z.object({
  id: z.string(),
  label: z.string(),
});
export type CategoryMeta = z.infer<typeof CategoryMetaSchema>;

const CatalogItemSchema = z.object({
  tag: z.string(),
  title: z.string(),
  page: z.string().optional(),
  category: z.string().optional(),
  origin: z.string().optional(),
});
export type CatalogItem = z.infer<typeof CatalogItemSchema>;

/** Subset del `<iswc-theme-toggle>` que la galería consulta: es un HTMLElement con `dark`. */
const ThemeToggleElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  dark: z.boolean(),
}));
export type ThemeToggleElement = z.infer<typeof ThemeToggleElementSchema>;

/** Subset del `<iswc-palette-selector>` del shell: es un HTMLElement con `close()` y `value`. */
const PaletteSelectorElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  close: z.function({ input: [], output: z.void() }),
  value: z.string(),
}));
export type PaletteSelectorElement = z.infer<typeof PaletteSelectorElementSchema>;

/** Forma mínima de un preview (JsonPreview satisface esta estructura). */
const PreviewLikeSchema = z.custom<IswcComponentPreviewLike>();
export type PreviewLike = z.infer<typeof PreviewLikeSchema>;

/** Subset del `<iswc-preview-component>` que la galería cablea con `.preview`. */
const PreviewHostElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  preview: z.union([PreviewLikeSchema, z.null()]).optional(),
}));
export type PreviewHostElement = z.infer<typeof PreviewHostElementSchema>;

/** Subset de `<iswc-split-panel>` con la propiedad `positionInPixels`. */
const SplitPanelElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  positionInPixels: z.number(),
}));
export type SplitPanelElement = z.infer<typeof SplitPanelElementSchema>;

/** Subset del `<iframe>` con `contentWindow` / `contentDocument` strict. */
const FrameElementSchema = z.custom<HTMLIFrameElement>();
export type FrameElement = z.infer<typeof FrameElementSchema>;

/** Subset de `<iswc-drawer>` con `show` / `hide` cancelables. */
const DrawerElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  show: z.function({ input: [], output: z.union([z.void(), z.promise(z.void())]) }),
  hide: z.function({ input: [], output: z.union([z.void(), z.promise(z.void())]) }),
}));
export type DrawerElement = z.infer<typeof DrawerElementSchema>;

/** Subset del iswcLoader (subset usado por la galería): `load(...tags)`. */
const LoaderLikeSchema = z.object({
  catalog: z.object({
    tags: z.record(z.string(), z.unknown()).optional(),
    categories: z.record(z.string(), z.unknown()).optional(),
    aliases: z.record(z.string(), z.string()).optional(),
  }).optional(),
  load: z.function({ input: z.array(z.string()), output: z.promise(z.unknown()) }),
});
export type LoaderLike = z.infer<typeof LoaderLikeSchema>;
