// @contexto INDICE.md · src/cdn/build/README.md
/**
 * catalogo.schemas.ts — contratos del CATÁLOGO AGLOMERADO del ecosistema (`iswc-catalogo/v1`).
 *
 * El catálogo es la respuesta a «qué hay en el ecosistema y dónde se compra»: TODOS los plugins (el kit y las
 * LIBs y las APPS), cada tag con su URL de CDN con pin SHA, cada vista y cada layout con su ruta, y el índice de
 * rutas que el gateway enruta.
 *
 * El REGISTRO (`agents/scripts/quality/plugins.json`) es la fuente; el catálogo es lo que el build publica
 * (`dist/cdn/catalogo.json`) y lo que el loader lee para enrutar.
 */
import { z } from "zod";

/** SHA de commit completo: un plugin siempre va pineado (nunca `main`, rama ni SHA corto). */
const SHA40 = /^[0-9a-f]{40}$/;

/** Prefijo de tags de un plugin, con el guion final (`iswdt-`). */
const PREFIJO = /^[a-z][a-z0-9]*-$/;

/** Una vista de un plugin: la página que la app publica y los tags que necesita. */
export const ViewRegistrySchema = z.object({
  /** Título legible de la vista. */
  titulo: z.string().optional(),
  /** Ruta de la vista RELATIVA AL REPO (`view/panel/index.html`): la URL sale del repo + SHA. */
  route: z.string().min(1).optional(),
  /** Tags que la vista necesita para funcionar. */
  tags: z.array(z.string()).default([]),
  /** Layout (armazón) que la vista usa, si usa alguno. */
  layout: z.string().optional(),
});
export type ViewRegistry = z.infer<typeof ViewRegistrySchema>;

/** Un layout (armazón) de un plugin: los tags con los que se monta. */
export const LayoutRegistrySchema = z.object({
  /** Título legible del layout. */
  titulo: z.string().optional(),
  /** Tags que el layout necesita (su shell y los componentes que trae). */
  tags: z.array(z.string()).default([]),
  /** Ruta del layout RELATIVA AL REPO, si el layout se publica como página. */
  route: z.string().optional(),
});
export type LayoutRegistry = z.infer<typeof LayoutRegistrySchema>;

/** Una entrada del REGISTRO de plugins (la fuente que edita el kit). */
export const EntradaRegistrySchema = z.object({
  /** Nombre estable de la app o LIB: clave del plugin y alias de import map. */
  app: z.string().min(1),
  /** `dueño/repo` de GitHub. */
  repo: z.string().min(1),
  /** Rama de trabajo (informativa: el consumo va por SHA). */
  rama: z.string().optional(),
  /** Commit de 40 hex que fija el plugin. */
  sha: z.string().regex(SHA40),
  /** Prefijo de los tags del plugin, con el guion final. */
  prefijo: z.string().regex(PREFIJO),
  /** Título legible. */
  titulo: z.string().optional(),
  /** Versión del plugin (informativa). */
  version: z.string().optional(),
  /** Carpeta publicada dentro del repo (por defecto `dist/cdn/`). */
  route: z.string().optional(),
  /** Tags que trae el plugin. */
  tags: z.array(z.string()),
  /** Tag → ruta del módulo RELATIVA A LA CARPETA PUBLICADA (`js/components/iswdt/panel/iswdt-panel.min.mjs`). */
  modulos: z.record(z.string(), z.string()).optional(),
  /** Vistas de la app: nombre → `{ruta, tags, layout}` (o solo el nombre, si la app aún no declara la ruta). */
  vistas: z.record(z.string(), z.union([z.string(), ViewRegistrySchema])).optional(),
  /** Layouts (armazones) de la app. */
  layouts: z.record(z.string(), LayoutRegistrySchema).optional(),
  /** Ruta pública → nombre de la vista que se abre (`/panel` → `panel`). */
  routes: z.record(z.string(), z.string()).optional(),
  /** Documentación del plugin (URLs). */
  docs: z.array(z.string()).optional(),
});
export type EntradaRegistry = z.infer<typeof EntradaRegistrySchema>;

/** El REGISTRO completo (`agents/scripts/quality/plugins.json`). */
export const RegistrySchema = z.object({
  kit: z.object({ repo: z.string(), rama: z.string().optional() }).optional(),
  plugins: z.array(EntradaRegistrySchema),
  consumidores: z.array(z.object({
    repo: z.string(),
    archivo: z.string(),
    pinea: z.string(),
    comando: z.string(),
  })).optional(),
});
export type Registry = z.infer<typeof RegistrySchema>;

