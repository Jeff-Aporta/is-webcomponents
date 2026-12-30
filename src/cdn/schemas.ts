// @contexto INDICE.md · src/cdn/loader.md
/**
 * schemas.ts — los tipos y los schemas de `src/cdn`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';
import { PaletteBrightnessSchema, PerfilInitSchema } from '@jeff-aporta/iswc-base/styles/schemas.ts';
import type { CatalogoPlugin, CatalogoVista, Catalogo } from '@jeff-aporta/iswc-base/cdn/build/catalogo.schemas.ts';

/**
 * ensure-element.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const EnsureElementOptsSchema = z.object({
  href: z.string().optional(),
  load: z.function({ input: [], output: z.promise(z.unknown()) }).optional(),
  timeoutMs: z.number().optional(),
});
export type EnsureElementOpts = z.infer<typeof EnsureElementOptsSchema>;

/**
 * plugin.schemas.ts — contratos de `iswcLoader.loadPlugin` (capa 2 `loader-plugin`) y del manifiesto `plugin.json`
 * que cada app publica en su `dist/cdn/` (`iswc-plugin/v1`).
 *
 * El enrutador (iswc-base) solo necesita tres datos de una app: repo, SHA y prefijo. Con ellos importa el loader PROPIO de la
 * app (`<prefijo>Loader.min.mjs`, generado por su build con las mismas optimizaciones del kit) y le delega el registro de
 * sus tags: el kit no conoce rutas ni archivos de la app. El `plugin.json` ya no lo lee el enrutador: es metadato para
 * herramientas (catálogo, `deno task shas`, documentación) y para quien quiera listar los tags sin cargar nada.
 */

/** SHA de commit completo: un plugin siempre va pineado (nunca `main`, rama ni SHA corto). */
const SHA40_PLUGIN = /^[0-9a-f]{40}$/;

/** Prefijo de tags de una app: minúsculas, dígitos y el guion final (`crm-`, `iswd-`). `iswc-` es del kit. */
const PREFIJO_PLUGIN = /^[a-z][a-z0-9]*-$/;

/** Lo que pide el consumidor. */
export const PluginOptsSchema = z.object({
  /** Nombre estable de la app (`crm`, `diagrams`): clave del plugin y alias de import map (`@diagrams/`). */
  app: z.string().regex(/^[a-z][a-z0-9-]*$/),
  /** `dueño/repo` de GitHub (jsDelivr `gh/<repo>@<sha>/…`). */
  repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
  /** Commit de 40 hex que fija el plugin. */
  sha: z.string().regex(SHA40_PLUGIN),
  /** Prefijo de los tags de la app, con el guion final. */
  prefijo: z.string().regex(PREFIJO_PLUGIN),
  /** Tags a cargar de inmediato; sin él solo se registran (los pide `load`, `ensure` o el autoloader). */
  tags: z.array(z.string()).optional(),
  /**
   * Tags que REGISTRA el plugin cuando NO empiezan por su prefijo (los del ecosistema: `iswc-*`, que el kit no
   * renombra). Con ellos el enrutador sabe qué tags son de este plugin; sin ellos, solo cuentan los del prefijo.
   */
  registra: z.array(z.string()).optional(),
  /** Carpeta publicada de la app dentro del repo (por defecto `dist/cdn/`). */
  ruta: z.string().optional(),
  /** Raíz absoluta alterna (desarrollo y pruebas: Pages de la app, `localhost`). Sustituye a jsDelivr y githack. */
  host: z.string().optional(),
  /**
   * Carpeta de íconos que publica el plugin, RELATIVA A LA RAÍZ del repo (`src/assets/iconify/`): sin ella el
   * plugin no publica iconos y el núcleo no pide NADA a esa carpeta (ni el índice ni un SVG: cero 404).
   */
  iconos: z.string().optional(),
});
export type PluginOpts = z.infer<typeof PluginOptsSchema>;

/** Un tag del manifiesto: ruta del módulo (relativa al manifiesto, con `?v=` si el origen es mutable) y hojas opcionales. */
const PluginTagSchema = z.union([
  z.string().min(1),
  z.object({ href: z.string().min(1), css: z.array(z.string()).optional() }),
]);

/** Una vista de un plugin: la página que publica y los tags que necesita. */
const VistaPluginSchema = z.object({
  /** Título legible de la vista. */
  titulo: z.string().optional(),
  /** Ruta de la vista RELATIVA AL REPO (`view/panel/index.html`): la URL sale del repo y del SHA. */
  ruta: z.string().optional(),
  /** Tags que la vista necesita para funcionar. */
  tags: z.array(z.string()).default([]),
  /** Layout (armazón) que la vista usa. */
  layout: z.string().optional(),
});
type VistaPlugin = z.infer<typeof VistaPluginSchema>;

/** Un layout (armazón) de un plugin: los tags con los que se monta. */
const LayoutPluginSchema = z.object({
  /** Título legible del layout. */
  titulo: z.string().optional(),
  /** Ruta del layout RELATIVA AL REPO, si se publica como página. */
  ruta: z.string().optional(),
  /** Tags que el layout necesita. */
  tags: z.array(z.string()).default([]),
});

/**
 * Las vistas del manifiesto: la forma v1 (`vista → tags`) y la v2 (`vista → {ruta, tags, layout}`).
 * Quien las lea normaliza a la v2 (el loader lee el catálogo, que ya va en v2).
 */
const VistasPluginSchema = z.union([
  z.record(z.string(), z.array(z.string())),
  z.record(z.string(), VistaPluginSchema),
]);

