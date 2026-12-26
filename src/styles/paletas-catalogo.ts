// @contexto INDICE.md · src/styles/README.md
/**
 * paletas-catalogo.ts — el CATÁLOGO de paletas de la página (pieza 1 de 3 de la configuración única de paletas, orquestada por palette-registry.ts).
 *
 * Una sola fuente de verdad: las 25 del kit (`palettes.json`) y las que registra cada plugin, con su dueño. El estado
 * vive en `globalThis` (`Symbol.for`), así que bundles y SHA distintos del kit ven el MISMO catálogo. No toca el DOM ni
 * el almacenamiento (eso son `paletas-aplicar.ts` y `paletas-eleccion.ts`); lo orquesta `palette-registry.ts`.
 *
 *   existe(value)           ¿está en el catálogo (del kit o de un plugin)?
 *   listar()                kit + plugins, en orden de alta
 *   registrarEnCatalogo()   alta validada (colisiones, reservadas del kit)
 */
// @ts-ignore TS2823: el tsconfig no admite atributos de import (mismo caso que palette-build.ts); Deno y esbuild sí.
import palettes from './palettes.json' with { type: 'json' };
import type { PaletaExterna, EstadoPaletas, PerfilInit, Semillas } from './schemas.ts';

const CLAVE_ESTADO = Symbol.for('iswc.palette-registry');
export const VALOR = /^[a-z][a-z0-9-]*$/;

/** Semillas de una paleta: lo que la define (el resto, nombre y textos, es del selector). */
const SEMILLAS = ['h', 's', 'b', 'contrastH', 'contrastS', 'contrastL', 'tint', 'fontTint'] as const;

/** Las 25 paletas del kit (`palettes.json`) por `value`. */
const KIT_SEMILLAS: ReadonlyMap<string, Semillas> = new Map((palettes as ({ value: string } & Semillas)[]).map((p) => [p.value, p]));

/** `init` de las paletas del kit (`palettes.json`), por `value`: los valores por defecto de cada entidad. */
const KIT_INIT: ReadonlyMap<string, PerfilInit> = new Map(
  (palettes as ({ value: string; init?: PerfilInit })[]).filter((p) => p.init).map((p) => [p.value, p.init!]),
);

const PALETAS_KIT: ReadonlySet<string> = new Set(KIT_SEMILLAS.keys());

/** `value` de las 25 paletas del kit (un plugin no puede redefinirlas, solo republicarlas tal cual). */
export function paletasDelKit(): string[] {
  return [...PALETAS_KIT];
}

/** El estado único (singleton global compartido entre bundles). */
export function estado(): EstadoPaletas {
  const g = globalThis as Record<symbol, EstadoPaletas | undefined>;
  return (g[CLAVE_ESTADO] ??= { paletas: new Map(), defecto: '', style: null, oyentes: new Set() });
}

/** Semillas (h/s/b…) de una paleta del catálogo, con la base si es variante; `undefined` si no existe. */
export function semillasDe(value: string): Semillas | undefined {
  const p = estado().paletas.get(value);
  const base = p?.variante ? (estado().paletas.get(p.variante) ?? KIT_SEMILLAS.get(p.variante)) : undefined;
  return (base ?? p ?? KIT_SEMILLAS.get(value)) as Semillas | undefined;
}

/** `init` de una paleta: el de su plugin o, si no lo trae, el del kit (los valores por defecto de `palettes.json`). */
export function initDe(value: string): PerfilInit | undefined {
  return estado().paletas.get(value)?.init ?? KIT_INIT.get(value);
}

/** ¿Está `value` en el catálogo (una del kit o una registrada por un plugin)? */
export function existe(value: unknown): value is string {
  return typeof value === 'string' && (PALETAS_KIT.has(value) || estado().paletas.has(value));
}

/** Paletas registradas por plugins, en orden de alta (las del kit las trae `palettes.json`/el plugin del selector). */
export function paletasRegistradas(): PaletaExterna[] {
  return [...estado().paletas.values()];
}

/** El catálogo completo: `value` de las del kit y luego las de plugins. */
export function listar(): string[] {
  return [...new Set([...PALETAS_KIT, ...estado().paletas.keys()])];
}

/** ¿`p` trae exactamente las semillas de la paleta del kit con su `value`? */
function esCopiaDelKit(p: PaletaExterna): boolean {
  const kit = KIT_SEMILLAS.get(p.value);
  return !!kit && SEMILLAS.every((k) => (kit[k] ?? null) === ((p as Semillas)[k] ?? null));
}

/**
 * Alta validada en el catálogo. `origen` (`usuario/repo`) es el dueño: volver a registrar con el mismo origen reemplaza
 * (otro SHA); el mismo `value` de otro origen falla, y el de una del kit (`reservados`) también salvo copia exacta.
 */
export function registrarEnCatalogo(origen: string, lista: PaletaExterna[], reservados: ReadonlySet<string> = PALETAS_KIT): string[] {
  const e = estado();
  for (const p of lista) {
    if (!VALOR.test(p.value)) throw new TypeError(`registrarPaletas: value inválido (${p.value})`);
    if (reservados.has(p.value) && !esCopiaDelKit(p)) throw new Error(`registrarPaletas(${origen}): la paleta ${p.value} ya es del kit (solo se republica con sus mismas semillas)`);
    const dueño = e.paletas.get(p.value)?.origenPlugin;
    if (dueño && dueño !== origen) throw new Error(`registrarPaletas(${origen}): la paleta ${p.value} ya la registró ${dueño}`);
  }
  for (const p of lista) e.paletas.set(p.value, { ...p, origenPlugin: origen });
  return lista.map((p) => p.value);
}

/** Avisa de cada alta; devuelve el tirador para dejar de escuchar. */
export function escucharCatalogo(fn: (values: string[]) => void): () => void {
  const e = estado();
  e.oyentes.add(fn);
  return () => { e.oyentes.delete(fn); };
}

/** Solo pruebas: olvida el catálogo de plugins, el defecto y los oyentes. */
export function vaciarCatalogo(): void {
  const e = estado();
  e.paletas.clear();
  e.defecto = '';
  e.oyentes.clear();
  e.style?.remove();
  e.style = null;
}
