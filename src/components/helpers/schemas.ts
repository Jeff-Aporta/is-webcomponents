// @contexto INDICE.md · src/components/helpers/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/components/helpers`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * floating.schemas.ts — tipos de `<iswc-floating>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type FloatingEventos = { 'iswc-reposition': { placement: string; x: number; y: number }; 'iswc-hover-bridge': { hovering: boolean } };

/**
 * format-bytes.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ByteUnitSchema = z.union([
  z.literal('byte'),
  z.literal('kilobyte'),
  z.literal('megabyte'),
  z.literal('gigabyte'),
  z.literal('terabyte'),
  z.literal('petabyte'),
]);
export type ByteUnit = z.infer<typeof ByteUnitSchema>;

/**
 * format.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const NumberPresetSchema = z.object({
  kind: z.literal('number'),
  opts: z.custom<Intl.NumberFormatOptions>(),
});

const CurrencyPresetSchema = z.object({
  kind: z.literal('currency'),
  digits: z.number(),
  currency: z.string().optional(),
});

const AccountingPresetSchema = z.object({
  kind: z.literal('accounting'),
  digits: z.number(),
  currency: z.string().optional(),
});

const FractionPresetSchema = z.object({
  kind: z.literal('fraction'),
  maxDen: z.number(),
});

const TextPresetSchema = z.object({
  kind: z.literal('text'),
});

const DatePresetSchema = z.object({
  kind: z.literal('date'),
  opts: z.custom<Intl.DateTimeFormatOptions>(),
});

const ExcelPresetSchema = z.union([NumberPresetSchema, CurrencyPresetSchema, AccountingPresetSchema, FractionPresetSchema, TextPresetSchema, DatePresetSchema]);
export type ExcelPreset = z.infer<typeof ExcelPresetSchema>;

const RelativeUnitSchema = z.custom<Intl.RelativeTimeFormatUnit>();
export type RelativeUnit = z.infer<typeof RelativeUnitSchema>;

const NumberFormatKindSchema = z.union([z.literal('decimal'), z.literal('currency'), z.literal('percent'), z.literal('unit'), z.literal('scientific'), z.literal('compact'), z.literal('integer'), z.literal('accounting')]);
export type NumberFormatKind = z.infer<typeof NumberFormatKindSchema>;

const RelativeStyleSchema = z.union([z.literal('long'), z.literal('short'), z.literal('narrow')]);
export type RelativeStyle = z.infer<typeof RelativeStyleSchema>;

const RelativeNumericSchema = z.union([z.literal('always'), z.literal('auto')]);
export type RelativeNumeric = z.infer<typeof RelativeNumericSchema>;

const TextCaseSchema = z.union([z.literal('upper'), z.literal('lower'), z.literal('title'), z.literal('capitalize')]);
export type TextCase = z.infer<typeof TextCaseSchema>;

const FormatTypeSchema = z.union([z.literal('date'), z.literal('number'), z.literal('bytes'), z.literal('relative'), z.literal('text')]);
export type FormatType = z.infer<typeof FormatTypeSchema>;

const FormatBytesOptsSchema = z.object({
  locale: z.string().optional(),
  display: z.union([z.literal('short'), z.literal('long')]).optional(),
  autofit: z.boolean().optional(),
});
export type FormatBytesOpts = z.infer<typeof FormatBytesOptsSchema>;

/**
 * lightbox.preview.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const LightboxLikeSchema = z.intersection(z.custom<HTMLElement>(() => true), z.object({
  show: z.function({ input: [], output: z.void() }),
}));
export type LightboxLike = z.infer<typeof LightboxLikeSchema>;

/**
 * lightbox.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ViewTransformSchema = z.object({
  scale: z.number(),
  x: z.number(),
  y: z.number(),
});
export type ViewTransform = z.infer<typeof ViewTransformSchema>;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type LightboxEventos = { 'iswc-reposition': { x: number; y: number; width: number; height: number }; 'iswc-after-show': undefined; 'iswc-after-hide': undefined };

/**
 * md-editor-api.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const MdEditorApiDocumentSchema = z.object({
  id: z.string().optional(),
  filename: z.string().optional(),
  content: z.string(),
  contentType: z.union([z.literal('text/markdown'), z.literal('text/plain'), z.string()]).optional(),
  updatedAt: z.string().optional(),
  updatedBy: z.string().optional(),
  sizeBytes: z.number().optional(),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
});
export type MdEditorApiDocument = z.infer<typeof MdEditorApiDocumentSchema>;

const IswcMdEditorEndpointsSchema = z.object({
  get: z.string().optional(),
  put: z.string().optional(),
  post: z.string().optional(),
  delete: z.string().optional(),
});

const MdEditorApiConfigSchema = z.object({
  baseUrl: z.string().optional(),
  endpoints: IswcMdEditorEndpointsSchema.optional(),
  headers: z.union([z.record(z.string(), z.string()), z.function({ input: [], output: z.record(z.string(), z.string()) })]).optional(),
  token: z.union([z.string(), z.function({ input: [], output: z.string() })]).optional(),
  fieldMap: z.record(z.string(), z.string()).optional(),
});
export type MdEditorApiConfig = z.infer<typeof MdEditorApiConfigSchema>;

const CanonKeySchema = z.union([z.literal('content'), z.literal('filename'), z.literal('updatedAt'), z.literal('updatedBy'), z.literal('id'), z.literal('sizeBytes'), z.literal('contentType')]);
export type CanonKey = z.infer<typeof CanonKeySchema>;

/** Respuesta del servidor: un objeto plano con las claves del documento. */
export type SrcMap = Record<string, unknown>;

