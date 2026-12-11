// @contexto INDICE.md · tests/README.md
// tipos.schemas.ts: tipos compartidos de la suite E2E.
// Convención: las formas se declaran como `type` en UNA línea.
import type { Page, Stagehand, StagehandBrowser } from '@browserbasehq/stagehand';


/** Evento de consola ya normalizado (tipo + texto legible). */
export type RegistroConsola = { tipo: string; texto: string };

/**
 * La página del navegador con la que trabajan los recorridos E2E.
 *
 * Stagehand v4 expone un `Page` de RPC (`goto`, `locator`, `evaluate`,
 * `snapshot`...), pero los recorridos también usan la API de Playwright que
 * el repo tenía antes de la migración a Stagehand (`keyboard.press`,
 * `emulateMedia`). Aquí se declara la forma completa que necesitan el harness
 * y las pruebas, para que el contrato quede escrito y no en la cabeza de nadie.
 */
export type PageE2E = Page & {
  keyboard: { press: (tecla: string) => Promise<void> };
  emulateMedia: (media: { reducedMotion?: 'reduce' | 'no-preference' | null }) => Promise<void>;
};

/**
 * La mínima superficie que necesita el harness para poner el título de la
 * pestaña: la cumplen tanto el `Page` de Stagehand como el de Playwright.
 */
export type PaginaTitulable = {
  evaluate?: (fn: (texto: string) => void, arg: string) => Promise<unknown>;
};

/** Contexto que arrancar() devuelve a los tests. */
export type CtxE2E = {
  browser: StagehandBrowser;
  stagehand: Stagehand;
  page: PageE2E;
  consola: RegistroConsola[];
  cerrar: () => Promise<void>;
  etiqueta: string;
};

/** Host <iswc-code> visto desde el DOM (cast mínimo para los evaluate). */
export type EditorIsCode = HTMLElement & {
  value: string;
  readonly: boolean;
  mode: string;
  shadowRoot: ShadowRoot;
};

/** Contadores de eventos is-* usados en el test de escritura. */
export type ContadoresEventos = { input: number; change: number; cursor: number };

/** Contadores de fases iswc-mark-activate. */
export type FasesMarks = string[];

/** Bags en window para cruzar evaluate() (documento navegador, no Node). */
export type BagsE2E = {
  __edE2E?: EditorIsCode;
  __evs?: ContadoresEventos;
  __edMarks?: EditorIsCode;
  __phases?: FasesMarks;
  __span?: HTMLElement;
};

/** Rastro de CodeMirror (debe quedar vacío: motor nativo). */
export type RastroCodeMirror = {
  nodos: number;
  global: string;
  recursos: string[];
  tags: string[];
  total: number;
};

/** Resultado estructurado de un evaluate con forma conocida. */
export type RecursoGrafico = {
  svg: number;
  canvas: number;
  texto: number;
  instancias: number;
  demos: number;
  definido: boolean;
};

declare global {
  interface Window extends BagsE2E {}
}
