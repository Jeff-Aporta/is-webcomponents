// @contexto INDICE.md · src/components/preview/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/components/preview`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';

/**
 * demo-section.schemas.ts — tipos de `<iswc-demo-section>`.
 */

/** Semántica del contenedor de la sección. */
export type DemoSectionAs = 'section' | 'aside';

/**
 * examples-carousel.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const ExampleSpecSchema = z.object({
  label: z.string(),
  props: z.record(z.string(), z.unknown()).optional(),
  text: z.string().optional(),
  html: z.string().optional(),
  icon: z.string().optional(),
  swatch: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
});
export type ExampleSpec = z.infer<typeof ExampleSpecSchema>;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type ExamplesCarouselEventos = { 'iswc-examples-category': { category: string }; 'iswc-examples-pick': { example: unknown; index: number; applied: boolean } };

/**
 * playground.schemas.ts — tipos de `<iswc-playground>`.
 */

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type PlaygroundEventos = { 'iswc-controls-change': { def: unknown; valor: unknown } };

/**
 * slots-pg.schemas.ts — tipos de `<iswc-slots-pg>`.
 */

/** Pestaña elegida al conectar. */
export type SlotsPgTab = 'simple' | 'slots';

/** Valor público del atributo `default-tab`. */
export type SlotsPgDefaultTab = 'auto' | SlotsPgTab;

/** Eventos del componente (HOW-6): `declare static events` en la clase; los documenta agents/scripts/sondas/eventos.ts. */
export type SlotsPgEventos = { 'iswc-slots-pg-restart': { tag: string; slots: number } };
