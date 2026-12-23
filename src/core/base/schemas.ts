// @contexto INDICE.md · src/core/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/core`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

// Las declaraciones que no son schemas viven fuera de aquí: iswc-css.

import { z } from 'zod';
import { BUTTON_SHAPE, INTENT_VALUES, MEDIA_SHAPE, TONE_VALUES } from '../dom/attrs.ts';

/** Contratos de `app-init.ts` (W54: los tipos viven en `schemas.ts`). */

// ── app-cfg.schemas ──
/** Contratos de `app-cfg.ts` (W54: los tipos viven en `schemas.ts`). */

export type ThemeApp = 'light' | 'dark';
export type PaletteApp = 'delfin' | 'cardenal' | 'iguana' | 'rubi' | 'esmeralda' | 'zafiro' | 'citrino' | 'orquidea' | 'turquesa' | 'marte' | 'granate' | 'neptuno' | 'peridoto' | 'jade' | 'aguamarina' | 'amatista' | 'menta' | 'luna' | 'jupiter' | 'flamenco' | 'lapislazuli' | 'cobre' | 'tanzanita' | 'olivino' | 'ambar' | 'whatsapp' | 'telegram';

/** Valor simple de configuración (lo que cabe en el JSON de la llave). */
export type ValueCfgApp = string | number | boolean;

/**
 * Configuración persistente de la app, en UNA sola llave de `localStorage`.
 * `theme` y `palette` solo los escriben `<iswc-theme-toggle>` y `<iswc-palette-selector>`;
 * una app puede guardar más valores propios con `guardarAppCfg({ clave: valor })`.
 */
export type AppCfg = { theme?: ThemeApp; /** Nombre de la paleta (las del kit o las de un catálogo propio del selector). */ palette?: string; /** Modificador Panda (fondo de página invertido): lo escribe el interruptor del selector. */ panda?: boolean; [clave: string]: ValueCfgApp | undefined; };

// ── app-init.schemas ──
export type InitAppOptions = { /** Tema inicial: aplica solo mientras el usuario no haya elegido. Default `light`. */ theme?: ThemeApp; /** Paleta inicial: aplica solo mientras el usuario no haya elegido. Default `delfin`. */ palette?: PaletteApp; /** Modificador Panda inicial (`data-panda`): aplica solo mientras el usuario no haya elegido. Default `false`. */ panda?: boolean; /* Íconos locales: la web PUBLICADA de la app (su propio CDN). `<iswc-icon>` busca `<host><folder><set>/<nombre>.svg` antes de ir a la API de Iconify. Se escribe en `<html data-icons="<url absoluta>">`. Sin esto, `<iswc-icon>` va de localStorage a la API. */ icons?: IconsApp; /** Elemento raíz donde se aplica. Default `document.documentElement`. */ root?: Pick<HTMLElement, 'dataset'>; };

/** Dónde publica la app sus íconos (`deno task icons` los baja a `<folder>` del repo). */
export type IconsApp = { /** Sitio publicado de la app, URL absoluta http(s): `deno.json` → `iswc.host` (p. ej. `https://mi-app.azurestaticapps.net/`). */ host: string; /** Carpeta de los SVG relativa a `host`. Default `assets/iconify/`. */ folder?: string; };

export type InitAppState = { theme: ThemeApp; palette: PaletteApp; panda: boolean; /** Base absoluta de los íconos locales (`data-icons`), o `null` si la app no la declaró. */ icons: string | null; /** De dónde salió cada valor: la config guardada del usuario o la inicial de la app. */ origen: { theme: 'usuario' | 'default'; palette: 'usuario' | 'default'; panda: 'usuario' | 'default' }; };

/**
 * attrs.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 *
 * Los catálogos cerrados (intent / tone / button-shape / media-shape) NO se
 * copian aquí: el schema los deriva de la constante viva del core
 * (`core/attrs.ts`), de modo que el tipo no puede quedarse atrás si el core
 * añade un valor.
 */

const StyleAttrDefSchema = z.union([z.string(), z.object({
  prop: z.string(),
  onlyColorValues: z.boolean().optional(),
})]);
export type StyleAttrDef = z.infer<typeof StyleAttrDefSchema>;

const StyleAttrMapSchema = z.record(z.string(), StyleAttrDefSchema);
export type StyleAttrMap = z.infer<typeof StyleAttrMapSchema>;

/** Base que `withStyleAttrs` acepta: el molde `IswcElement` o cualquier constructor de `HTMLElement` (patrón mixin de TS: `any[]`). */
// deno-lint-ignore no-explicit-any
export type Constructor = new (...args: any[]) => HTMLElement;

// ── intent.schemas ──
/**
 * intent.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * Intenciones semánticas (atributo `color`): el catálogo vivo del core
 * (`INTENT_VALUES`), no una copia.
 */
const IntentSchema = z.enum(INTENT_VALUES);
export type Intent = z.infer<typeof IntentSchema>;

// ── tone.schemas ──
/**
 * tone.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * Niveles de relleno (atributo `variant`): el catálogo vivo del core
 * (`TONE_VALUES`), no una copia.
 */
const ToneSchema = z.enum(TONE_VALUES);
export type Tone = z.infer<typeof ToneSchema>;

// ── button-shape.schemas ──
/**
 * button-shape.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * Contornos del botón (atributo `shape`): el catálogo vivo del core
 * (`BUTTON_SHAPE`), no una copia.
 */
const ButtonShapeSchema = z.enum(BUTTON_SHAPE);
export type ButtonShape = z.infer<typeof ButtonShapeSchema>;

// ── media-shape.schemas ──
/**
 * media-shape.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * Recorte visual de media (atributo `shape`): el catálogo vivo del core
 * (`MEDIA_SHAPE`), no una copia.
 */
const MediaShapeSchema = z.enum(MEDIA_SHAPE);
export type MediaShape = z.infer<typeof MediaShapeSchema>;

/**
 * Contratos de `cargar-controllers.ts` (W54: los tipos viven en `schemas.ts`).
 *
 * Lo que sirve el API es el endpoint `GET {api}/public-controllers` de DER: un manifiesto (la
 * versión + el núcleo + un módulo ESM por plugin) y los módulos, que llevan el hash de su
 * contenido en el nombre. El kit los carga, los cachea por versión y avisa cuando la versión
 * cambia en caliente.
 */

