// @contexto INDICE.md · src/styles/README.md
import palettes from './palettes.json' with { type: 'json' };
import { BRAND_BRIGHTNESS, BRAND_CROMA, BRAND_CSS, BRAND_FILL_CSS, FILL_L, BRAND_L, BRAND_SEED_CSS, brandRampRules, brandFamilyBlock, ISWC_COLOR_VARIANTS } from './color-tokens.ts';
import type { IswcColorVariant, ContrastFailure, PaletteBrightness, PaletteConfig, PaletteFamily, PaletteSeedInput, ResolvedSurfaces, Rgb, SurfaceFailure, SurfaceRecipe, SurfaceText } from './schemas.ts';
import { chartDerive } from './chart-tokens.ts';

/**
 * palette-build.ts — fuente única de las 25 paletas del kit.
 *
 * Una paleta = sus semillas en palettes.json (h/s/b del main, tono del
 * contraste, intensidad del tinte). Todo lo demás (rampa brand, contraste,
 * bright, superficies claras/oscuras tintadas, textos) es CSS derivado con
 * `hsl()`/`color-mix()` desde esas semillas. `palettesScss()` escribe
 * palettes.scss completo (agents/scripts/gen-palettes.mjs) y `resolvePalette()`
 * reproduce la misma matemática en JS para el contrato de contraste
 * (agents/tests/gobernanza/palettes-contrast.test.ts y verify-theme-contract.cjs).
 */

export const PALETTES = palettes as PaletteConfig[];

/** Paleta por defecto del kit (va en :root). */
export const DEFAULT_PALETTE = 'delfin';

/** Familias de tono, en el orden en que las agrupa el selector. */
export const PALETTE_FAMILIES: { value: PaletteFamily; label: string }[] = [
  { value: 'rojos', label: 'Rojos' },
  { value: 'calidos', label: 'Naranjas y amarillos' },
  { value: 'verdes', label: 'Verdes' },
  { value: 'azules', label: 'Azules y cianes' },
  { value: 'violetas', label: 'Violetas y rosas' },
  { value: 'neutros', label: 'Neutros' },
];

const RAMP: Record<IswcColorVariant, string> = (() => {
  const out = {} as Record<IswcColorVariant, string>;
  for (const rule of brandRampRules()) {
    const m = rule.match(/--iswc-color-brand-(\w+):\s*(.+);/);
    if (!m) continue;
    out[m[1] as IswcColorVariant] = m[2].trim();
  }
  for (const v of ISWC_COLOR_VARIANTS) {
    if (!(v in out)) throw new Error(`brandRampRules() no devolvio la variante ${v}; helper roto`);
  }
  return out;
})();

/** Semillas completas (con defaults) de una paleta. */
export function paletteSeeds(p: PaletteSeedInput): Required<Pick<PaletteConfig, 'h' | 's' | 'b' | 'contrastH' | 'contrastS' | 'contrastL' | 'tint' | 'fontTint' | 'brightness'>> {
  const tint = p.tint ?? 1;
  return {
    h: p.h,
    s: p.s,
    b: p.b,
    contrastH: p.contrastH ?? p.h,
    contrastS: p.contrastS ?? '38%',
    contrastL: p.contrastL ?? '50%',
    tint,
    fontTint: p.fontTint ?? (tint === 0 ? 0 : 1),
    brightness: p.brightness ?? { ...BRAND_BRIGHTNESS },
  };
}

/**
 * El `brightness` de la paleta en CSS (0–1). `--iswc-fill-darker` es lo que queda para los rellenos hechos sobre el main,
 * que en claro ya gastó parte del margen: entre los dos nunca pasan de lo que declara la paleta.
 */
function brightnessVars(p: PaletteSeedInput): Record<string, string> {
  const { darker, lighter } = paletteSeeds(p).brightness;
  const [l] = rgbToOklab(hslToRgb(p.h, pct(p.s), pct(p.b)));
  const rest = Math.max(0, darker / 100 - Math.max(0, l - BRAND_L.light));
  const n = (x: number) => String(Number(x.toFixed(4)));
  return { '--iswc-brand-darker': n(darker / 100), '--iswc-brand-lighter': n(lighter / 100), '--iswc-fill-darker': n(rest) };
}

/**
 * Recetas de superficie. Cada token = color-mix(in srgb, FUENTE pct*tinte, BASE).
 * FUENTE: brand (main) o bright (claro del tono). tinte: --iswc-tint (superficies)
 * o --iswc-font-tint (textos). Con tinte 0 la paleta queda en el gris neutro BASE.
 */
