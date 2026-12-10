// @contexto INDICE.md · tests/e2e/README.md
/**
 * ux-proposals.schemas.ts — tipos del recorrido UX/UI (`tests/e2e/10-ux-proposals.test.ts`).
 *
 * Regla del repo (agents/specs/typescript/spec.md): los tipos se declaran SOLO
 * en ficheros `*.schemas.ts`. Este fichero aporta al recorrido UX/UI:
 *
 *   1. El resultado ampliado (veredicto + bloque de diagnostico) que el test
 *      vuelca en `.e2e-ux/last.json`.
 *   2. Las vistas de los custom elements que el recorrido manipula por API
 *      (`show()`, `create()`, `verify()`, `open`, `controller`, `actions`,
 *      `columns`, `rows`, `config`).
 *
 * Las vistas de custom elements se declaran como `type` plano (interseccion con
 * `HTMLElement`): Zod no sabe describir un elemento con sus metodos, y aqui
 * solo hace falta la FORMA que el test usa, no el dato que cruza el proceso.
 *
 * OJO: las vistas se usan DENTRO de `page.evaluate`, cuyo cuerpo se serializa
 * y viaja al navegador. Por eso son tipos importados con `import type`: al
 * transpilarse desaparecen y no dejan ninguna referencia en el JS que viaja.
 */
import { z } from "zod";
import { ResultadoUxSchema } from "./e2e.schemas.js";

/**
 * Elemento que expone `open` en propiedad (lightbox, float-card, popconfirm).
 */
export type ElementoConOpen = HTMLElement & { open?: boolean };

/**
 * Elemento con `show()` (dialog, drawer, popconfirm, tooltip, confirm-delete).
 *
 * El metodo se declara OBLIGATORIO porque el recorrido lo llama sin
 * comprobarlo: asi el tipo describe exactamente lo que el test hace.
 */
export type ElementoConShow = HTMLElement & { show(): void };

/**
 * Elemento con `create()` (el `<iswc-toast>` fabrica el toast y lo devuelve).
 */
export type ToasterConCreate = HTMLElement & {
  create: (mensaje: string, opciones: object) => Promise<HTMLElement>;
};

/**
 * Elemento con `verify()` (el `<iswc-modal-verificacion>`).
 */
export type ElementoConVerify = HTMLElement & { verify(): Promise<unknown> };

/**
 * Bloque de diagnostico del recorrido: checks informativos que no deciden el
 * veredicto pero se guardan en `.e2e-ux/last.json` para depurar.
 *
 * Los checks con forma heterogenea (command-palette, media, overlays) se
 * declaran como `unknown`: son datos de solo lectura para diagnostico y su
 * forma exacta cambia con cada proposal, asi que fijarla aqui seria mentir.
 */
export const DiagnosticoUxSchema = z.object({
  textCenterOffset: z.number().optional(),
  animNormalDuration: z.string().optional(),
  focusVisibleOk: z.boolean().optional(),
  formsAria: z.object({ total: z.number(), conLabel: z.number() }).optional(),
  escapeOk: z.boolean().optional(),
  hotkeyOk: z.unknown().optional(),
  escapeCmdOk: z.unknown().optional(),
  arrowNavOk: z.unknown().optional(),
  ariaOk: z.unknown().optional(),
  liveOk: z.unknown().optional(),
  overlayAriaOk: z.unknown().optional(),
  mediaKbd: z.unknown().optional(),
  mediaState: z.unknown().optional(),
  mediaBusy: z.unknown().optional(),
  mediaDisabled: z.unknown().optional(),
  badHttpUrls: z.array(z.string()).optional(),
  erroresText: z.array(z.string()).optional(),
});
export type DiagnosticoUx = z.infer<typeof DiagnosticoUxSchema>;

/**
 * Resultado del recorrido UX/UI: el veredicto (`ResultadoUxSchema`) mas el
 * bloque de diagnostico.
 */
export const ResultadoUxDetalladoSchema = ResultadoUxSchema.merge(DiagnosticoUxSchema);
export type ResultadoUxDetallado = z.infer<typeof ResultadoUxDetalladoSchema>;
