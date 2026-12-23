// @contexto INDICE.md · src/cdn/build/README.md
/**
 * contrato-rendimiento.schemas.ts — contratos del guardián del contrato de rendimiento
 * (`src/cdn/build/contrato-rendimiento.ts`): qué se le pide comprobar y qué devuelve.
 */
import { z } from 'zod';

/** Un incumplimiento del contrato: la regla que se rompió y el mensaje (con la ruta y el valor). */
export const IncumplimientoSchema = z.object({
  /** Regla rota (código estable): `manifiesto-hashes`, `html-cascada`, … */
  regla: z.string(),
  /** Qué pasa, con la ruta y el valor: el mensaje que ve quien arregla. */
  mensaje: z.string(),
});
export type Incumplimiento = z.infer<typeof IncumplimientoSchema>;

/** Qué comprobar en una app o plugin publicado. */
export const OpcionesContratoSchema = z.object({
  /** Carpeta de la app (la que tiene `deno.json`). */
  raiz: z.string(),
  /** Carpeta publicada, relativa a `raiz`. Por defecto `dist/cdn`. */
  salida: z.string().optional(),
  /** Prefijo de los tags de la app (`crm`): nombra el registrador (`crmLoader.min.mjs`). */
  prefijo: z.string().optional(),
  /** La app se publica como plugin: se exige `plugin.json` con el contrato completo. */
  plugin: z.boolean().optional(),
  /** El origen es mutable (Pages, localhost): se exige `?v=` (hash de contenido) en las referencias. */
  mutable: z.boolean().optional(),
  /** Páginas a comprobar (relativas a `raiz`). Por defecto: los HTML con las marcas `iswc:precarga`. */
  html: z.array(z.string()).optional(),
});
export type OpcionesContrato = z.infer<typeof OpcionesContratoSchema>;
