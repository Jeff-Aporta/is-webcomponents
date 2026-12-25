// @contexto INDICE.md · src/cdn/build/README.md
/**
 * construir-app.ts — contratos del conversor TS → `.mjs` de las apps (F10, ADR «conversor construirApp»).
 */
import { z } from "zod";

/** Una página de la app: el HTML que recibe el bloque `iswc:precarga` y qué cierres precarga. */
export const PaginaAppSchema = z.object({
  /** HTML relativo a `raiz` (`index.html`, `view/hola/index.html`). Debe llevar las marcas `iswc:precarga`. */
  archivo: z.string(),
  /** Tags `iswc-*` del kit cuyo cierre (de `deps.json` del pin) se precarga; los del lote van por el lote. */
  kit: z.array(z.string()).optional(),
  /** Tags de la app (claves de `tags`) o fuentes relativas a `raiz` (`src/js/arranque.ts`) cuyo cierre se precarga. */
  app: z.array(z.string()).optional(),
});
export type PaginaApp = z.infer<typeof PaginaAppSchema>;

/** Lote ESM del armazón: los tags del kit en UN módulo de la app, armado desde el pin publicado. */
export const LoteAppSchema = z.object({
  tags: z.array(z.string()),
  /** Nombre dentro de `salida` (por defecto `kit-lote.min.mjs`). */
  archivo: z.string().optional(),
});
export type LoteApp = z.infer<typeof LoteAppSchema>;

/** Datos para que la app sea un plugin de otras (`plugin.json`, contrato `iswc-plugin/v1` de `loadPlugin`). */
export const PluginAppSchema = z.object({
  /** Nombre estable de la app (`crm`, `diagrams`): alias `@<app>/` en los import maps de quien la consume. */
  app: z.string(),
  /** `dueño/repo` de GitHub donde se publica `dist/cdn/` (jsDelivr `gh/<repo>@<sha>/dist/cdn/`). */
  repo: z.string(),
  titulo: z.string().optional(),
  /** Versión de la app que anuncia el manifiesto (informativa). */
  version: z.string().optional(),
  /** Archivo fuente (relativo a `raiz`) con TODAS las paletas del plugin (array, `value` con el prefijo del plugin); se copia a `<salida>/palettes.json` (ruta fija, sin declararlo en el manifiesto). Por defecto `src/palettes.json` si existe. */
  paletas: z.string().optional(),
  /** Módulos de herramientas ya construidos (`ruta` relativa a `<salida>`, p. ej. `js/tools/x.min.mjs`) que `cargarPlugin` importa. */
  herramientas: z.array(z.object({ nombre: z.string(), ruta: z.string() })).optional(),
  /**
   * Tags que la app publica y NO empiezan por su prefijo (los del ecosistema: `iswc-*`, que el kit no renombra).
   * Es la lista que el manifiesto declara en `registra` y la que el registro del kit (`plugins.json`) usa para saber
   * qué tags trae el plugin. Sin ella, un tag ajeno al prefijo hace fallar el build.
   */
  registra: z.array(z.string()).optional(),
  /**
   * Vistas de la app: nombre → `{ruta, tags, layout}`. La ruta es RELATIVA AL REPO (`view/panel/index.html`).
   * Se publican en el manifiesto (`vistas`): el gateway del kit enruta la ruta y carga los tags de la vista.
   */
  vistas: z.record(z.string(), z.object({
    titulo: z.string().optional(),
    ruta: z.string(),
    tags: z.array(z.string()).default([]),
    layout: z.string().optional(),
  })).optional(),
  /** Layouts (armazones) de la app: nombre → `{ruta?, tags}`. */
  layouts: z.record(z.string(), z.object({
    titulo: z.string().optional(),
    ruta: z.string().optional(),
    tags: z.array(z.string()).default([]),
  })).optional(),
  /** Rutas públicas de la app → nombre de la vista que abren (`/panel` → `panel`). */
  rutas: z.record(z.string(), z.string()).optional(),
  /** De dónde saca sus datos la app (informativo): API, autenticación y endpoints. */
  datos: z.record(z.string(), z.unknown()).optional(),
});
export type PluginApp = z.infer<typeof PluginAppSchema>;