/**
 * md-editor.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const IswcMdEditorDocumentSchema = z.object({
  id: z.string().optional(),
  filename: z.string().optional(),
  content: z.string(),
  contentType: z.string().optional(),
  updatedAt: z.string().optional(),
  updatedBy: z.string().optional(),
  sizeBytes: z.number().optional(),
  meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
});
export type IswcMdEditorDocument = z.infer<typeof IswcMdEditorDocumentSchema>;

const IswcMdEditorApiConfigSchema = z.object({
  baseUrl: z.string().optional(),
  endpoints: z.object({
  get: z.string().optional(),
  put: z.string().optional(),
  post: z.string().optional(),
  delete: z.string().optional(),
}).optional(),
  headers: z.union([z.record(z.string(), z.string()), z.function({ input: [], output: z.record(z.string(), z.string()) })]).optional(),
  token: z.union([z.string(), z.function({ input: [], output: z.string() })]).optional(),
  fieldMap: z.record(z.string(), z.string()).optional(),
});
export type IswcMdEditorApiConfig = z.infer<typeof IswcMdEditorApiConfigSchema>;

const IswcMdEditorActionsSchema = z.object({
  load: z.function({ input: [], output: z.promise(z.union([IswcMdEditorDocumentSchema, z.string()])) }).optional(),
  persist: z.function({ input: [IswcMdEditorDocumentSchema], output: z.promise(z.union([IswcMdEditorDocumentSchema, z.void()])) }).optional(),
  delete: z.function({ input: [IswcMdEditorDocumentSchema], output: z.promise(z.void()) }).optional(),
});
export type IswcMdEditorActions = z.infer<typeof IswcMdEditorActionsSchema>;

const DialogElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  open: z.boolean(),
  show: z.function({ input: [], output: z.void() }),
  hide: z.function({ input: [], output: z.void() }),
  showPopover: z.function({ input: [], output: z.void() }).optional(),
  hidePopover: z.function({ input: [], output: z.void() }).optional(),
}));
export type DialogElement = z.infer<typeof DialogElementSchema>;

/** `<iswc-switch>` del editor. */
const SwitchElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  checked: z.boolean(),
}));
export type SwitchElement = z.infer<typeof SwitchElementSchema>;

/** `<iswc-button>` de copiar. */
const CopyButtonElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type CopyButtonElement = z.infer<typeof CopyButtonElementSchema>;

/** `<iswc-textarea>` del editor. */
const TextareaElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
}));
export type TextareaElement = z.infer<typeof TextareaElementSchema>;

const EditorHistorySchema = z.object({
  past: z.array(z.string()),
  future: z.array(z.string()),
});
export type EditorHistory = z.infer<typeof EditorHistorySchema>;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type MdEditorEventos = { 'iswc-open': Record<string, never>; 'iswc-close': Record<string, never>; 'iswc-load': { document: unknown }; 'iswc-error': { action: 'load' | 'persist' | 'delete'; error: string }; 'iswc-persist': { value: string; document: unknown }; 'iswc-delete': { document: unknown }; 'iswc-download': { filename: string; bytes: number }; 'iswc-change': undefined };

/**
 * md-hydrate.ts — contratos de la carga perezosa de los componentes que pinta el markdown.
 */

/** Lo que md-hydrate usa del loader del kit (`globalThis.iswcLoader`). */
const LoaderLikeSchema = z.object({
  ensure: z.function({ input: [z.string()], output: z.promise(z.boolean()) }),
});
export type LoaderLike = z.infer<typeof LoaderLikeSchema>;

