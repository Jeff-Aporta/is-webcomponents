// @contexto INDICE.md · src/core/README.md
import type { Rgb } from './schemas.ts';

/** Tono HSL en BD (0–360) → CSS/hex solo al renderizar. */

export function normalizeTkHue(raw: number | null | undefined | string): number | null {
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return ((Math.round(n) % 360) + 360) % 360;
}

/**
 * Tonos automáticos. Un spec que no recibe `hue` usa estos marcadores en lugar de un tono fijo, y al
 * pintar se convierten en la serie de la paleta activa (`fijarSerieColores`). Sin paleta caen en
 * SERIE_RESPALDO, que es lo que ve un export headless.
 */
const SERIE_BASE = -1000;
const SERIE_RESPALDO: readonly number[] = [210, 160, 38, 280, 199, 330, 90, 18];
export const SERIE_HUES: readonly number[] = SERIE_RESPALDO.map((_h, i) => SERIE_BASE - i);

/** En globalThis: cada componente empaqueta su copia de este módulo y todas deben ver las mismas series. */
const series = globalThis as { __iswcSerieColores?: readonly string[] };

export function fijarSerieColores(colores: readonly string[]): void {
  series.__iswcSerieColores = colores;
}

function serieDe(hue: unknown): string | undefined {
  const i = SERIE_BASE - Number(hue);
  if (!Number.isInteger(i) || i < 0 || i >= SERIE_HUES.length) return undefined;
  return series.__iswcSerieColores?.[i] ?? tkHueToHex(SERIE_RESPALDO[i]);
}

export function tkHueToCss(hue: number | null | undefined, saturation: number = 65, lightness: number = 52): string | undefined {
  const serie = serieDe(hue);
  // Con otra luminosidad (niveles de un treemap) la serie se aclara u oscurece, sin cambiar de tono.
  if (serie) return lightness === 52 ? serie : `oklch(from ${serie} calc(l + ${(lightness - 52) / 100}) c h)`;
  const h = normalizeTkHue(hue as unknown as number);
  if (h == null) return undefined;
  return `hsl(${h}, ${saturation}%, ${lightness}%)`;
}

/** Hex para APIs que no aceptan hsl (p. ej. iconify.design). */
export function tkHueToHex(hue: number | null | undefined, saturation: number = 65, lightness: number = 52): string | undefined {
  const serie = serieDe(hue);
  if (serie) return serie;
  const h = normalizeTkHue(hue as unknown as number);
  if (h == null) return undefined;
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): string => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Lee `hue` de un registro BD (0–360). */
export function resolveTkHue(raw: { hue?: unknown }, fallback?: number): number {
  const n = typeof raw.hue === 'number' ? raw.hue : Number(raw.hue);
  return normalizeTkHue(n) ?? fallback ?? 210;
}

// ── tk-color ──
/**
 * Contraste de fuente por contraste WCAG — todo en JS (sin CSS), para que el
 * flujo lo resuelva antes de pintar. Ningún fondo opaco queda por debajo de 4.5:1.
 *
 * Alias público: `bg2fontColor` (mismo contrato).
 */
function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

/** Cualquier color CSS soportado → `{r,g,b}` sRGB 0..1. Soporta #hex, rgb()/rgba() y hsl()/hsla(). */
function toRgb(color: string | null | undefined): Rgb | null {
  const c = String(color || '').trim();

  const hex = c.replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) {
    return { r: parseInt(hex[0]! + hex[0]!, 16) / 255, g: parseInt(hex[1]! + hex[1]!, 16) / 255, b: parseInt(hex[2]! + hex[2]!, 16) / 255 };
  }
  if (/^[0-9a-f]{6}$/i.test(hex)) {
    return { r: parseInt(hex.slice(0, 2), 16) / 255, g: parseInt(hex.slice(2, 4), 16) / 255, b: parseInt(hex.slice(4, 6), 16) / 255 };
  }

  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(c);
  if (rgb) return { r: clamp01(Number(rgb[1]) / 255), g: clamp01(Number(rgb[2]) / 255), b: clamp01(Number(rgb[3]) / 255) };

  const hsl = /hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i.exec(c);
  if (hsl) {
    const h = ((Number(hsl[1]) % 360) + 360) % 360;
    const s = clamp01(Number(hsl[2]) / 100);
    const l = clamp01(Number(hsl[3]) / 100);
    const a = s * Math.min(l, 1 - l);
    const f = (n: number): number => {
      const k = (n + h / 30) % 12;
      return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    };
    return { r: f(0), g: f(8), b: f(4) };
  }
  return null;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Versión pastel de un color: mezcla con blanco (`amount` 0..1, default 0.8).
 * Para fondos de insignias y notas: parecido al color del texto, pero claro.
 * Si el color no es hex, se devuelve tal cual.
 */