/** Una ruta irregular de un módulo (la que expone `call()`). */
export const ZRouteControllers = z.object({ metodo: z.string(), path: z.string(), publica: z.boolean() });
/** Una op de un módulo: si quedó como método (`emitido`) y qué le faltó para poder emitirse. */
export const ZOpControllers = z.object({ nombre: z.string(), path: z.string(), emitido: z.boolean(), falta: z.array(z.string()).optional() });
/** Un módulo ESM que sirve el API: su nombre y su URL con el hash del contenido. */
export const ZModuleControllers = z.object({
  nombre: z.string().min(1),
  url: z.string().min(1),
  tipos: z.string().optional(),
  etag: z.string().optional(),
  bytes: z.number().optional(),
  entidades: z.array(z.string()).optional(),
  routes: z.array(ZRouteControllers).optional(),
  ops: z.array(ZOpControllers).optional(),
});
/** El núcleo que sirve el API: el lado cliente de DER + zod (una sola copia, un solo `registry`). */
export const ZNucleoControllers = z.object({
  url: z.string().min(1),
  etag: z.string().optional(),
  bytes: z.number().optional(),
  der: z.string().optional(),
  zod: z.string().optional(),
});
/** El manifiesto de `GET {api}/public-controllers`: la versión del servidor, el núcleo y los módulos. */
export const ZManifiestoControllers = z.looseObject({
  version: z.string().min(1),
  generado: z.string().optional(),
  basePath: z.string().optional(),
  core: ZNucleoControllers,
  modulos: z.array(ZModuleControllers),
});

/** El manifiesto ya validado. */
export type ManifiestoControllers = z.infer<typeof ZManifiestoControllers>;
/** Un módulo del manifiesto, ya validado. */
export type ModuleControllers = z.infer<typeof ZModuleControllers>;

/** Un método de un controller de cliente: lo que devuelve el API (la lista, uno, el resultado de una op). */
export type MethodControllers = (...args: unknown[]) => Promise<unknown>;

/** Un controller de cliente (uno por entidad): sus métodos (`list`, `get`, `query`, …). */
export type ClienteEntidadControllers = { /** El listado de la entidad. */ list: (...args: unknown[]) => Promise<unknown>; /** Una fila por su pk. */ get: (...args: unknown[]) => Promise<unknown>; /** El listado con filtro, paginación y relaciones. */ query: (...args: unknown[]) => Promise<unknown>; /** Los demás métodos del controller (los que el API publica). */ [clave: string]: unknown; };

/** El cliente que devuelve `crear()` de un módulo: lo mismo que `createClient` de DER. */
export type ClienteControllers = { /** Un controller por entidad (por su nombre en plural). */ controllers: Record<string, ClienteEntidadControllers>; /** Llama a una ruta irregular o a una op. */ call: (...args: unknown[]) => Promise<unknown>; /** Pide al API (ruta y opciones de `fetch`). */ request: (...args: unknown[]) => Promise<unknown>; /** Fija el token de sesión. */ setToken: (...args: unknown[]) => unknown; /** Las cabeceras que manda el cliente (con el token). */ headers: (...args: unknown[]) => unknown; /** Lo que el cliente sabe de sí (estado). */ state: Record<string, unknown>; /** La configuración con la que se creó. */ cfg: Record<string, unknown>; [clave: string]: unknown; };

/** La forma mínima que se valida de un cliente (lo que se usa para no creerse nada). */
const ZClienteBase = z.looseObject({ controllers: z.record(z.string(), z.unknown()) });

/** El cliente de un módulo, validado: si no tiene `controllers`, no es un cliente. */
export const ZClienteControllers = z.custom<ClienteControllers>((v) => ZClienteBase.safeParse(v).success, {
  message: 'el módulo no devolvió un cliente de controllers',
});

/** La función `crear(config)` que exporta cada módulo. */
export type CreateModuleControllers = (config: unknown) => unknown;

/** Un módulo ESM ya importado: su `crear` validado. */
export const ZModuleESM = z.object({
  create: z.custom<CreateModuleControllers>((v) => typeof v === 'function', { message: 'el módulo no exporta `crear`' }),
});

/** La configuración que se pasa a `crear()` de cada módulo (lo mismo que acepta `createClient`). */
export type ConfigClienteControllers = { /** La base del API (la que se cargó el manifiesto). */ baseUrl?: string; /** El token de sesión (lo pone el front: el módulo no lleva sesión). */ token?: string | null; /** Cabeceras extra. */ headers?: Record<string, string>; /** El `fetch` a usar (por defecto el del navegador). */ fetch?: typeof fetch; /** Se llama cuando el API devuelve un token nuevo. */ onToken?: (token: string) => void; /** Se llama cuando una petición falla. */ onFail?: (error: unknown) => void; };

/** Un módulo cargado: su nombre, su URL (con el hash) y cómo conectar con él. */
export type ModuleCargadoControllers = { /** El nombre del módulo (el del plugin, o `dominio` para las entidades del consumidor). */ nombre: string; /** La URL con el hash del contenido: si la versión cambia, cambia la URL. */ url: string; /** La versión del API con la que se cargó. */ version: string; /** Crea el cliente del módulo (con la config que le pase la app). */ conectar: (config?: ConfigClienteControllers) => ClienteControllers; };

/** Lo que se avisa cuando la versión del API cambia en caliente. */
export type VersionControllersEvent = { /** La base del API. */ api: string; /** La versión nueva. */ version: string; /** La versión anterior (la que estaba cargada). */ previous: string | null; /** Los módulos de la versión nueva. */ modulos: Record<string, ModuleCargadoControllers>; };

/** Lo que devuelve `cargarControllers`: los módulos cargados y cómo conectar con ellos. */
export type ControllersLoaded = { /** La base del API. */ api: string; /** La versión del API que está cargada. */ version: string; /** Los módulos, por nombre. */ modulos: Record<string, ModuleCargadoControllers>; /** Conecta con un módulo (lanza si el módulo no existe). */ conectar: (nombre: string, config?: ConfigClienteControllers) => ClienteControllers; /** Recarga el manifiesto y, si la versión cambió, vuelve a cargar los módulos. */ recargar: () => Promise<ControllersLoaded>; /** Empieza a vigilar la versión (cada `ms` revalida el manifiesto). */ vigilar: (ms: number) => void; /** Deja de vigilar. */ parar: () => void; };

/** Las opciones de `cargarControllers`. */
export type LoadControllersOptions = { /** Los módulos a cargar (por defecto, todos los del manifiesto). */ modulos?: string[]; /** La configuración que se pasa a `crear()` de cada módulo. */ config?: ConfigClienteControllers; /** Se llama cuando la versión cambia en caliente (además del evento `iswc:controllers-version`). */ alCambiarVersion?: (evento: VersionControllersEvent) => void; /** Cada cuántos milisegundos se revalida el manifiesto (0 = no se vigila; por defecto, no). */ revalidarMs?: number; /** El `fetch` a usar (por defecto, el del navegador). */ fetch?: typeof fetch; };