/** `dist/cdn/plugin.json` de una app. */
export const PluginManifestSchema = z.object({
  schema: z.literal("iswc-plugin/v1"),
  app: z.string(),
  repo: z.string(),
  prefijo: z.string().regex(PREFIJO_PLUGIN),
  titulo: z.string().optional(),
  /** Versión de la app (informativa). */
  version: z.string().optional(),
  /** Loader de la app (`<prefijo>Loader.min.mjs`): lo importa el enrutador. */
  loader: z.string().optional(),
  /** Kit con el que se construyó (informativo: el plugin importa el kit por alias del import map de la página). */
  kit: z.object({ repo: z.string(), sha: z.string() }).optional(),
  /** Tag → módulo. Todo tag debe empezar por `prefijo`, salvo los que declara `registra`. */
  tags: z.record(z.string(), PluginTagSchema),
  /**
   * Tags que el plugin registra y NO empiezan por su prefijo (los del ecosistema: `iswc-*`, que el kit no
   * renombra). Sin esta lista, un tag ajeno al prefijo es un error del manifiesto.
   */
  registra: z.array(z.string()).optional(),
  /** Tag → cierre de chunks (rutas relativas al manifiesto) para `modulepreload`. */
  deps: z.record(z.string(), z.array(z.string())).optional(),
  /**
   * TODOS los chunks del plugin (`_chunks/chunk-<hash>.mjs`), en una lista: quien lo carga los precarga de una vez
   * (una ráfaga) en vez de descubrirlos tag a tag (cascada). Es lo que el contrato de rendimiento exige.
   */
  chunks: z.array(z.string()).optional(),
  /**
   * Hash de contenido por ruta publicada (`<ruta>` → hash de 6): el consumidor sella `?v=` en origen mutable y
   * comprueba que el plugin trae hash (sin hash, la caché no puede invalidarse).
   */
  hashes: z.record(z.string(), z.string()).optional(),
  /** Módulos de herramientas de la app (`cargarPlugin`, tipo herramientas): ruta relativa al manifiesto. */
  herramientas: z.array(z.object({ nombre: z.string(), ruta: z.string() })).optional(),
  /**
   * Carpeta de íconos que publica el plugin, RELATIVA A LA RAÍZ del repo (`src/assets/iconify/`). Sin ella el
   * plugin no publica iconos: el núcleo no pide nada a esa carpeta (cero 404). El índice es `<carpeta>icons.json`.
   */
  iconos: z.string().optional(),
  /** Vista → tags (informativo) o vista → `{ruta, tags, layout}` (v2). */
  vistas: VistasPluginSchema.optional(),
  /** Layout (armazón) → sus tags (v2). */
  layouts: z.record(z.string(), LayoutPluginSchema).optional(),
  /** Ruta pública → nombre de la vista que abre (v2). */
  rutas: z.record(z.string(), z.string()).optional(),
  /** De dónde saca la vista sus datos (v2, informativo): API, autenticación y endpoints. */
  datos: z.record(z.string(), z.unknown()).optional(),
  /** Momento del build (ISO). */
  build: z.string().optional(),
});

/** Lo que resuelve `loadPlugin` y lista `getPlugins()`. */
export const PluginInfoSchema = z.object({
  app: z.string(),
  repo: z.string(),
  sha: z.string(),
  prefijo: z.string(),
  /** Raíz publicada (con barra final) de donde se importó el loader de la app. */
  raiz: z.string(),
  /** Tags registrados. */
  tags: z.array(z.string()),
  /** Entrada de import map para diseñar con imports (`{ "@crm/": "<raiz>" }`). */
  alias: z.record(z.string(), z.string()),
});
export type PluginInfo = z.infer<typeof PluginInfoSchema>;

/** Un plugin en curso o ya cargado (lo que recuerda la capa 2 por app). */
export type PluginActivo = { opts: PluginOpts; promesa: Promise<PluginInfo> };

/**
 * Un plugin del ecosistema, tal como lo declara el REGISTRO del kit (`plugins.json`): qué plugin trae cada tag, de qué
 * repo y con qué SHA. El núcleo lo valida a mano (la capa 1 no lleva Zod), pero el tipo vive aquí (W54).
 */
export type PluginRegistro = { /** Nombre estable de la app (`datos`, `medios`): clave del plugin y alias de import map. */ app: string; /** `dueño/repo` de GitHub. */ repo: string; /** Commit de 40 hex que fija el plugin. */ sha: string; /** Prefijo del registrador del plugin (`iswdt-`, `iswm-`). */ prefijo: string; /** Tags que trae el plugin (los del ecosistema siguen el prefijo `iswc-`: el kit no renombra tags). */ tags: string[]; };

/** Contexto mínimo que la capa 2 recibe del núcleo (sin ciclo con `loader.ts`). */
export type PluginCtx = { routeHref(href: string): string; /** Raíz de carga del kit (el host del consumidor o la propia); `null` si no hay. */ raizPrimaria?: () => string | null; /** Raíz propia del kit (`dist/cdn/`): el respaldo cuando no hay host. */ cdnRoot?: string; /** URL de un asset del kit (raíz + ruta, con `?v=` si el origen es mutable). */ assetHref?: (base: string, rel: string) => string; };

/** Importa el loader de la app (una raíz tras otra): lo inyecta el núcleo y las pruebas. */
export type PluginImportar = (url: string) => Promise<unknown>;

/** La parte del loader que usa la capa 2. */
export type PluginLoaderApi = { registerApp( map: Record<string, { href: string; css?: string[]; type?: "module" | "classic" }>, opts?: { installSheets?: boolean; deps?: Record<string, string[]> }, ): unknown; getAppComponents(): Record<string, { href: string }>; load(...ids: string[]): Promise<unknown>; };

/**
 * gateway.schemas.ts — contratos del GATEWAY de plugins (capa 2): el catálogo aglomerado y el enrutado por ruta.
 *
 * El kernel no lleva Zod (pesa): aquí viven solo los TIPOS; la lectura del catálogo se valida a mano en
 * `loader-gateway.ts`.
 */