/** Un tag del catálogo: de qué plugin sale y dónde se compra. */
export const CatalogoTagSchema = z.object({
  /** Plugin que lo trae. */
  plugin: z.string(),
  /** URL del módulo (con el pin SHA del plugin dentro de la URL). */
  url: z.string(),
  /** Hojas de estilo del tag (URLs), si tiene. */
  css: z.array(z.string()).optional(),
});
export type CatalogoTag = z.infer<typeof CatalogoTagSchema>;

/** Una vista del catálogo: la página y los tags que necesita. */
export const CatalogoViewSchema = z.object({
  /** Plugin que la publica. */
  plugin: z.string(),
  /** URL de la página (con el pin SHA dentro). */
  url: z.string(),
  /** Tags que la vista necesita. */
  tags: z.array(z.string()).default([]),
  /** Layout que la vista usa. */
  layout: z.string().optional(),
  /** Título legible. */
  titulo: z.string().optional(),
});
export type CatalogoView = z.infer<typeof CatalogoViewSchema>;

/** Un layout del catálogo. */
export const CatalogoLayoutSchema = z.object({
  /** Plugin que lo publica. */
  plugin: z.string(),
  /** URL de la página del layout (si se publica como página). */
  url: z.string().optional(),
  /** Tags del layout. */
  tags: z.array(z.string()).default([]),
  /** Título legible. */
  titulo: z.string().optional(),
});
export type CatalogoLayout = z.infer<typeof CatalogoLayoutSchema>;

/** Una ruta enrutada por el gateway: qué plugin la sirve y con qué vista. */
export const CatalogoRouteSchema = z.object({
  /** Plugin que sirve la ruta. */
  plugin: z.string(),
  /** Vista que se abre. */
  vista: z.string(),
  /** Tags que hay que cargar para abrirla. */
  tags: z.array(z.string()).default([]),
});
export type CatalogoRoute = z.infer<typeof CatalogoRouteSchema>;

/** Un plugin en el catálogo. */
export const CatalogoPluginSchema = z.object({
  app: z.string(),
  titulo: z.string().optional(),
  version: z.string().optional(),
  repo: z.string(),
  sha: z.string().regex(SHA40),
  prefijo: z.string().regex(PREFIJO),
  /** Carpeta publicada dentro del repo. */
  route: z.string(),
  /** Raíz de CDN del plugin (con barra final y el pin SHA dentro). */
  cdn: z.string(),
  /** URL del manifiesto `plugin.json` del plugin. */
  manifiesto: z.string(),
  /** Tags que trae el plugin: tag → URL. */
  tags: z.record(z.string(), z.string()).default({}),
  /** Vistas que publica: nombre → vista. */
  vistas: z.record(z.string(), CatalogoViewSchema).default({}),
  /** Layouts que publica: nombre → layout. */
  layouts: z.record(z.string(), CatalogoLayoutSchema).default({}),
  /** Documentación del plugin. */
  docs: z.array(z.string()).optional(),
});
export type CatalogoPlugin = z.infer<typeof CatalogoPluginSchema>;

/** El CATÁLOGO AGLOMERADO (lo que el build publica y el gateway lee). */
export const CatalogoSchema = z.object({
  schema: z.literal("iswc-catalogo/v1"),
  /** El kit: repo, SHA del build y su raíz de CDN. */
  kit: z.object({ repo: z.string(), sha: z.string(), cdn: z.string() }),
  /** Momento de la generación (ISO). */
  generado: z.string(),
  /** Plugins del ecosistema (el kit incluido). */
  plugins: z.array(CatalogoPluginSchema).default([]),
  /** Índice de tags: tag → de qué plugin sale y su URL. */
  tags: z.record(z.string(), CatalogoTagSchema).default({}),
  /** Índice de vistas: nombre → vista. */
  vistas: z.record(z.string(), CatalogoViewSchema).default({}),
  /** Índice de layouts: nombre → layout. */
  layouts: z.record(z.string(), CatalogoLayoutSchema).default({}),
  /** Índice de rutas: ruta → qué plugin la sirve. */
  routes: z.record(z.string(), CatalogoRouteSchema).default({}),
});
export type Catalogo = z.infer<typeof CatalogoSchema>;

/** Opciones de `construirCatalogo`. */
export const CatalogoSchemaOptions = z.object({
  /** Repo del kit (`Jeff-Aporta/is-webcomponents`). */
  repoKit: z.string(),
  /** SHA del build del kit (40 hex). */
  shaKit: z.string(),
  /** Raíz de CDN del kit (con barra final). */
  cdnKit: z.string(),
  /** Base de CDN de los plugins (`https://cdn.jsdelivr.net/gh/`). */
  cdnBase: z.string(),
  /** Tags del propio kit: tag → ruta relativa a `dist/cdn/`. */
  tagsKit: z.record(z.string(), z.string()).default({}),
  /** Momento de la generación (ISO). */
  generado: z.string(),
});
export type CatalogoOptions = z.infer<typeof CatalogoSchemaOptions>;