/** Un elemento del árbol pintado (basta su nombre de tag). */
export type NodoMd = { readonly localName: string };

/** El árbol pintado: un ShadowRoot o Element lo cumple. */
export type RaizMd<N extends NodoMd = Element> = {
  querySelector(selectors: string): N | null;
  querySelectorAll(selectors: string): Iterable<N>;
};

/** Vigila nodos y avisa cuando uno se acerca a la pantalla. */
type VigiaMd<N extends NodoMd = Element> = {
  observar(nodo: N): void;
  dejar(nodo: N): void;
  cancelar(): void;
};

/** Crea el vigía; `null` si el entorno no puede vigilar (entonces se carga de una vez). */
export type CrearVigiaMd<N extends NodoMd = Element> = (alVer: (nodo: N) => void) => VigiaMd<N> | null;

/** Hidratación en curso de un render: lo pedido al pintar y la vigilancia de lo que espera a verse. */
export type HidratacionMd = {
  /** Tags pedidos al pintar; resuelve cuando el loader los entrega (los de "en vista" no esperan). */
  listo: Promise<string[]>;
  /** Tags que esperan a entrar en pantalla. */
  enEspera: readonly string[];
  /** Deja de vigilar (nuevo render o el host salió del DOM). */
  cancelar(): void;
};

/**
 * Contratos de los hooks de render de `md-lite` / `<iswc-md-render>`.
 *
 * Cada elemento del markdown se describe con sus datos ya extraídos y pasa por
 * su renderer (si el consumidor definió uno). El renderer devuelve el HTML que
 * se monta; si devuelve `undefined`/`null`, se usa el render estándar. Recibe
 * además `porDefecto()`, el HTML estándar, para envolverlo o retocarlo.
 *
 *   md.renderers = {
 *     image: ({ src, alt }) => `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${alt}"></a>`,
 *     heading: (d, porDefecto) => d.level === 1 ? `<header class="portada">${porDefecto()}</header>` : undefined,
 *   };
 */

export type DatosHeadingMd = { tipo: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; text: string; html: string; id: string };
type DatosParagraphMd = { tipo: 'paragraph'; text: string; html: string };
type DatosImageMd = { tipo: 'image'; src: string; alt: string; title: string };
type DatosLinkMd = { tipo: 'link'; href: string; text: string; html: string; title: string; external: boolean };
type DatosCodeMd = { tipo: 'code'; code: string };
type DatosCodeblockMd = { tipo: 'codeblock'; lang: string; code: string };
type DatosTableMd = {
  tipo: 'table';
  /** Celdas del encabezado (texto markdown tal cual). */
  header: string[];
  /** Matriz de filas × columnas (texto markdown tal cual). */
  rows: string[][];
  /** Alineación por columna: `left` | `center` | `right` | `''`. */
  aligns: string[];
  headerHtml: string[];
  rowsHtml: string[][];
};
export type ItemListaMd = { text: string; html: string; checked: boolean | null };
type DatosListMd = { tipo: 'list'; ordered: boolean; start: number; items: ItemListaMd[] };
type DatosBlockquoteMd = { tipo: 'blockquote'; text: string; html: string };
/** Aviso estilo GitHub: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`. */
export type DatosCalloutMd = { tipo: 'callout'; kind: 'note' | 'tip' | 'important' | 'warning' | 'caution'; title: string; text: string; html: string };
type DatosHrMd = { tipo: 'hr' };
/** Una pestaña de imagen: el `alt` es su nombre. */
export type TabImagenMd = { label: string; src: string; title: string; html: string };
/**
 * Tabs de imágenes: entre dos `---`, solo líneas de imagen (2 o más). Cada imagen es una pestaña y
 * su `alt` el nombre. En markdown plano se lee como separadores con imágenes.
 */
export type DatosTabsMd = { tipo: 'tabs'; tabs: TabImagenMd[] };
type DatosHtmlMd = { tipo: 'html'; html: string };
type DatosDiagramMd = { tipo: 'diagram'; tag: string; json: string };

export type DatosPorTipoMd = {
  heading: DatosHeadingMd;
  paragraph: DatosParagraphMd;
  image: DatosImageMd;
  link: DatosLinkMd;
  code: DatosCodeMd;
  codeblock: DatosCodeblockMd;
  table: DatosTableMd;
  list: DatosListMd;
  blockquote: DatosBlockquoteMd;
  callout: DatosCalloutMd;
  hr: DatosHrMd;
  tabs: DatosTabsMd;
  html: DatosHtmlMd;
  diagram: DatosDiagramMd;
};