export function pastelColor(color: string, amount: number = 0.8): string {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color ?? '').trim());
  if (!m) return color;
  let h = m[1]!;
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const ch = (i: number): number => parseInt(h.slice(i, i + 2), 16);
  const mix = (v: number): string => Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0');
  return `#${mix(ch(0))}${mix(ch(2))}${mix(ch(4))}`.toUpperCase();
}

/** Lightness OKLCH (= L de OKLab) de un color, 0..1. */
function oklchLightness(color: string | null | undefined): number {
  const rgb = toRgb(color);
  if (!rgb) return 0.5;
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

/** Opacidad de un color CSS (`rgba()`, `hsla()` o la forma con `/`); 1 si no la lleva y 0 si no pinta nada. */
function alphaOf(color: string): number {
  if (/^(none|transparent)?$/i.test(color.trim())) return 0;
  const m = /(?:\/\s*|^(?:rgba|hsla)\([^,]+,[^,]+,[^,]+,\s*)([\d.]+)(%?)\s*\)$/i.exec(color.trim());
  return m ? clamp01(Number(m[1]) / (m[2] ? 100 : 1)) : 1;
}

const toHex = (c: Rgb): string => `#${[c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => ({ r: a.r * t + b.r * (1 - t), g: a.g * t + b.g * (1 - t), b: a.b * t + b.b * (1 - t) });
const luminance = (c: Rgb): number => 0.2126 * srgbToLinear(c.r) + 0.7152 * srgbToLinear(c.g) + 0.0722 * srgbToLinear(c.b);
const ratioRgb = (a: Rgb, b: Rgb): number => {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Contraste WCAG entre dos colores opacos (1 a 21). Un color que no se sabe leer cuenta como gris medio. */
export function colorContrast(a: string, b: string): number {
  const gray: Rgb = { r: 0.5, g: 0.5, b: 0.5 };
  return ratioRgb(toRgb(a) ?? gray, toRgb(b) ?? gray);
}

/** Fondo que se ve al apilar `layers` (de abajo arriba, con su opacidad) sobre `base`. */
export function flattenColors(base: string, ...layers: string[]): string {
  let out = toRgb(base) ?? { r: 1, g: 1, b: 1 };
  for (const layer of layers) {
    const c = toRgb(layer);
    if (c) out = mixRgb(c, out, alphaOf(layer));
  }
  return toHex(out);
}

/** `ink` si contrasta con el fondo opaco `bg`; si no, el mismo tono acercado a blanco o negro hasta llegar a `min`. */
export function legibleInk(ink: string, bg: string, min: number = 4.5): string {
  const from = toRgb(ink);
  const back = toRgb(bg);
  if (!from || !back) return ink;
  if (alphaOf(ink) === 1 && ratioRgb(from, back) >= min) return ink;
  const pole: Rgb = luminance(back) > 0.179 ? { r: 0, g: 0, b: 0 } : { r: 1, g: 1, b: 1 };
  for (let t = 0.9; t > 0; t -= 0.1) {
    const hex = toHex(mixRgb(from, pole, t));
    if (colorContrast(hex, bg) >= min) return hex;
  }
  return toHex(pole);
}

/**
 * Color de fuente legible sobre `bg`: el de más contraste WCAG entre `light` y `dark`, llevado a
 * blanco o negro puros si ninguno llega a 4.5:1. Con `threshold` decide solo la L de OKLCH.
 * Alias canónico del kit: `bg2fontColor`.
 */
export function contrastFontColor(
  bg: string,
  light: string = '#ffffff',
  dark: string = '#0b1f33',
  threshold?: number,
): string {
  if (threshold == null) return legibleInk(colorContrast(light, bg) >= colorContrast(dark, bg) ? light : dark, bg);
  return oklchLightness(bg) < threshold ? light : dark;
}

/** Alias explícito pedido por producto (bg → font via OKLCH). */
export const bg2fontColor = contrastFontColor;