export const SURFACE_LIGHT: SurfaceRecipe[] = [
  { token: 'bg', from: 'bright', pct: 10, base: '#ffffff', tint: 'tint' },
  { token: 'bg-soft', from: 'bright', pct: 16, base: '#f6f8fa', tint: 'tint' },
  { token: 'bg-elev', from: 'bright', pct: 5, base: '#ffffff', tint: 'tint' },
  { token: 'border', from: 'brand', pct: 16, base: '#d0d7de', tint: 'tint' },
  { token: 'border-soft', from: 'brand', pct: 10, base: '#e1e4e8', tint: 'tint' },
  { token: 'code-bg', from: 'bright', pct: 14, base: '#f6f8fa', tint: 'tint' },
  { token: 'control-bg', from: 'bright', pct: 18, base: '#f1f3f5', tint: 'tint' },
  { token: 'control-bg-hover', from: 'bright', pct: 24, base: '#e9ecef', tint: 'tint' },
  { token: 'control-bg-active', from: 'bright', pct: 30, base: '#dee2e6', tint: 'tint' },
  { token: 'control-border', from: 'brand', pct: 22, base: '#adb5bd', tint: 'tint' },
  { token: 'text', from: 'brand', pct: 14, base: '#1f2328', tint: 'font' },
  { token: 'text-soft', from: 'brand', pct: 14, base: '#4a525c', tint: 'font' },
  { token: 'text-dim', from: 'brand', pct: 12, base: '#5a636e', tint: 'font' },
  { token: 'control-text', from: 'brand', pct: 12, base: '#212529', tint: 'font' },
  { token: 'code-text', from: 'brand', pct: 14, base: '#1f2328', tint: 'font' },
];

export const SURFACE_DARK: SurfaceRecipe[] = [
  { token: 'bg', from: 'brand', pct: 12, base: '#07090c', tint: 'tint' },
  { token: 'bg-soft', from: 'brand', pct: 15, base: '#0e1116', tint: 'tint' },
  { token: 'bg-elev', from: 'brand', pct: 18, base: '#151a20', tint: 'tint' },
  { token: 'border', from: 'brand', pct: 24, base: '#262c34', tint: 'tint' },
  { token: 'border-soft', from: 'brand', pct: 18, base: '#1b2027', tint: 'tint' },
  { token: 'code-bg', from: 'brand', pct: 10, base: '#0a0c10', tint: 'tint' },
  { token: 'control-bg', from: 'brand', pct: 16, base: '#1c2128', tint: 'tint' },
  { token: 'control-bg-hover', from: 'brand', pct: 20, base: '#272d35', tint: 'tint' },
  { token: 'control-bg-active', from: 'brand', pct: 24, base: '#323942', tint: 'tint' },
  { token: 'control-border', from: 'brand', pct: 30, base: '#535b65', tint: 'tint' },
  { token: 'text', from: 'bright', pct: 10, base: '#eceef1', tint: 'font' },
  { token: 'text-soft', from: 'bright', pct: 14, base: '#aeb5bf', tint: 'font' },
  { token: 'text-dim', from: 'bright', pct: 14, base: '#969fa9', tint: 'font' },
  { token: 'control-text', from: 'bright', pct: 8, base: '#f0f3f6', tint: 'font' },
  { token: 'code-text', from: 'bright', pct: 10, base: '#d4d8de', tint: 'font' },
];

function recipeCss(r: SurfaceRecipe): string {
  const knob = r.tint === 'font' ? '--iswc-font-tint' : '--iswc-tint';
  // Las superficies se tiñen con la semilla: el main cambia de luminosidad con el tema y ellas no.
  return `color-mix(in srgb, var(--iswc-color-${r.from === 'brand' ? 'seed' : r.from}) calc(var(${knob}) * ${r.pct}%), ${derivadoCss(r.base)})`;
}