/** Zod de lo que se guarda en la caché por versión (en memoria y en `sessionStorage`). */
export const ZCacheControllers = z.object({
  version: z.string(),
  modulos: z.record(z.string(), z.object({ nombre: z.string(), url: z.string() })),
});

/** Lo que se guarda en la caché por versión (en memoria y en `sessionStorage`). */
export type CacheControllers = { /** La versión del API. */ version: string; /** Los módulos, por nombre (con su URL). */ modulos: Record<string, { nombre: string; url: string }>; };

/**
 * code-highlight.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const TokenTypeSchema = z.union([z.literal('comment'), z.literal('string'), z.literal('number'), z.literal('keyword'), z.literal('operator'), z.literal('punctuation'), z.literal('tag'), z.literal('tagPunct'), z.literal('attribute'), z.literal('property'), z.literal('function'), z.literal('variable'), z.literal('atom'), z.literal('builtin'), z.literal('type'), z.literal('meta'), z.literal('plain')]);
export type TokenType = z.infer<typeof TokenTypeSchema>;

const TokenSchema = z.object({
  type: TokenTypeSchema,
  text: z.string(),
});
export type Token = z.infer<typeof TokenSchema>;

const HighlightLineSchema = z.object({
  tokens: z.array(TokenSchema),
  lineClass: z.union([z.string(), z.null()]),
  raw: z.string(),
});
export type HighlightLine = z.infer<typeof HighlightLineSchema>;

const HighlightStateSchema = z.object({
  inComment: z.boolean(),
  inHtmlComment: z.boolean(),
  region: z.union([z.literal('script'), z.literal('style'), z.null()]),
  quote: z.union([z.literal('"'), z.literal("'"), z.null()]),
  template: z.boolean(),
  htmlAttr: z.union([z.literal('"'), z.literal("'"), z.null()]),
  htmlAttrMode: z.union([z.literal('json'), z.literal('text'), z.null()]),
  inHtmlTag: z.boolean(),
});
export type HighlightState = z.infer<typeof HighlightStateSchema>;

const TokenizeResultSchema = z.object({
  lines: z.array(HighlightLineSchema),
  state: HighlightStateSchema,
  lang: z.string(),
});
export type TokenizeResult = z.infer<typeof TokenizeResultSchema>;

/**
 * Resultado del escáner de tags HTML: hasta dónde se ha leido la linea y si
 * el tag se cerraba solo (`<br/>`).
 */
const TagInnerSchema = z.object({
  pos: z.number(),
  selfClose: z.boolean(),
});
export type TagInner = z.infer<typeof TagInnerSchema>;

/**
 * code-diff.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const DiffLineKindSchema = z.union([z.literal('commit'), z.literal('header'), z.literal('file'), z.literal('hunk'), z.literal('add'), z.literal('del'), z.literal('stat'), z.literal('total'), z.literal('context'), z.literal('comment'), z.literal('note')]);
export type DiffLineKind = z.infer<typeof DiffLineKindSchema>;

const StatLinePartsSchema = z.object({
  path: z.string(),
  count: z.string(),
  bar: z.string(),
  note: z.string(),
});
export type StatLineParts = z.infer<typeof StatLinePartsSchema>;

const FormatDiffCfgSchema = z.object({
  eol: z.union([z.literal('lf'), z.literal('crlf')]).optional(),
});
export type FormatDiffCfg = z.infer<typeof FormatDiffCfgSchema>;

// ── code-langs.schemas ──
/**
 * code-langs.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
const CodeLangDefSchema = z.object({
  id: z.string(),
  aliases: z.array(z.string()).optional(),
  heavy: z.boolean().optional(),
  load: z.function({ input: [], output: z.promise(z.void()) }).optional(),
  lineClass: z.function({ input: [z.string()], output: z.union([z.string(), z.null()]) }).optional(),
});
export type CodeLangDef = z.infer<typeof CodeLangDefSchema>;

const LanguageSummarySchema = z.object({
  id: z.string(),
  aliases: z.array(z.string()),
  heavy: z.boolean(),
});
export type LanguageSummary = z.infer<typeof LanguageSummarySchema>;

// ── highlight-code.schemas ──
/**
 * highlight-code.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * El `<iswc-code>` de verdad: un `HTMLElement` con la API del editor (`value`,
 * `lang`, `refresh`).
 *
 * `z.intersection` con el elemento real para que el tipo conserve sus
 * miembros (el render los usa: `dataset`, `setAttribute`, `toggleAttribute`…).
 */
const CodeEditorSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
  lang: z.string(),
  refresh: z.function({ input: [], output: z.void() }).optional(),
}));
export type CodeEditor = z.infer<typeof CodeEditorSchema>;

/**
 * tk-color.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const RgbSchema = z.object({
  r: z.number(),
  g: z.number(),
  b: z.number(),
});
export type Rgb = z.infer<typeof RgbSchema>;

/**
 * diagram-grid.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const GridRectSchema = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
});
export type GridRect = z.infer<typeof GridRectSchema>;

const GridPointSchema = z.object({
  x: z.number(),
  y: z.number(),
});
export type GridPoint = z.infer<typeof GridPointSchema>;

/**
 * Región prohibida (rect o polígono). Va ANTES de `CostGridSchema` porque el
 * registro de la rejilla lo referencia.
 */
const ForbiddenRegionSchema = z.object({
  id: z.string(),
  kind: z.union([z.literal('rect'), z.literal('poly')]),
  x: z.number().optional(),
  y: z.number().optional(),
  w: z.number().optional(),
  h: z.number().optional(),
  /** Vértices del polígono: pares `[x, y]`. */
  points: z.array(z.tuple([z.number(), z.number()])).optional(),
  color: z.string().optional(),
  label: z.string().optional(),
});
export type ForbiddenRegion = z.infer<typeof ForbiddenRegionSchema>;

const CostGridSchema = z.object({
  cols: z.number(),
  rows: z.number(),
  grid: z.number(),
  /** Costes por celda: `Infinity` = celda bloqueada. */
  cost: z.custom<Float64Array>(),
  forbidden: z.map(z.string(), ForbiddenRegionSchema).optional(),
});
export type CostGrid = z.infer<typeof CostGridSchema>;

const ExclusionZoneSchema = z.object({
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  label: z.string().optional(),
});
export type ExclusionZone = z.infer<typeof ExclusionZoneSchema>;

