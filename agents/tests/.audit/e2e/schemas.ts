// @contexto INDICE.md · agents/tests/README.md
/**
 * schemas.ts — los tipos y los schemas de `agents/tests/.audit/e2e`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';
import { type Page, type Stagehand, type StagehandBrowser } from '@browserbasehq/stagehand';

/**
 * e2e-config.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const EstadoE2ESchema = z.union([z.literal('success'), z.literal('error'), z.literal('warn'), z.literal('run'), z.literal('info')]);
export type EstadoE2E = z.infer<typeof EstadoE2ESchema>;

/**
 * env.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ConfigE2ESchema = z.object({
  baseUrl: z.string(),
  headless: z.boolean(),
  escritura: z.boolean(),
  estricto: z.boolean(),
  minimaxKey: z.string(),
  minimaxModelo: z.string(),
  minimaxUrl: z.string(),
  artefactos: z.string(),
  asentarseMs: z.number(),
  esperaMs: z.number(),
  navegador: z.string(),
  sweep: z.array(z.string()),
  puerto: z.number(),
  host: z.string(),
});
export type ConfigE2E = z.infer<typeof ConfigE2ESchema>;

/**
 * harness.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const BotonVisibleSchema = z.object({
  i: z.number(),
  texto: z.string(),
});
export type BotonVisible = z.infer<typeof BotonVisibleSchema>;

/**
 * minimax.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ResultadoGeneradorSchema = z.object({
  role: z.literal('assistant'),
  content: z.object({
  type: z.literal('text'),
  text: z.string(),
}),
  outputFormat: z.literal('json_schema'),
  structuredContent: z.unknown(),
  usage: z.object({
  inputTokens: z.number(),
  outputTokens: z.number(),
  totalTokens: z.number(),
}),
});
export type ResultadoGenerador = z.infer<typeof ResultadoGeneradorSchema>;

export const OpcionesGeneradorSchema = z.object({
  apiKey: z.string(),
  model: z.string(),
  baseUrl: z.string().optional(),
});
export type OpcionesGenerador = z.infer<typeof OpcionesGeneradorSchema>;

export const ParamsGeneradorSchema = z.object({
  systemPrompt: z.string().optional(),
  messages: z.array(z.object({
  role: z.string(),
  content: z.unknown(),
})).optional(),
  temperature: z.number().optional(),
  responseFormat: z.object({
  schema: z.unknown().optional(),
}).optional(),
});
export type ParamsGenerador = z.infer<typeof ParamsGeneradorSchema>;

export const ParteContenidoSchema = z.object({
  type: z.string().optional(),
  text: z.string().optional(),
  mimeType: z.string().optional(),
  data: z.string().optional(),
  content: z.array(z.object({
  type: z.string().optional(),
  text: z.string().optional(),
})).optional(),
  input: z.unknown().optional(),
});
export type ParteContenido = z.infer<typeof ParteContenidoSchema>;

/**
 * server.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ServidorE2ESchema = z.object({
  url: z.string(),
  cerrar: z.function({ input: [], output: z.promise(z.void()) }),
});
export type ServidorE2E = z.infer<typeof ServidorE2ESchema>;

// tipos.schemas.ts: tipos compartidos de la suite E2E.
// Convención: las formas se declaran como `type` en UNA línea.

/** Evento de consola ya normalizado (tipo + texto legible). */
export type RegistroConsola = { tipo: string; texto: string };

/** Contexto que arrancar() devuelve a los tests. */
export type CtxE2E = { browser: StagehandBrowser; stagehand: Stagehand; page: Page; consola: RegistroConsola[]; cerrar: () => Promise<void>; etiqueta: string; };

/** Host <iswc-code> visto desde el DOM (cast mínimo para los evaluate). */
export type EditorIsCode = HTMLElement & { value: string; readonly: boolean; mode: string; shadowRoot: ShadowRoot; };

/** Contadores de eventos is-* usados en el test de escritura. */
export type ContadoresEventos = { input: number; change: number; cursor: number };

/** Contadores de fases iswc-mark-activate. */
export type FasesMarks = string[];

/** Bags en window para cruzar evaluate() (documento navegador, no Node). */
export type BagsE2E = { __edE2E?: EditorIsCode; __evs?: ContadoresEventos; __edMarks?: EditorIsCode; __phases?: FasesMarks; __span?: HTMLElement; };

/** Rastro de CodeMirror (debe quedar vacío: motor nativo). */
export type RastroCodeMirror = { nodos: number; global: string; recursos: string[]; tags: string[]; total: number; };

/** Resultado estructurado de un evaluate con forma conocida. */
export type RecursoGrafico = { svg: number; canvas: number; texto: number; instancias: number; demos: number; definido: boolean; };

declare global {
  /** Los bags del E2E, si la pagina los colgo en `window`. */
  var __bagsE2E: BagsE2E | undefined;
}

/**
 * vendor-e2e-config.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

export const ResultadoVendorSchema = z.union([z.literal('ok'), z.literal('skip')]);
export type ResultadoVendor = z.infer<typeof ResultadoVendorSchema>;
