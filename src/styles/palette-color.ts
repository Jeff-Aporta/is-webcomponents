// @contexto INDICE.md · src/styles/README.md
/**
 * palette-color.ts — matemática de color pura (sin DOM) para derivar y verificar paletas en TypeScript.
 *
 * sRGB 0..1 con gamma ↔ OKLCH, `color-mix(in srgb)`, luminancia y contraste WCAG, ΔE2000 (CIEDE2000) y diferencia de
 * tono. Replica lo que hace el navegador con `palettes.scss`; la prueba `palette-perfil` lo compara con el navegador real.
 */
import type { Oklch, Srgb01 } from './schemas.ts';


const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const aLineal = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const deLineal = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** `hsl(h s% l%)` → sRGB (0..1). */
export function hslARgb(h: number, s: number, l: number): Srgb01 {
  const hh = ((h % 360) + 360) % 360;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: f(0), g: f(8), b: f(4) };
}

/** OKLCH → sRGB sin recortar (puede salir de 0..1: fuera de gama). */
function oklchARgbSinRecorte({ l, c, h }: Oklch): Srgb01 {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return {
    r: deLineal(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: deLineal(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: deLineal(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  };
}

const enGama = (x: Srgb01): boolean => [x.r, x.g, x.b].every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH → sRGB dentro de gama: si se sale, baja el croma (como el mapeo de gama de CSS). */
export function oklchARgb(o: Oklch): Srgb01 {
  const l = clamp01(o.l);
  let c = Math.max(0, o.c);
  let rgb = oklchARgbSinRecorte({ l, c, h: o.h });
  if (!enGama(rgb)) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (enGama(oklchARgbSinRecorte({ l, c: mid, h: o.h }))) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    c = lo;
    rgb = oklchARgbSinRecorte({ l, c, h: o.h });
  }
  return { r: clamp01(rgb.r), g: clamp01(rgb.g), b: clamp01(rgb.b) };
}

/** sRGB → OKLCH. */
export function rgbAOklch({ r, g, b }: Srgb01): Oklch {
  const R = aLineal(r);
  const G = aLineal(g);
  const B = aLineal(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, Bb);
  return { l: L, c, h: c < 1e-6 ? 0 : (((Math.atan2(Bb, A) * 180) / Math.PI) + 360) % 360 };
}

/** `color-mix(in srgb, A pct%, B)`: mezcla en el espacio codificado, como el CSS de las superficies. */
export function mezclarSrgb(a: Srgb01, pctA: number, b: Srgb01): Srgb01 {
  const p = clamp01(pctA / 100);
  return { r: a.r * p + b.r * (1 - p), g: a.g * p + b.g * (1 - p), b: a.b * p + b.b * (1 - p) };
}

/** Luminancia relativa WCAG (0..1). */
export function luminancia({ r, g, b }: Srgb01): number {
  return 0.2126 * aLineal(r) + 0.7152 * aLineal(g) + 0.0722 * aLineal(b);
}

/** Razón de contraste WCAG (1..21). */
export function contraste(a: Srgb01, b: Srgb01): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `#rrggbb`. */
export function aHex({ r, g, b }: Srgb01): string {
  const h = (v: number) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Un color como tres enteros 0..255 (para comparar «el mismo color»). */
export function enteros({ r, g, b }: Srgb01): [number, number, number] {
  return [Math.round(clamp01(r) * 255), Math.round(clamp01(g) * 255), Math.round(clamp01(b) * 255)];
}

/** sRGB → CIE Lab (D65). */
function aLab(rgb: Srgb01): [number, number, number] {
  const R = aLineal(rgb.r);
  const G = aLineal(rgb.g);
  const B = aLineal(rgb.b);
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const fx = f(X);
  const fy = f(Y);
  const fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** ΔE2000 (CIEDE2000) entre dos colores sRGB. */
export function deltaE2000(c1: Srgb01, c2: Srgb01): number {
  const [L1, a1, b1] = aLab(c1);
  const [L2, a2, b2] = aLab(c2);
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const hp = (b: number, a: number) => (b === 0 && a === 0 ? 0 : (((Math.atan2(b, a) / rad) % 360) + 360) % 360);
  const h1p = hp(b1, a1p);
  const h2p = hp(b2, a2p);
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * rad) / 2);
  const Lpm = (L1 + L2) / 2;
  const Cpm = (C1p + C2p) / 2;
  let hpm = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hpm += h1p + h2p < 360 ? 360 : -360;
    hpm /= 2;
  }
  const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2);
  const Sc = 1 + 0.045 * Cpm;
  const Sh = 1 + 0.015 * Cpm * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

/** Diferencia mínima entre dos tonos (0..180°). */
export function diferenciaDeTono(h1: number, h2: number): number {
  const d = Math.abs((((h1 - h2) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}
