// @contexto INDICE.md · src/core/README.md
/// <reference lib="dom" />
/**
 * Configuración inicial de una app iswc: tema y paleta POR DEFECTO, y dónde están sus íconos.
 *
 *   import { initApp } from '.../core/app-init.js';
 *   initApp({ theme: 'light', palette: 'turquesa', panda: false, icons: { host: 'https://mi-app.azurestaticapps.net/' } });
 *
 * `icons` se declara UNA vez: host publicado (`deno.json` → `iswc.host`) + carpeta (default
 * `assets/iconify/`). Queda como URL absoluta en `<html data-icons>`; `<iswc-icon>` la lee desde ahí
 * (localStorage → `<data-icons><set>/<n>.svg` → API de Iconify). Una app sin `initApp` puede poner
 * `data-icons="https://…/assets/iconify/"` directo en su `<html>`, junto a `data-theme`/`data-palette`.
 *
 * Los valores iniciales solo aplican mientras el usuario no haya elegido. Lo que
 * elige (con `<iswc-theme-toggle>` / `<iswc-palette-selector>`) queda en la config
 * persistente de la app (`iswc:app-cfg`, ver `app-cfg.ts`) y gana en cada carga.
 * `initApp` nunca escribe: el default no es una preferencia del usuario.
 * `<iswc-prefs-clear>` borra esa config y la app vuelve a sus valores iniciales.
 *
 * Para evitar el parpadeo, el `<html>` del documento debería traer el mismo
 * default (`data-theme="light" data-palette="delfin"`) y llamar a `initApp`
 * lo antes posible.
 */
import { iswcKey, readIswc, removeIswc, writeIswc } from '../data/iswc-storage.js';
import type { AppCfg, PaletteApp, ThemeApp, ValueCfgApp, InitAppState, IconsApp, InitAppOptions } from '../base/schemas.ts';


// ── app-cfg ──
/// <reference lib="dom" />
/**
 * Configuración persistente de una app iswc en UNA sola llave: `iswc:app-cfg` (core/iswc-storage;
 * la vieja `iswc-app-cfg` se migra sola).
 *
 *   leerAppCfg()                 // { theme: 'dark', palette: 'cardenal', panda: true, … } (vacío si nadie eligió)
 *   guardarAppCfg({ theme: 'dark' })
 *   borrarAppCfg()               // lo usa <iswc-prefs-clear>: la app vuelve a su config inicial
 *
 * Solo guarda elecciones del usuario: el tema lo escribe `<iswc-theme-toggle>` y la
 * paleta `<iswc-palette-selector>`; los defaults de la app (`initApp`) nunca se guardan.
 * Todas las apps del origen leen la misma llave, así quedan coherentes entre sí.
 * Las llaves sueltas anteriores (`iswc-theme`, `iswc-palette`) se migran una vez y se borran.
 */
const NAME_CFG = 'app-cfg';
/** Llave completa en localStorage. */
export const APP_CFG_KEY = iswcKey(NAME_CFG);
const LEGADO = { theme: 'iswc-theme', palette: 'iswc-palette' } as const;
const Themes: readonly ThemeApp[] = ['light', 'dark'];
/** Las 25 paletas del kit (mismo orden que src/styles/palettes.json; lo vigila palettes-contrast). */
export const Palettes: readonly PaletteApp[] = ['delfin', 'cardenal', 'iguana', 'rubi', 'esmeralda', 'zafiro', 'citrino', 'orquidea', 'turquesa', 'marte', 'granate', 'neptuno', 'peridoto', 'jade', 'aguamarina', 'amatista', 'menta', 'luna', 'jupiter', 'flamenco', 'lapislazuli', 'cobre', 'tanzanita', 'olivino', 'ambar'];

export const esTheme = (v: unknown): v is ThemeApp => typeof v === 'string' && (Themes as readonly string[]).includes(v);
export const esPalette = (v: unknown): v is PaletteApp => typeof v === 'string' && (Palettes as readonly string[]).includes(v);
const esValue = (v: unknown): v is ValueCfgApp => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';

function parsear(raw: string | null): AppCfg {
  const cfg: AppCfg = {};
  if (!raw) return cfg;
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return cfg; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return cfg;
  for (const [k, v] of Object.entries(data)) {
    if (k === 'theme') { if (esTheme(v)) cfg.theme = v; continue; }
    if (k === 'palette') { if (typeof v === 'string' && v) cfg.palette = v; continue; }
    if (esValue(v)) cfg[k] = v;
  }
  return cfg;
}