/** Derivadas de marca que un nodo con h/s/b recalcula (applyBrandVars las pinta en JS). */
export const BRAND_DERIVE: Record<string, string> = {
  '--iswc-color-seed': BRAND_SEED_CSS,
  '--iswc-color-brand': BRAND_CSS,
  '--iswc-color-brand-fill': BRAND_FILL_CSS,
  '--iswc-color-brand-paler': RAMP.paler,
  '--iswc-color-brand-pale': RAMP.pale,
  '--iswc-color-brand-strong': RAMP.strong,
  '--iswc-color-brand-stronger': RAMP.stronger,
  '--iswc-color-brand-strongest': RAMP.strongest,
  '--iswc-accent': 'var(--iswc-color-brand)',
  '--iswc-accent-bg': 'rgb(from var(--iswc-accent) r g b / 12%)',
  '--iswc-brand-soft': 'rgb(from var(--iswc-accent) r g b / 18%)',
  '--iswc-brand-soft-active': 'rgb(from var(--iswc-accent) r g b / 28%)',
  '--iswc-brand-text': 'hsl(from var(--iswc-color-brand) h s 76%)',
  '--iswc-focus': 'var(--iswc-color-brand)',
  '--iswc-logo-bg': 'var(--iswc-color-brand)',
  '--iswc-on-brand': 'oklch(from var(--iswc-color-brand) clamp(0, calc((0.55 - l) * 1000), 1) 0 0)',
  '--iswc-on-brand-strong': 'oklch(from var(--iswc-color-brand-strong) clamp(0, calc((0.56 - l) * 1000), 1) 0 0)',
  '--iswc-logo-fg': 'var(--iswc-on-brand)',
  '--iswc-logo-accent': 'var(--iswc-color-brand)',
  '--iswc-hue-rotate': 'calc((var(--iswc-brand-h) - var(--iswc-logo-h)) * 1deg)',
  '--iswc-color-contrast': 'hsl(calc(var(--iswc-contrast-h) * 1deg) var(--iswc-contrast-s) var(--iswc-contrast-l))',
  '--iswc-color-contrast-pale': 'hsl(from var(--iswc-color-contrast) h s 93%)',
  '--iswc-color-contrast-strong': 'hsl(from var(--iswc-color-contrast) h s calc(l * 0.72))',
  '--iswc-contrast-soft': 'rgb(from var(--iswc-color-contrast) r g b / 16%)',
  '--iswc-contrast-text': 'hsl(from var(--iswc-color-contrast) h s 72%)',
  '--iswc-color-bright': 'hsl(calc(var(--iswc-brand-h) * 1deg) min(100%, calc(var(--iswc-brand-s) * 1.6)) 70%)',
  ...chartDerive(),
};

/** Superficies claras (--iswc-sl-*) y oscuras (--iswc-sd-*) de la paleta: las dos siempre calculadas. */
export const SURFACE_DERIVE: Record<string, string> = Object.fromEntries([
  ...SURFACE_LIGHT.map((r) => [`--iswc-sl-${r.token}`, recipeCss(r)]),
  ...SURFACE_DARK.map((r) => [`--iswc-sd-${r.token}`, recipeCss(r)]),
]);

export function brandDeriveCss(selector: string): string {
  const body = Object.entries(BRAND_DERIVE).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  return `${selector} {\n${body}\n}`;
}

export function seedCss(selector: string, p: PaletteSeedInput): string {
  const s = paletteSeeds(p);
  const lines = [
    `  --iswc-brand-h: ${s.h};`,
    `  --iswc-brand-s: ${s.s};`,
    `  --iswc-brand-b: ${s.b};`,
    `  --iswc-contrast-h: ${s.contrastH};`,
    `  --iswc-contrast-s: ${s.contrastS};`,
    `  --iswc-contrast-l: ${s.contrastL};`,
    `  --iswc-tint: ${s.tint};`,
    `  --iswc-font-tint: ${s.fontTint};`,
    ...Object.entries(brightnessVars(p)).map(([k, v]) => `  ${k}: ${v};`),
  ];
  return `${selector} {\n${lines.join('\n')}\n}`;
}

/** Pinta las semillas y las derivadas en un nodo (muestras del selector, taller). */
export function applyBrandVars(el: HTMLElement, p: PaletteSeedInput): void {
  const s = paletteSeeds(p);
  el.style.setProperty('--iswc-brand-h', String(s.h));
  el.style.setProperty('--iswc-brand-s', s.s);
  el.style.setProperty('--iswc-brand-b', s.b);
  el.style.setProperty('--iswc-contrast-h', String(s.contrastH));
  el.style.setProperty('--iswc-contrast-s', s.contrastS);
  el.style.setProperty('--iswc-contrast-l', s.contrastL);
  el.style.setProperty('--iswc-tint', String(s.tint));
  el.style.setProperty('--iswc-font-tint', String(s.fontTint));
  for (const [k, v] of Object.entries(brightnessVars(p))) el.style.setProperty(k, v);
  for (const [k, v] of Object.entries(BRAND_DERIVE)) el.style.setProperty(k, v);
  for (const [k, v] of Object.entries(SURFACE_DERIVE)) el.style.setProperty(k, v);
}

/** Arma los <li> del brand-wrap a partir del JSON de paletas. */
export function buildBrandMenu(menu: HTMLElement, list: PaletteConfig[], selected: string): void {
  menu.replaceChildren(...list.map((p) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'option');
    li.tabIndex = -1;
    li.dataset.palette = p.value;
    li.setAttribute('aria-selected', p.value === selected ? 'true' : 'false');
    const swatch = document.createElement('span');
    swatch.className = 'brand-menu__swatch';
    swatch.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'brand-menu__label';
    label.textContent = p.label;
    const check = document.createElement('iswc-icon');
    check.className = 'brand-menu__check';
    check.setAttribute('icon', 'mdi:check');
    check.setAttribute('aria-hidden', 'true');
    li.append(swatch, label, check);
    return li;
  }));
}

