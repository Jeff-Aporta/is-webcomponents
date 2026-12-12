// @contexto INDICE.md · src/core/README.md
/**
 * notificar.schemas.ts — Zod schemas para los tipos públicos de `notificar()` (avisos del kit).
 */
import { z } from 'zod';

/** Tono del aviso (mismo vocabulario que iswc-toast). */
export const TonoAvisoSchema = z.enum(['neutral', 'info', 'success', 'warning', 'danger']);
export type TonoAviso = z.infer<typeof TonoAvisoSchema>;

/** Opciones del aviso. */
export const OpcionesAvisoSchema = z.object({
  body: z.string().optional(),
  tag: z.string().optional(),
  tono: TonoAvisoSchema.optional(),
  icon: z.string().optional(),
  soloOculta: z.boolean().optional(),
  duracion: z.number().optional(),
  alClic: z.function().optional(),
});
export type OpcionesAviso = z.infer<typeof OpcionesAvisoSchema> & { alClic?: () => void };

/** Puente nativo opcional (apps empaquetadas). Devuelve true si mostró el aviso. */
export type NotificarNativo = (titulo: string, o: OpcionesAviso) => boolean | Promise<boolean>;
