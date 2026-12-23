// @contexto INDICE.md · src/cdn/build/README.md
/**
 * verificar-imports-publicados.schemas.ts — Zod schemas para los tipos del guardian de las rutas publicadas.
 */
import { z } from 'zod';

/** Una ruta del kit que pide el consumidor y el kit NO publica (el CDN responde 404). */
export const RouteRotaSchema = z.object({
  /** Ruta dentro de `dist/cdn` del kit (la que no existe). */
  route: z.string(),
  /** Archivos del consumidor que la piden. */
  usos: z.array(z.string()),
  /** Por qué se considera rota. */
  motivo: z.string(),
});
export type RouteRota = z.infer<typeof RouteRotaSchema>;

/** Informe del guardian: cuántas rutas se comprobaron y cuáles están rotas. */
export const InformeSchema = z.object({
  /** Rutas comprobadas (únicas). */
  routes: z.number(),
  /** Las que no existen en el dist del kit. */
  rotas: z.array(RouteRotaSchema),
  /** Carpeta del consumidor revisada. */
  dist: z.string(),
});
export type Informe = z.infer<typeof InformeSchema>;
