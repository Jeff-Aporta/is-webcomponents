// @contexto INDICE.md · src/previews/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/previews/_kit`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';
import { type FichaSchema, type SECTION_IDS } from '@jeff-aporta/iswc-base/utils/section-schema.ts';

/**
 * anatomia.schemas.ts — parte de la anatomía en el estándar `iswc-preview/v1`.
 */

/** `scss`: URL de la fuente de estilos del componente; la galería la deriva de su `.json` si falta. */
export const ZAnatomia = z.object({ scss: z.string().min(1).optional() }).strict();
export type Anatomia = z.infer<typeof ZAnatomia>;

/**
 * events.schemas.ts — eventos del componente en el estándar `iswc-preview/v1` (HOW-6).
 */

/** Un evento: nombre, tipo de `detail` (texto del `.schemas.ts`) y si se puede vetar; lo escribe `agents/scripts/sondas/events.ts`. */
export const ZEvent = z.object({ name: z.string().min(1), detail: z.string(), cancelable: z.boolean() }).strict();

/**
 * src/previews/_kit/schemas.ts — Esquema Zod canónico para los JSON de los componentes.
 *
 * Esta es la ÚNICA FUENTE DE VERDAD para la estructura de cada
 * fichero `src/components/.../*.json` (definiciones de preview de componentes bajo
 * el esquema `iswc-preview/v1`). Cada JSON de componente del repo DEBE
 * validar contra `ComponentJsonSchema` (con `.passthrough()` en cada
 * nivel, de modo que toleramos campos propios sin romper el parser).
 *
 * ### Procedencia
 *
 * - `PreviewDefinition` en `src/previews/_kit/schemas.ts` es el contrato TS
 *   de facto para estos JSON. Este fichero expresa el mismo contrato
 *   en Zod para poder ejecutarlo en tiempo de parseo (build, pruebas, auditoría).
 * - Las reglas estructurales de `agents/tests/.audit/motor/validators/json-schema.ts`
 *   son la anterior pasada de validación (escrita a mano); el objetivo de W55 es
 *   unificar todo aquí para que solo haya UNA definición de esquema.
 * - Los campos que aparecen en ficheros JSON reales se inventariaron con
 *   `src/utils/health/meta/w55-discover-json.mjs` (199 ficheros analizados,
 *   198 son iswc-preview/v1 más 1 tema de diagrama que usa un
 *   `$schema`).
 *
 * ### Decisiones de diseño
 *
 * 1. **`.passthrough()` en cada nivel.** Los componentes pueden llevar campos
 *    propios (p. ej. un bloque interno `ficha` generado por el puente
 *    ficha). No queremos romper esos JSON al añadir un campo
 *    nuevo — solo queremos señalar lo que falta o está mal formado.
 *
 * 2. **`html` / `code` / `lede` aceptan string | string[]** porque el
 *    W43 refactor (limpieza de `\n` en JSON) convirtió el texto multi-línea
 *    en arrays de líneas. Los consumidores deben pasar por `asText()`
 *    (en `src/previews/_kit/text-like.ts`) para aplanarlos.
 *
 * 3. **Unión discriminada por `kind`** para `BlockSchema`, de modo que el
 *    el validador exige los campos obligatorios de cada tipo (`table.columns`,
 *    `demo.html`, `code.code`, etc.) sin falsos positivos.
 *
 * 4. **`BlockSchema` es exhaustiva sobre los seis tipos documentados**
 *    (`demo`, `callout`, `code`, `html`, `table`, `lede`). Si aparece un tipo
 *    nuevo en un JSON sin añadirlo aquí, el esquema lo
 *    rechazará con un mensaje claro — exactamente lo que quiere la prueba.
 *
 * 5. **`ComponentJsonSchema.passthrough()`** en la raíz nos deja añadir
 *    campos (p. ej. `ficha`, `examples`, `loads`) sin volver a publicar
 *    el esquema. Compatibilidad hacia adelante por diseño.
 *
 * 6. **`loads?: string[]`** (fase W56) declara los tags `iswc-*`
 *    cuyo módulo/JS necesita de verdad el preview. El render lanza
 *    `L.load(...loads)` (via `loadFor` en `render.ts`) antes de que el
 *    `iswc-demo` se monte para que los tags del HTML del demo se
 *    actualicen. El campo es opcional: los JSON que solo renderizan HTML
 *    en HTML no necesitan declarar nada. Tags que la galería ya
 *    carga como chrome (p. ej. `iswc-demo-section`, `iswc-playground`,
 *    `iswc-icon`, `iswc-button`) **no** deben listarse: el loader ya
 *    los trae como parte del boot. Listar solo los específicos de
 *    este preview que **no** estén en el chrome de la galería.
 *
 * ### Fuera de alcance
 *
 * - Los temas de diagrama (`iswc-diagram-theme/v1`, actualmente solo
 *   `src/components/diagrams/utils/themes/iswc.json`) usan un
 *   `$schema` y otra forma. Los valida la ruta de
 *   tema de diagrama, no `ComponentJsonSchema`.
 */