const DiagramSideSchema = z.union([z.literal('top'), z.literal('bottom'), z.literal('left'), z.literal('right')]);
export type DiagramSide = z.infer<typeof DiagramSideSchema>;

/**
 * dom-utils.schemas.ts — tipos de `core/dom.ts`.
 */

/** Hijo admitido por `crearNodo`: nodos, texto, o nada (`null`/`undefined`/`false` se omiten). */
export type ChildNode = Node | string | null | undefined | false;

/**
 * icon-loader.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

/**
 * Familia del catálogo de Iconify (`https://api.iconify.design/collections`), aplanada: `count` es el
 * `total` de la API; `author`/`license` son los nombres; `samples`, los íconos de muestra del set.
 */
const IconFamilySchema = z.object({
  prefix: z.string(),
  count: z.number(),
  name: z.string().optional(),
  category: z.string().optional(),
  author: z.string().optional(),
  license: z.string().optional(),
  height: z.number().optional(),
  palette: z.boolean().optional(),
  samples: z.array(z.string()).optional(),
});
export type IconFamily = z.infer<typeof IconFamilySchema>;

/** Catálogo persistido en localStorage (`iswc:icon-catalogo:<clave>`): `{ t: <ms de guardado>, d: <datos> }`, mismo TTL que los SVG. */
export type CatalogoPersistido<T> = { t: number; d: T };

/** Datos de un set en el JSON por lotes de la API (`<set>.json?icons=a,b`): solo lo que se usa para armar el SVG. */
export type LoteIconify = { width?: number; height?: number; left?: number; top?: number; icons?: Record<string, { body: string; width?: number; height?: number; left?: number; top?: number }>; aliases?: Record<string, { parent: string; rotate?: number; hFlip?: boolean; vFlip?: boolean }> };

/**
 * Estado en memoria del resolvedor, compartido en `globalThis.__iswcIcons` por todas las copias del
 * módulo: SVG resueltos (`null` = falló, no se reintenta en la página), fetches en vuelo (uno por
 * ícono) e íconos ya avisados como «falta en local».
 */
export type IconsState = { svg: Map<string, string | null>; inVuelo: Map<string, Promise<string | null>>; avisados: Set<string>; };

/** Formato persistido en localStorage (`iswc:icon:<set>:<nombre>`): `{ t: <ms de guardado>, s: <svg> }` (TTL 15 días). */
const PersistidoSchema = z.object({ t: z.number(), s: z.string() });
export type Persistido = z.infer<typeof PersistidoSchema>;

/**
 * iswc-element.schemas.ts — tipos de `core/iswc-element.ts` (el molde único de los componentes).
 */

/** Lo que el molde lee de la clase concreta (estáticos del componente y alias heredados de `ElementBase`). */
export type IswcElementStatics = { tag: string; css: string; cssHref: string | null; template: HTMLTemplateElement | null; observed: readonly string[]; deps: readonly string[]; shadowInit: ShadowRootInit | null; styleAttrs: StyleAttrMap; observedAttributes: string[]; TEMPLATE?: HTMLTemplateElement | null; __TEMPLATE?: HTMLTemplateElement | null };

/** Lo único que el molde usa del loader global (`globalThis.iswcLoader`) para las dependencias perezosas. */
export type LoaderDeps = { ensure?(tag: string): Promise<unknown> };

/** Constructor que `define()` acepta: un custom element con `static tag`. */
export type ConstructorWithTag = CustomElementConstructor & { tag: string };

/**
 * iswc-form-control.schemas.ts — tipos de `core/iswc-form-control.ts`.
 */

/** Resultado de `validar()`: banderas de `ValidityState` y mensaje (vacío si es válido). */
export type Validez = [flags: ValidityStateFlags, mensaje: string];
/** Valor que el control entrega al `<form>`. */
export type ValueForm = FormDataEntryValue | FormData | null;
/** Control nativo interno cuya validez se refleja (input, textarea, select). */
export type ControlNativo = HTMLElement & { validity?: ValidityState; validationMessage?: string };
/** Eventos que todo control emite por la base (HOW-6): cada `XEventos` de forms los suma con `IswcFormControlEventos & { … }`. */
export type IswcFormControlEvents = { 'iswc-invalid': { message: string } };

/**
 * iswc-reactive.schemas.ts — tipos de `core/iswc-reactive.ts` (propiedades reactivas y plantilla `html`).
 */

/** Conversión atributo ↔ propiedad. */
export type TypeProp = 'str' | 'bool' | 'num' | 'json';
/** Opciones de `@prop`. `attr: false` = solo propiedad; `reflect: false` no escribe el atributo; `vacio` conserva `x=""`. */
export type PropOptions = { attr?: string | false; reflect?: boolean; type?: TypeProp; enum?: readonly string[]; vacio?: boolean };
/** Definición resuelta de una propiedad reactiva (una por campo decorado). */
export type DefProp = { prop: string; attr: string | false; reflect: boolean; type: TypeProp; enum: readonly string[] | null; vacio: boolean; defecto: unknown };
/** Vigía de `@watch`: método a llamar cuando cambie alguna de `props`. */
type Vigia = { props: readonly string[]; metodo: string; wait: boolean };
/** Lo que guardan los decoradores en `Clase[Symbol.metadata]`. */
export type MetaReactiva = { iswcProps?: Record<string, DefProp>; iswcVigias?: readonly Vigia[] };
/** Cambios de un ciclo: nombre de la propiedad → valor anterior. */
export type Cambios = Map<string, unknown>;

/** Contratos de `iswc-storage.ts` (W54: los tipos viven en `schemas.ts`). */

/** Almacén del navegador donde el kit persiste: `localStorage` o `sessionStorage`. */
export type AreaIswc = 'local' | 'session';

/** Resultado de `clearIswcStorage()`: llaves `iswc:` borradas y cachés en memoria vaciadas. */
export type LimpiezaIswc = { /** Llaves borradas de localStorage (con su prefijo `iswc:`). */ local: string[]; /** Llaves borradas de sessionStorage (con su prefijo `iswc:`). */ session: string[]; /** Cuántas cachés en memoria registradas (`registerMemoryCache`) se vaciaron. */ memorias: number; };

/** Migración de una llave del formato viejo a `iswc:`. */
export type MigracionIswc = { desde: string; hacia: string; /** `false` si la llave nueva ya existía: se conserva la nueva y solo se borra la vieja. */ copiada: boolean; };

/** Estado global compartido por todas las copias del módulo (cada bundle puede traer la suya). */
export type GlobalIswcStorage = { __iswcMemoryCaches?: Set<() => void>; __iswcStorageMigrated?: boolean; localStorage?: Storage; sessionStorage?: Storage; };