/** El contexto que el núcleo le pasa a la capa 2 (misma forma que `PluginCtx`). */
export type GatewayCtx = { routeHref(href: string): string; raizPrimaria?: () => string | null; cdnRoot?: string; assetHref?: (base: string, rel: string) => string; };

/** Lo que el gateway necesita del núcleo para cargar. */
export type GatewayApi = { loadPlugin(opts: PluginOpts): Promise<PluginInfo>; load(...ids: string[]): Promise<unknown>; };

/** Opciones de `catalogo()`: dónde leerlo (por defecto, la raíz del kit). */
export type OpcionesCatalogo = { /** URL del catálogo (por defecto, `<raíz del kit>/catalogo.json`). */ url?: string; };

/** Opciones de `load(ruta)`: dónde vive cada plugin (pruebas y desarrollo). */
export type OpcionesCarga = { /** App → raíz alterna (localhost, Pages): sustituye a la raíz de CDN del catálogo. */ hosts?: Record<string, string>; };

/** Lo que resuelve el gateway para una ruta. */
export type Resolucion = { /** La ruta normalizada (`/panel`). */ ruta: string; /** App que sirve la ruta. */ app: string; /** Vista que se abre. */ vista: string; /** Plugin (con su repo, SHA y raíz de CDN). */ plugin: CatalogoPlugin; /** La vista, con su URL y sus tags. */ detalle: CatalogoVista; /** Tags que hay que cargar para abrirla. */ tags: string[]; };

/** Una ruta del mapa del ecosistema. */
export type RutaCatalogo = { ruta: string; app: string; vista: string; };

/**
 * load-plan.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const TagEntrySchema = z.object({
  category: z.string(),
  file: z.string(),
});
export type TagEntry = z.infer<typeof TagEntrySchema>;

const CatalogSchema = z.object({
  categories: z.record(z.string(), z.array(z.string())),
  tags: z.record(z.string(), TagEntrySchema),
  aliases: z.record(z.string(), z.string()),
});
export type Catalog = z.infer<typeof CatalogSchema>;

const LoadRegistrySchema = z.object({
  all: z.boolean(),
  cats: z.set(z.string()),
  tags: z.set(z.string()),
});
export type LoadRegistry = z.infer<typeof LoadRegistrySchema>;

const LoadJobSchema = z.object({
  kind: z.literal('tag'),
  path: z.string(),
  category: z.string().optional(),
  tagKey: z.string().optional(),
});
export type LoadJob = z.infer<typeof LoadJobSchema>;

const PlanLoadsResultSchema = z.object({
  jobs: z.array(LoadJobSchema),
  skipped: z.array(z.string()),
});
export type PlanLoadsResult = z.infer<typeof PlanLoadsResultSchema>;

/**
 * plugin-externo.schemas.ts — contratos de `iswcLoader.cargarPlugin` (capa 2 `loader-plugin-externo`): cargar de una app
 * EXTERNA (no incluida en el kit) sus componentes, paletas y herramientas por `usuario` + `repo` + `sha`.
 *
 * Todas las apps siguen la misma estructura (foundation), así que las rutas son FIJAS:
 *
 *   https://cdn.jsdelivr.net/gh/<usuario>/<repo>@<sha40>/dist/cdn/plugin.json        (manifiesto `iswc-plugin/v1`)
 *   <raíz>/<prefijo>Loader.min.mjs                                                   (componentes)
 *   <raíz>/palettes.json                                                              (todas las paletas del plugin, un solo archivo)
 *   <raíz>/<ruta de cada herramienta>                                                (módulos ESM)
 *
 * El consumidor solo cambia el SHA para mover el pin. Se valida todo con Zod: un manifiesto que no cumple falla con la
 * lista de campos que sobran o faltan.
 */

/** Lo que se puede pedir de un plugin externo. */
const TipoPluginSchema = z.enum(["componentes", "herramientas", "todo"]);
export type TipoPlugin = z.infer<typeof TipoPluginSchema>;

