// @contexto INDICE.md · src/styles/README.md
/**
 * paletas-aplicar.ts — APLICA paletas al DOM (pieza 3 de 3 de la configuración única de paletas).
 *
 * Escribe la hoja de semillas de las paletas de plugins (`<style data-iswc-palettes-plugin>`) y el `data-palette` del
 * `<html>`. Una paleta es solo semillas: la rampa, el contraste y las superficies los deriva `palettes.min.css` desde
 * `[data-palette]`; aquí solo se escribe el bloque de semillas (valores validados con regex en el catálogo).
 */
import type { PaletaExterna, EstadoPaletas } from './schemas.ts';
import { perfilCss } from './palette-perfil.ts';

/** Bloque de semillas de una paleta (mismos nombres que `palettes.scss`). */
function semillasCss(p: PaletaExterna, base?: PaletaExterna): string {
  p = base ? { ...p, h: base.h, s: base.s, b: base.b, contrastH: base.contrastH, contrastS: base.contrastS, contrastL: base.contrastL, tint: base.tint, fontTint: base.fontTint } : p;
  const tint = p.tint ?? 1;
  const lineas = [
    `--iswc-brand-h:${p.h}`,
    `--iswc-brand-s:${p.s}`,
    `--iswc-brand-b:${p.b}`,
    `--iswc-contrast-h:${p.contrastH ?? p.h}`,
    `--iswc-contrast-s:${p.contrastS ?? '80%'}`,
    `--iswc-contrast-l:${p.contrastL ?? '50%'}`,
    `--iswc-tint:${tint}`,
    `--iswc-font-tint:${p.fontTint ?? (tint === 0 ? 0 : 1)}`,
  ];
  return `[data-palette="${p.value}"]{${lineas.join(';')}}`;
}

/** Semillas + perfil (`init`); una variante reutiliza las semillas de su base si está registrada. */
function bloque(p: PaletaExterna, e: EstadoPaletas): string {
  const base = p.variante ? e.paletas.get(p.variante) : undefined;
  const css = semillasCss(p, base);
  const perfil = perfilCss(p.value, base ?? p, p.init);
  return perfil ? `${css}
${perfil}` : css;
}

/** Reescribe la hoja con todas las paletas externas (una sola `<style>` en el <head>). */
export function escribirHoja(e: EstadoPaletas): void {
  if (typeof document === 'undefined') return;
  if (!e.style || !e.style.isConnected) {
    e.style = document.createElement('style');
    e.style.dataset.iswcPalettesPlugin = '';
    document.head.appendChild(e.style);
  }
  e.style.textContent = [...e.paletas.values()].map((p) => bloque(p, e)).join('\n');
}

/** Pone `data-palette` en el <html> si cambia. */
export function pintar(value: string): void {
  if (typeof document === 'undefined') return;
  if (document.documentElement.dataset.palette !== value) document.documentElement.dataset.palette = value;
}
