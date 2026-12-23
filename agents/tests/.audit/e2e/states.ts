// @contexto INDICE.md · agents/tests/README.md
// states.ts: estados de URL (?s=) de la galeria iswc-base.
// Mismo formato que index.html (JSON en base64url): { component, theme?, palette? }.
// El home (sin componente) y las paginas sueltas (theming/ecosystem) no son tags.
import { ENV } from './env.ts';

export function b64urlOf(objeto: unknown): string {
  const json = JSON.stringify(objeto);
  return Buffer.from(json, 'utf8').toString('base64url');
}

/** Estado ?s= para abrir el docs/preview de un tag del catalogo. */
export function ofState(tag: string): string {
  return b64urlOf({ component: tag });
}

/** Estado con tema/paleta forzados (p. ej. light + cardenal). */
export function themeState(tag: string, cfg: { theme?: string; palette?: string } = {}): string {
  const { theme = 'light', palette = 'cardenal' } = cfg;
  return b64urlOf({ component: tag, theme, palette });
}

export const HOME: string | null = null;
export const THEMING_STATE: string = b64urlOf({ component: 'theming' });
export const ECOSYSTEM_STATE: string = b64urlOf({ component: 'ecosystem' });

const estados: Record<string, string | null> = {
  home: HOME,
  theming: THEMING_STATE,
  ecosystem: ECOSYSTEM_STATE,
  'iswc-code': ofState('iswc-code'),
  'iswc-component-diagram': ofState('iswc-component-diagram'),
  'iswc-bar-chart': ofState('iswc-bar-chart'),
  'iswc-icon': ofState('iswc-icon'),
};

/** URL de un estado conocido; null si la clave no existe. */
export function urlOf(keyState: string): string | null {
  const s = estados[keyState];
  const base = (ENV.baseUrl || process.env.E2E_BASE_URL || 'http://127.0.0.1:8391/index.html').replace(/\/+$/, '');
  return s ? `${base}?s=${s}` : null;
}
