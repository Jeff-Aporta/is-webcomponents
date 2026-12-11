// @contexto INDICE.md · src/core/README.md
/**
 * iswc-reactive.schemas.ts — tipos de `core/iswc-reactive.ts` (propiedades reactivas y plantilla `html`).
 */

/** Conversión atributo ↔ propiedad. */
export type TipoProp = 'str' | 'bool' | 'num' | 'json';
/** Opciones de `@prop`. `attr: false` = solo propiedad; `reflect: false` no escribe el atributo; `vacio` conserva `x=""`. */
export type OpcionesProp = { attr?: string | false; reflect?: boolean; type?: TipoProp; enum?: readonly string[]; vacio?: boolean };
/** Definición resuelta de una propiedad reactiva (una por campo decorado). */
export type DefProp = { prop: string; attr: string | false; reflect: boolean; type: TipoProp; enum: readonly string[] | null; vacio: boolean; defecto: unknown };
/** Vigía de `@watch`: método a llamar cuando cambie alguna de `props`. */
export type Vigia = { props: readonly string[]; metodo: string; esperar: boolean };
/** Lo que guardan los decoradores en `Clase[Symbol.metadata]`. */
export type MetaReactiva = { iswcProps?: Record<string, DefProp>; iswcVigias?: readonly Vigia[] };
/** Cambios de un ciclo: nombre de la propiedad → valor anterior. */
export type Cambios = Map<string, unknown>;

/** Firma de un método vigía (`@watch`): recibe el valor anterior y el nuevo. */
export type MetodoVigia = (antes: unknown, ahora: unknown) => void;

/**
 * Llave donde los decoradores guardan los metadatos reactivos de la clase.
 * Los decoradores estándar usan `Symbol.metadata`; los motores que aún no lo
 * definen usan el mismo símbolo registrado que esbuild y TypeScript.
 */
export const META: symbol = (Symbol as { metadata?: symbol }).metadata ?? Symbol.for('Symbol.metadata');

/** ¿El valor admite la metadata de los decoradores (una clase o un objeto)? */
function admiteMetadata(v: unknown): v is Record<symbol, MetaReactiva | undefined> {
  if (v === null) return false;
  if (typeof v !== 'object' && typeof v !== 'function') return false;
  return true;
}

/** Metadata reactiva de una clase (la que guardan los decoradores), si la hay. */
export function metaReactiva(ctor: unknown): MetaReactiva | undefined {
  if (!admiteMetadata(ctor)) return undefined;
  return ctor[META];
}

/** El método vigía de una instancia, si existe y es invocable. */
export function metodoVigia(objeto: unknown, nombre: string): MetodoVigia | undefined {
  if (objeto === null) return undefined;
  if (typeof objeto !== 'object' && typeof objeto !== 'function') return undefined;
  const v: unknown = Reflect.get(objeto, nombre);
  if (typeof v !== 'function') return undefined;
  return v as MetodoVigia;
}
