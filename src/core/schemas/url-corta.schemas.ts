// @contexto INDICE.md · src/core/README.md
/** Contratos de `url-corta.ts` (W54: los tipos viven en *.schemas.ts). */

/** Los estados que puede tener un enlace corto para quien lo abre. */
export type EstadoUrlCorta = 'activo' | 'anulado' | 'usado' | 'vencido' | 'inexistente' | 'error';

/** El enlace corto detectado en el fragmento: su tipo (opcional, va delante) y su código. */
export interface FragmentoUrlCorta {
  /** El tipo del enlace (`pago`, `login`…), o `null` si el fragmento no lo lleva. */
  tipo: string | null;
  /** El código público del enlace (base 62). */
  codigo: string;
}

/** Lo que se sabe de un enlace corto después de preguntar al server. */
export interface ResultadoUrlCorta {
  /** El estado del enlace. */
  estado: EstadoUrlCorta;
  /** El código consultado. */
  codigo: string;
  /** A dónde lleva el enlace (solo si está activo). */
  destino: string | null;
  /** La URL del server que resuelve el enlace (la redirección). */
  url: string | null;
  /** Si el enlace es de un solo uso (se gasta al abrirlo). */
  unSoloUso: boolean;
}

/** El texto que se muestra para un estado: el título y la explicación. */
export interface TextoUrlCorta {
  titulo: string;
  texto: string;
}

/** Los textos por estado que una app puede cambiar. */
export type TextosUrlCorta = Partial<Record<EstadoUrlCorta, TextoUrlCorta>>;

/** Opciones de la utilidad. */
export interface OpcionesUrlCorta {
  /**
   * URL base del server de la app (la que resuelve los enlaces cortos: `<server>/url/<código>`).
   * Si no se declara, se toma de `data-url-server` del `<html>`.
   */
  server?: string;
  /** Cabeceras extra al preguntar al server (p. ej. `authorization`). */
  headers?: Record<string, string>;
  /** `credentials` de la petición al server (por defecto `omit`). */
  credentials?: RequestCredentials;
  /** Dónde se pinta el estado cuando el enlace no se puede seguir (por defecto, el `<body>`). */
  contenedor?: HTMLElement;
  /** Textos del estado, por estado (si faltan, los del kit, traducidos). */
  textos?: TextosUrlCorta;
}