/* ──────────────────────────────────────────────────────────────────────────
 * Primitives
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * `TextLike` — texto que en el JSON puede venir como string o como array
 * de líneas (W43 refactor). Los consumidores deben pasar por `asText()`
 * para obtener un string único.
 */
export const TextLikeSchema = z.union([z.string(), z.array(z.string())]);

/* ──────────────────────────────────────────────────────────────────────────
 * Control (sub-bloque dentro de un demo.controls[])
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * Una opción dentro de un control `select`. Puede ser un string simple
 * o un objeto {value,label,icon} para selects con icono.
 */
export const SelectOptionSchema = z.union([
  z.string(),
  z
    .object({
      value: z.string(),
      label: z.string(),
      icon: z.string().optional(),
    })
    .passthrough(),
]);

/**
 * Un control declarativo del playground (`controls[]` de un bloque demo).
 * Mínimo: `label` + `prop`. El resto son opcionales según el tipo.
 *
 *   { control: "select", prop: "attr:variant", label: "variant",
 *     options: ["filled","ghost",...] }
 */
export const ControlSchema = z
  .object({
    /** Tipo declarativo (text|select|boolean|number|range|color|json). */
    control: z.string().optional(),
    /** Path de la prop/atributo a aplicar al target (ej. `attr:variant`). */
    prop: z.string().optional(),
    /** Etiqueta visible para el usuario. */
    label: z.string().optional(),
    /** Opciones para `select` (strings u objetos {value,label,icon}). */
    options: z.array(SelectOptionSchema).optional(),
    /** Valor inicial (string). */
    default: z.union([z.string(), z.number(), z.boolean()]).optional(),
    /** Placeholder para inputs de texto. */
    placeholder: z.string().optional(),
    /** Agrupa varios controles bajo una sección visual. */
    group: z.string().optional(),
    /** Min/max/step para controles numéricos. */
    min: z.number().optional(),
    max: z.number().optional(),
    step: z.number().optional(),
  })
  .passthrough();

/* ──────────────────────────────────────────────────────────────────────────
 * Bloques (discriminated union por `kind`)
 * ──────────────────────────────────────────────────────────────────────── */

const DemoBlockSchema = z
  .object({
    kind: z.literal("demo"),
    /** Markup del ejemplo. */
    html: TextLikeSchema,
    /** Selector CSS del target dentro del demo (p. ej. `#btn-play`). */
    target: z.string().optional(),
    /** Controles del playground asociados al demo. */
    controls: z.array(ControlSchema).optional(),
    /** HTML equivalente nativo/ARIA (debajo del demo). */
    equivHtml: TextLikeSchema.optional(),
    /** Nota corta bajo el título de la sección equivalente. */
    equivNote: z.string().optional(),
    /** Markup opcional (p.ej. `<iswc-flowchart>`) que aclara ramas. */
    equivFlow: TextLikeSchema.optional(),
    /** Desactiva el botón "Ver código" del demo-code.js. */
    noCode: z.boolean().optional(),
    contain: z.boolean().optional(),
    heading: z.string().optional(),
  })
  .passthrough();

