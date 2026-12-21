// @contexto INDICE.md · agents/scripts/README.md
// colores-derivados.mjs — estándar de color: en el SCSS de `src/` ningún color va quemado.
//
// Todo color sale de la paleta (marca, contraste, semánticos y neutral del kit) como variación
// `oklch(from …)` / `hsl(from …)` / `rgb(from …)`: luz, croma, giro de tono y alpha. Quedan fuera:
//   - las SEMILLAS: `--iswc-color-<semantico>: <literal>` (success, warning, danger, info, error, neutral);
//   - las máscaras (`mask`, `-webkit-mask`, `mask-image`…): ahí blanco/negro son opacidad, no color;
//   - `transparent`, `currentColor` y los colores de sistema (`Canvas`, `CanvasText`…);
//   - los comentarios y las consultas `@supports` (piden soporte, no pintan).
//   palettes.scss cumple desde su generador (`derivarLiterales`, palette-build.ts).
//
// Uso:
//   deno run -A agents/scripts/colores-derivados.mjs [raiz]          auditoría (exit 1 si hay quemados)
//   deno run -A agents/scripts/colores-derivados.mjs [raiz] --fix    convierte cada literal a
//       `oklch(from var(--iswc-color-neutral) L C H / A)` con el MISMO color (no cambia nada a la vista).
//
// Lo exporta `quemados(texto)` para las pruebas (surface-contrast / colores-derivados).
import { existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import process from 'node:process';

const SEMILLA = /^\s*--iswc-color-(success|warning|danger|info|error|neutral)\s*:/;
const MASCARA = /(^|[\s;{])(-webkit-)?mask(-image|-border|-box-image)?\s*:/;
const NOMBRES = ['white', 'black', 'red', 'green', 'blue', 'gray', 'grey', 'yellow', 'orange', 'purple', 'pink', 'silver', 'navy', 'teal', 'maroon', 'olive', 'lime', 'aqua', 'fuchsia'];
/** Un literal de color: hex, función de color sin `from`, o un nombre. */
const LITERAL = new RegExp(
  String.raw`#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\((?!\s*from\b)[^()]*\)|(?<![-\w$@.'"=])(?:${NOMBRES.join('|')})(?![-\w(])`,
  'g',
);

/** Quita los comentarios conservando las posiciones (para no tocar la prosa). */
function sinComentarios(s) {
  return s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/[^\n]*/g, (m, p) => p + ' '.repeat(m.length - p.length));
}

/** Los literales quemados de un texto SCSS: [{linea, literal}]. */
export function quemados(texto) {
  const limpio = sinComentarios(texto);
  const out = [];
  limpio.split('\n').forEach((linea, i) => {
    if (SEMILLA.test(linea) || MASCARA.test(linea) || /^\s*@supports\b/.test(linea)) return;
    for (const m of linea.matchAll(LITERAL)) {
      // Un `#` dentro de una interpolación Sass (`#{…}`) o de un selector de id no es color.
      if (m[0].startsWith('#') && !/^#[0-9a-fA-F]{3,8}$/.test(m[0])) continue;
      if (m[0].startsWith('#') && /^#[0-9a-fA-F]+$/.test(m[0]) && ![4, 5, 7, 9].includes(m[0].length)) continue;
      out.push({ linea: i + 1, literal: m[0] });
    }
  });
  return out;
}

// ─── Conversión exacta a oklch(from neutral …) ───────────────────────────────

const NOMBRE_RGB = { white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], gray: [128, 128, 128], grey: [128, 128, 128], yellow: [255, 255, 0], orange: [255, 165, 0], purple: [128, 0, 128], pink: [255, 192, 203], silver: [192, 192, 192], navy: [0, 0, 128], teal: [0, 128, 128], maroon: [128, 0, 0], olive: [128, 128, 0], lime: [0, 255, 0], aqua: [0, 255, 255], fuchsia: [255, 0, 255] };

function hslARgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

const num = (t, escala) => (t.endsWith('%') ? (parseFloat(t) / 100) * escala : parseFloat(t));

/** Literal → [r, g, b, alpha] o null si no se sabe convertir. */
function aRgba(lit) {
  const l = lit.toLowerCase();
  if (NOMBRE_RGB[l]) return [...NOMBRE_RGB[l], 1];
  if (l.startsWith('#')) {
    let h = l.slice(1);
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    const v = (i) => parseInt(h.slice(i, i + 2), 16);
    return [v(0), v(2), v(4), h.length === 8 ? v(6) / 255 : 1];
  }
  const m = l.match(/^(rgba?|hsla?)\(([^)]*)\)$/);
  if (!m) return null;
  const partes = m[2].replace(/\//g, ' / ').split(/[\s,]+/).filter((x) => x && x !== '/');
  const alpha = partes[3] !== undefined ? num(partes[3], 1) : 1;
  if (m[1].startsWith('rgb')) return [num(partes[0], 255), num(partes[1], 255), num(partes[2], 255), alpha];
  const [r, g, b] = hslARgb(parseFloat(partes[0]), num(partes[1], 1), num(partes[2], 1));
  return [r, g, b, alpha];
}

function aOklch([r, g, b]) {
  const lin = (c) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, Bb);
  let H = (Math.atan2(Bb, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, H];
}

const fmt = (x, d) => String(Number(x.toFixed(d)));

/** El mismo color, escrito como variación del neutral del kit. */
export function derivado(lit) {
  const rgba = aRgba(lit);
  if (!rgba) return null;
  const [L, C, H] = aOklch(rgba);
  const croma = C < 0.0005 ? '0' : fmt(C, 4);
  const tono = C < 0.0005 ? '0' : fmt(H, 1);
  const alpha = rgba[3] < 1 ? ` / ${fmt(rgba[3] * 100, 1)}%` : '';
  return `oklch(from var(--iswc-color-neutral) ${fmt(Math.min(1, Math.max(0, L)), 4)} ${croma} ${tono}${alpha})`;
}

/** Convierte los quemados de un texto; devuelve [texto, cuántos, sinConvertir]. */
function convertir(texto) {
  const lineas = texto.split('\n');
  const limpias = sinComentarios(texto).split('\n');
  let n = 0;
  const fallos = [];
  for (let i = 0; i < lineas.length; i++) {
    if (SEMILLA.test(limpias[i]) || MASCARA.test(limpias[i]) || /^\s*@supports\b/.test(limpias[i])) continue;
    const hits = quemados(limpias[i] + '\n').map((q) => q.literal);
    if (!hits.length) continue;
    // Reemplazo por posición sobre la línea limpia, aplicado a la original (mismas columnas).
    let linea = lineas[i];
    const matches = [...limpias[i].matchAll(LITERAL)].filter((m) => hits.includes(m[0])).reverse();
    for (const m of matches) {
      const nuevo = derivado(m[0]);
      if (!nuevo) { fallos.push(`${i + 1}: ${m[0]}`); continue; }
      linea = linea.slice(0, m.index) + nuevo + linea.slice(m.index + m[0].length);
      n++;
    }
    lineas[i] = linea;
  }
  return [lineas.join('\n'), n, fallos];
}

function* scss(dir) {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e.startsWith('.') || e === 'vendor') continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* scss(p);
    else if (e.endsWith('.scss')) yield p;
  }
}


