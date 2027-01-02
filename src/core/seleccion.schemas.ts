// @contexto INDICE.md · src/core/README.md
/**
 * seleccion.schemas.ts — contratos de la utilidad común de selección (`core/seleccion.ts`).
 */
import { z } from 'zod';

/** Cuántos se pueden elegir a la vez. */
export const ModoSeleccionSchema = z.enum(['ninguno', 'uno', 'multiple']);
export type ModoSeleccion = z.infer<typeof ModoSeleccionSchema>;

/** Qué hace un clic sin teclas: `abre` (lo de la lista; con algo elegido, suma o quita), `elige` (queda solo ese) o `libre` (no toca lo elegido). */
export const ClicSeleccionSchema = z.enum(['abre', 'elige', 'libre']);
export type ClicSeleccion = z.infer<typeof ClicSeleccionSchema>;

/** Una acción extra del catálogo, como datos JSON. `minimo`/`maximo` acotan con cuántos elegidos aplica. */
export const AccionSeleccionSchema = z
  .object({
    id: z.string().min(1),
    titulo: z.string().min(1),
    icono: z.string(),
    minimo: z.number().int().min(0).optional(),
    maximo: z.number().int().min(1).optional(),
  })
  .refine((a) => a.minimo === undefined || a.maximo === undefined || a.minimo <= a.maximo, 'minimo no puede pasar de maximo');
export type AccionSeleccion = z.infer<typeof AccionSeleccionSchema>;

/** El menú del kit que se abre donde se pulsó. */
export type MenuFlotante = HTMLElement & { openAt(x: number, y: number): void };
/** Una opción del menú del elemento (clic derecho): la primera es siempre `seleccionar` o `quitar`. */
export type AccionMenuSeleccion = Pick<AccionSeleccion, 'id' | 'titulo' | 'icono'>;

/** Lo que recibe el `menu` del catálogo: él lo pinta con sus componentes y llama a `ejecutar`. */
export type MenuSeleccion = {
  /** El elemento del clic derecho. */
  id: string;
  /** Sobre qué actúan las acciones extra: lo elegido si el elemento lo está; si no, solo él. */
  ids: string[];
  x: number;
  y: number;
  acciones: AccionMenuSeleccion[];
  ejecutar: (accion: string) => void;
};

const funcion = <T>() => z.custom<T>((v) => typeof v === 'function', 'se esperaba una función');

export const OpcionesSeleccionSchema = z.object({
  /** Selector CSS (en el shadow y en el light DOM del host) o función que devuelve los elementos, en orden. */
  items: z.union([z.string().min(1), funcion<() => Iterable<Element>>()]),
  /** El id estable de un elemento: la selección se guarda por id, no por nodo. */
  idDe: funcion<(el: Element) => string>(),
  modo: ModoSeleccionSchema.default('multiple'),
  /** Todos los ids que existen, en orden, cuando no todos están en el DOM (listas virtuales o paginadas). */
  ids: funcion<() => string[]>().optional(),
  /** Los ids por los que pasan mayús+clic y mayús+flechas, en orden, si no son todos (un árbol con ramas cerradas). */
  recorrido: funcion<() => string[]>().optional(),
  clic: ClicSeleccionSchema.default('abre'),
  /** La lista ya lleva su estado y su pintura y decide cuándo suelta: aquí solo los gestos; ella avisa con `fijar`. */
  controlada: z.boolean().default(false),
  /** Espacio, mayús+flechas y ctrl+A (y Escape, si no es controlada). Una lista controlada lo pide; las demás lo traen. */
  teclado: z.boolean().optional(),
  /** La tecla que, con ctrl o cmd, elige todo. */
  teclaTodos: z.string().length(1).default('a'),
  acciones: z.array(AccionSeleccionSchema).default([]),
  menu: funcion<(menu: MenuSeleccion) => void>().optional(),
  alCambiar: funcion<(ids: string[]) => void>().optional(),
});
export type OpcionesSeleccion = z.input<typeof OpcionesSeleccionSchema>;

export type SeleccionEventos = { 'iswc-seleccion': { ids: string[] }; 'iswc-seleccion-accion': { accion: string; ids: string[] } };

/** La selección viva: `elegidos` va en el orden de la lista; `actualizar` vuelve a marcar tras repintar y suelta lo que ya no existe; `fijar` deja exactamente esos ids sin avisar. */
export type Seleccion = { readonly elegidos: string[]; elegir(id: string | string[]): void; quitar(id: string | string[]): void; alternar(id: string): void; todos(): void; soltar(): void; actualizar(): void; fijar(ids: string[]): void; desconectar(): void };
/** Un elemento que puede llevar estados propios. */
export type Marcable = Element & { estado?: (nombre: string, activo: boolean) => void };