function write(cfg: AppCfg): void {
  // Sin storage: la elección vive hasta recargar.
  if (Object.keys(cfg).length) writeIswc(NAME_CFG, JSON.stringify(cfg));
  else removeIswc(NAME_CFG);
}

/** Config guardada por el usuario (vacía si nunca eligió nada). */
export function readAppCfg(): AppCfg {
  let cfg: AppCfg;
  cfg = parsear(readIswc(NAME_CFG));
  // Migración de las llaves sueltas: se absorben (sin pisar lo nuevo) y se retiran.
  try {
    const tema = localStorage.getItem(LEGADO.theme);
    const paleta = localStorage.getItem(LEGADO.palette);
    if (tema !== null || paleta !== null) {
      if (!cfg.theme && esTheme(tema)) cfg.theme = tema;
      if (!cfg.palette && paleta) cfg.palette = paleta;
      localStorage.removeItem(LEGADO.theme);
      localStorage.removeItem(LEGADO.palette);
      write(cfg);
    }
  } catch { /* sin storage */ }
  return cfg;
}

/** Mezcla `cambio` en la config guardada (`undefined` borra esa clave). */
export function saveAppCfg(cambio: AppCfg): AppCfg {
  const cfg = { ...readAppCfg() };
  for (const [k, v] of Object.entries(cambio)) {
    if (v === undefined) delete cfg[k];
    else cfg[k] = v;
  }
  const limpio = parsear(JSON.stringify(cfg));
  write(limpio);
  return limpio;
}

/** Borra toda la config guardada: la app vuelve a su config inicial (`initApp`). */
export function borrarAppCfg(): AppCfg {
  const antes = readAppCfg();
  removeIswc(NAME_CFG);
  return antes;
}

// ── app-init ──
/** Carpeta de íconos por defecto dentro del sitio publicado (la de `deno task icons`). */
export const ICONS_FOLDER_DEFAULT = 'assets/iconify/';

/** URL absoluta `<host><folder>` con `/` final; lanza si `host` no es http(s) absoluto. */
export function iconsBase(icons: IconsApp): string {
  const host = new URL(icons.host); // relativo: TypeError (la base nunca depende de la página)
  if (host.protocol !== 'https:' && host.protocol !== 'http:') throw new TypeError(`initApp: icons.host debe ser http(s): ${icons.host}`);
  const base = new URL(icons.folder ?? ICONS_FOLDER_DEFAULT, host.href.endsWith('/') ? host.href : `${host.href}/`).href;
  return base.endsWith('/') ? base : `${base}/`;
}

/** Aplica tema, paleta, Panda (lo elegido por el usuario o, si no hay, la config inicial de la app) y la base de íconos. */
export function initApp(opts: InitAppOptions = {}): InitAppState {
  const root = opts.root ?? document.documentElement;
  const cfg = readAppCfg();
  const theme: ThemeApp = cfg.theme ?? opts.theme ?? 'light';
  const paletteUser = esPalette(cfg.palette) ? cfg.palette : null;
  const palette: PaletteApp = paletteUser ?? opts.palette ?? 'delfin';
  const panda = typeof cfg.panda === 'boolean' ? cfg.panda : (opts.panda ?? false);
  root.dataset.theme = theme;
  root.dataset.palette = palette;
  if (panda) root.dataset.panda = '';
  else delete root.dataset.panda;
  if (opts.icons) root.dataset.icons = iconsBase(opts.icons);
  const icons = root.dataset.icons ?? null;
  return { theme, palette, panda, icons, origen: { theme: cfg.theme ? 'usuario' : 'default', palette: paletteUser ? 'usuario' : 'default', panda: typeof cfg.panda === 'boolean' ? 'usuario' : 'default' } };
}


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `Palettes` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const PALETAS = Palettes;

/**
 * @deprecated Renombrado a `esTheme` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const esTema = esTheme;

/**
 * @deprecated Renombrado a `esPalette` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const esPaleta = esPalette;

/**
 * @deprecated Renombrado a `readAppCfg` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const leerAppCfg = readAppCfg;

/**
 * @deprecated Renombrado a `saveAppCfg` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const guardarAppCfg = saveAppCfg;
