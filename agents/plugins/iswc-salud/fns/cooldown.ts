// @contexto INDICE.md · agents/specs/testing.md
/**
 * fns/cooldown.ts — el cooldown de un contexto sobre el almacén, y la entrada de lo que antes se guardaba en JSON.
 */
import { existsSync, readFileSync } from "node:fs";
import type { Contexto, TAlmacenSalud, TCooldown, TCooldownContexto, TResultadoMigracion } from "../schemas.ts";
import { FACTOR_COOLDOWN, ZEntradaCooldownLegacy } from "../schemas.ts";

/** El cooldown de un contexto (`e2e` o `consistencia`). `factor`: 1440 por defecto (1 min de verde -> 24 h). */
export function crearCooldown(almacen: TAlmacenSalud, opciones: { app: string; contexto: Contexto; factor?: number; now?: () => number }): TCooldownContexto {
    const factor = opciones.factor ?? FACTOR_COOLDOWN;
    const ahora = opciones.now ?? (() => Date.now());
    const leer = (clave: string): Promise<TCooldown | null> => almacen.leerCooldown(opciones.app, opciones.contexto, clave);
    return {
        leer,
        async check(clave) {
            const f = await leer(clave);
            const t = ahora();
            return f && f.until > t ? { skip: true, until: f.until, remainingMs: f.until - t } : { skip: false, until: f?.until ?? -1, remainingMs: 0 };
        },
        record(clave, duracionMs, ok, factorCooldown = 1) {
            const t = ahora();
            const dura = Math.max(0, Math.round(duracionMs));
            const until = ok ? t + Math.round(dura * factor * factorCooldown) : -1;
            return almacen.guardarCooldown({ app: opciones.app, contexto: opciones.contexto, clave, duracionMs: dura, okAt: ok ? t : null, until, failAt: ok ? null : t });
        },
    };
}

/**
 * Trae del JSON de antes los cooldowns VIGENTES, con su `until` intacto: lo que estaba en pausa sigue en pausa. Lo vencido y lo rojo
 * no se trae. Repetirla no cambia nada.
 */
export async function migrarCooldownsJson(almacen: TAlmacenSalud, opciones: { rutaJson: string; app: string; contexto?: Contexto; now?: () => number }): Promise<TResultadoMigracion> {
    const res: TResultadoMigracion = { importados: 0, omitidos: 0 };
    if (!existsSync(opciones.rutaJson)) return res;
    let crudo: unknown;
    try {
        crudo = JSON.parse(readFileSync(opciones.rutaJson, "utf8"));
    } catch {
        return res;
    }
    if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) return res;
    const t = (opciones.now ?? (() => Date.now()))();
    for (const [clave, valor] of Object.entries(crudo)) {
        const e = ZEntradaCooldownLegacy.safeParse(valor);
        if (!e.success || e.data.until <= t) {
            res.omitidos += 1;
            continue;
        }
        const { durationMs, okAt, until } = e.data;
        await almacen.guardarCooldown({ app: opciones.app, contexto: opciones.contexto ?? "e2e", clave, duracionMs: Math.round(durationMs ?? 0), okAt: okAt ?? null, until, failAt: null });
        res.importados += 1;
    }
    return res;
}