const CalloutBlockSchema = z
  .object({
    kind: z.literal("callout"),
    html: TextLikeSchema,
    tone: z.string().optional(),
    icon: z.string().optional(),
  })
  .passthrough();

const CodeBlockSchema = z
  .object({
    kind: z.literal("code"),
    code: TextLikeSchema,
    lang: z.string().optional(),
  })
  .passthrough();

const HtmlBlockSchema = z
  .object({
    kind: z.literal("html"),
    html: TextLikeSchema,
  })
  .passthrough();

const TableBlockSchema = z
  .object({
    kind: z.literal("table"),
    columns: z.array(z.string()),
    /** Cada fila es un array de celdas. Cada celda puede ser:
     *   - string (texto plano / HTML ligero)
     *   - array de strings (líneas múltiples, mismo patrón que `html`)
     *   - objeto (típicamente `code-ejemplo` o variantes)
     */
    rows: z.array(z.array(z.union([z.string(), z.array(z.string()), z.record(z.string(), z.unknown())]))),
    /** HTML opcional encima de la tabla. */
    captionHtml: TextLikeSchema.optional(),
    /** Clases extra del `<table>`. */
    className: z.string().optional(),
  })
  .passthrough();

const LedeBlockSchema = z
  .object({
    kind: z.literal("lede"),
    html: TextLikeSchema,
  })
  .passthrough();

/**
 * Unión discriminada por `kind`. Cualquier `kind` no declarado falla el
 * parseo con un mensaje claro — es la señal que el test busca.
 *
 * NOTA: usamos `z.discriminatedUnion` para que el runtime de Zod NO
 * intente parsear la unión completa cuando el `kind` ya no encaja.
 */
export const BlockSchema = z.discriminatedUnion("kind", [
  DemoBlockSchema,
  CalloutBlockSchema,
  CodeBlockSchema,
  HtmlBlockSchema,
  TableBlockSchema,
  LedeBlockSchema,
]);

/* ──────────────────────────────────────────────────────────────────────────
 * Sección (un grupo de bloques con encabezado propio)
 * ──────────────────────────────────────────────────────────────────────── */

/** Una sección del preview (`sections[]`). */
export const SectionSchema = z
  .object({
    /** Ancla única para TOC / scrollspy. */
    id: z.string().min(1),
    /** Título visible (etiqueta del TOC). */
    title: z.string().optional(),
    /** Si true, `title` se inserta como HTML (markup seguro). */
    titleHtml: z.boolean().optional(),
    /** Lede breve (markdown ligero / HTML escapado). */
    lede: TextLikeSchema.optional(),
    /** Elemento contenedor ('section' | 'aside'). */
    as: z.string().optional(),
    /** Clases del contenedor, además de `section`. */
    className: z.string().optional(),
    /** No pintar el <h2> del chrome. */
    hideTitle: z.boolean().optional(),
    /** `role` ARIA opcional. */
    role: z.string().optional(),
    ariaLabel: z.string().optional(),
    ariaLabelledby: z.string().optional(),
    /** Bloques que componen la sección. */
    blocks: z.array(BlockSchema),
  })
  .passthrough();

/* ──────────────────────────────────────────────────────────────────────────
 * Raíz del JSON (componente individual)
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * Marcador de reuso: un componente de una APP (prefijo propio, p. ej. `paty-*`) que es
 * general y se evalúa periódicamente para subirlo al kit (`iswc-*`). Los componentes del
 * kit no lo llevan; lo llevan los candidatos de las apps en su `.json` iswc-preview/v1.
 *
 *   "reuso": { "candidato": "iswc-base", "motivo": "Paginador genérico sin dominio", "propuesta": "iswc-pagination" }
 */