// ─── Matemática de color (espejo JS del CSS, para el contrato de contraste) ──

function pct(v: string): number { return parseFloat(v) / 100; }

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const sat = Math.min(1, Math.max(0, s));
  const lig = Math.min(1, Math.max(0, l));
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hex(v: string): Rgb {
  const m = v.replace('#', '');
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
}

function mix(a: Rgb, p: number, b: Rgb): Rgb {
  const t = Math.min(1, Math.max(0, p));
  return [a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t), a[2] * t + b[2] * (1 - t)];
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function toHex(c: Rgb): string {
  return '#' + c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('');
}

/** Luminosidad L de oklch (0-1). */
function oklchL([r, g, b]: Rgb): number {
  const lin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
}

/** `--iswc-color-brand-fill` (y `brand-strong`): el fondo de los controles filled. */
export function brandFillOf(p: PaletteSeedInput, theme: 'light' | 'dark'): Rgb {
  const base = theme === 'light' ? hslToRgb(p.h, pct(p.s), pct(p.b)) : brandOf(p, theme);
  return solidFill(base, paletteSeeds(p).brightness.darker / 100).fill;
}

/** El main de una paleta en un tema: su semilla con la luminosidad dentro de lo que contrasta y de su `brightness` (espejo de `BRAND_CSS`). */
export function brandOf(p: PaletteSeedInput, theme: 'light' | 'dark'): Rgb {
  const seed = hslToRgb(p.h, pct(p.s), pct(p.b));
  const [l, a, b] = rgbToOklab(seed);
  const range: PaletteBrightness = paletteSeeds(p).brightness;
  const lighter = range.lighter / 100;
  if (theme === 'light') {
    const kept = Math.max(Math.min(l, BRAND_L.light), l - range.darker / 100);
    return kept === l ? seed : oklabToRgb([kept, a * kept / l, b * kept / l]);
  }
  const c = Math.hypot(a, b);
  const vivid = Math.max(c, Math.min(c * BRAND_CROMA.sube, BRAND_CROMA.max));
  const kept = Math.min(Math.max(l, BRAND_L.dark, BRAND_L.letra + vivid * 0.5), l + lighter);
  if (kept === l) return seed;
  const up = Math.min(1, Math.max(0, Math.min(BRAND_L.dark - l, lighter) * BRAND_CROMA.tramo));
  const k = c ? (c + up * (vivid - c)) / c : 1;
  return oklabToRgb([kept, a * k, b * k]);
}

const contrastOn = (bg: Rgb): '#000' | '#fff' => (contrastRatio([0, 0, 0], bg) >= contrastRatio([255, 255, 255], bg) ? '#000' : '#fff');

/** Texto sobre la marca: el de MAS contraste (el que usa `contrast-color()` en los navegadores nuevos). */
export function onBrandOf(p: PaletteSeedInput, theme: 'light' | 'dark' = 'dark'): string {
  return contrastOn(brandOf(p, theme));
}

/** Texto sobre la marca oscura (`brand-strong`): el de mas contraste. */
export function onBrandStrongOf(p: PaletteSeedInput, theme: 'light' | 'dark' = 'dark'): string {
  return contrastOn(brandFillOf(p, theme));
}

/** Colores resueltos de una paleta en un juego de superficies ('light' = sl, 'dark' = sd). */
export function resolvePalette(p: PaletteConfig, set: 'light' | 'dark'): ResolvedSurfaces {
  const s = paletteSeeds(p);
  const brand = brandOf(s, set);
  const seed = hslToRgb(s.h, pct(s.s), pct(s.b));
  const bright = hslToRgb(s.h, pct(s.s) * 1.6, 0.7);
  const contrast = hslToRgb(s.contrastH, pct(s.contrastS), pct(s.contrastL));
  const src = { brand: seed, bright };
  const out: ResolvedSurfaces = { brand, bright, contrast };
  for (const r of set === 'light' ? SURFACE_LIGHT : SURFACE_DARK) {
    const k = r.tint === 'font' ? s.fontTint : s.tint;
    out[r.token] = mix(src[r.from], (k * r.pct) / 100, hex(r.base));
  }
  const [bh, bs, bl] = rgbToHsl(brand);
  const [ch, cs] = rgbToHsl(contrast);
  if (set === 'dark') {
    out['brand-text'] = hslToRgb(bh, bs, 0.76);
    out['contrast-text'] = hslToRgb(ch, cs, 0.72);
  } else {
    out['brand-text'] = mix(brand, 0.45, [0, 0, 0]);
    out['contrast-text'] = mix(contrast, 0.45, [0, 0, 0]);
  }
  void bl;
  const ob = onBrandOf(p, set);
  out['on-brand'] = ob === '#fff' ? [255, 255, 255] : [0, 0, 0];
  const obs = onBrandStrongOf(p, set);
  out['on-brand-strong'] = obs === '#fff' ? [255, 255, 255] : [0, 0, 0];
  out['brand-strong'] = brandFillOf(p, set);
  out['brand-fill'] = brandFillOf(p, set);
  return out;
}

