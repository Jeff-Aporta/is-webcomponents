// @contexto INDICE.md · src/previews/README.md
/**
 * schemas.ts — los tipos y los schemas de `src/previews/doc-demo`
 *
 * Un solo fichero por carpeta: aquí viven los tipos y los schemas de los módulos de al lado.
 */

import { z } from 'zod';
import type { Anatomia } from '@jeff-aporta/iswc-base/previews/_kit/schemas.ts';

// doc-demo-galeria.schemas.ts: contratos de tipos de doc-demo-galeria.ts.

type Bloque = { kind?: string; target?: string; props?: Record<string, unknown>; controls?: unknown[] };

export type Definicion = { tag: string; navTitle?: string; title?: string; category?: string; anatomy?: Anatomia | undefined; /** URL de la ficha .json de donde se leyó (el md real del componente vive a su lado). */ fuente?: string; sections: Array<{ id?: string; blocks?: Bloque[] }> };

type Montaje = { main?: ParentNode };

type Previsualizable = { definition: Definicion; mount(ctx: Montaje): void; unmount(): void };

export type HostPreview = HTMLElement & { preview: Previsualizable | null };

export type Loader = { load(...tags: string[]): Promise<unknown>; catalog?: { tags?: Record<string, unknown>; categories?: Record<string, unknown>; aliases?: Record<string, string> }; /** Tags que la app registró con `registerApp` (los que no son `iswc-*`). */ getAppComponents?(): Record<string, unknown>; /** Plugins cargados (sus tags también se pueden pedir). */ getPlugins?(): Array<{ tags?: string[] }>; };

export type Cajon = HTMLElement & { show?(): void; hide?(): void };

export type EstadoGaleria = { component?: string; panelsCompact?: boolean };

export type OpcionesGaleria = { /** URL de `[{ tag, file }]`. Puede estar en otro origen (el catálogo de otra app o de un plugin). */ manifest: string | URL; /** id de categoría → rótulo; el orden de las claves es el del nav. Las demás van después, por orden alfabético. */ categorias?: Record<string, string>; /** tag → id de categoría: la app agrupa sus fichas por sus propios grupos (por módulo de negocio). */ categoriasPorTag?: Record<string, string>; /** Prefijo de los tags que se listan (`iswd-`): sin él, se listan todos los del manifiesto. */ prefijo?: string; };

/**
 * demo-compartida.schemas.ts — contratos de la demo compartida (`demo-compartida.ts`).
 *
 * W54: los tipos top-level viven aquí, no en el módulo. El tipo de las opciones sale del de la
 * galería (`doc-demo-galeria.schemas.ts`), que es el mismo armazón.
 */

/** Lo mínimo del loader que usa la demo compartida (`iswcLoader` del kit). */
export type LoaderLike = { load(...tags: string[]): Promise<unknown>; getAppComponents?(): Record<string, unknown>; };

/** Opciones de `montarDemoCompartida`. */
export type OpcionesDemoCompartida = OpcionesGaleria & { /** Precarga los tags del manifiesto mientras se monta la galería. Por defecto, sí. */ precargar?: boolean; };

/**
 * doc-demo-boot.ts — Zod schemas para los tipos extraídos de este módulo.
 *
 * Generado por `scripts/migrate-zod.py`. Refinar manualmente las
 * entradas marcadas con TODO cuando se quiera validación runtime.
 */

const DocDemoBootOptsSchema = z.object({
  defaultTheme: z.string().optional(),
  defaultPalette: z.string().optional(),
});
export type DocDemoBootOpts = z.infer<typeof DocDemoBootOptsSchema>;