export const ReusoCandidatoSchema = z
  .object({
    /**
     * Destino del reuso: siempre el kit, por su nombre canónico. El nombre histórico NO se acepta como legado (F5a):
     * una app que aún lo tenga corre `agents/scripts/codemods/nomenclatura-iswc-base.mjs --raiz=<app>`.
     */
    candidato: z.literal("iswc-base"),
    /** Por qué es general (qué lo hace útil a otras apps). */
    motivo: z.string().trim().min(10),
    /** Tag propuesto en el kit, si ya se sabe. */
    propuesta: z.string().regex(/^iswc-[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    /** Tag del kit que ya lo cubre en parte, si existe (para fusionar en vez de duplicar). */
    cubre: z.string().regex(/^iswc-[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  })
  .strict();

export type ReusoCandidato = z.infer<typeof ReusoCandidatoSchema>;

/**
 * Definición raíz de un componente (un archivo `src/components/.../*.json`).
 * Esta es la SCHEMA CANÓNICA: todo JSON de demo debe pasar por aquí.
 *
 * `.passthrough()` permite campos extra (ficha bridge, examples, etc.)
 * sin romper la validación.
 */
export const ComponentJsonSchema = z
  .object({
    /** Schema id — siempre "iswc-preview/v1" en JSON reales. */
    $schema: z.string().optional(),
    /** Tag del catálogo (manifest), p. ej. iswc-button. */
    tag: z.string().min(1),
    /** Categoría (carpeta bajo components/). */
    category: z.string().optional(),
    /** Título visible del H2 intro. */
    title: z.string().optional(),
    titleHtml: z.boolean().optional(),
    /** Descripción opcional (texto plano). */
    description: z.string().optional(),
    /** CSS local del preview (string o array de líneas W43). */
    styles: TextLikeSchema.optional(),
    /** Clave remember-scroll de iswc-main. */
    storageKey: z.string().optional(),
    /** Sección «Anatomía»: lo demás sale del componente montado. */
    anatomy: ZAnatomia.optional(),
    /** Eventos del componente, generados desde `declare static events` (agents/scripts/sondas/events.ts). */
    events: z.array(ZEvent).optional(),
    /** Clases extra del `iswc-main` del chrome. */
    mainClass: z.string().optional(),
    /** Clase del contenedor que envuelve todas las secciones. */
    wrapperClass: z.string().optional(),
    /** HTML fijo antes del wrapper. */
    prelude: TextLikeSchema.optional(),
    /** Carga `behaviors/<tag>.js` (mount/unmount). */
    hasBehavior: z.boolean().optional(),
    /** No pintar TOC / panel derecho del split. */
    withoutToc: z.boolean().optional(),
    /** Secciones del componente. */
    sections: z.array(SectionSchema),
    /** Phase W21: presets tipados para `<iswc-examples-carousel>`. */
    examples: z.array(z.record(z.string(), z.unknown())).optional(),
    /**
     * Phase W56: lista de tags `iswc-*` que el loader debe precargar
     * antes de pintar el demo. Típicamente son componentes del kit
     * referenciados en los bloques `demo`/`html` que el chrome de la
     * galería no trae de base. Opcional: si el JSON no declara
     * `loads`, se asume que el render puede proceder sin carga
     * adicional (caso típico: previews con solo HTML nativo, tablas o
     * callouts).
     */
    loads: z.array(z.string()).optional(),
    /** Candidato a subir al kit (solo componentes de apps); ver `ReusoCandidatoSchema`. */
    reuso: ReusoCandidatoSchema.optional(),
    /** Sub-objeto ficha-bridge (sections + exclude + playground). */
    ficha: z
      .object({
        sections: z.record(z.string(), z.unknown()).optional(),
        exclude: z.array(z.string()).optional(),
        playground: z
          .object({
            html: z.string(),
            title: z.string().optional(),
            lede: z.string().optional(),
          })
          .passthrough()
          .optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

/* ──────────────────────────────────────────────────────────────────────────
 * Tipos inferidos (compat con schemas.ts)
 * ──────────────────────────────────────────────────────────────────────── */

export type ComponentJson = z.infer<typeof ComponentJsonSchema>;
export type SectionJson = z.infer<typeof SectionSchema>;
export type BlockJson = z.infer<typeof BlockSchema>;
export type DemoBlockJson = z.infer<typeof DemoBlockSchema>;
export type CodeBlockJson = z.infer<typeof CodeBlockSchema>;
export type TableBlockJson = z.infer<typeof TableBlockSchema>;
export type HtmlBlockJson = z.infer<typeof HtmlBlockSchema>;
export type CalloutBlockJson = z.infer<typeof CalloutBlockSchema>;
export type LedeBlockJson = z.infer<typeof LedeBlockSchema>;
export type ControlJson = z.infer<typeof ControlSchema>;
export type TextLike = z.infer<typeof TextLikeSchema>;

/* ──────────────────────────────────────────────────────────────────────────
 * Tipos derivados (compat con PreviewDefinition de schemas.ts)
 * ──────────────────────────────────────────────────────────────────────── */

/** El `kind` de bloque aceptado por la spec `iswc-preview/v1`. */
export type BlockKind = BlockJson["kind"];

/** Los seis kinds documentados. Útil para tests y para uniones. */
export const BLOCK_KINDS = [
  "demo",
  "callout",
  "code",
  "html",
  "table",
  "lede",
] as const satisfies readonly BlockKind[];

/**
 * Tipos del sistema de previews homogeneizados (JSON + componente común).
 *
 * Contrato:
 * - La ESTRUCTURA es `PreviewDefinition` serializable en JSON (un archivo por tag).
 * - El COMPORTAMIENTO nunca va en el JSON: vive en `behaviors/<tag>.js` (mount/unmount)
 *   o en una clase que extiende IswcComponentPreview. Sin eval / new Function.
 */

export type PreviewBlockKind = 'demo' | 'callout' | 'code' | 'html' | 'table' | 'lede';

/**
 * Texto que en el JSON puede venir como string de una línea o como array
 * de líneas. La refactor W43 (limpieza de `\n` en JSON) convirtió los
 * multi-línea en arrays; los consumidores (render, audit, tests) deben
 * pasar por `asText()` (de `./text-like.ts`) para obtener un string único.
 */
export type PreviewTextLike = string | string[];

export type PreviewDemoBlock = { kind: 'demo'; /** Markup del ejemplo (string HTML estático; el comportamiento se cablea en mount). */ html: PreviewTextLike; /* HTML puro equivalente (sin tags `is-*`): documentación del mapeo mental nativo/ARIA. Se pinta debajo del demo como sección fija. */ equivHtml?: PreviewTextLike; /** Nota corta bajo el título de la sección equivalente. */ equivNote?: string; /* Markup opcional (p. ej. `<iswc-flowchart>…`) que aclara ramas cuando hay varios HTML distintos según el caso. Va debajo del `<pre>` equivalente. */ equivFlow?: PreviewTextLike; /** Desactiva botón "Ver código" de demo-code.js */ noCode?: boolean; contain?: boolean; heading?: string; /** Selector CSS del target dentro del demo (p. ej. `#btn-play`). */ target?: string; /** Controles del playground asociados al demo (los knobs del panel). */ controls?: ControlJson[]; };

export type PreviewCalloutBlock = { kind: 'callout'; html: PreviewTextLike; };

export type PreviewCodeBlock = { kind: 'code'; code: PreviewTextLike; lang?: string; };

export type PreviewHtmlBlock = { kind: 'html'; html: PreviewTextLike; };

export type PreviewCodeEjemploCell = { /** Celda de tabla: disclosure + <iswc-code> copiable. */ kind: 'code-ejemplo'; /** Fuente del snippet (preferir HTML autocontenido). */ code: string; /** Lenguaje de iswc-code (default html). */ lang?: string; /** Texto del summary del disclosure (default "Ejemplo"). */ summary?: string; };

export type PreviewTableCell = string | PreviewCodeEjemploCell;

export type PreviewTableBlock = { kind: 'table'; columns: string[]; rows: PreviewTableCell[][]; /** HTML opcional encima de la tabla */ captionHtml?: string; /** Clases extra del `<table>` (además de `ref`). Ej. `ref--tokens`. */ className?: string; };

export type PreviewLedeBlock = { kind: 'lede'; html: string; };

export type PreviewBlock = | PreviewDemoBlock | PreviewCalloutBlock | PreviewCodeBlock | PreviewHtmlBlock | PreviewTableBlock | PreviewLedeBlock;

export type PreviewSection = { id: string; title: string; /* Si true, title se inserta como HTML (p. ej. `<code>` / `<span>`). Tags CE (`<iswc-*>`, `<paty-*>`) y el resto se escapan a `&lt;…&gt;`. Default: texto (`textContent`). */ titleHtml?: boolean; /* No pintar el <h2> del chrome: el markup de la sección ya trae su propio encabezado. `title` sigue siendo obligatorio porque es la etiqueta del TOC. */ hideTitle?: boolean; /** Elemento contenedor. Default 'section'. */ as?: 'section' | 'aside'; /** Clases del contenedor, además de `section`. */ className?: string; ariaLabel?: string; ariaLabelledby?: string; /* `role` ARIA opcional para la sección. Útil para que secciones con nombre accesible se conviertan en landmark `region` (o cualquier otro rol válido). Si se omite, el navegador deriva el rol implícito del tag (`<section>` / `<aside>`) y solo lo expone como landmark cuando hay `aria-label` o `aria-labelledby` definido. */ role?: string; lede?: string; blocks: PreviewBlock[]; };

/**
 * Documento JSON canónico por tag: `src/previews/<cat>/<tag>.json`
 * Todos los previews comparten esta interface (homogeneidad).
 */
export type PreviewDefinition = { /** Schema id — siempre "iswc-preview/v1" */ $schema: 'iswc-preview/v1'; /** Tag del catálogo (manifest), p. ej. iswc-button-group */ tag: string; /** Categoría (carpeta bajo previews/) */ category: string; /* Título visible del H2 intro. Con titleHtml: markup seguro (`code`/`span`); tags CE se escapan a `&lt;…&gt;`. Sin titleHtml: textContent. */ title: string; titleHtml?: boolean; description?: string; /** CSS local del preview (texto o array de líneas; no comportamiento). */ styles?: PreviewTextLike; /** Clave remember-scroll de iswc-main */ storageKey?: string; /* Clases extra para el `iswc-main` del chrome. Una página completa (el home) necesita marcar su propio scroller: su CSS y su behavior lo seleccionan. */ mainClass?: string; /* Clase del contenedor que envuelve TODAS las secciones. Es donde una página declara sus custom properties: sin este nodo, un `var(--propia)` queda vacío y la declaración que lo usa se descarta sin avisar. */ wrapperClass?: string; /** HTML fijo antes del wrapper (p. ej. la barra de progreso de lectura). */ prelude?: PreviewTextLike; /* Si true, el registry carga `behaviors/<tag>.js` con export mount/unmount. No poner lógica en el JSON. */ hasBehavior?: boolean; /* Si true, el chrome no pinta TOC ni reserva el panel derecho del split (p. ej. home a ancho completo). Una sola seccion hace lo mismo sola. */ withoutToc?: boolean; /** Sección «Anatomía»: `scss` es la fuente de estilos del componente. */ anatomy?: { scss?: string | undefined } | undefined; /* Phase W21 (zod-migration): array tipado de ejemplos que alimenta a cualquier `<iswc-examples-carousel>` declarado en los bloques `demo` / `html` de las secciones. Si está presente, el render inyecta estos ejemplos en el/los carruseles (la propiedad `examples` del carousel acepta la forma legacy `label` y la nueva `name` indistintamente). El tipado fuerte vive en `src/utils/section-schema.ts` (ExampleSchema / ExamplesSchema); este `unknown[]` evita acoplar el sistema de render al módulo de Zod. */ examples?: unknown[]; /* Phase W56: tags `iswc-*` que el loader debe precargar antes de pintar el demo. Ver `loadFor` en `render.ts`. Opcional: si el JSON no declara `loads`, se asume que el render puede proceder sin carga adicional. */ loads?: string[]; sections: PreviewSection[]; };

export type PreviewMountContext = { root: HTMLElement; main: HTMLElement; aside: HTMLElement; definition: PreviewDefinition; };

/**
 * Módulo opcional de comportamiento (archivo behaviors/<tag>.js).
 */
export type PreviewBehaviorModule = { mount?(ctx: PreviewMountContext, preview: IswcComponentPreviewLike): void | Promise<void>; unmount?(ctx: PreviewMountContext, preview: IswcComponentPreviewLike): void; };

/**
 * Contrato de una clase de preview. Implementar mount/unmount con funciones reales.
 */
export type IswcComponentPreviewLike = { readonly definition: PreviewDefinition; /* Signal para listeners (se aborta en unmount). Lo expone IswcComponentPreview concreto; las behaviors lo reciben como `preview.signal`. */ readonly signal?: AbortSignal; mount(ctx: PreviewMountContext): void | Promise<void>; unmount?(ctx: PreviewMountContext): void; };

/**
 * ficha-bridge.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Los schemas exponen el contrato real del JSON de ficha. Los campos que
 * conservan texto multilínea usan el TextLike ya existente en el repo.
 */

export const FichaPlaygroundSchema = z.object({
  html: z.string(),
  title: z.string().optional(),
  lede: z.string().optional(),
});
export type FichaPlayground = z.infer<typeof FichaPlaygroundSchema>;

/** Sección legacy de ficha: bloque de contenido o tabla. */
export const FichaSectionSchema = z.object({
  content: TextLikeSchema.optional(),
  table: z.array(z.record(z.string(), z.unknown())).optional(),
}).passthrough();
export type FichaSection = z.infer<typeof FichaSectionSchema>;

export const FichaSubObjectSchema = z.object({
  sections: z.record(z.string(), FichaSectionSchema).optional(),
  exclude: z.array(z.string()).optional(),
  playground: FichaPlaygroundSchema.optional(),
});
export type FichaSubObject = z.infer<typeof FichaSubObjectSchema>;

/**
 * JSON que puede entrar al bridge: preview canónico o ficha legacy.
 * Las secciones de preview y las de ficha son shapes distintos, por eso
 * viven en una unión explícita y no en unknown.
 */
export const FichaLikeDefinitionSchema = z.object({
  $schema: z.string().optional(),
  tag: z.string(),
  category: z.string().optional(),
  title: z.string().optional(),
  titleHtml: z.boolean().optional(),
  styles: TextLikeSchema.optional(),
  storageKey: z.string().optional(),
  mainClass: z.string().optional(),
  wrapperClass: z.string().optional(),
  prelude: TextLikeSchema.optional(),
  sections: z.union([
    z.array(z.custom<PreviewSection>()),
    z.record(z.string(), FichaSectionSchema),
  ]).optional(),
  exclude: z.array(z.string()).optional(),
  playground: FichaPlaygroundSchema.optional(),
  ficha: FichaSubObjectSchema.optional(),
  hasBehavior: z.boolean().optional(),
  withoutToc: z.boolean().optional(),
  description: z.string().optional(),
  anatomy: z.object({ scss: z.string().optional() }).optional(),
  examples: z.array(z.unknown()).optional(),
  loads: z.array(z.string()).optional(),
});
export type FichaLikeDefinition = z.infer<typeof FichaLikeDefinitionSchema>;

/** Ficha ya validada por el schema Zod compartido. */
export type Ficha = z.infer<typeof FichaSchema>;

/** IDs de sección derivados de la constante canónica del runtime. */
export type SectionId = (typeof SECTION_IDS)[number];

/**
 * La forma canónica ya está modelada como interfaces TypeScript en
 * preview.schemas.ts. z.custom conserva el objeto plano (y el orden de
 * sus claves) en el passthrough legacy, sin reconstruirlo ni perder campos.
 */
export const PreviewDefinitionSchema = z.custom<PreviewDefinition>();
export type PreviewDefinitionFromSchema = z.infer<typeof PreviewDefinitionSchema>;

/** Celda code-ejemplo del shape ya usado por PreviewTableCell. */
export const PreviewCodeEjemploCellSchema = z.custom<PreviewCodeEjemploCell>(
  (value) => typeof value === "object"
    && value !== null
    && Reflect.get(value, "kind") === "code-ejemplo",
);

/**
 * JsonPreview.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Los contratos viven en los schemas compartidos del preview; aquí sólo se
 * exponen los aliases que consume la clase.
 */

export const DefinicionPreviewSchema = z.custom<FichaLikeDefinition>();
export type DefinicionPreview = z.infer<typeof DefinicionPreviewSchema>;

export const CtxMontajeSchema = z.custom<PreviewMountContext>();
export type CtxMontaje = z.infer<typeof CtxMontajeSchema>;

export const ModuleBehaviorSchema = z.custom<PreviewBehaviorModule>();
export type ModuleBehavior = z.infer<typeof ModuleBehaviorSchema>;

export const WithDefinicionSchema = z.object({
  definition: z.custom<PreviewDefinition>(),
});
export type WithDefinicion = z.infer<typeof WithDefinicionSchema>;

/**
 * src/previews/_kit/schemas.ts — Tipos del helper `loadFor`.
 *
 * Phase W56. Vivir en `*.schemas.ts` cumple el guardián W54 (no type/
 * interface top-level en `*.ts` plain). Los tipos se re-exportan desde
 * `load-for.ts` para el consumo.
 */

export const LoadForResultSchema = z.object({
  /** Tags nuevos que el loader descargó. */
  loaded: z.array(z.string()),
  /** Tags que ya estaban en el registry del loader. */
  skipped: z.array(z.string()),
  /** `true` si el `def` declaraba `loads` no vacío. */
  requested: z.boolean(),
});
export type LoadForResult = z.infer<typeof LoadForResultSchema>;

/** Forma mínima del loader que necesitamos (tipada estructuralmente). */
export type LoaderLike = { load: (...ids: string[]) => Promise<{ loaded?: string[]; skipped?: string[] }>; };

/**
 * render.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

/**
 * Entrada del TOC estándar: la etiqueta canónica que se pinta y los ids /
 * títulos con los que se empareja una sección de la spec.
 */
export const StandardTocEntrySchema = z.object({
  label: z.string(),
  ids: z.array(z.string()),
  titles: z.array(z.string()),
});
export type StandardTocEntry = z.infer<typeof StandardTocEntrySchema>;


// ── Alias @deprecated (migracion de idioma, 11-dic-2026): el nombre viejo sigue vivo dos olas.
/**
 * @deprecated Renombrado a `ZEvent` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ZEvento = ZEvent;

/**
 * @deprecated Renombrado a `ModuleBehaviorSchema` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ModuloBehaviorSchema = ModuleBehaviorSchema;

/**
 * @deprecated Renombrado a `ModuleBehavior` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ModuloBehavior = ModuleBehavior;

/**
 * @deprecated Renombrado a `WithDefinicionSchema` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export const ConDefinicionSchema = WithDefinicionSchema;

/**
 * @deprecated Renombrado a `WithDefinicion` (migracion de idioma, 11-dic-2026).
 * Se retira tras la Ola 5. No usar en codigo nuevo.
 */
export type ConDefinicion = WithDefinicion;