export type TipoElementoMd = keyof DatosPorTipoMd;

/** Hook de un tipo: HTML propio, o `undefined`/`null` para el estándar. */
export type RendererMd<K extends TipoElementoMd> = (datos: DatosPorTipoMd[K], porDefecto: () => string) => string | null | undefined;

export type RenderersMd = { [K in TipoElementoMd]?: RendererMd<K> };

export type OpcionesMdLite = {
  renderers?: RenderersMd;
  /**
   * Renders por defecto con componentes del kit (`true`, default): código → `iswc-code` +
   * `iswc-copy-button`, tabla → `iswc-scroller`, aviso → `iswc-callout`, `---` → `iswc-divider`,
   * imagen → `iswc-theme-img`, tarea → `iswc-checkbox`. `false`: HTML plano (superficie editable,
   * que se vuelve a serializar a markdown).
   */
  componentes?: boolean;
  /** Recibe los tags `iswc-*` que introdujeron los renders por defecto (no los de los hooks). */
  tags?: Set<string>;
};

/**
 * md-render.schemas.ts — tipos de `<iswc-md-render>`.
 *
 * Los contratos de los renderers por elemento (`renderers`) viven en `md-lite.schemas.ts` y se
 * re-exportan desde aquí: el consumidor importa un solo módulo de tipos para el componente.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type MdRenderEventos = { 'iswc-input': { value: string }; 'iswc-change': { value: string }; 'iswc-persist': { value: string } };

/**
 * mutation-observer.preview.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

/** `<iswc-code>` del preview. */
const CodeLikeSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  value: z.string(),
  lang: z.string(),
}));
export type CodeLike = z.infer<typeof CodeLikeSchema>;

const DescribePartSchema = z.object({
  cls: z.string(),
  text: z.string(),
});
export type DescribePart = z.infer<typeof DescribePartSchema>;

/**
 * observer.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ObserverTypeSchema = z.union([z.literal('intersection'), z.literal('mutation'), z.literal('resize')]);
export type ObserverType = z.infer<typeof ObserverTypeSchema>;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type ObserverEventos = { 'iswc-intersect': { entry: IntersectionObserverEntry }; 'iswc-mutate': { records: MutationRecord[] }; 'iswc-resize': { entries: ResizeObserverEntry[] } };

/**
 * offscreen-canvas.schemas.ts — tipos de `<iswc-offscreen-canvas>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type OffscreenCanvasEventos = { 'iswc-ready': { offscreen: OffscreenCanvas | null; fallback: boolean } };

/**
 * popover.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

// <iswc-floating> es un HTMLElement con estas props/métodos públicos.
const FloatingElementSchema = z.intersection(z.custom<HTMLElement>(), z.object({
  active: z.boolean(),
  placement: z.string(),
  distance: z.number(),
  skidding: z.number(),
  arrow: z.boolean(),
  strategy: z.string(),
  flip: z.boolean(),
  shift: z.boolean(),
  autoSize: z.union([z.string(), z.boolean()]),
  boundary: z.string(),
  flipFallbackPlacements: z.string(),
  flipFallbackStrategy: z.string(),
  flipPadding: z.number(),
  shiftPadding: z.number(),
  autoSizePadding: z.number(),
  hoverBridge: z.boolean(),
  anchor: z.unknown(),
  reposition: z.function({ input: [], output: z.void() }),
}));
export type FloatingElement = z.infer<typeof FloatingElementSchema>;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type PopoverEventos = { 'iswc-show': undefined; 'iswc-after-show': undefined; 'iswc-hide': undefined; 'iswc-after-hide': undefined };

/**
 * prompt-md.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const BodySegmentSchema = z.union([z.object({
  type: z.literal('text'),
  value: z.string(),
}), z.object({
  type: z.literal('var'),
  name: z.string(),
})]);
export type BodySegment = z.infer<typeof BodySegmentSchema>;

const VarPlaceholderSchema = z.object({
  token: z.string(),
  name: z.string(),
});
export type VarPlaceholder = z.infer<typeof VarPlaceholderSchema>;

/**
 * resize-observer.preview.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ResizeObserverEntryLikeSchema = z.object({
  contentBoxSize: z.array(z.custom<ResizeObserverSize>()).optional(),
  borderBoxSize: z.array(z.custom<ResizeObserverSize>()).optional(),
  contentRect: z.object({
  width: z.number(),
  height: z.number(),
}).optional(),
});
export type ResizeObserverEntryLike = z.infer<typeof ResizeObserverEntryLikeSchema>;

const ResizeDetailSchema = z.object({
  entries: z.array(z.custom<ResizeObserverEntryLike>()).optional(),
});
export type ResizeDetail = z.infer<typeof ResizeDetailSchema>;

const BoxSizeSchema = z.object({
  w: z.union([z.number(), z.null()]),
  h: z.union([z.number(), z.null()]),
});
export type BoxSize = z.infer<typeof BoxSizeSchema>;

/**
 * response-cache.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const CreateResponseCacheOptsSchema = z.object({
  dbName: z.string().optional(),
  storeName: z.string().optional(),
  ttlMs: z.number().optional(),
  timeoutMs: z.number().optional(),
});
export type CreateResponseCacheOpts = z.infer<typeof CreateResponseCacheOptsSchema>;

const ClaveDeInputSchema = z.object({
  app: z.string().optional(),
  metodo: z.string().optional(),
  ruta: z.string().optional(),
  cuerpo: z.unknown().optional(),
  quien: z.string().optional(),
  user: z.string().optional(),
  method: z.string().optional(),
  path: z.string().optional(),
  body: z.unknown().optional(),
});
export type ClaveDeInput = z.infer<typeof ClaveDeInputSchema>;

const CachedRowSchema = z.object({
  clave: z.string(),
  datos: z.unknown(),
  texto: z.string(),
  guardadoEn: z.number(),
});
/** Fila cacheada: la clave, los datos y su texto canonico. */
export type CachedRow<T = unknown> = Omit<z.infer<typeof CachedRowSchema>, 'datos'> & { datos: T };

