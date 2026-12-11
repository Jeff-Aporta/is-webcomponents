// @contexto INDICE.md · tests/e2e/README.md
/**
 * e2e.schemas.ts — tipos compartidos por los recorridos E2E (`tests/e2e/`).
 *
 * Regla del repo (agents/specs/typescript/spec.md): los tipos se declaran SOLO
 * aquí, en un fichero `*.schemas.ts`. Los `evaluate` del navegador devuelven
 * datos que cruzan la frontera del proceso: su forma se fija con Zod y se
 * deriva con `z.infer`, para que la prueba y el dato no puedan separarse.
 *
 * OJO: este fichero lo importan los tests, y en Deno no hay DOM. Por eso los
 * schemas de Zod solo describen DATOS (sin tocar `HTMLElement` ni nada del
 * navegador en tiempo de ejecucion) y las vistas de custom elements se
 * declaran como `type` plano: Zod no sabe describir un elemento con sus
 * metodos.
 */
import { z } from "zod";

// ── Datos que salen de un `page.evaluate` ────────────────────────────────

/** Estado del home de la galeria (categorias del nav y tamano del preview). */
export const EstadoHomeSchema = z.object({
  categorias: z.array(z.string()),
  items: z.number(),
  kitShell: z.string(),
  hostTexto: z.number(),
});
export type EstadoHome = z.infer<typeof EstadoHomeSchema>;

/** Estado del docs de un componente (nav activo, instancias y demos). */
export const EstadoDocsSchema = z.object({
  current: z.string(),
  isCodeDefined: z.boolean(),
  isCodeEnHost: z.boolean(),
  demos: z.number(),
  texto: z.number(),
});
export type EstadoDocs = z.infer<typeof EstadoDocsSchema>;

/** Estado del nav tras navegar a otra vista. */
export const EstadoNavSchema = z.object({
  current: z.string(),
  texto: z.number(),
  svg: z.number(),
});
export type EstadoNav = z.infer<typeof EstadoNavSchema>;

/** Recuento de los `<iswc-code>` pintados con el motor nativo. */
export const EstadoPintadoSchema = z.object({
  total: z.number(),
  conShadow: z.number(),
  pintados: z.number(),
  readonly: z.number(),
  editables: z.number(),
  inline: z.number(),
  tokens: z.number(),
});
export type EstadoPintado = z.infer<typeof EstadoPintadoSchema>;

/** Estado del editor editable ANTES de escribir. */
export const EstadoEscrituraAntesSchema = z.object({
  value: z.string(),
  lineas: z.number(),
  gutter: z.number(),
});
export type EstadoEscrituraAntes = z.infer<typeof EstadoEscrituraAntesSchema>;

/** Estado del editor editable DESPUES de escribir. */
export const EstadoEscrituraDespuesSchema = z.object({
  evs: z.object({ input: z.number(), change: z.number(), cursor: z.number() }),
  valueOk: z.boolean(),
  lineas: z.number(),
  gutter: z.number(),
  activa: z.number(),
});
export type EstadoEscrituraDespues = z.infer<typeof EstadoEscrituraDespuesSchema>;

/** Marks nativas pintadas en el editor. */
export const EstadoMarksSchema = z.object({
  n: z.number(),
  value: z.string(),
});
export type EstadoMarks = z.infer<typeof EstadoMarksSchema>;

/** Tooltip de una mark (abierto, texto y fases emitidas). */
export const EstadoTipSchema = z.object({
  open: z.boolean(),
  texto: z.string(),
  phases: z.array(z.string()),
});
export type EstadoTip = z.infer<typeof EstadoTipSchema>;

/** Vista montada de un tag del catalogo (componente definido y render). */
export const EstadoVistaSchema = z.object({
  definido: z.boolean(),
  instancias: z.number(),
  texto: z.number(),
  svg: z.number(),
  canvas: z.number(),
  demos: z.number(),
});
export type EstadoVista = z.infer<typeof EstadoVistaSchema>;

/** Hallazgo del barrido de problemas (una vista, un tipo de problema). */
export const HallazgoSchema = z.object({
  vista: z.string(),
  tipo: z.string(),
  texto: z.string(),
  captura: z.string(),
});
export type Hallazgo = z.infer<typeof HallazgoSchema>;

/** Tag del catalogo cuyo preview declara controles. */
export const TagConControlesSchema = z.object({
  tag: z.string(),
  cat: z.string(),
  nControles: z.number(),
  nPaneles: z.number(),
});
export type TagConControles = z.infer<typeof TagConControlesSchema>;

/** Control vivo de un panel de `<iswc-preview-controls>`. */
export const ControlVivoSchema = z.object({
  control: z.string(),
  prop: z.string(),
  label: z.string(),
  options: z.array(z.object({ value: z.unknown(), label: z.string() })).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  value: z.unknown().optional(),
});
export type ControlVivo = z.infer<typeof ControlVivoSchema>;

/** Panel de controles montado en la pagina. */
export const PanelVivoSchema = z.object({
  idx: z.number(),
  target: z.string(),
  spec: z.array(ControlVivoSchema),
});
export type PanelVivo = z.infer<typeof PanelVivoSchema>;

/** Fallo de un control (el control que fallo y por que). */
export const FalloControlSchema = z.object({
  tag: z.string(),
  control: z.string(),
  detalle: z.string(),
});
export type FalloControl = z.infer<typeof FalloControlSchema>;

/** Entrada del catalogo de previews (`src/previews/catalog.ts`). */
export const EntradaCatalogoSchema = z.object({
  json: z.string(),
  behavior: z.string().optional(),
  category: z.string(),
});
export type EntradaCatalogo = z.infer<typeof EntradaCatalogoSchema>;