/**
 * localize.schemas.ts — tipos de `core/localize.ts`.
 */

/** Un término: texto fijo o función para plural/interpolación. */
export type Termino = string | ((...args: unknown[]) => string);
/** Diccionario de un idioma: clave camelCase → término. */
export type Terminos = Record<string, Termino>;
/** Lo que el observador de idioma necesita de un componente vivo. */
export type Localizable = { solicitarRender(): unknown };
/** Familias de `Intl` memorizadas. */
export type TypeFormat = 'number' | 'date' | 'relative';
/** Formateador devuelto por `formato()` según la familia. */
export type Formateador = Intl.NumberFormat | Intl.DateTimeFormat | Intl.RelativeTimeFormat;

/**
 * notificar.schemas.ts — tipos de `core/notificar.ts` (el aviso multi-canal).
 */

/** Tono del aviso (mismo vocabulario que iswc-toast). */
export type TonoNotice = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Opciones del aviso. */
export type NoticeOptions = { body?: string; tag?: string; tono?: TonoNotice; icon?: string; soloOculta?: boolean; duracion?: number; alClic?: () => void; };

/** Puente nativo opcional (apps empaquetadas). Devuelve true si mostro el aviso. */
export type NotificarNativo = (titulo: string, o: NoticeOptions) => boolean | Promise<boolean>;

/**
 * pan-zoom.schemas.ts — contratos del viewport 2D de `core/pan-zoom.ts` (vista, opciones y controlador).
 */

const PanZoomViewSchema = z.object({
  scale: z.number(),
  x: z.number(),
  y: z.number(),
});
export type PanZoomView = z.infer<typeof PanZoomViewSchema>;

const PanZoomOptionsSchema = z.object({
  minScale: z.number().optional(),
  maxScale: z.number().optional(),
  zoomFactor: z.number().optional(),
  panThresholdPx: z.number().optional(),
  wheelZooms: z.boolean().optional(),
  onChange: z.function({ input: [z.custom<PanZoomView>(() => true)], output: z.void() }).optional(),
  onPanEnd: z.function({ input: [], output: z.void() }).optional(),
});
export type PanZoomOptions = z.infer<typeof PanZoomOptionsSchema>;

const PanZoomControllerSchema = z.object({
  /** Vista actual (escala + desplazamiento). */
  get view(): typeof PanZoomViewSchema { return PanZoomViewSchema; },
  setView: z.function({ input: [z.custom<Partial<PanZoomView>>()], output: z.void() }),
  zoomBy: z.function({ input: [z.number(), z.number().optional(), z.number().optional()], output: z.void() }),
  reset: z.function({ input: [], output: z.void() }),
  apply: z.function({ input: [], output: z.void() }),
  destroy: z.function({ input: [], output: z.void() }),
});
export type PanZoomController = z.infer<typeof PanZoomControllerSchema>;

/**
 * path-turtle.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const TurtleMessageSchema = z.object({
  step: z.union([z.string(), z.number()]),
  path: z.string(),
  color: z.string().optional(),
  groupHue: z.number().optional(),
  log: z.string().optional(),
  /* TODO: member [key: string]: unknown */
});
export type TurtleMessage = z.infer<typeof TurtleMessageSchema>;

const TurtleThemeSchema = z.object({
  accent: z.string(),
  /* TODO: member [key: string]: unknown */
});
export type TurtleTheme = z.infer<typeof TurtleThemeSchema>;

const TurtlePhaseSchema = z.union([z.literal('idle'), z.literal('playing'), z.literal('between'), z.literal('waiting'), z.literal('paused'), z.literal('done')]);

const TurtleStateSchema = z.object({
  idx: z.number(),
  elapsed: z.number(),
  autoElapsed: z.number(),
  phase: TurtlePhaseSchema,
  lastTs: z.number(),
  gapStart: z.number(),
  lastPct: z.number(),
});
export type TurtleState = z.infer<typeof TurtleStateSchema>;

const TurtleReportSchema = z.object({
  playing: z.boolean(),
  idx: z.number(),
  total: z.number(),
  replay: z.number(),
});
export type TurtleReport = z.infer<typeof TurtleReportSchema>;

const TurtleDataOptsSchema = z.object({
  messages: z.array(TurtleMessageSchema).optional(),
  theme: TurtleThemeSchema,
  viewW: z.number().optional(),
  viewH: z.number().optional(),
  autoLoop: z.boolean().optional(),
  onState: z.function({ input: [TurtleReportSchema], output: z.void() }).optional(),
});
export type TurtleDataOpts = z.infer<typeof TurtleDataOptsSchema>;

const TurtleMeasureSchema = z.object({
  m: TurtleMessageSchema,
  len: z.number(),
  dur: z.number(),
});
export type TurtleMeasure = z.infer<typeof TurtleMeasureSchema>;

/**
 * plantilla.schemas.ts — tipos de `core/plantilla.ts` (plantilla `html` y sus partes).
 */

/** Resultado de `html\`…\``: el literal (clave de caché) y sus valores; `svg` = se parsea en el espacio SVG. */
export type Result = { s: TemplateStringsArray; v: readonly unknown[]; svg: boolean };
/** Lista con clave de `repetir()`. */
export type Repeticion = { repeat: true; items: readonly unknown[]; clave: (item: unknown, i: number) => unknown; plantilla: (item: unknown, i: number) => Result };
/** Tipo de parte: hijo, atributo, booleano, propiedad o evento. */
export type TypePart = 'h' | 'a' | '?' | '.' | '@';
/** Parte de una plantilla preparada: índice del valor, posición del nodo en el recorrido, tipo y nombre. */
export type DescPart = { i: number; nodo: number; tipo: TypePart; nombre: string };
/** Plantilla preparada una vez por literal. */
export type Preparada = { t: HTMLTemplateElement; partes: readonly DescPart[] };
/** Instancia viva de una plantilla: rango [inicio, fin] en el DOM y sus partes. */
export type Instancia = { s: TemplateStringsArray; inicio: Comment; fin: Comment; partes: PartViva[] };
/** Parte viva: el nodo, el último valor, el contenido actual (si es hijo) y el anfitrión de los eventos. */
export type PartViva = { d: DescPart; el: Node; ultimo: unknown; text: Text | null; sub: Instancia | null; list: Instancia[] | null; claves: Map<unknown, Instancia> | null; host: unknown };

