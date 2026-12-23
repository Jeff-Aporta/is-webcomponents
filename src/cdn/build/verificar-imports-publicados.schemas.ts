// @contexto INDICE.md · src/cdn/build/README.md
/**
 * verificar-imports-publicados.schemas.ts — Zod schemas para los tipos del guardian de las rutas publicadas.
 */
import { z } from 'zod';

/** Una ruta del kit que pide el consumidor y el kit NO publica (el CDN responde 404). */
export const RutaRotaSchema = z.object({
  /** Ruta dentro de `dist/cdn` del kit (la que no existe). */
  ruta: z.string(),
  /** Archivos del consumidor que la piden. */
  usos: z.array(z.string()),
  /** Por qué se considera rota. */
  motivo: z.string(),
});
export type RutaRota = z.infer<typeof RutaRotaSchema>;

/** Informe del guardian: cuántas rutas se comprobaron y cuáles están rotas. */
export const InformeSchema = z.object({
  /** Rutas comprobadas (únicas). */
  rutas: z.number(),
  /** Las que no existen en el dist del kit. */
  rotas: z.array(RutaRotaSchema),
  /** Carpeta del consumidor revisada. */
  dist: z.string(),
});
export type Informe = z.infer<typeof InformeSchema>;
