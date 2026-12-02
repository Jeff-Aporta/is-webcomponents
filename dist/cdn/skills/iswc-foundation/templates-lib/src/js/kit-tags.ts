// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * kit-tags.ts — REGISTRO ÚNICO de tags de la LIB (plugin del kit iswc-base).
 *
 * Una LIB (plugin) no tiene shell propio: sus componentes se cargan desde otra app con
 * `iswcLoader.loadPlugin({ app, repo, sha, prefijo })` o importando su registrador
 * (`dist/cdn/<prefijo>Loader.min.mjs`). Todo lo demás se deriva de aquí:
 *
 *   KIT_TAGS   → tags `iswc-*` del kit que el plugin pide al loader (los padres de sus componentes).
 *   SHELL_CRITICO → los de KIT_TAGS del primer pintado: su cierre se precarga desde el HTML.
 *   APP_TAGS   → componentes transversales del plugin (los que no son de una vista concreta).
 *   VIEW_TAGS  → componentes de cada vista del plugin (vista → lista de tags).
 *   RUTAS      → tag → carpeta publicada (relativa a `dist/cdn/`, SIN extensión). El mapa es explícito
 *                porque un componente puede vivir en su propia carpeta de dominio
 *                (`js/components/<prefijo>/<dominio>/`): la ruta la decide quien mueve el dominio
 *                (`migrar-a-plugin`), no una fórmula.
 *
 * El registro se escribe UNA vez: un componente nuevo entra en `APP_TAGS` (o en su vista) y en `RUTAS`.
 */
export const KIT_TAGS = [
  'iswc-button',
  'iswc-callout',
  'iswc-card',
  'iswc-code',
  'iswc-dialog',
  'iswc-icon',
  'iswc-tag',
  'iswc-theme-toggle',
  'iswc-toast',
] as const;

/**
 * Shell crítico: tags del kit que se ven en el primer pintado. El build lee su cierre de módulos en
 * `src/vendor/iswc-base/deps.json` (`tags[tag]`) y emite un `<link rel="modulepreload">` por ruta en cada HTML.
 */
export const SHELL_CRITICO = ['iswc-theme-toggle', 'iswc-toast'] as const satisfies readonly (typeof KIT_TAGS)[number][];

export const PREFIJO = '__PREFIJO__';

/** Componentes transversales del plugin (los que no son de una vista concreta). */
export const APP_TAGS: readonly string[] = [];

/** Componentes por vista del plugin. */
export const VIEW_TAGS: Record<string, readonly string[]> = {};

export type AppTag = string;
export type Vista = string;

/**
 * Rutas publicadas de los tags propios (relativas a `dist/cdn/`, sin extensión): `js/components/<prefijo>/…`
 * para los transversales y `view/<vista>/components/…` para los de vista. Lo escribe `migrar-a-plugin`.
 */
export const RUTAS: Record<string, string> = {};

/** Carpeta publicada (relativa a `dist/cdn/`) de un componente propio; `null` si no es del plugin. */
export function rutaComponente(tag: string): string | null {
  if (RUTAS[tag]) return RUTAS[tag]!;
  for (const [vista, tags] of Object.entries(VIEW_TAGS)) {
    if ((tags as readonly string[]).includes(tag)) return `view/${vista}/components/`;
  }
  return null;
}

/** tag → ruta del módulo relativa a `dist/cdn/` (sin extensión: el build la pone). */
export function mapaRutas(): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const [tag, ruta] of Object.entries(RUTAS)) mapa[tag] = ruta;
  for (const [vista, tags] of Object.entries(VIEW_TAGS)) {
    for (const tag of tags) mapa[tag] = `view/${vista}/components/${tag}`;
  }
  return mapa;
}

/** Tags que el plugin pide al arrancar (transversales + todas las vistas). */
export const tagsArranque = (): string[] => [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()];