/**
 * position.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const PlacementSchema = z.union([z.literal('top'), z.literal('top-start'), z.literal('top-end'), z.literal('bottom'), z.literal('bottom-start'), z.literal('bottom-end'), z.literal('left'), z.literal('left-start'), z.literal('left-end'), z.literal('right'), z.literal('right-start'), z.literal('right-end')]);
export type Placement = z.infer<typeof PlacementSchema>;

/**
 * Ancla del popup: un elemento real del DOM o un elemento virtual (el de
 * los menus flotantes, que solo necesita poder medirse).
 *
 * `z.custom` con el tipo real del navegador: el schema no valida nada en
 * runtime (es un contenedor de tipo), pero el tipo que sale de aqui es el que
 * usan `computePosition` y los componentes.
 */
const AnchorLikeSchema = z.union([
  z.custom<Element>(),
  z.object({
    getBoundingClientRect: z.function({ input: [], output: z.custom<DOMRect>() }),
  }),
]);
export type AnchorLike = z.infer<typeof AnchorLikeSchema>;

const RectSchema = z.object({
  top: z.number(),
  left: z.number(),
  right: z.number(),
  bottom: z.number(),
  width: z.number(),
  height: z.number(),
  x: z.number(),
  y: z.number(),
});
export type Rect = z.infer<typeof RectSchema>;

const SizeSchema = z.object({
  width: z.number(),
  height: z.number(),
});
export type Size = z.infer<typeof SizeSchema>;

const CoordsSchema = z.object({
  top: z.number(),
  left: z.number(),
  placement: z.string(),
});
export type Coords = z.infer<typeof CoordsSchema>;

const BoundarySchema = RectSchema;
export type Boundary = z.infer<typeof BoundarySchema>;

const ArrowOffsetSchema = z.object({
  top: z.string(),
  left: z.string(),
  right: z.string(),
  bottom: z.string(),
});
export type ArrowOffset = z.infer<typeof ArrowOffsetSchema>;

const ComputePositionOptsSchema = z.object({
  anchor: AnchorLikeSchema,
  popupEl: z.custom<HTMLElement>(),
  placement: z.string().optional(),
  distance: z.number().optional(),
  skidding: z.number().optional(),
  flip: z.boolean().optional(),
  flipFallbackPlacements: z.string().optional(),
  flipFallbackStrategy: z.union([z.literal('best-fit'), z.literal('initial')]).optional(),
  flipPadding: z.number().optional(),
  shift: z.boolean().optional(),
  shiftPadding: z.number().optional(),
  autoSize: z.union([z.literal(''), z.literal('horizontal'), z.literal('vertical'), z.literal('both')]).optional(),
  autoSizePadding: z.number().optional(),
  fit: z.boolean().optional(),
  boundary: z.union([z.literal('viewport'), z.literal('scroll')]).optional(),
  strategy: z.union([z.literal('absolute'), z.literal('fixed')]).optional(),
  arrow: z.boolean().optional(),
  arrowSize: z.number().optional(),
  arrowPadding: z.number().optional(),
  arrowPlacement: z.string().optional(),
});
export type ComputePositionOpts = z.infer<typeof ComputePositionOptsSchema>;

const ComputePositionResultSchema = z.object({
  top: z.number(),
  left: z.number(),
  viewportTop: z.number(),
  viewportLeft: z.number(),
  placement: z.string(),
  strategy: z.string(),
  availableWidth: z.union([z.number(), z.null()]),
  availableHeight: z.union([z.number(), z.null()]),
  arrow: z.union([ArrowOffsetSchema, z.null()]),
  anchor: RectSchema,
  popupSize: SizeSchema,
});
export type ComputePositionResult = z.infer<typeof ComputePositionResultSchema>;

// ── popup-dismiss.schemas ──
/**
 * popup-dismiss.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
const PopupDismissOptionsSchema = z.object({
  onEscape: z.function({ input: [], output: z.void() }).optional(),
  onKeydown: z.function({ input: [z.custom<KeyboardEvent>()], output: z.void() }).optional(),
  onOutside: z.function({ input: [], output: z.void() }).optional(),
  onReposition: z.function({ input: [], output: z.void() }).optional(),
  onScroll: z.function({ input: [z.custom<Event>()], output: z.void() }).optional(),
  scrollLock: z.boolean().optional(),
  lockScroll: z.boolean().optional(),
});
export type PopupDismissOptions = z.infer<typeof PopupDismissOptionsSchema>;

// ── capas.schemas ──
/** Opciones de `abrirCapaModal`: cómo se cierra (Escape, clic fuera) y qué recibe el foco al abrir. */
export type LayerModalOptions = { cerrar: (origen: 'escape' | 'fuera') => void; inicial?: HTMLElement | null; contenedor?: HTMLElement | null; inertizar?: boolean };
/** Una capa de la pila: modal (inert + trampa) o flotante (solo orden de Escape). */
export type Layer = { host: HTMLElement; modal: boolean; cerrar: ((origen: 'escape' | 'fuera') => void) | null; contenedor: HTMLElement | null; previo: Element | null; inertes: Element[]; liberados: Element[] };

/**
 * prefs.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

/** Entrada individual: objeto plano `{ clave: valor }`. */
const PrefsEntrySchema = z.record(z.string(), z.unknown());
export type PrefsEntry = z.infer<typeof PrefsEntrySchema>;

/**
 * Forma del root de prefs: `tag -> clave -> entrada`.
 *
 * El valor de cada entrada es libre (`unknown`): cada componente guarda en su
 * slot lo que necesita (un scroll, un snapshot de grid, un flag…).
 */
const PrefsRootSchema = z.record(z.string(), z.record(z.string(), PrefsEntrySchema));
export type PrefsRoot = z.infer<typeof PrefsRootSchema>;

const ClearAllPrefsResultSchema = z.object({
  cleared: z.boolean(),
  tags: z.array(z.string()),
});
export type ClearAllPrefsResult = z.infer<typeof ClearAllPrefsResultSchema>;

// ── scroll-memory.schemas ──
/**
 * scroll-memory.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
const RestorePolicySchema = z.union([z.literal('reload'), z.literal('always')]);
export type RestorePolicy = z.infer<typeof RestorePolicySchema>;

const ScrollMemoryOptsSchema = z.object({
  tag: z.string(),
  restorePolicy: RestorePolicySchema.optional(),
});
export type ScrollMemoryOpts = z.infer<typeof ScrollMemoryOptsSchema>;

/**
 * props-element.schemas.ts — tipos de `core/props-element.ts`.
 */

/** Lo único que la base necesita del esquema Zod del componente. */
export type SchemaProps = { safeParse(valor: unknown): { success: true; data: unknown } | { success: false; error: unknown } };

