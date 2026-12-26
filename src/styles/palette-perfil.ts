// @contexto INDICE.md · src/styles/README.md
/**
 * palette-perfil.ts — la paleta como COMPORTAMIENTO: perfil de entidades (`bg`, `card`, `title`) y degradados.
 *
 * Cada paleta puede traer un `init` (en `palettes.json`): Panda y, por entidad, `hue` (rota el tono respecto a la marca),
 * `lum` (brillo RELATIVO al tema), `sat` (solo bg y card), `angle` (dirección del degradado) y `to` (color final del
 * degradado, calculado como variación del color de la propia entidad).
 *
 *   `lum`: «+» en bg/card ALEJA del texto (más claro en light, más oscuro en dark); en title «+» ACERCA al máximo
 *   contraste (más oscuro en light, más claro en dark). A ±100 llega a blanco o negro.
 *   En una superficie CLARA el croma acompaña a `lum`: al oscurecerla gana color (si no, queda un gris sucio) y al
 *   aclararla se desatura. Lo neutro sigue neutro y `sat` escala el resultado.
 *
 * Los defectos son el CSS de hoy: un perfil vacío NO emite nada (`perfilCss` devuelve ''). Reglas fijas del derivador:
 *   - card al menos un tono más claro que bg (en el juego de superficies del tema; si los valores lo violan, se corrige);
 *   - contraste AA (4.5) del título y del texto sobre bg y card en el inicio y el fin del degradado (se ajusta `lum`);
 *   - si `to` da el mismo color que el inicio se emite color plano, sin `linear-gradient`.
 * Las bases (superficies claras/oscuras) replican `palettes.scss`; `palette-perfil.test` las compara con el navegador.
 * Sin JS para pintar: el resultado son variables CSS `--iswc-*` que escribe `palette-registry` en la hoja de la paleta.
 */
import { aHex, contraste, deltaE2000, diferenciaDeTono, enteros, hslARgb, luminancia, mezclarSrgb, oklchARgb, rgbAOklch } from './palette-color.ts';
import type { Oklch, Srgb01 } from './schemas.ts';
import type { AjusteColor, EntidadDerivada, Pareja, PerfilDerivado, PerfilInit, PerfilSuperficie, Semillas } from './schemas.ts';

const AA = 4.5;
const BLANCO: Srgb01 = { r: 1, g: 1, b: 1 };
const NEGRO: Srgb01 = { r: 0, g: 0, b: 0 };
/** Croma que gana una superficie clara por cada punto de L que se oscurece, y croma desde el que cuenta como color. */
const CROMA_POR_SOMBRA = 0.45;
const CROMA_CON_COLOR = 0.006;
const ok = (l: number, c: number, h: number): Srgb01 => oklchARgb({ l, c, h });

const pct = (v: string | number | undefined, defecto: number): number => (v === undefined ? defecto : typeof v === 'number' ? v : Number.parseFloat(v) / 100);

/** Superficies y textos base de una paleta (los de `palettes.scss`), claros y oscuros. */
function bases(sem: Semillas): { slBg: Srgb01; slElev: Srgb01; slText: Srgb01; sdBg: Srgb01; sdElev: Srgb01; sdText: Srgb01 } {
  const h = Number(sem.h ?? 0);
  const s = pct(sem.s, 1);
  const b = pct(sem.b, 0.5);
  const tint = typeof sem.tint === 'number' ? sem.tint : sem.tint === undefined ? 1 : Number(sem.tint);
  const fontTint = sem.fontTint === undefined ? (tint === 0 ? 0 : 1) : Number(sem.fontTint);
  const brand = hslARgb(h, s, b);
  const bright = hslARgb(h, Math.min(1, s * 1.6), 0.7);
  return {
    slBg: mezclarSrgb(bright, tint * 10, BLANCO),
    slElev: mezclarSrgb(bright, tint * 5, BLANCO),
    slText: mezclarSrgb(brand, fontTint * 14, ok(0.2542, 0.0111, 254)),
    sdBg: mezclarSrgb(brand, tint * 12, ok(0.1386, 0.0077, 255.5)),
    sdElev: mezclarSrgb(brand, tint * 18, ok(0.2154, 0.0141, 253.1)),
    sdText: mezclarSrgb(bright, fontTint * 10, ok(0.9484, 0.0046, 258.3)),
  };
}

/**
 * Aplica un ajuste a un color. `haciaClaro`: el sentido de `lum` «+» (true = hacia el blanco). `lum` mueve L una
 * fracción del camino hacia el extremo (a +100 llega al extremo; a −100, al contrario); `sat` escala el croma; `hue` rota.
 * `clara`: el color es una superficie clara y su croma acompaña a `lum`.
 */
