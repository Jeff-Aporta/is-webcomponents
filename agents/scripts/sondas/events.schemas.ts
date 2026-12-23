// @contexto INDICE.md · agents/scripts/README.md
// events.schemas.ts — tipos de la sonda de eventos tipados (`events.ts`, agents/specs/paridad-webawesome.md HOW-6).
// category: "how"

/** Un evento documentado: nombre, tipo de `detail` (texto del `.schemas.ts`) y si se puede vetar. */
export type FichaEvent = { name: string; detail: string; cancelable: boolean };

/** Lo que la sonda saca de una clase: su tag, el tipo de `declare static events`, sus eventos resueltos y, de los heredados, el tipo base que los escribe. */
export type ClassWithEvents = { tag: string | null; tipo: string; eventos: FichaEvent[]; herencia: Record<string, string> };

/** Lo que la sonda saca de un archivo de componente. */
export type FileEvents = { route: string; emitidos: Map<string, boolean>; literales: Set<string>; propios: Set<string>; clases: ClassWithEvents[] };