/** Pares del contrato: [texto, fondo, mínimo]. */
export const CONTRAST_PAIRS: [string, string, number][] = [
  ['text', 'bg', 4.5],
  ['text', 'bg-soft', 4.5],
  ['text', 'bg-elev', 4.5],
  ['text', 'control-bg', 4.5],
  ['text-soft', 'bg', 4.5],
  ['text-soft', 'bg-elev', 4.5],
  ['text-dim', 'bg', 4.5],
  ['text-dim', 'bg-elev', 4.5],
  ['control-text', 'control-bg', 4.5],
  ['control-text', 'control-bg-hover', 4.5],
  ['code-text', 'code-bg', 4.5],
  ['brand-text', 'bg', 4.5],
  ['contrast-text', 'bg', 4.5],
  ['on-brand', 'brand', 4.5],
  // El main se tiene que despegar del fondo: si no, el botón principal parece secundario.
  ['brand', 'bg', 3],
  ['brand', 'bg-elev', 3],
  ['on-brand-strong', 'brand-strong', 4.5],
];

/**
 * Contrato de contraste: 25 paletas × claro/oscuro. Con panda solo la página (fondo + textos) usa el
 * juego contrario, con sus propios pares: quedan cubiertos por claro y oscuro.
 */
export function checkPaletteContrast(list: PaletteConfig[] = PALETTES): { checked: number; failures: ContrastFailure[] } {
  const failures: ContrastFailure[] = [];
  let checked = 0;
  for (const p of list) {
    for (const theme of ['light', 'dark'] as const) {
      const c = resolvePalette(p, theme);
      // El botón lleno en claro es el color de la marca tal cual (se lee por su letra): solo en oscuro tiene que despegarse.
      const pairs: [string, string, number][] = theme === 'dark' ? [...CONTRAST_PAIRS, ['brand-fill', 'bg', 3]] : CONTRAST_PAIRS;
      for (const [fg, bg, min] of pairs) {
        checked++;
        const ratio = contrastRatio(c[fg], c[bg]);
        if (ratio < min) failures.push({ palette: p.value, theme, panda: false, fg, bg, ratio: Math.round(ratio * 100) / 100, min });
      }
    }
  }
  return { checked, failures };
}

// ─── Superficies: texto derivado de su fondo (espejo de `@mixin superficie`) ──

function linC(c: number): number { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }
const gamC = (x: number) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.max(0, x) ** (1 / 2.4) - 0.055);

