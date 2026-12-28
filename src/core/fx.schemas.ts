// @contexto INDICE.md · src/core/README.md
/**
 * fx.ts — contratos de la biblioteca de efectos `iswc-fx-*`.
 */
import { z } from 'zod';

/** Tono de un efecto: sale de la paleta activa. */
export const FxTonoSchema = z.enum(['danger', 'warning', 'success', 'info', 'brand', 'off']);
export type FxTono = z.infer<typeof FxTonoSchema>;

/** Nombre de efecto de `iswc-fx-<nombre>`. */
export const FxEfectoSchema = z.enum(['pulse', 'radar', 'run', 'breathe', 'shimmer', 'flash', 'pop', 'skeleton']);
export type FxEfecto = z.infer<typeof FxEfectoSchema>;
