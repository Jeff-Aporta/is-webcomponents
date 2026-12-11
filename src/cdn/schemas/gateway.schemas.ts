// @contexto INDICE.md · src/cdn/loader.md
/**
 * gateway.schemas.ts — contratos del GATEWAY de plugins (capa 2): el catálogo aglomerado y el enrutado por ruta.
 *
 * El kernel no lleva Zod (pesa): aquí viven solo los TIPOS; la lectura del catálogo se valida a mano en
 * `loader-gateway.ts`.
 */
import type { CatalogoPlugin, CatalogoVista } from '@jeff-aporta/iswc-base/cdn/build/catalogo.schemas.ts';
import type { PluginInfo, PluginOpts } from './plugin.schemas.js';

/** El contexto que el núcleo le pasa a la capa 2 (misma forma que `PluginCtx`). */
export type GatewayCtx = {
  routeHref(href: string): string;
  raizPrimaria?: () => string | null;
  cdnRoot?: string;
  assetHref?: (base: string, rel: string) => string;
};

/** Lo que el gateway necesita del núcleo para cargar. */
export type GatewayApi = {
  loadPlugin(opts: PluginOpts): Promise<PluginInfo>;
  load(...ids: string[]): Promise<unknown>;
};

/** Opciones de `catalogo()`: dónde leerlo (por defecto, la raíz del kit). */
export type OpcionesCatalogo = {
  /** URL del catálogo (por defecto, `<raíz del kit>/catalogo.json`). */
  url?: string;
};

/** Opciones de `load(ruta)`: dónde vive cada plugin (pruebas y desarrollo). */
export type OpcionesCarga = {
  /** App → raíz alterna (localhost, Pages): sustituye a la raíz de CDN del catálogo. */
  hosts?: Record<string, string>;
};

/** Lo que resuelve el gateway para una ruta. */
export type Resolucion = {
  /** La ruta normalizada (`/panel`). */
  ruta: string;
  /** App que sirve la ruta. */
  app: string;
  /** Vista que se abre. */
  vista: string;
  /** Plugin (con su repo, SHA y raíz de CDN). */
  plugin: CatalogoPlugin;
  /** La vista, con su URL y sus tags. */
  detalle: CatalogoVista;
  /** Tags que hay que cargar para abrirla. */
  tags: string[];
};

/** Una ruta del mapa del ecosistema. */
export type RutaCatalogo = {
  ruta: string;
  app: string;
  vista: string;
};
