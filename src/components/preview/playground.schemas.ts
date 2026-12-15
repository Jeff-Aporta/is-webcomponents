// @contexto INDICE.md · src/components/preview/playground.md
/**
 * playground.schemas.ts — los tipos de `<iswc-playground>`.
 *
 * W54: los tipos top-level viven aquí, no en el módulo (`playground.ts`).
 */

/** Un control del playground (una fila de los knobs). */
export type SpecItem = { control: string; prop: string; label: string; group?: string; disclosure?: boolean; options?: unknown[]; default?: unknown; value?: unknown; min?: number; max?: number; step?: number; placeholder?: string; };

/** `<iswc-code>`: expone `value` y puede formatear su contenido. */
export type CodeEl = HTMLElement & { value: string; formatConfig: unknown; format(config?: unknown): string; };