/** Petición de `cargarPlugin`. */
export const PeticionExternaSchema = z.object({
  /** Usuario u organización de GitHub (`Jeff-Aporta`). */
  usuario: z.string().regex(/^[\w.-]+$/, "usuario de GitHub (sin barras)"),
  /** Nombre del repo (`crm`), sin el usuario. */
  repo: z.string().regex(/^[\w.-]+$/, "nombre del repo (sin barras ni usuario)"),
  /** Commit de 40 hex: nunca rama, `main` ni SHA corto. */
  sha: z.string().regex(/^[0-9a-f]{40}$/i, "SHA de 40 hex (nunca main, rama ni SHA corto)"),
  /** Qué cargar; por defecto todo lo que el plugin publique. */
  tipo: TipoPluginSchema.default("todo"),
  /** Tags del plugin a cargar de inmediato (solo con componentes). */
  tags: z.array(z.string()).optional(),
  /**
   * Paletas del plugin que la página registra, de su `palettes.json` (ruta fija junto a `plugin.json`). Por defecto lo
   * mínimo: sin la clave o `[]`, ninguna (ni se baja el archivo); `["*"]`, todas (modo dev, para revisarlas); `[...]`,
   * solo esas.
   */
  paletas: z.array(z.string().regex(/^(\*|[a-z][a-z0-9-]*)$/, "nombre de paleta en minúsculas, dígitos y guiones, o \"*\" (todas)")).optional(),
  /** Paleta por defecto del plugin: se fija con `fijarPaletaDefecto` tras registrar (solo si el usuario no eligió otra). */
  paletaDefecto: z.string().optional(),
  /** Raíz absoluta alterna de `dist/cdn/` (desarrollo y pruebas: `localhost`, Pages). Sustituye a jsDelivr y githack. */
  host: z.string().regex(/^https?:\/\//i, "host debe ser una URL http(s)").optional(),
  /**
   * Carpeta publicada dentro del repo, relativa (por defecto `dist/cdn/`). La usan los monorepos, que no pueden
   * publicar `dist/cdn/` en la raíz del repo (misma regla que `loadPlugin({ ruta })`).
   */
  ruta: z.string().regex(/^(?!\/)(?!.*\.\.)[\w./-]+$/, "ruta relativa al repo, sin «..» ni barra inicial").optional(),
});
/**
 * Petición por DIRECCIÓN DE API: los mismos archivos, servidos por el API de la app (`<api>plugin.json`). El origen
 * cambia, así que no hay SHA: excluye `usuario`, `repo`, `sha`, `host` y `ruta`.
 */
export const PeticionApiSchema = PeticionExternaSchema.omit({ usuario: true, repo: true, sha: true, host: true, ruta: true }).extend({
  /** Raíz publicada: relativa a la página o absoluta (`https`, o `http` en localhost). */
  api: z.string().min(1, "dirección del API"),
});
/** La petición ya validada. Con `api`, `repo` y `host` son la dirección absoluta y `usuario` y `sha` van vacíos. */
export type PeticionExterna = z.infer<typeof PeticionExternaSchema> & { /** Dirección absoluta del API, con barra final. */ api?: string };

const PREFIJO = /^[a-z][a-z0-9]*-$/;
/** Ruta relativa y segura: sin `..`, sin esquema, sin barra inicial. */
const RUTA_RELATIVA = /^(?!\/)(?!.*\.\.)(?![a-z][a-z0-9+.-]*:)[\w./-]+$/i;

/** Entrada de `herramientas` del manifiesto. */
const HerramientaDeclaradaSchema = z.object({
  nombre: z.string().regex(/^[a-z][\w-]*$/i),
  ruta: z.string().regex(RUTA_RELATIVA, "ruta relativa al manifiesto, sin ..").regex(/\.m?js$/, "módulo .mjs/.js"),
});

/** Manifiesto homogéneo de una app externa (`dist/cdn/plugin.json`). */
export const ManifiestoExternoSchema = PluginManifestSchema.extend({
  prefijo: z.string().regex(PREFIJO, "prefijo con guion final (crm-)"),
  herramientas: z.array(HerramientaDeclaradaSchema).optional(),
}).superRefine((m, ctx) => {
  if (m.prefijo === "iswc-") ctx.addIssue({ code: "custom", path: ["prefijo"], message: "iswc- es del kit" });
  const esperado = `${m.prefijo.slice(0, -1)}Loader.min.mjs`;
  if (m.loader !== undefined && m.loader !== esperado) ctx.addIssue({ code: "custom", path: ["loader"], message: `debe ser ${esperado}` });
  // Un tag ajeno al prefijo es un error, SALVO que el manifiesto lo declare en `registra` (los tags del ecosistema:
  // `iswc-*`, que el kit no renombra; es el plugin el que los publica, no el kit).
  const declarados = new Set(m.registra ?? []);
  for (const t of Object.keys(m.tags)) if (!t.startsWith(m.prefijo) && !declarados.has(t)) ctx.addIssue({ code: "custom", path: ["tags", t], message: `el tag debe empezar por ${m.prefijo} (o estar en «registra»)` });
});
export type ManifiestoExterno = z.infer<typeof ManifiestoExternoSchema>;

const Hsl = (campo: string) => z.string().regex(/^\d+(\.\d+)?%$/, `${campo}: porcentaje (56%)`);

/** Una paleta publicada por una app: las semillas del kit (`palettes.json`) más datos del selector. */
export const PaletaPluginSchema = z.object({
  value: z.string().regex(/^[a-z][a-z0-9-]*$/, "value en minúsculas, dígitos y guiones").optional(),
  label: z.string().min(1).max(60).optional(),
  /** Grupo del selector; por defecto el título de la app. */
  family: z.string().max(40).optional(),
  origin: z.string().max(80).optional(),
  mood: z.string().max(160).optional(),
  h: z.number().min(0).max(360),
  s: Hsl("s"),
  b: Hsl("b"),
  contrastH: z.number().min(0).max(360).optional(),
  contrastS: Hsl("contrastS").optional(),
  contrastL: Hsl("contrastL").optional(),
  /** Multiplicador del tinte: 0 = superficies en gris neutro; 1 = tintadas; más de 1, más tinte (el kit llega a 1.2). */
  tint: z.number().min(0).max(2).optional(),
  fontTint: z.number().min(0).max(2).optional(),
  /** Cuánto puede cambiar el brillo de la marca (puntos de luminosidad, 0–100). Con 0 el color es exacto; sin él, 10 y 10. */
  brightness: PaletteBrightnessSchema.optional(),
  /** Configuración inicial: Panda y perfil de entidades (bg/card/title). Sin `init` la paleta es solo semillas. */
  init: PerfilInitSchema.optional(),
  /** `value` de la paleta base de la que esta es variante (mismas semillas; solo cambia `init`). */
  variante: z.string().regex(/^[a-z][a-z0-9-]*$/).optional(),
});
export type PaletaPlugin = z.infer<typeof PaletaPluginSchema>;

/**
 * `palettes.json` de un plugin (ruta fija junto a `plugin.json`): TODAS sus paletas en un solo archivo. Cada `value`
 * lleva el prefijo del plugin (`crm-peligro`) para no chocar con otras apps; las del kit se republican tal cual.
 */
export const ArchivoPaletasSchema = z.array(PaletaPluginSchema.extend({
  value: z.string().regex(/^[a-z][a-z0-9-]*$/, "value en minúsculas, dígitos y guiones"),
}));
export type ArchivoPaletas = z.infer<typeof ArchivoPaletasSchema>;

/** Resultado de `cargarPlugin`. */
export type PluginExternoInfo = { /** Dirección del API, si vino de uno (`usuario` y `sha` van vacíos). */ api?: string; usuario: string; repo: string; sha: string; /** `app` del manifiesto (el nombre estable). */ nombre: string; version: string | null; prefijo: string; /** Raíz publicada de `dist/cdn/` (con barra final). */ raiz: string; /** Lo que ya está cargado de este plugin en la página. */ cargado: { componentes: boolean; paletas: boolean; herramientas: boolean }; /** Tags registrados (componentes). */ tags: string[]; /** Valores de las paletas registradas en el selector. */ paletas: string[]; /** Módulos de herramientas cargados, por nombre. */ herramientas: Record<string, unknown>; manifiesto: ManifiestoExterno; };

/**
 * Una entrada declarativa leída del HTML: la petición (`{ usuario, repo, sha, … }`) o el error de lectura.
 * Vive en el esquema porque `src/**` no admite `type` top-level fuera de los `*.schemas.ts` (W54).
 */
export type EntradaDeclarativa = { entrada: unknown; error?: Error };

/**
 * Una entrada de la caché por SHA: el manifiesto y, si se pidieron, los componentes, las paletas y las herramientas.
 * Vive en el esquema por la misma razón que `EntradaDeclarativa` (W54).
 */
export type EntradaCache = { raiz: Promise<{ manifiesto: ManifiestoExterno; raiz: string }>; componentes?: Promise<PluginInfo | null>; /** `palettes.json` del plugin (`null` si no publica). */ archivoPaletas?: Promise<ArchivoPaletas | null>; herramientas?: Promise<Record<string, unknown>>; };

/** Resultado de la forma declarativa: lo que se cargó y lo que falló. */
export type DeclarativosResultado = { /** Plugins cargados (uno por entrada válida). */ cargados: PluginExternoInfo[]; /** Entradas que fallaron: una app rota no tumba la página (queda el aviso, sigue el resto). */ errores: { entrada: unknown; error: Error }[]; };

/** Dependencias de la capa (se inyectan en las pruebas). */
export type PluginExternoDeps = { /** `iswcLoader.loadPlugin` (capa `plugin`): importa el loader de componentes. */ loadPlugin(opts: PluginOpts): Promise<PluginInfo>; routeHref(href: string): string; fetchJson?(url: string): Promise<unknown>; importar?(url: string): Promise<unknown>; /* Precarga un href sin esperar a que el loader llegue: `<link rel="modulepreload">` (módulos) o `<link rel="preload" as="fetch">` (JSON). Lo inyecta el núcleo, que ya deduplica. Sin ella, el plugin se carga en cascada (manifiesto → loader → entrada → chunk). */ precargar?(href: string, tipo?: 'module' | 'fetch'): void; /* Pasa el cierre de un plugin al loader (`configure({ deps })`): `load(tag)` precarga entrada + chunks de una vez. */ configure?(opts: { deps?: Record<string, string[]> }): void; /* Avisa de la FASE DE REGISTRO de un plugin declarado (`usuario/repo@sha`): el núcleo espera aquí para que la DECLARACIÓN de la página mande sobre el registro del kit. `ok=false` cuando la entrada falla antes de registrar. */ registro?(clave: string, ok: boolean): void; /* Enlaza la hoja de paletas del kit (`palettes.min.css`): la capa que convierte las semillas de una paleta en colores. Se llama cuando un plugin registra paletas; el núcleo la enlaza una sola vez. */ hojaPaletas?(): void; };

/**
 * loader.schemas.ts — esquemas Zod para los tipos del loader CDN.
 *
 * Convenciones del repo (§9.4 audit):
 *   - naming `XSchema` + `type X = z.infer<typeof XSchema>`
 *   - zod v4.4.3 (ver `deno.json` imports)
 *
 * Este módulo es **design**: el schema está definido, los tipos se infieren
 * con `z.infer<typeof X>` y `loader.ts` los consume. Las validaciones runtime
 * concretas (`safeParse` / `parse`) se cablean sólo donde tiene sentido
 * (p. ej. validar entradas externas); en mapas internos construidos por el
 * propio loader, basta con el tipo inferido.
 */

/* --------------------------------------------------------------------------
 * Mirror — entrada del catálogo de espejos CDN.
 *
 * `base` es una función `(ref?) => string`. En zod v4, eso se modela con
 * `z.function({ input, output })`. La inferencia produce exactamente la
 * firma `(arg?: string) => string` que usa `loader.ts` (parámetro opcional,
 * retorno string).
 * ------------------------------------------------------------------------*/

/** Función `(ref?: string) => string` que devuelve la URL base del espejo. */
const MirrorBaseFnSchema = z.function({
  input: [z.string().optional()],
  output: z.string(),
});
/** Tipo exacto de la firma (sin la envoltura ZodFunction). */
export type MirrorBaseFn = z.infer<typeof MirrorBaseFnSchema>;

export const MirrorSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  hint: z.string().optional(),
  pin: z.boolean().optional(),
  base: MirrorBaseFnSchema,
});
export type Mirror = z.infer<typeof MirrorSchema>;