/** Aviso de "vivo": de donde sale el dato y si cambio respecto al cache. */
type VivoAviso = { origen: 'cache' | 'red'; cambio: boolean };

/** Opciones de `vivo()`: la clave y los callbacks de pintado. */
export type VivoOpts<T = unknown> = {
  key: string;
  pintar?: (datos: T, aviso: VivoAviso) => void;
  onCached?: (datos: T, aviso: VivoAviso) => void;
  onError?: (e: unknown) => void;
};

/**
 * Cache de respuestas (SWR): pinta lo ultimo conocido al instante y
 * repinta solo si la red difiere.
 */
export type ResponseCache = {
  dbName: string;
  storeName: string;
  ttlMs: number;
  canonico: (valor: unknown) => string;
  claveDe: (input?: ClaveDeInput) => string;
  leer: <T = unknown>(clave: string) => Promise<CachedRow<T> | null>;
  guardar: <T = unknown>(clave: string, datos: T) => Promise<boolean>;
  borrar: (clave: string) => Promise<void>;
  invalidar: (coincide: string | ((c: string) => boolean)) => Promise<void>;
  vaciar: () => Promise<void>;
  vivo: <T = unknown>(fetchFresh: () => Promise<T>, opts: VivoOpts<T>) => Promise<T>;
};

/**
 * ui.preview.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */
/**
 * API que `helpers/ui.ts` expone en globalThis (`IswcUi` / `Ui`): la
 * plantilla `html`, el escapador `esc`, `define` y `css`.
 */
export type IswcUiApi = {
  html: (strings: TemplateStringsArray, ...values: unknown[]) => DocumentFragment;
  esc: (s: unknown) => string;
  define: (tag: string, clase: CustomElementConstructor) => void;
  css: (shadow: ShadowRoot, cssText: string) => void;
};

/**
 * ui.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ElChildSchema = z.union([z.custom<Node>(), z.string(), z.null(), z.literal(false), z.literal(true)]);
export type ElChild = z.infer<typeof ElChildSchema>;

const ElAttrsSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null(), z.undefined(), z.function({ input: [z.custom<Event>()], output: z.void() })]));
export type ElAttrs = z.infer<typeof ElAttrsSchema>;

/**
 * Valor marcado como HTML de confianza dentro de `html` (lo marca `raw()`).
 * La clave es un símbolo único que define `helpers/ui.ts`; aqui solo vive
 * el tipo, para que el modulo de schemas no meta `zod` en el bundle.
 */
export type Crudo = { [key: symbol]: string };

const HandlerEntrySchema = z.object({
  evento: z.string(),
  fn: z.function({ input: [z.custom<Event>()], output: z.void() }),
});
export type HandlerEntry = z.infer<typeof HandlerEntrySchema>;

/**
 * wake-lock.schemas.ts — tipos de `<iswc-wake-lock>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type WakeLockEventos = { 'iswc-change': { held: boolean } };