/**
 * tk-icon-inline.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ResolvedIconTokenSchema = z.object({
  iconId: z.string(),
  hue: z.number().optional(),
  size: z.number().optional(),
  color: z.string().optional(),
  attrs: z.record(z.string(), z.string()),
});
export type ResolvedIconToken = z.infer<typeof ResolvedIconTokenSchema>;

const SvgIconGroupOptsSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  size: z.number().optional(),
  hue: z.number().optional(),
  color: z.string().optional(),
  fallback: z.string().optional(),
});
export type SvgIconGroupOpts = z.infer<typeof SvgIconGroupOptsSchema>;

/**
 * Icono con fondo (insignia): `bg` circular, rectangular o redondeado, con
 * color propio o el del icono y alpha (por defecto translúcido). `size` es
 * el lado del fondo; el icono ocupa ~62 %.
 */
const SvgIconBadgeOptsSchema = z.object({
  cx: z.number(),
  cy: z.number(),
  size: z.number().optional(),
  color: z.string().optional(),
  hue: z.number().optional(),
  bg: z.enum(['circle', 'rect', 'round', 'none']).optional(),
  bgColor: z.string().optional(),
  bgAlpha: z.number().optional(),
  fallback: z.string().optional(),
});
export type SvgIconBadgeOpts = z.infer<typeof SvgIconBadgeOptsSchema>;

const IconInlineOptsSchema = z.object({
  size: z.union([z.string(), z.number()]).optional(),
  className: z.string().optional(),
  hue: z.number().optional(),
  attrs: z.record(z.string(), z.string()).optional(),
});
export type IconInlineOpts = z.infer<typeof IconInlineOptsSchema>;

const IconHtmlRenderSchema = z.string();
export type IconHtmlRender = z.infer<typeof IconHtmlRenderSchema>;

const IconRunSchema = z.union([z.object({
  kind: z.literal('text'),
  text: z.string(),
}), z.object({
  kind: z.literal('icon'),
  token: ResolvedIconTokenSchema,
})]);
export type IconRun = z.infer<typeof IconRunSchema>;

const LeadingIconSchema = z.object({
  iconId: z.string(),
  hue: z.union([z.number(), z.undefined()]),
  color: z.string().optional(),
  size: z.number().optional(),
  rest: z.string(),
});
export type LeadingIcon = z.infer<typeof LeadingIconSchema>;

/**
 * `<g class="tk-svg-icon">` con la promesa de carga del icono colgada de `Symbol.for('iswc.svgIconReady')`
 * (la lee `svgIconsReady`). Clave `Symbol.for` y no un WeakMap: cada bundle inlinea su copia del módulo.
 */
export type SvgIconWithPromesa = SVGGElement & { [clave: symbol]: Promise<void> | undefined };

// ── tk-rich-text.schemas ──
/**
 * tk-rich-text.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
const RichTextSegmentSchema = z.object({
  type: z.union([z.literal('html'), z.literal('text')]),
  value: z.string(),
});
export type RichTextSegment = z.infer<typeof RichTextSegmentSchema>;

/**
 * tree-layout.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const RawNodeSchema = z.object({
  id: z.union([z.string(), z.number()]),
  parent: z.union([z.string(), z.number(), z.null()]).optional(),
  children: z.never().optional(),
  /* TODO: member [key: string]: unknown */
});
export type RawNode = z.infer<typeof RawNodeSchema>;

// Recursivo con getter (patrón de Zod 4): una referencia directa a sí mismo hace que TS infiera `any`.
const TreeNodeSchema = z.object({
  id: z.string(),
  parent: z.union([z.string(), z.number(), z.null()]).optional(),
  synthetic: z.boolean().optional(),
  get children(): z.ZodArray<typeof TreeNodeSchema> { return z.array(TreeNodeSchema); },
});
export type TreeNode = z.infer<typeof TreeNodeSchema>;

/**
 * Nodo del árbol que arma `buildTree` a partir de nodos crudos `T`: conserva los campos
 * del crudo (opcionales, porque la raíz sintética `__root__` no los trae), normaliza `id`
 * a string y anida `children` del mismo tipo.
 */
export type TreeNodeOf<T extends RawNode> = Partial<Omit<T, 'id' | 'parent' | 'children'>> & TreeNode & { children: TreeNodeOf<T>[] };

/** Medida de un nodo (ancho/alto) para los layouts de árbol. */
export type TreeMeasureOf<N> = (node: N) => { w: number; h: number };

const TreeMeasureSchema = z.function({ input: [TreeNodeSchema], output: z.object({
  w: z.number(),
  h: z.number(),
}) });
export type TreeMeasure = z.infer<typeof TreeMeasureSchema>;

const LayoutEntrySchema = z.object({
  id: z.string(),
  depth: z.number(),
  w: z.number(),
  h: z.number(),
  get children(): z.ZodArray<typeof LayoutEntrySchema> { return z.array(LayoutEntrySchema); },
  extent: z.number(),
  childrenExtent: z.number(),
  crossStart: z.number(),
  leaves: z.number().optional(),
  angle: z.number().optional(),
});
export type LayoutEntry = z.infer<typeof LayoutEntrySchema>;

const LayoutTreeOptsSchema = z.object({
  direction: z.union([z.literal('LR'), z.literal('RL'), z.literal('TB'), z.literal('BT')]).optional(),
  levelGap: z.number().optional(),
  siblingGap: z.number().optional(),
  measure: TreeMeasureSchema.optional(),
});
export type LayoutTreeOpts = z.infer<typeof LayoutTreeOptsSchema>;

const PositionedTreeNodeSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  depth: z.number(),
});
export type PositionedTreeNode = z.infer<typeof PositionedTreeNodeSchema>;

const LayoutTreeResultSchema = z.object({
  nodes: z.array(PositionedTreeNodeSchema),
  width: z.number(),
  height: z.number(),
});
export type LayoutTreeResult = z.infer<typeof LayoutTreeResultSchema>;

const LayoutRadialOptsSchema = z.object({
  radiusStep: z.number().optional(),
  measure: TreeMeasureSchema.optional(),
});
export type LayoutRadialOpts = z.infer<typeof LayoutRadialOptsSchema>;

const LayoutRadialResultSchema = z.object({
  nodes: z.array(PositionedTreeNodeSchema),
  width: z.number(),
  height: z.number(),
  cx: z.number(),
  cy: z.number(),
});
export type LayoutRadialResult = z.infer<typeof LayoutRadialResultSchema>;