/* --------------------------------------------------------------------------
 * AppComponentEntry — registro de tags de la app consumidora.
 * ------------------------------------------------------------------------*/

export const AppComponentEntrySchema = z.object({
  href: z.string().min(1),
  css: z.union([z.string(), z.array(z.string())]).optional(),
  /** Override del tipo inferido por extensión (D2: `.js` → clásico, `.mjs`/sin extensión → módulo). */
  type: z.enum(["module", "classic"]).optional(),
});
export type AppComponentEntry = z.infer<typeof AppComponentEntrySchema>;

/* --------------------------------------------------------------------------
 * PageModuleSpec — spec de un page module (alias table / registerPageModule).
 * ------------------------------------------------------------------------*/

/** Tipo de carga: ESM `import()` o classic `<script>` (IIFE). */
export const PageModuleKindSchema = z.enum(["module", "classic"]);
export type PageModuleKind = z.infer<typeof PageModuleKindSchema>;

export const PageModuleSpecSchema = z.object({
  href: z.string().min(1),
  type: PageModuleKindSchema,
});
export type PageModuleSpec = z.infer<typeof PageModuleSpecSchema>;

/* --------------------------------------------------------------------------
 * LoaderState — estado interno mutable del loader.
 *
 * El estado tiene Maps para `pageModules` y `pageStyles`. En zod, modelamos
 * los Maps con `z.map(...)` para preservar la forma exacta del tipo
 * original; las pruebas de runtime no necesitan `.parse` aquí.
 * ------------------------------------------------------------------------*/

