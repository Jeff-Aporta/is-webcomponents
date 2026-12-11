// @contexto INDICE.md · agents/skills/README.md
/**
 * minimax.schemas.ts — los tipos de `minimax.ts` (Zod + `z.infer`).
 */
import { z } from 'zod';

/** El `dev-token.json` del dev (la app lo trae como `dev-token.example.json`). */
export const DevTokenSchema = z.object({
  minimax: z.object({
    apiKey: z.string().min(10),
    model: z.string().default('MiniMax-M3'),
    baseUrl: z.string().url().default('https://api.minimax.io/v1'),
  }),
}).passthrough();
export type DevToken = z.infer<typeof DevTokenSchema>;

/** Las credenciales de MiniMax (la parte de `dev-token.json` que usa el gate). */
export type CredencialesMiniMax = DevToken['minimax'];

/** Un bloque de contenido de la API de MiniMax (texto, imagen o audio). */
export type Bloque = { type?: string; text?: string; mimeType?: string; data?: string; content?: unknown[]; input?: unknown };

/** Un mensaje de la conversación que se manda a la API. */
export const MensajeApiSchema = z.object({
  role: z.string().optional(),
  content: z.unknown().optional(),
}).passthrough();
export type MensajeApi = z.infer<typeof MensajeApiSchema>;

/** Lo que Stagehand pasa al generador (`generate({ messages, responseFormat, … })`). */
export const ParamsGeneradorSchema = z.object({
  systemPrompt: z.string().optional(),
  messages: z.array(MensajeApiSchema).optional(),
  responseFormat: z.object({ schema: z.unknown().optional() }).passthrough().optional(),
  temperature: z.number().optional(),
}).passthrough();
export type ParamsGenerador = z.infer<typeof ParamsGeneradorSchema>;
