// @contexto INDICE.md · src/styles/README.md
/**
 * palette-registry.ts — la configuración ÚNICA de paletas de la página (singleton global): registro de las paletas
 * que NO son del kit (las publican los plugins externos, ver `iswcLoader.cargarPlugin` en src/cdn/loader.md), la paleta
 * por defecto de la app, la elección del usuario y su restauración tardía.
 *
 * Orquesta tres piezas, cada una con su prueba (`W-CFG-*`): `paletas-catalogo` (qué hay), `paletas-eleccion` (qué eligió
 * el usuario y su persistencia) y `paletas-aplicar` (cómo se pinta). El estado es de `globalThis` (`Symbol.for`): bundles
 * y SHA distintos del kit comparten UN catálogo. Ficha: `paletas-cfg.md`.
 *
 *   registrarPaletas(origen, lista)     suma paletas (semillas h/s/b como `palettes.json`) y escribe su CSS
 *   paletasExternas()                   las registradas, en orden de alta
 *   existePaleta(value) / listarPaletas()  el catálogo (kit + plugins)
 *   fijarPaletaDefecto(value)           paleta inicial de la app (solo si el usuario no eligió otra)
 *   cambiarPaleta(value, { guardar? })  cambio en caliente: `data-palette` del <html> (el selector lo sigue)
 *   escucharPaletas(fn)                 avisa de altas (el `<iswc-palette-selector>` se redibuja con ellas)
 */
import { escucharCatalogo, estado, existe, listar, paletasDelKit, paletasRegistradas, registrarEnCatalogo, vaciarCatalogo, VALOR } from './paletas-catalogo.ts';
import { escribirHoja, pintar } from './paletas-aplicar.ts';
import { aplicarAjuste, ajustarPerfil as ajustarPerfilUsuario, perfilGuardado, perfilVigente } from './paletas-perfil-usuario.ts';
import { eleccionGuardada, guardarEleccion, restaurar } from './paletas-eleccion.ts';
import type { PaletaExterna, PerfilInit } from './schemas.ts';

const EVENTO = 'iswc-palettes-change';

/** `value` de las 25 paletas del kit: un plugin no puede redefinirlas, solo republicarlas tal cual (mismas semillas). */
export const PALETAS_KIT: ReadonlySet<string> = new Set(paletasDelKit());

/** Registra paletas de un plugin: catálogo → hoja de semillas → restauración tardía de la elección → avisos. */
export function registrarPaletas(origen: string, lista: PaletaExterna[], reservados: ReadonlySet<string> = PALETAS_KIT): string[] {
  const e = estado();
  const values = registrarEnCatalogo(origen, lista, reservados);
  escribirHoja(e);
  restaurar(e);
  const vigente = typeof document === 'undefined' ? '' : document.documentElement?.dataset?.palette;
  if (vigente) aplicarAjuste(vigente);
  for (const fn of [...e.oyentes]) fn(values);
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent(EVENTO, { detail: { values } }));
  return values;
}

/** Paletas registradas por plugins, en orden de alta. */
export function paletasExternas(): PaletaExterna[] {
  return paletasRegistradas();
}

/** ¿Está `value` en el catálogo (una del kit o de un plugin)? */
export function existePaleta(value: unknown): boolean {
  return existe(value);
}

/** El catálogo completo: las del kit y luego las de plugins. */
export function listarPaletas(): string[] {
  return listar();
}

/** Avisa de cada alta; devuelve el tirador para dejar de escuchar. */
export function escucharPaletas(fn: (values: string[]) => void): () => void {
  return escucharCatalogo(fn);
}

/**
 * Paleta inicial de la app. Solo manda si el usuario no eligió otra; se puede fijar antes de cargar el plugin que la
 * define (se aplica al registrarla). Sin `value` devuelve el defecto actual.
 */
export function fijarPaletaDefecto(value?: string): string {
  const e = estado();
  if (value === undefined) return e.defecto;
  if (!VALOR.test(value)) throw new TypeError(`fijarPaletaDefecto: value inválido (${value})`);
  e.defecto = value;
  if (!eleccionGuardada() && existe(value)) pintar(value);
  return value;
}

/** Defecto fijado por la app (`''` si ninguno). */
export function paletaDefecto(): string {
  return estado().defecto;
}

/** Cambio en caliente: `data-palette` del <html> (el selector lo sigue). `guardar` además lo deja como elección del usuario. */
export function cambiarPaleta(value: string, opts: { guardar?: boolean } = {}): void {
  if (!VALOR.test(value)) throw new TypeError(`cambiarPaleta: value inválido (${value})`);
  pintar(value);
  aplicarAjuste(value);
  if (opts.guardar) guardarEleccion(value);
}

/** Perfil vigente de una paleta (ajuste del usuario o su `init`). */
export function perfilDePaleta(value: string): PerfilInit | undefined {
  return perfilVigente(value);
}

/** ¿Hay un ajuste del usuario guardado para esta paleta? */
export function hayAjuste(value: string): boolean {
  return perfilGuardado(value) !== undefined;
}

/** Guarda (o borra con `null`) el ajuste del usuario sobre la paleta y lo aplica en caliente. */
export function ajustarPerfil(value: string, perfil: PerfilInit | null): void {
  ajustarPerfilUsuario(value, perfil);
}

/** Solo pruebas: olvida todo. */
export function reiniciarPaletas(): void {
  vaciarCatalogo();
}