const SquarifyItemSchema = z.object({
  id: z.union([z.string(), z.number()]),
  value: z.number(),
});
export type SquarifyItem = z.infer<typeof SquarifyItemSchema>;

const SquarifyResultSchema = z.object({
  id: z.union([z.string(), z.number()]),
  value: z.number(),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
});
export type SquarifyResult = z.infer<typeof SquarifyResultSchema>;

/** Contratos de `url-corta.ts` (W54: los tipos viven en `schemas.ts`). */

/** Los estados que puede tener un enlace corto para quien lo abre. */
export type UrlCortaState = 'activo' | 'anulado' | 'usado' | 'vencido' | 'inexistente' | 'error';

/** El enlace corto detectado en el fragmento: su tipo (opcional, va delante) y su código. */
export type FragmentoUrlCorta = { /** El tipo del enlace (`pago`, `login`…), o `null` si el fragmento no lo lleva. */ tipo: string | null; /** El código público del enlace (base 62). */ codigo: string; };

/** Lo que se sabe de un enlace corto después de preguntar al server. */
export type UrlCortaResult = { /** El estado del enlace. */ estado: UrlCortaState; /** El código consultado. */ codigo: string; /** A dónde lleva el enlace (solo si está activo). */ destino: string | null; /** La URL del server que resuelve el enlace (la redirección). */ url: string | null; /** Si el enlace es de un solo uso (se gasta al abrirlo). */ unSoloUso: boolean; };

/** El texto que se muestra para un estado: el título y la explicación. */
export type TextUrlCorta = { titulo: string; text: string; };

/** Los textos por estado que una app puede cambiar. */
export type TextsUrlCorta = Partial<Record<UrlCortaState, TextUrlCorta>>;

/** Opciones de la utilidad. */
export type UrlCortaOptions = { /* URL base del server de la app (la que resuelve los enlaces cortos: `<server>/url/<código>`). Si no se declara, se toma de `data-url-server` del `<html>`. */ server?: string; /** Cabeceras extra al preguntar al server (p. ej. `authorization`). */ headers?: Record<string, string>; /** `credentials` de la petición al server (por defecto `omit`). */ credentials?: RequestCredentials; /** Dónde se pinta el estado cuando el enlace no se puede seguir (por defecto, el `<body>`). */ contenedor?: HTMLElement; /** Textos del estado, por estado (si faltan, los del kit, traducidos). */ textos?: TextsUrlCorta; };


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `ThemeApp` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TemaApp = ThemeApp;

/**
 * @deprecated Renombrado a `PaletteApp` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type PaletaApp = PaletteApp;

/**
 * @deprecated Renombrado a `ValueCfgApp` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ValorCfgApp = ValueCfgApp;

/**
 * @deprecated Renombrado a `InitAppOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesInitApp = InitAppOptions;

/**
 * @deprecated Renombrado a `IconsApp` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type IconosApp = IconsApp;

/**
 * @deprecated Renombrado a `InitAppState` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type EstadoInitApp = InitAppState;

/**
 * @deprecated Renombrado a `ZRouteControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ZRutaControllers = ZRouteControllers;

/**
 * @deprecated Renombrado a `ZModuleControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ZModuloControllers = ZModuleControllers;

/**
 * @deprecated Renombrado a `ModuleControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ModuloControllers = ModuleControllers;

/**
 * @deprecated Renombrado a `MethodControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type MetodoControllers = MethodControllers;

/**
 * @deprecated Renombrado a `CreateModuleControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type CrearModuloControllers = CreateModuleControllers;

/**
 * @deprecated Renombrado a `ZModuleESM` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ZModuloESM = ZModuleESM;

/**
 * @deprecated Renombrado a `ModuleCargadoControllers` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ModuloCargadoControllers = ModuleCargadoControllers;

/**
 * @deprecated Renombrado a `VersionControllersEvent` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type EventoVersionControllers = VersionControllersEvent;

/**
 * @deprecated Renombrado a `ControllersLoaded` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ControladoresCargados = ControllersLoaded;

/**
 * @deprecated Renombrado a `LoadControllersOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesCargarControllers = LoadControllersOptions;

/**
 * @deprecated Renombrado a `ChildNode` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type HijoNodo = ChildNode;

/**
 * @deprecated Renombrado a `IconsState` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type EstadoIconos = IconsState;

/**
 * @deprecated Renombrado a `ConstructorWithTag` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ConstructorConTag = ConstructorWithTag;

/**
 * @deprecated Renombrado a `ValueForm` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ValorFormulario = ValueForm;

/**
 * @deprecated Renombrado a `IswcFormControlEvents` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type IswcFormControlEventos = IswcFormControlEvents;

/**
 * @deprecated Renombrado a `TypeProp` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TipoProp = TypeProp;

/**
 * @deprecated Renombrado a `PropOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesProp = PropOptions;

/**
 * @deprecated Renombrado a `TypeFormat` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TipoFormato = TypeFormat;

/**
 * @deprecated Renombrado a `TonoNotice` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TonoAviso = TonoNotice;

/**
 * @deprecated Renombrado a `NoticeOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesAviso = NoticeOptions;

/**
 * @deprecated Renombrado a `Result` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type Resultado = Result;

/**
 * @deprecated Renombrado a `TypePart` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TipoParte = TypePart;

/**
 * @deprecated Renombrado a `DescPart` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type DescParte = DescPart;

/**
 * @deprecated Renombrado a `PartViva` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ParteViva = PartViva;

/**
 * @deprecated Renombrado a `PopupDismissOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type PopupDismissOpciones = PopupDismissOptions;

/**
 * @deprecated Renombrado a `LayerModalOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesCapaModal = LayerModalOptions;

/**
 * @deprecated Renombrado a `Layer` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type Capa = Layer;

/**
 * @deprecated Renombrado a `SchemaProps` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type EsquemaProps = SchemaProps;

/**
 * @deprecated Renombrado a `SvgIconWithPromesa` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type SvgIconConPromesa = SvgIconWithPromesa;

/**
 * @deprecated Renombrado a `UrlCortaState` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type EstadoUrlCorta = UrlCortaState;

/**
 * @deprecated Renombrado a `UrlCortaResult` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ResultadoUrlCorta = UrlCortaResult;

/**
 * @deprecated Renombrado a `TextUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TextoUrlCorta = TextUrlCorta;

/**
 * @deprecated Renombrado a `TextsUrlCorta` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type TextosUrlCorta = TextsUrlCorta;

/**
 * @deprecated Renombrado a `UrlCortaOptions` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type OpcionesUrlCorta = UrlCortaOptions;