export const LoaderStateSchema = z.object({
  ref: z.string().nullable(),
  mirrors: z.array(MirrorSchema),
  /** true si el consumidor pasó `mirrors` (incluso `[]` = sin fallback CDN). */
  mirrorsExplicit: z.boolean(),
  preferSelf: z.boolean(),
  /** Raíz `dist/cdn/` forzada por el consumidor (githack, local, SHA…). */
  host: z.string().nullable(),
  /** SHA que entra en {{sha}}. null = shaDefault del build. */
  sha: z.string().nullable(),
  /** Origen que entra en {{cdnUrl}}. null = cdnUrlDefault. */
  cdnUrl: z.string().nullable(),
  /** Query de cache-bust en cada asset (`?v=2`). */
  query: z.record(z.string(), z.string()),
  pageModules: z.map(z.string(), PageModuleSpecSchema),
  pageStyles: z.map(z.string(), z.string()),
});
export type LoaderState = z.infer<typeof LoaderStateSchema>;

/* --------------------------------------------------------------------------
 * ConfigureOpts — opciones de `L.configure(opts)`.
 *
 * Discriminated union por `local: true` (modo galería) vs opciones generales.
 * En la práctica, `configure()` ramifica por `opts.local === true` y trata
 * el resto como opcional-independiente. Para preservar la forma del tipo
 * original (todos los campos opcionales, sin discriminator), lo modelamos
 * como objeto plano: `local` + el resto opcional.
 * ------------------------------------------------------------------------*/

export const ConfigureOptsSchema = z.object({
  ref: z.string().nullable().optional(),
  mirrors: z
    .union([
      z.string(),
      MirrorSchema,
      z.array(z.union([z.string(), MirrorSchema])),
    ])
    .optional(),
  preferSelf: z.boolean().optional(),
  /**
   * Raíz de assets del kit. `null`/`""` significa arranque (CDN pin o self).
   * `'self' | './' | '.'` → relativo al loader. URL absoluta → tal cual.
   */
  host: z.string().nullable().optional(),
  /** Sustituye {{sha}} de hostDefault. Vacío usa shaDefault. */
  sha: z.string().nullable().optional(),
  /** Sustituye {{cdnUrl}} de hostDefault. Vacío usa cdnUrlDefault. */
  cdnUrl: z.string().nullable().optional(),
  query: z
    .union([z.string(), z.record(z.string(), z.string())])
    .nullable()
    .optional(),
  v: z.union([z.string(), z.number()]).nullable().optional(),
  /** Modo galería local (sin mirrors CDN, host=self). */
  local: z.boolean().optional(),
  /** Cierre de módulos de los tags de la app (`tag` → hrefs), para precargarlo con `modulepreload` (F4). */
  deps: z.record(z.string(), z.array(z.string())).optional(),
});
export type ConfigureOpts = z.infer<typeof ConfigureOptsSchema>;

/* --------------------------------------------------------------------------
 * LoadResult — resultado de `L.load(...)`.
 * ------------------------------------------------------------------------*/

export const LoadResultSchema = z.object({
  loaded: z.array(z.string()),
  skipped: z.array(z.string()),
});
export type LoadResult = z.infer<typeof LoadResultSchema>;

/* --------------------------------------------------------------------------
 * LoadedSnapshot — `L.getLoaded()`.
 * ------------------------------------------------------------------------*/

export const LoadedSnapshotSchema = z.object({
  all: z.boolean(),
  categories: z.array(z.string()),
  tags: z.array(z.string()),
  app: z.array(z.string()),
});
export type LoadedSnapshot = z.infer<typeof LoadedSnapshotSchema>;

/* --------------------------------------------------------------------------
 * LoaderSheets — sub-API `L.sheets.*`.
 *
 * Las funciones usan `z.function({ input, output })` con outputs tipados a
 * `SheetCacheApi | null` / `Promise<unknown>` para preservar los retornos
 * exactos de `loader.ts` (no validamos el cuerpo de las funciones en runtime;
 * basta con la firma tipada).
 * ------------------------------------------------------------------------*/

const SheetInstallOptsSchema = z
  .object({ cacheName: z.string().optional() })
  .optional();

const WarmFromManifestOptsSchema = z
  .object({
    base: z.string().optional(),
    key: z.string().optional(),
  })
  .optional();

const SheetApiNullSchema = z.custom<unknown>((v) => v === null || typeof v === "object");

export const LoaderSheetsSchema = z.object({
  install: z
    .function({
      input: [SheetInstallOptsSchema],
      output: z.union([SheetApiNullSchema, z.any()]),
    })
    .optional(),
  get: z.function({
    input: [],
    output: z.union([SheetApiNullSchema, z.any()]),
  }),
  warm: z.function({
    input: [z.array(z.string())],
    output: z.promise(z.unknown()),
  }),
  warmFromCache: z.function({
    input: [],
    output: z.promise(z.unknown()),
  }),
  warmFromManifest: z.function({
    input: [z.string(), WarmFromManifestOptsSchema],
    output: z.promise(z.unknown()),
  }),
});
export type LoaderSheets = z.infer<typeof LoaderSheetsSchema>;

/* --------------------------------------------------------------------------
 * AutoloadObserver — el autoloader opcional (`iswcLoader.observar()`) entrega un tirador
 * para dejar de observar el DOM.
 * ------------------------------------------------------------------------*/