if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes('--ayuda')) {
    console.log('uso: deno run -A agents/scripts/colores-derivados.mjs <raiz> [--fix] [--json]\n  <raiz>  repo con src/ (kit, plugin o app)\n  --fix   convierte cada literal a oklch(from var(--iswc-color-neutral) …) con el mismo color\n  --json  salida JSON {raiz, convertidos, pendientes}\nsalida: 0 sin quemados · 1 quedan quemados · 2 raiz sin src/');
    process.exit(0);
  }
  const raiz = args.find((a) => !a.startsWith('--')) ?? '.';
  const fix = args.includes('--fix');
  const json = args.includes('--json');
  if (!existsSync(join(raiz, 'src'))) {
    console.log(json ? JSON.stringify({ raiz, error: 'sin src/' }) : `${raiz}: no tiene src/`);
    process.exit(2);
  }
  let total = 0;
  const pendientes = [];
  for (const f of scss(join(raiz, 'src'))) {
    const rel = relative(raiz, f).replaceAll('\\', '/');
    const txt = readFileSync(f, 'utf8');
    if (fix) {
      const [nuevo, n, fallos] = convertir(txt);
      if (n) { writeFileSync(f, nuevo); total += n; if (!json) console.log(`${rel}: ${n}`); }
      for (const x of fallos) pendientes.push(`${rel}:${x}`);
    } else {
      for (const q of quemados(txt)) pendientes.push(`${rel}:${q.linea}: ${q.literal}`);
    }
  }
  if (json) console.log(JSON.stringify({ raiz, convertidos: total, pendientes }));
  else {
    if (fix) console.log(`convertidos: ${total}`);
    if (pendientes.length) { console.log(pendientes.join('\n')); console.log(`quemados: ${pendientes.length}`); }
    else console.log('sin colores quemados');
  }
  process.exit(pendientes.length ? 1 : 0);
}