function ajustar(c: Srgb01, a: AjusteColor | PerfilSuperficie, haciaClaro: boolean, clara = false): Srgb01 {
  const o = rgbAOklch(c);
  const lum = a.lum ?? 0;
  const objetivo = (lum >= 0) === haciaClaro ? 1 : 0;
  const t = Math.abs(lum) / 100;
  const l = o.l + (objetivo - o.l) * t;
  const color = Math.min(1, o.c / CROMA_CON_COLOR);
  const base = !clara ? o.c : l < o.l ? o.c + (o.l - l) * CROMA_POR_SOMBRA * color * (l / o.l) : o.c * (1 - t);
  const chroma = base * ((a.sat ?? 100) / 100) * (1 - t * (lum !== 0 && (l <= 0.001 || l >= 0.999) ? 1 : 0));
  return oklchARgb({ l, c: chroma, h: o.h + (a.hue ?? 0) } satisfies Oklch);
}


function entidad(base: Srgb01, p: PerfilSuperficie | undefined, haciaClaro: boolean, clara = false): Pareja {
  const inicio = ajustar(base, p ?? {}, haciaClaro, clara);
  // `to`: variación del color de la propia entidad (ya ajustado); sin `to` el fin es el inicio.
  const fin = p?.to ? ajustar(inicio, p.to, haciaClaro, clara) : inicio;
  return { inicio, fin };
}

const iguales = (a: Srgb01, b: Srgb01): boolean => enteros(a).join() === enteros(b).join();

/** Empuja `c` por L (OKLCH) hasta que `ok(c)` se cumpla o se agote el recorrido; devuelve el primer color que cumple. */
function empujar(c: Srgb01, haciaClaro: boolean, cumple: (x: Srgb01) => boolean): Srgb01 {
  const o = rgbAOklch(c);
  for (let i = 0; i <= 100; i++) {
    const l = Math.min(1, Math.max(0, o.l + (haciaClaro ? 1 : -1) * (i / 100)));
    const x = oklchARgb({ l, c: o.c * (1 - i / 140), h: o.h });
    if (cumple(x)) return x;
  }
  return haciaClaro ? BLANCO : NEGRO;
}

function entidadDerivada(par: Pareja, angulo: number | undefined): EntidadDerivada {
  const degradado = !iguales(par.inicio, par.fin);
  const css = degradado
    ? `linear-gradient(${angulo ?? 180}deg, ${aHex(par.inicio)}, ${aHex(par.fin)})`
    : aHex(par.inicio);
  return { inicio: enteros(par.inicio), fin: enteros(par.fin), degradado, css };
}

/**
 * Deriva el perfil de una paleta para un tema (y Panda). `bg` es el fondo de la PÁGINA (con Panda usa el juego contrario);
 * `card` son los papeles del tema; `title` el texto de títulos sobre la página; `texto` el texto de página que cumple AA.
 */
export function derivarPerfil(sem: Semillas, init: PerfilInit | undefined, tema: 'light' | 'dark', panda: boolean): PerfilDerivado {
  const b = bases(sem);
  const claroTema = tema === 'light';
  const claroPagina = claroTema !== panda;
  const baseBg = claroPagina ? b.slBg : b.sdBg;
  const baseCard = claroTema ? b.slElev : b.sdElev;
  let textoPagina = claroPagina ? b.slText : b.sdText;
  const textoCard = claroTema ? b.slText : b.sdText;

  // bg/card: «+» aleja del texto = hacia el blanco en light, hacia el negro en dark.
  const bg = entidad(baseBg, init?.bg, claroPagina, claroPagina);
  const card = entidad(baseCard, init?.card, claroTema, claroTema);
  // Regla: card al menos un tono más claro que el bg del MISMO juego (el del tema). Se corrige subiendo card.
  const bgTema = panda ? entidad(claroTema ? b.slBg : b.sdBg, init?.bg, claroTema, claroTema) : bg;
  const minimo = (p: Pareja, q: Pareja) => Math.min(luminancia(p.inicio), luminancia(p.fin)) >= Math.max(luminancia(q.inicio), luminancia(q.fin)) + 0.004;
  if (!minimo(card, bgTema)) {
    const sube = (x: Srgb01) => minimo({ inicio: x, fin: card.fin === card.inicio ? x : card.fin }, bgTema);
    card.inicio = empujar(card.inicio, true, sube);
    if (card.fin === entidad(baseCard, init?.card, claroTema, claroTema).inicio) card.fin = card.inicio;
    else card.fin = empujar(card.fin, true, (x) => luminancia(x) >= Math.max(luminancia(bgTema.inicio), luminancia(bgTema.fin)) + 0.004);
  }

  // Texto de página sobre bg: AA en inicio y fin; si falla, blanco o negro (el que mejor contraste dé).
  const fondos = [bg.inicio, bg.fin];
  if (!fondos.every((f) => contraste(textoPagina, f) >= AA)) {
    textoPagina = fondos.every((f) => contraste(BLANCO, f) >= AA) ? BLANCO : fondos.every((f) => contraste(NEGRO, f) >= AA) ? NEGRO : (Math.min(...fondos.map((f) => contraste(BLANCO, f))) >= Math.min(...fondos.map((f) => contraste(NEGRO, f))) ? BLANCO : NEGRO);
  }

  // title: base = texto de página; «+» acerca al máximo contraste (negro en light, blanco en dark, según la página).
  const t = entidad(textoPagina, init?.title ? { ...init.title } : undefined, !claroPagina);
  const cumpleTitulo = (x: Srgb01) => fondos.every((f) => contraste(x, f) >= AA);
  const tituloClaro = !claroPagina;
  if (!cumpleTitulo(t.inicio)) t.inicio = empujar(t.inicio, tituloClaro, cumpleTitulo);
  if (!cumpleTitulo(t.fin)) t.fin = empujar(t.fin, tituloClaro, cumpleTitulo);
  void textoCard;

  return {
    bg: entidadDerivada(bg, init?.bg?.angle),
    card: entidadDerivada(card, init?.card?.angle),
    title: entidadDerivada(t, init?.title?.angle),
    texto: enteros(textoPagina),
  };
}