export const AutoloadObserverSchema = z.object({
  parar: z.function({ input: [], output: z.void() }),
});
export type AutoloadObserver = z.infer<typeof AutoloadObserverSchema>;

/* --------------------------------------------------------------------------
 * Tipos de la capa 2 del autoload (`loader-autoload.ts`).
 *
 * Son contratos internos del módulo (W54: los tipos no viven en el módulo de
 * código), no del shape público de `iswcLoader`.
 * ------------------------------------------------------------------------*/

/** Pide un tag: resuelve `true` si el custom element quedó definido. */
export type AutoloadEnsureTag = (tag: string) => Promise<boolean>;

/** Raíz de DOM (document, element o fragment): un `ParentNode` que además es `Node`. */
export type AutoloadRaiz = ParentNode & Node;

/* --------------------------------------------------------------------------
 * iswcLoader — superficie pública del loader.
 *
 * Modelamos sólo la forma tipada (lo que `L.*` expone). Las funciones de
 * carga usan `z.function({ input, output })` para preservar firmas.
 * ------------------------------------------------------------------------*/

const LoadArgSchema = z.union([z.string(), z.record(z.string(), z.unknown())]);
const LoadArgsSchema = z.array(LoadArgSchema);

const EnsureOptsSchema = z.object({ href: z.string().optional() }).optional();

const RegisterAppMapSchema = z.record(
  z.string(),
  z.union([z.string(), AppComponentEntrySchema]),
);

const RegisterAppOptsSchema = z
  .object({
    cacheName: z.string().optional(),
    installSheets: z.boolean().optional(),
    /** Cierre de módulos por tag de la app (`tag` → hrefs): se precarga con `modulepreload` al pedir el tag. */
    deps: z.record(z.string(), z.array(z.string())).optional(),
  })
  .optional();

const RegisterPageModuleOptsSchema = z
  .object({ type: PageModuleKindSchema.optional() })
  .optional();

export const iswcLoaderSchema = z.object({
  catalog: z.any(),
  hashes: z.record(z.string(), z.string()),
  assetUrl: z.function({ input: [z.string()], output: z.string() }),
  repo: z.string(),
  mirrors: z.array(MirrorSchema),
  selfBase: z.string(),
  host: z.string().nullable(),
  hostDefault: z.string(),
  shaDefault: z.string(),
  /** SHA leído de la URL del loader (`@abc…`), si venía pinneada. */
  shaFromUrl: z.string().nullable(),
  cdnUrlDefault: z.string(),
  query: z.record(z.string(), z.string()),
  sheets: LoaderSheetsSchema,
  baseUrl: z.function({ input: [], output: z.promise(z.string()) }),
  configure: z.function({
    input: [ConfigureOptsSchema.optional()],
    output: z.any(),
  }),
  pin: z.function({ input: [z.string()], output: z.any() }),
  unpin: z.function({ input: [], output: z.any() }),
  resolvePin: z.function({ input: [], output: z.promise(z.string()) }),
  listBases: z.function({ input: [], output: z.promise(z.array(z.string())) }),
  fallbackBases: z.function({
    input: [],
    output: z.promise(z.array(z.string())),
  }),
  registerApp: z.function({
    input: [RegisterAppMapSchema, RegisterAppOptsSchema],
    output: z.any(),
  }),
  getAppComponents: z.function({
    input: [],
    output: z.record(z.string(), AppComponentEntrySchema),
  }),
  has: z.function({ input: [z.string()], output: z.boolean() }),
  getLoaded: z.function({ input: [], output: LoadedSnapshotSchema }),
  resetLoaded: z.function({ input: [], output: z.any() }),
  loadPageStyles: z.function({
    input: [z.array(z.string())],
    output: z.promise(z.void()),
  }),
  loadPageModules: z.function({
    input: [z.array(z.string())],
    output: z.promise(z.void()),
  }),
  registerPageModule: z.function({
    input: [z.string(), z.string(), RegisterPageModuleOptsSchema],
    output: z.any(),
  }),
  registerPageStyle: z.function({
    input: [z.string(), z.string()],
    output: z.any(),
  }),
  getPageModules: z.function({
    input: [],
    output: z.record(z.string(), PageModuleSpecSchema),
  }),
  getPageStyles: z.function({
    input: [],
    output: z.record(z.string(), z.string()),
  }),
  load: z.function({
    input: LoadArgsSchema,
    output: z.promise(LoadResultSchema),
  }),
  ensure: z.function({
    input: [z.string(), EnsureOptsSchema],
    output: z.promise(z.boolean()),
  }),
  isReady: z.function({ input: [z.string()], output: z.boolean() }),
  /** Autoloader opcional (capa 2): pide `ensure` de cada tag `iswc-*` sin definir que aparezca. */
  observar: z.function({
    input: [z.custom<ParentNode>().optional()],
    output: z.promise(AutoloadObserverSchema),
  }),
  /** Enrutador de plugins (capa 2): registra los tags de otra app por repo + SHA + prefijo. */
  loadPlugin: z.function({
    input: [PluginOptsSchema],
    output: z.promise(PluginInfoSchema),
  }),
  /** Plugin externo por usuario + repo + SHA (capa 2): componentes, paletas y herramientas por rutas fijas de `dist/cdn/`. */
  cargarPlugin: z.function({
    input: [z.union([PeticionExternaSchema, PeticionApiSchema])],
    output: z.promise(z.custom<PluginExternoInfo>()),
  }),
  /** Forma declarativa: los plugins que declara el HTML (`[data-iswc-plugin]`); el núcleo los carga al arrancar. */
  cargarDeclarativos: z.function({
    input: [],
    output: z.promise(z.custom<DeclarativosResultado>()),
  }),
  /** Plugins ya registrados con `loadPlugin`. */
  getPlugins: z.function({ input: [], output: z.array(PluginInfoSchema) }),
  /** El GATEWAY (capa 2): el catálogo aglomerado del ecosistema y el enrutado por ruta. */
  gateway: z.object({
    catalogo: z.function({ input: [z.custom<OpcionesCatalogo>().optional()], output: z.promise(z.custom<Catalogo>()) }),
    resolve: z.function({ input: [z.string()], output: z.promise(z.custom<Resolucion | null>()) }),
    load: z.function({ input: [z.string(), z.custom<OpcionesCarga>().optional()], output: z.promise(z.custom<Resolucion>()) }),
    routes: z.function({ input: [], output: z.promise(z.array(z.custom<RutaCatalogo>())) }),
  }),
  /** `true` si todos los tags `iswc-*` de la raíz ya están definidos (equivalente a `allDefined()`). */
  listos: z.function({
    input: [z.custom<ParentNode>().optional()],
    output: z.promise(z.boolean()),
  }),
});
/**
 * Forma inferida del loader. Se importa como `iswcLoaderShape`
 * para evitar conflicto con el `const iswcLoader` exportado por
 * `loader.ts` (TypeScript no permite que un type y un value con el mismo
 * nombre se declaren en un mismo archivo sin una declaración merge explícita).
 */
