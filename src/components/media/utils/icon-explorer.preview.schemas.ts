// @contexto INDICE.md · src/components/media/README.md
/**
 * icon-explorer.preview.schemas.ts — los tipos del behavior del explorador de iconos.
 *
 * W54: los tipos top-level viven aquí, no en el módulo (`icon-explorer.preview.ts`).
 */

import type { IconFamily } from '@jeff-aporta/iswc-base/core/base/schemas.ts';

/** `<iswc-input>`: input de texto/número/search. */
export type IswcInput = HTMLElement & { value: string; error: boolean; };

/** `<iswc-color-picker>`: igual que IswcInput pero emite `iswc-input` con `detail.value`. */
export type IswcColorPicker = HTMLElement & { value: string; };

/** `<iswc-select>`: value como string. */
export type IswcSelect = HTMLElement & { value: string; };

/** `<iswc-checkbox>`: checked como boolean. */
export type IswcCheckbox = HTMLElement & { checked: boolean; };

/** `<iswc-slider>`: value como string. */
export type IswcSlider = HTMLElement & { value: string; };

/** `<iswc-drawer>`: open como boolean. */
export type IswcDrawer = HTMLElement & { open: boolean; };

/** `<iswc-button>`: disabled. */
export type IswcButton = HTMLElement & { disabled: boolean; };

/** `<iswc-copy-button>`: disabled / value. */
export type IswcCopyButton = HTMLElement & { value: string; };

/** `<iswc-code>`: contenedor de código que admite `textContent` y opcionalmente `value`. */
export type IswcCode = HTMLElement & { value?: string; };

/** `<iswc-toast>` raíz (toaster): expone `create(message, opts)`. */
export type IswcToast = HTMLElement & { create(message: string, opts?: { variant?: string }): void; };

/** Detail de los eventos `iswc-input` / `iswc-change` que disparan los `<is-*>` con `value`. */
export type IswcInputDetail = { value: string; };

/** Metadatos de una familia (`/collections`): nombre, categoría, autor, licencia, grid y paleta. */
export type CollectionMeta = Partial<IconFamily>;

/** Una familia de iconos tal y como la devuelve la API. */
export type FamilyItem = IconFamily;

/** Los nombres de los iconos de una familia (`/collection?prefix=`). */
export type IconsJson = { icons: string[]; };

/** Un SVG ya parseado: su cuerpo y su `viewBox`. */
export type SvgParsed = { body: string; left: number; top: number; w: number; h: number; };

/** Un icono de la lista: su prefijo de familia y su nombre. */
export type IconListItem = { prefix: string; name: string; };

/** El estado del icono abierto en el drawer. */
export type IconState = { prefix: string | null; name: string | null; list: IconListItem[]; pos: number; svg: SvgParsed | null; };

/** Los valores de los filtros de la vista índice. */
export type FilterValues = { q: string; category: string; author: string; grid: string; palette: string; license: string; };

/** Las dimensiones de salida (ancho y alto con su unidad). */
export type OutDims = { w: string; h: string; };
