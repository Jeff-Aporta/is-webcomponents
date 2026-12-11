// @contexto INDICE.md · src/vendor-distributions/README.md
/**
 * pin-update.d.mts — tipos del script de pines (`pin-update.mjs`), que es JavaScript
 * sin tipos: sin esta declaracion, `tsc` lo importaria como `any` (TS7016).
 *
 * Los contratos viven en `schemas/pin-update.schemas.mts` (la convencion del repo:
 * los tipos estan en un `*.schemas.*`); aqui solo se reexportan para que `tsc` los
 * asocie al modulo `.mjs`, y se declara la API que consumen `vendor.ts`, los codemods
 * y las pruebas del kit.
 */
import type {
  OpcionesPin,
  OpcionesResueltas,
  Publicacion,
  ResultadoActualizarPines,
  ResultadoMinJs,
  ResultadoVendorizar,
  Traer,
  VerificacionLocal,
} from './schemas/pin-update.schemas.mts';

export type {
  OpcionesPin,
  OpcionesResueltas,
  Publicacion,
  ResultadoActualizarPines,
  ResultadoMinJs,
  ResultadoVendorizar,
  Traer,
  VerificacionLocal,
};

export declare const ALIAS_KIT: string;
export declare const VENDOR_KIT: string;
export declare const VENDOR_LEGADO: string;
export declare const ONLINE: RegExp;
export declare const CABECERA_VENDOR: RegExp;
export declare const SHA: RegExp;

export declare function opciones(o?: OpcionesPin): OpcionesResueltas;
export declare function aMinMjs(texto: string, op?: OpcionesResueltas): ResultadoMinJs;
export declare function inventario(op?: OpcionesResueltas): string[];
export declare function rutasRuntimeMinJs(op?: OpcionesResueltas): string[];
export declare function avisoRutasRuntime(avisos: string[]): string;
export declare function publicado(sha: string, op?: OpcionesResueltas): Promise<boolean>;
export declare function mensajeNoPublicado(sha: string, op?: OpcionesResueltas, anteriorF3?: boolean): string;
export declare function avisoVendorLegado(op?: OpcionesResueltas): string;
export declare function vendorizarDeps(sha: string, op?: OpcionesResueltas, traer?: Traer): Promise<ResultadoVendorizar>;
export declare function ultimoSha(op?: OpcionesResueltas): Promise<string>;
export declare function ultimosShas(op?: OpcionesResueltas, n?: number): Promise<string[]>;
export declare function ultimoPublicado(op?: OpcionesResueltas): Promise<Publicacion>;
export declare function verificarLocal(local: string, sha?: string): VerificacionLocal;
export declare function urlAlias(sha: string, op?: OpcionesResueltas): string;
export declare function actualizarPines(nuevo: string, op?: OpcionesResueltas, viejos?: string[] | null): ResultadoActualizarPines;

/** Corre el protocolo de pines: 0 ok · 1 refs mutables · 2 uso · 3 nada publicado · 4 sin red. */
export declare function protocolo(nuevoPedido: string, op?: OpcionesResueltas, viejo?: string): Promise<number>;