export type iswcLoaderShape = z.infer<typeof iswcLoaderSchema>;
/** Alias público: `iswcLoader` (para consumidores externos). */
export type iswcLoader = iswcLoaderShape;

/**
 * loader-capas.schemas.ts — contrato entre el núcleo del loader (capa 1, `loader.ts`) y sus módulos de capa 2
 * (`loader-sheets`, `loader-store`, `loader-mirrors`, `loader-pages`, `loader-ref`, `loader-hashes`), plan D7 / F4.
 *
 * El núcleo arma UN contexto (`LoaderCtx`) y se lo pasa a cada función de capa 2: así los módulos de capa 2 no
 * importan el núcleo (no hay ciclo) ni duplican su estado.
 */

const HrefFnSchema = z.function({ input: [z.string()], output: z.string() });
const CargaFnSchema = z.function({ input: [z.string()], output: z.promise(z.void()) });

const LoaderCtxSchema = z.object({
  /** Estado mutable del loader (host, pin, espejos, query, alias de página). */
  state: z.custom<LoaderState>(),
  /** Carpeta del loader (`…/dist/cdn/core/`). */
  selfBase: z.string(),
  /** Raíz del kit junto al loader (`…/dist/cdn/`). */
  cdnRoot: z.string(),
  /** Cadena canónica de espejos (jsDelivr → githack → Pages). */
  mirrorsDefault: z.array(MirrorSchema),
  /** Mapa de hashes vivo (`ruta` → `?v=`): el embebido más lo que llega en diferido. */
  hashes: z.record(z.string(), z.string()),
  /** Raíz del camino feliz (host o `self`), o `null` si solo quedan espejos. */
  raizPrimaria: z.function({ input: [], output: z.string().nullable() }),
  /** Pin para los espejos: `state.ref` o, si falta, la API de GitHub (`loader-ref`). */
  ref: z.function({ input: [], output: z.promise(z.string()) }),
  assetHref: z.function({ input: [z.string(), z.string()], output: z.string() }),
  routeHref: HrefFnSchema,
  importOnce: CargaFnSchema,
  loadClassicOnce: CargaFnSchema,
  injectStylesheet: CargaFnSchema,
  injectCdnStylesheet: z.function({ input: [z.string()], output: z.promise(z.string()) }),
  /** Tipo de carga por extensión (D2): `.js` → clásico; `.mjs` o sin extensión → módulo. */
  tipoDe: z.function({ input: [z.string()], output: PageModuleKindSchema }),
  /** Deja listo el mapa diferido de `asset-hashes.json` (solo orígenes mutables). */
  cargarHashes: z.function({ input: [], output: z.promise(z.void()) }),
});
export type LoaderCtx = z.infer<typeof LoaderCtxSchema>;

/** `dist/cdn/deps.json` visto por el loader: cierre por tag y `?v=` de las entradas (orígenes mutables). */
const DepsLoaderSchema = z.object({ sha: z.string().optional(), tags: z.record(z.string(), z.array(z.string())), v: z.record(z.string(), z.string()).optional() });
export type DepsLoader = z.infer<typeof DepsLoaderSchema>;

/**
 * sheet-cache.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const SheetCacheOptsSchema = z.object({
  cacheName: z.string().optional(),
  globalKey: z.string().optional(),
  patchPrepend: z.boolean().optional(),
});
export type SheetCacheOpts = z.infer<typeof SheetCacheOptsSchema>;

const SheetCacheManifestOptsSchema = z.object({
  base: z.string().optional(),
  key: z.string().optional(),
});
export type SheetCacheManifestOpts = z.infer<typeof SheetCacheManifestOptsSchema>;

const SheetCacheApiSchema = z.object({
  cacheName: z.string(),
  hojas: z.map(z.string(), z.unknown() /* TODO: ref CSSStyleSheet */),
  cargas: z.map(z.string(), z.promise(z.union([z.unknown() /* TODO: ref CSSStyleSheet */, z.null()]))),
  descargar: z.function({ input: [z.string()], output: z.promise(z.union([z.unknown() /* TODO: ref CSSStyleSheet */, z.null()])) }),
  calentar: z.function({ input: [z.array(z.string())], output: z.promise(z.unknown()) }),
  calentarDesdeCache: z.function({ input: [], output: z.promise(z.unknown()) }),
  calentarDesdeManifiesto: z.function({ input: [z.string(), z.unknown() /* TODO: ref SheetCacheManifestOpts */], output: z.promise(z.unknown()) }),
});
export type SheetCacheApi = z.infer<typeof SheetCacheApiSchema>;