function rgbToOklab([r, g, b]: Rgb): [number, number, number] {
  const [R, G, B] = [linC(r), linC(g), linC(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function oklabToRgb([L, A, B]: [number, number, number]): Rgb {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const c = (x: number) => Math.min(255, Math.max(0, gamC(x)));
  return [c(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), c(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), c(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

/** `color-mix(in oklab, a p, b)`. */
function mixOklab(a: Rgb, p: number, b: Rgb): Rgb {
  const x = rgbToOklab(a), y = rgbToOklab(b);
  return oklabToRgb([x[0] * p + y[0] * (1 - p), x[1] * p + y[1] * (1 - p), x[2] * p + y[2] * (1 - p)]);
}

/** Umbral por defecto de `--iswc-bg2font-umbral` (is-base). */
export const BG2FONT_UMBRAL = 0.65;
/** Porcentajes de `@mixin superficie` (_mixins.scss): texto suave, tenue, el de marca y el de cada familia (éxito, aviso, peligro, info). */
export const SURFACE_MIX = { soft: 0.72, dim: 0.68, brand: 0.4, family: 0.42 } as const;

/** Peso del croma en el corte de `bg2font` (un color saturado se ve más oscuro que su L). */
export const BG2FONT_CROMA = 0.5;

/** `bg2font()`: blanco si `round((umbral + c·0.5 - l)·1000)` ≥ 1, negro si no; nunca gris. */
export function bg2fontRgb(bg: Rgb): Rgb {
  const [l, a, b] = rgbToOklab(bg);
  const c = Math.hypot(a, b);
  return Math.round((BG2FONT_UMBRAL + c * BG2FONT_CROMA - l) * 1000) >= 1 ? [255, 255, 255] : [0, 0, 0];
}


/** Los textos que `@mixin superficie` deriva de un fondo. */
export function surfaceTexts(bg: Rgb, brand: Rgb): Record<SurfaceText, Rgb> {
  const t = bg2fontRgb(bg);
  return { text: t, 'text-soft': mixOklab(t, SURFACE_MIX.soft, bg), 'text-dim': mixOklab(t, SURFACE_MIX.dim, bg), 'brand-text': mixOklab(brand, SURFACE_MIX.brand, t) };
}

/** El texto de una familia semántica sobre un fondo (`--iswc-success-text` y compañía). */
export function familyText(bg: Rgb, family: Rgb): Rgb {
  return mixOklab(family, SURFACE_MIX.family, bg2fontRgb(bg));
}

/**
 * Un color como fondo sólido y su letra (`fondo-solido` y `letra-solida` de _mixins.scss). El color se conserva: solo si
 * le va la letra blanca y basta con `margin` de luminosidad, se atenúa hasta `FILL_L` sin cambiar de tono. La letra es la
 * de más contraste sobre el fondo que queda.
 */
export function solidFill(color: Rgb, margin: number = BRAND_BRIGHTNESS.darker / 100): { fill: Rgb; text: Rgb } {
  const [l, a, b] = rgbToOklab(color);
  const excess = Math.max(0, l - FILL_L);
  const fits = Math.round((margin - excess) * 1000) >= 0;
  const dim = excess && fits && bg2fontRgb(color)[0] ? FILL_L / l : 1;
  const fill: Rgb = dim === 1 ? color : oklabToRgb([l * dim, a * dim, b * dim]);
  return { fill, text: luminance(fill) < 0.1791 ? [255, 255, 255] : [0, 0, 0] };
}

/** Mínimos del contrato de superficies: [texto, mínimo]. */
export const SURFACE_PAIRS: [SurfaceText, number][] = [['text', 4.5], ['text-soft', 4.5], ['text-dim', 4.5], ['brand-text', 4.5]];


/**
 * Contrato de superficies: cada paleta × {dark, light, dark+panda, light+panda} × {página, papel, papel elevado, barra}.
 * La página usa `--iswc-bg-page` (con panda, el juego contrario); el papel y la barra, el fondo del tema
 * (`--iswc-paper-bg` = `--iswc-bg`), y el papel elevado (popovers) pinta `bg-elev` con el texto del papel.
 */
export function checkSurfaceContrast(list: PaletteConfig[] = PALETTES): { checked: number; failures: SurfaceFailure[] } {
  const failures: SurfaceFailure[] = [];
  let checked = 0;
  for (const p of list) {
    const juego = { light: resolvePalette(p, 'light'), dark: resolvePalette(p, 'dark') };
    for (const theme of ['dark', 'light'] as const) {
      for (const panda of [false, true]) {
        const tema = juego[theme];
        const pagina = juego[panda ? (theme === 'dark' ? 'light' : 'dark') : theme];
        const superficies: [string, Rgb, Rgb][] = [
          ['pagina', pagina.bg, pagina.bg],
          ['papel', tema.bg, tema.bg],
          ['papel-elev', tema.bg, tema['bg-elev']],
          ['barra', tema.bg, tema.bg],
        ];
        for (const [nombre, base, pintado] of superficies) {
          const t = surfaceTexts(base, tema.brand);
          for (const [fg, min] of SURFACE_PAIRS) {
            checked++;
            const ratio = contrastRatio(t[fg], pintado);
            if (ratio < min) failures.push({ palette: p.value, modo: theme + (panda ? '+panda' : ''), superficie: nombre, fg, ratio: Math.round(ratio * 100) / 100, min });
          }
        }
      }
    }
  }
  return { checked, failures };
}


// ─── Estándar de color: ningún literal en el CSS generado ───────────────────

/** Un literal (hex, white, black) escrito como variación del neutral del kit: el MISMO color. */
export function derivadoCss(lit: string): string {
  const m = lit.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[/,]\s*([\d.]+)(%?))?\s*\)$/);
  const alpha = m?.[4] ? (m[5] ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
  const rgb: Rgb = m ? [+m[1], +m[2], +m[3]] : lit === 'white' ? [255, 255, 255] : lit === 'black' ? [0, 0, 0] : hex(lit.length === 4 ? '#' + [...lit.slice(1)].map((c) => c + c).join('') : lit);
  const a = alpha < 1 ? ` / ${Number((alpha * 100).toFixed(1))}%` : '';
  return derivadoRgb(rgb, a);
}

function derivadoRgb(rgb: Rgb, alpha: string): string {
  const [l, a, b] = rgbToOklab(rgb);
  const c = Math.hypot(a, b);
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const n = (x: number, d: number) => String(Number(x.toFixed(d)));
  return c < 0.0005 ? `oklch(from var(--iswc-color-neutral) ${n(Math.min(1, Math.max(0, l)), 4)} 0 0${alpha})` : `oklch(from var(--iswc-color-neutral) ${n(l, 4)} ${n(c, 4)} ${n(h, 1)}${alpha})`;
}

/** Semillas: los únicos literales permitidos (colores de origen de la paleta). */
const SEMILLA_CSS = /^\s*--iswc-color-(success|warning|danger|info|error|neutral)\s*:/;

/** Pasa cada literal de color de las declaraciones a su variación del neutral (las semillas quedan). */
function derivarLiterales(css: string): string {
  return css.split('\n').map((l) => (/^\s*--/.test(l) && !SEMILLA_CSS.test(l) ? l.replace(/#[0-9a-fA-F]{3,8}\b|\brgba?\((?!\s*from\b)[^()]*\)|(?<![-\w$@.])(?:white|black)(?![-\w(])/g, (m) => derivadoCss(m)) : l)).join('\n');
}

// ─── Generador de palettes.scss ─────────────────────────────────────────────

const APPLY_TOKENS = [...SURFACE_LIGHT.map((r) => r.token)];

function applyBlock(selector: string, set: 'sl' | 'sd', scheme: 'light' | 'dark'): string {
  const lines = [`  color-scheme: ${scheme};`, '  --iswc-bg-page: var(--iswc-bg);', '  --iswc-text-page: var(--iswc-text);', '  --iswc-text-page-soft: var(--iswc-text-soft);', '  --iswc-text-page-dim: var(--iswc-text-dim);', ...APPLY_TOKENS.map((t) => `  --iswc-${t}: var(--iswc-${set}-${t});`)];
  if (scheme === 'light') {
    lines.push(
      '  --iswc-shadow: 0 0.0625em 0 rgb(0 0 0 / 4%), 0 0.5em 1.5em color-mix(in srgb, var(--iswc-color-brand) calc(var(--iswc-tint) * 6%), rgb(0 0 0 / 6%));',
      '  --iswc-brand-text: color-mix(in srgb, var(--iswc-color-brand) 45%, black);',
      '  --iswc-brand-soft: color-mix(in srgb, var(--iswc-color-brand) 18%, transparent);',
      '  --iswc-brand-soft-active: color-mix(in srgb, var(--iswc-color-brand) 28%, transparent);',
      '  --iswc-contrast-text: color-mix(in srgb, var(--iswc-color-contrast) 45%, black);',
    );
  } else {
    lines.push(
      '  --iswc-shadow: 0 0.0625em 0 rgb(255 255 255 / 3%), 0 0.5em 1.5em color-mix(in srgb, var(--iswc-color-brand) calc(var(--iswc-tint) * 12%), rgb(0 0 0 / 30%));',
      '  --iswc-brand-text: hsl(from var(--iswc-color-brand) h s 76%);',
      '  --iswc-brand-soft: rgb(from var(--iswc-accent) r g b / 18%);',
      '  --iswc-brand-soft-active: rgb(from var(--iswc-accent) r g b / 28%);',
      '  --iswc-contrast-text: hsl(from var(--iswc-color-contrast) h s 72%);',
    );
  }
  return `${selector} {\n${lines.join('\n')}\n}`;
}

/** Panda: la página (fondo y textos) toma el juego contrario; nada más cambia. */
function pandaBlock(selector: string, set: 'sl' | 'sd'): string {
  return `${selector} {\n  --iswc-bg-page: var(--iswc-${set}-bg);\n  --iswc-text-page: var(--iswc-${set}-text);\n  --iswc-text-page-soft: var(--iswc-${set}-text-soft);\n  --iswc-text-page-dim: var(--iswc-${set}-text-dim);\n}`;
}

/** Contexto de papel: las superficies del tema real, las que restaura `@include papel`. */
function paperBlock(selector: string, set: 'sl' | 'sd'): string {
  return `${selector} {\n${APPLY_TOKENS.map((t) => `  --iswc-paper-${t}: var(--iswc-${set}-${t});`).join('\n')}\n}`;
}

/** palettes.scss completo, derivado de palettes.json. */
export function palettesScss(list: PaletteConfig[] = PALETTES): string {
  const def = list.find((p) => p.value === DEFAULT_PALETTE) ?? list[0];
  const header = `/* palettes.css — las ${list.length} paletas del kit + modificador Panda.
 *
 * GENERADO por agents/scripts/gen-palettes.mjs desde src/styles/palettes.json
 * (palettesScss() en palette-build.ts). No lo edites a mano: cambia el JSON
 * o las recetas y regenera; el guardian palettes-contrast lo compara.
 *
 *   <link rel="stylesheet" href=".../is-base.min.css">
 *   <link rel="stylesheet" href=".../palettes.min.css">
 *   <html data-theme="dark" data-palette="turquesa" data-panda>
 *
 * Cada [data-palette] SOLO declara semillas:
 *   --iswc-brand-h/s/b        main (botones, foco, acentos)
 *   --iswc-contrast-h/s/l     acento secundario mas vivo (camaleon: hsl(h 38% 50%))
 *   --iswc-tint               intensidad del tinte de superficies (0 = neutras)
 *   --iswc-font-tint          intensidad del tinte de los textos
 *   --iswc-brand-darker/lighter  cuánto puede cambiar el brillo de la marca (brightness; 0 = color exacto)
 *   --iswc-on-brand           texto sobre el main: bg2font (blanco o negro según L de oklch)
 *
 * La capa comun deriva la rampa brand, --iswc-color-contrast (+pale/strong),
 * --iswc-color-bright (hsl(h 100% 70%)), y DOS juegos de superficies:
 *   --iswc-sl-*  claras: bright mezclado hacia blanco (fondo 10%, papel 5%)
 *   --iswc-sd-*  oscuras: main mezclado hacia negro
 * El tema elige el juego; data-panda pone SOLO el fondo y los textos de la página en el contrario.
 * Default palette = ${def.value}, en :root.
 *
 * Brand es la 7a familia del helper canonico (color-tokens.ts); sus lineas
 * DEBEN coincidir con brandFamilyBlock() (guardian w24-color-tokens-helper).
 */`;

  const familyLines = brandFamilyBlock(':root, [data-palette]').split('\n').slice(1, -1);
  const common = [
    ':root,',
    '[data-palette] {',
    ...familyLines,
    ...Object.entries(BRAND_DERIVE).filter(([k]) => !k.startsWith('--iswc-color-brand') && k !== '--iswc-color-seed').map(([k, v]) => `  ${k}: ${v};`),
    '  /* Tono en el que estan pintados los SVG. La paleta solo mueve --iswc-brand-h. */',
    '  --iswc-logo-h: 210;',
    ...Object.entries(SURFACE_DERIVE).map(([k, v]) => `  ${k}: ${v};`),
    '',
    '  --iswc-color-info-paler: #e7f5ff;',
    '  --iswc-color-info-pale: #d0ebff;',
    '  --iswc-color-info: #228be6;',
    '  --iswc-color-info-strong: #1c7ed6;',
    '  --iswc-color-info-stronger: #1864ab;',
    '  --iswc-color-info-strongest: #145591;',
    '',
    '  --iswc-radius: 0.25em;',
    '  --iswc-radius-sm: 0.125em;',
    '}',
  ].join('\n');

  const seeds = list.map((p) => {
    const sel = p.value === def.value ? `:root,\n[data-palette="${p.value}"]` : `[data-palette="${p.value}"]`;
    return `/* ${p.label} · ${p.origin} — ${p.mood} */\n${seedCss(sel, p)}`;
  }).join('\n\n');

  const apply = [
    '/* ─── Tema → juego de superficies; data-panda invierte solo la página ─ */',
    '/* Solo el nodo con data-theme (html o contenedor scoped); nunca :not([data-theme]) suelto. */',
    applyBlock('[data-theme="light"]', 'sl', 'light'),
    '',
    applyBlock('[data-theme="dark"]', 'sd', 'dark'),
    '',
    '/* Panda: SOLO el fondo de la página y sus textos van al juego contrario; papeles, controles,',
    '   brand-text y color-scheme siguen el tema. */',
    pandaBlock('[data-theme="dark"][data-panda]', 'sl'),
    '',
    pandaBlock('[data-theme="light"][data-panda]', 'sd'),
    '',
    paperBlock('[data-theme="light"]', 'sl'),
    '',
    paperBlock('[data-theme="dark"]', 'sd'),
    '',
  ].join('\n');

  // En los navegadores que saben `contrast-color()`, el texto sobre la marca es el de MAS
  // contraste (el que elije el motor); el resto usa el corte por L de oklch de arriba.
  const exacto = [
    '@supports (color: contrast-color(red)) {',
    '  :root,',
    '  [data-palette] {',
    '    --iswc-on-brand: contrast-color(var(--iswc-color-brand));',
    '    --iswc-on-brand-strong: contrast-color(var(--iswc-color-brand-strong));',
    '  }',
    '}',
  ].join('\n');

  return derivarLiterales(`${header}\n\n/* ─── Capa comun: semillas → rampa, contraste, bright y superficies ─── */\n\n${common}\n\n${exacto}\n\n/* ─── Semillas por paleta ───────────────────────────────────────────── */\n\n${seeds}\n\n${apply}\n`);
}