/** ¿El perfil cambia algo respecto al CSS de hoy? Sin entidades con ajustes no se emite nada. */
function hayPerfil(init: PerfilInit | undefined): boolean {
  return !!init && (['bg', 'card', 'title'] as const).some((k) => init[k] && Object.keys(init[k]!).length > 0);
}

/** Declaraciones de una entidad: color plano (`color`) y, con degradado, la capa `image`. */
function declaraciones(e: EntidadDerivada, color: string[], imagen: string): string[] {
  const hex = aHex({ r: e.inicio[0] / 255, g: e.inicio[1] / 255, b: e.inicio[2] / 255 });
  const out = color.map((v) => `${v}:${hex}`);
  out.push(`${imagen}:${e.degradado ? e.css : 'none'}`);
  return out;
}

/**
 * CSS del perfil de una paleta (`value`) para los cuatro casos (claro/oscuro × Panda). Vacío si el `init` no cambia nada:
 * así los defectos dan EXACTAMENTE el CSS de hoy. Solo escribe las entidades que el perfil toca.
 */
export function perfilCss(value: string, sem: Semillas, init: PerfilInit | undefined): string {
  if (!hayPerfil(init)) return '';
  const reglas: string[] = [];
  for (const tema of ['light', 'dark'] as const) {
    for (const panda of [false, true]) {
      const d = derivarPerfil(sem, init, tema, panda);
      const decl: string[] = [];
      if (init?.bg) {
        decl.push(...declaraciones(d.bg, ['--iswc-bg-page'], '--iswc-bg-page-image'));
        const hex = aHex({ r: d.texto[0] / 255, g: d.texto[1] / 255, b: d.texto[2] / 255 });
        decl.push(`--iswc-text-page:${hex}`);
      }
      if (init?.card) decl.push(...declaraciones(d.card, ['--iswc-bg-elev', '--iswc-paper-bg-elev'], '--iswc-card-image'));
      if (init?.title) decl.push(...declaraciones(d.title, ['--iswc-title'], '--iswc-title-image'));
      reglas.push(`[data-palette="${value}"][data-theme="${tema}"]${panda ? '[data-panda]' : ':not([data-panda])'}{${decl.join(';')}}`);
    }
  }
  return reglas.join('\n');
}

/**
 * ¿Dos paletas BASE son lo bastante distintas? ΔE2000 ≥ 20 del color principal o, si ambos tienen saturación > 25 %,
 * diferencia de tono ≥ 18°. Lo cercano se modela como variante, no como otra base.
 */
export function sonDistintas(a: Semillas, b: Semillas): boolean {
  const ca = hslARgb(Number(a.h), pct(a.s, 1), pct(a.b, 0.5));
  const cb = hslARgb(Number(b.h), pct(b.s, 1), pct(b.b, 0.5));
  if (deltaE2000(ca, cb) >= 20) return true;
  const sa = pct(a.s, 1) * 100;
  const sb = pct(b.s, 1) * 100;
  return sa > 25 && sb > 25 && diferenciaDeTono(Number(a.h), Number(b.h)) >= 18;
}