/** Resultado de la cobertura total (una etiqueta del catalogo). */
export const ResultadoCoberturaSchema = z.object({
  tag: z.string(),
  categoria: z.string(),
  ok: z.boolean(),
  motivo: z.string().optional(),
  rutaImg: z.string(),
  titulo: z.string(),
  descripcion: z.string(),
  lede: z.string(),
  evidenciaDom: z.string(),
  bytes: z.number(),
});
export type ResultadoCobertura = z.infer<typeof ResultadoCoberturaSchema>;

/** Resultado de una propuesta UX (las 4 categorias del F0.3). */
export const ResultadoUxSchema = z.object({
  tag: z.string(),
  categoria: z.string(),
  ok: z.boolean(),
  motivo: z.string().optional(),
  interaccion: z.object({ botones: z.number(), responded: z.number(), ok: z.boolean() }),
  teclado: z.object({ tabOk: z.boolean(), firstFocus: z.string() }),
  aria: z.object({ hasRole: z.boolean(), roles: z.array(z.string()) }),
  estados: z.object({ tested: z.boolean() }),
  metricas: z.object({ texto: z.number(), sections: z.number(), interactivos: z.number() }),
  errores: z.number(),
  warnings: z.number(),
  badHttp: z.number(),
  pageErrors: z.number(),
  rejections: z.number(),
});
export type ResultadoUx = z.infer<typeof ResultadoUxSchema>;

// ── Vistas de custom elements y de la ventana (no son datos) ─────────────

/**
 * `<iswc-preview-controls>` visto desde el DOM: expone `getSpec()` (los
 * controles declarados) y `setValor(prop, valor)` (escribe un control).
 */
export type PreviewControls = HTMLElement & {
  getSpec?: () => ControlVivo[];
  setValor?: (prop: string, valor: unknown) => void;
};

/** `<iswc-tooltip>` visto desde el DOM: `open` dice si el tooltip esta desplegado. */
export type TooltipElement = HTMLElement & { open?: boolean };

/**
 * `<iswc-dialog>` / `<iswc-drawer>` vistos desde el DOM: `show()` y `hide()`
 * son la API que usa cualquier consumidor real.
 */
export type DialogElement = HTMLElement & {
  show?: () => void;
  hide?: () => void;
  open?: boolean;
};

/** Elemento con `assignedElements` (el slot de `<iswc-floating>`). */
export type ElementoConSlot = HTMLElement & {
  assignedElements?: () => Element[];
};

/** Vista de un `<iswc-input>`/`<iswc-textarea>`: el valor vive en `value`. */
export type ElementoConValor = HTMLElement & { value?: string };

/** Vista de un elemento con `controller` (`<iswc-media>` lo expone). */
export type ElementoConController = HTMLElement & { controller?: unknown };

/** Vista de un `<iswc-toaster>`: `create()` fabrica un toast y lo devuelve. */
export type ToasterElement = HTMLElement & {
  create?: (mensaje: string, opciones: object) => Promise<HTMLElement>;
};

/** Vista de un `<iswc-data-grid>`: `columns` y `rows` son sus datos. */
export type DataGridElement = HTMLElement & {
  columns?: unknown;
  rows?: unknown;
};

/** Vista de un `<iswc-toolbar>`/`<iswc-command-palette>`: `actions` y `label`. */
export type ElementoConAcciones = HTMLElement & {
  actions?: unknown[];
  label?: string;
};

/** Vista de un `<iswc-*:config>`: `config` es su bloque de configuracion. */
export type ElementoConConfig = HTMLElement & { config?: unknown };

/** Vista de un `<iswc-*:verify>`: `verify()` devuelve la comprobacion. */
export type ElementoVerificable = HTMLElement & { verify?: () => Promise<unknown> };

/** Vista de un elemento con `matches()` de estado (`:state(loading)`). */
export type ElementoConEstado = HTMLElement & {
  matches?: (selector: string) => boolean;
};

/** Vista de un elemento con `show()`/`hide()` (dialog, drawer, modal). */
export type ElementoMostrable = HTMLElement & {
  show?: () => void;
  hide?: () => void;
};

/**
 * Vista de un overlay (`<iswc-dialog>`, `<iswc-drawer>`) cuya API de mostrar y
 * ocultar ya esta comprobada: `show()` y `hide()` son obligatorios.
 *
 * Es el tipo que se usa al estrechar un `document.getElementById(...)`: el
 * elemento real es un `HTMLElement`, y el cast a este tipo es unestrecho
 * legitimo (el tipo destino es un subtipo del de origen), sin doblecast.
 */
export type OverlayMostrable = HTMLElement & {
  show: () => void;
  hide: () => void;
};

/**
 * `getComputedStyle` con el prefijo de WebKit: algunos navegadores exponen
 * `webkitBackdropFilter` y la lib de DOM todavia no lo declara.
 */
export type EstiloComputado = CSSStyleDeclaration & {
  webkitBackdropFilter?: string;
};

/**
 * Modulo `IswcUi` que la galeria expone en `window` (para sus dialogos).
 */
export type Mod = {
  IswcUi?: {
    region?: (etiqueta: string, contenido?: unknown) => HTMLElement;
    dialog?: (opciones: string | object, contenido?: unknown) => HTMLElement;
  };
};

/** La API estatica de toasts que la galeria expone en `window.IswcToast`. */
export type ToastGlobal = {
  error: (mensaje: string) => unknown;
  success: (mensaje: string) => unknown;
};

/** Ventana del navegador con las bolsas que cruzan los `evaluate`. */
export type VentanaE2E = Window & {
  __DSH_BASE__?: string;
  __rechazos?: unknown[];
  IswcToast?: ToastGlobal;
  IswcUi?: Mod["IswcUi"];
};