export const ConstruirAppOptsSchema = z.object({
  /** Carpeta absoluta de la app (la que tiene `deno.json`). */
  raiz: z.string(),
  /** Prefijo de sus tags (`av`, `erp`): nombra el registrador `<prefijo>Loader.min.mjs`. */
  prefijo: z.string(),
  /** Carpetas (relativas a `raiz`) cuyos `.ts` son entradas. Por defecto `src/js` y `view`. */
  entradas: z.array(z.string()).optional(),
  /** Carpeta de salida relativa a `raiz`. Por defecto `dist/cdn`. */
  salida: z.string().optional(),
  /** SHA de 40 hex del kit. Por defecto el de `src/js/iswc.ts` (URL del loader pineada). */
  pin: z.string().optional(),
  /** `dist/cdn/` del kit con barra final. Por defecto jsDelivr al pin (`…/gh/<repo>@<pin>/dist/cdn/`). */
  cdn: z.string().optional(),
  /** Repo del kit en GitHub. Por defecto `Jeff-Aporta/is-webcomponents`. */
  repo: z.string().optional(),
  /** Entradas clásicas (IIFE) relativas a `raiz` (`src/js/boot.ts` → `<salida>/boot.js`). */
  planos: z.array(z.string()).optional(),
  /** Constantes de build (`define` de esbuild). */
  define: z.record(z.string(), z.string()).optional(),
  /** Sella `?v=` (Pages, carpeta local). Por defecto: `deno.json` → `iswc.host` no es una URL inmutable. */
  origenMutable: z.boolean().optional(),
  /** Páginas con bloque de precarga. Por defecto `index.html` y `view/**\/*.html` que lleven las marcas. */
  html: z.array(z.union([z.string(), PaginaAppSchema])).optional(),
  /** Tag de la app → fuente relativa a `raiz` (`av-app` → `src/js/components/av/av-app.ts`): registrador y deps. */
  tags: z.record(z.string(), z.string()).optional(),
  /** Especificadores que quedan externos y resuelve el import map (`zod` siempre). */
  externos: z.array(z.string()).optional(),
  /**
   * Alias de OTRO plugin (`@jeff-aporta/iswc-ui-kit/`) → su base en el CDN (con barra final): sus módulos
   * quedan EXTERNOS (una sola instancia en la página) y el import map de cada página los declara.
   */
  aliases: z.record(z.string(), z.string()).optional(),
  /** Entradas extra del import map del bloque (`@avatar/vendor` → URL). */
  importMap: z.record(z.string(), z.string()).optional(),
  /** URLs extra con `modulepreload` en el bloque (destinos del import map que la página usa al arrancar). */
  precargas: z.array(z.string()).optional(),
  lote: LoteAppSchema.optional(),
  /** Si se da, el build escribe `<salida>/plugin.json` y la app se puede cargar con `iswcLoader.loadPlugin`. */
  plugin: PluginAppSchema.optional(),
  /** `deps.json` del kit vendorizado (relativo a `raiz`). Por defecto `src/vendor/iswc-base/deps.json`; si falta, se baja del pin. */
  depsKit: z.string().optional(),
  /** Staging SCSS → CSS relativo a `raiz` (espejo de la raíz). Por defecto `.tmp-scss`. */
  staging: z.string().optional(),
});
export type ConstruirAppOpts = z.infer<typeof ConstruirAppOptsSchema>;

/** Lo que devuelve `construirApp`: qué salió y qué tocó. */
export const InformeBuildSchema = z.object({
  entradas: z.number(),
  chunks: z.number(),
  /** Bytes de los `.mjs` y `.js` escritos. */
  bytes: z.number(),
  /** Rutas escritas, relativas a `salida`. */
  archivos: z.array(z.string()),
  /** HTML reescritos (relativos a `raiz`); vacío si ya estaban al día. */
  html: z.array(z.string()),
  /** Chunks que se fueron por viejos (de hace dos generaciones); los del build anterior se quedan. */
  chunksAntiguos: z.array(z.string()).optional(),
  /** Tags registrados (de la app y del lote). */
  tags: z.array(z.string()),
  /** Tags de la app sin `.md` hermano. */
  tagsSinMd: z.array(z.string()),
  origenMutable: z.boolean(),
});
export type InformeBuild = z.infer<typeof InformeBuildSchema>;
