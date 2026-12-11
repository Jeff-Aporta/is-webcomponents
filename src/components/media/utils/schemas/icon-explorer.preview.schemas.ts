// @contexto INDICE.md · src/components/media/README.md
/**
 * icon-explorer.preview.schemas.ts — tipos del preview del explorador de iconos.
 *
 * Los tipos viven aquí (no en la lógica): la preview solo los importa.
 */
import { z } from "zod";
import type { IconFamily } from '@jeff-aporta/iswc-base/core/schemas/icon-loader.schemas.js';

/** `<iswc-input>`: input de texto/número/search. */
export const IswcInputSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
  error: z.boolean(),
}));
export type IswcInput = z.infer<typeof IswcInputSchema>;

/** `<iswc-color-picker>`: igual que IswcInput pero emite `iswc-input` con `detail.value`. */
export const IswcColorPickerSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type IswcColorPicker = z.infer<typeof IswcColorPickerSchema>;

/** `<iswc-select>`: value como string. */
export const IswcSelectSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type IswcSelect = z.infer<typeof IswcSelectSchema>;

/** `<iswc-checkbox>`: checked como boolean. */
export const IswcCheckboxSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  checked: z.boolean(),
}));
export type IswcCheckbox = z.infer<typeof IswcCheckboxSchema>;

/** `<iswc-slider>`: value como string. */
export const IswcSliderSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type IswcSlider = z.infer<typeof IswcSliderSchema>;

/** `<iswc-drawer>`: open como boolean. */
export const IswcDrawerSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  open: z.boolean(),
}));
export type IswcDrawer = z.infer<typeof IswcDrawerSchema>;

/** `<iswc-button>`: disabled. */
export const IswcButtonSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  disabled: z.boolean(),
}));
export type IswcButton = z.infer<typeof IswcButtonSchema>;

/** `<iswc-copy-button>`: value. */
export const IswcCopyButtonSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type IswcCopyButton = z.infer<typeof IswcCopyButtonSchema>;

/** `<iswc-code>`: contenedor de código que admite `textContent` y opcionalmente `value`. */
export const IswcCodeSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string().optional(),
}));
export type IswcCode = z.infer<typeof IswcCodeSchema>;

/** `<iswc-toast>` raíz (toaster): expone `create(message, opts)`. */
export const IswcToastSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  create: z.function({ input: [z.string(), z.object({ variant: z.string().optional() }).optional()], output: z.void() }),
}));
export type IswcToast = z.infer<typeof IswcToastSchema>;

/** Detail de los eventos `iswc-input` / `iswc-change` que disparan los `<is-*>` con `value`. */
export const IswcInputDetailSchema = z.object({
  value: z.string(),
});
export type IswcInputDetail = z.infer<typeof IswcInputDetailSchema>;

/* ── Datos de la API de Iconify (vía core/icon-loader): familias, nombres y SVGs ── */

/** Metadatos de una familia (`/collections`): nombre, categoría, autor, licencia, grid y paleta. */
export type CollectionMeta = Partial<IconFamily>;

/** Un elemento de la lista de familias. */
export type FamilyItem = IconFamily;

/** Los nombres de iconos de una familia (`/icons?prefix=…`). */
export const IconsJsonSchema = z.object({
  icons: z.array(z.string()),
});
export type IconsJson = z.infer<typeof IconsJsonSchema>;

/** Un SVG ya parseado (cuerpo, origen y tamaño). */
export const SvgParsedSchema = z.object({
  body: z.string(),
  left: z.number(),
  top: z.number(),
  w: z.number(),
  h: z.number(),
});
export type SvgParsed = z.infer<typeof SvgParsedSchema>;

/** Un icono de la lista (prefijo + nombre). */
export const IconListItemSchema = z.object({
  prefix: z.string(),
  name: z.string(),
});
export type IconListItem = z.infer<typeof IconListItemSchema>;

/** El estado del preview (qué icono está seleccionado y su SVG). */
export const IconStateSchema = z.object({
  prefix: z.string().nullable(),
  name: z.string().nullable(),
  list: z.array(IconListItemSchema),
  pos: z.number(),
  svg: SvgParsedSchema.nullable(),
});
export type IconState = z.infer<typeof IconStateSchema>;

/** Los valores de los filtros de la cabecera. */
export const FilterValuesSchema = z.object({
  q: z.string(),
  category: z.string(),
  author: z.string(),
  grid: z.string(),
  palette: z.string(),
  license: z.string(),
});
export type FilterValues = z.infer<typeof FilterValuesSchema>;

/** Las medidas de salida (`w`/`h` del SVG). */
export const OutDimsSchema = z.object({
  w: z.string(),
  h: z.string(),
});
export type OutDims = z.infer<typeof OutDimsSchema>;
