// @contexto INDICE.md · agents/specs/testing.md
/**
 * fns/cooldown.ts — el cooldown de un contexto sobre el almacén, y la entrada de lo que antes se guardaba en JSON.
 */
import { existsSync, readFileSync, renameSync } from "node:fs";
import type { Contexto, TAlmacenSalud, TCooldown, TCooldownContexto, TResultadoMigracion } from "../schemas.ts";
import { FACTOR_COOLDOWN, ZEntradaCooldownLegacy } from "../schemas.ts";

/** El cooldown de un contexto (`e2e` o `consistencia`). `factor`: 1440 por defecto (1 min de verde -> 24 h). */
export function createCooldown(almacen: TAlmacenSalud, opciones: { app: string; contexto: Contexto; factor?: number; now?: () => number }): TCooldownContexto {
    const factor = opciones.factor ?? FACTOR_COOLDOWN;
    const ahora = opciones.now ?? (() => Date.now());
    const read = (clave: string): Promise<TCooldown | null> => almacen.readCooldown(opciones.app, opciones.contexto, clave);
    return {
        read,
        async check(clave, huella) {
            const f = await read(clave);
            const t = ahora();
            if (!f || f.until <= t) return { skip: false, until: f?.until ?? -1, remainingMs: 0 };
            // El verde vale mientras el archivo de la prueba sea el mismo: si cambió, la prueba corre.
            // Una fila vieja (sin huella) no vale: no se sabe si su archivo cambió, así que la prueba corre una vez más.
            if (huella !== undefined && huella !== "" && f.huella !== huella) return { skip: false, until: f.until, remainingMs: 0 };
            return { skip: true, until: f.until, remainingMs: f.until - t };
        },
        record(clave, duracionMs, ok, factorCooldown = 1, huella) {
            const t = ahora();
            const dura = Math.max(0, Math.round(duracionMs));
            const until = ok ? t + Math.round(dura * factor * factorCooldown) : -1;
            return almacen.saveCooldown({ app: opciones.app, contexto: opciones.contexto, clave, duracionMs: dura, okAt: ok ? t : null, until, failAt: ok ? null : t, huella: huella ?? null });
        },
    };
}

/**
 * Trae del JSON de antes los cooldowns VIGENTES, con su `until` intacto: lo que estaba en pausa sigue en pausa. Lo vencido y lo rojo
 * no se trae. Repetirla no cambia nada.
 *
 * El JSON se lee UNA vez: después se renombra a `<fichero>.migrado`, así que no queda ningún JSON de cooldown vivo.
 */
export async function migrarCooldownsJson(almacen: TAlmacenSalud, opciones: { jsonPath: string; app: string; contexto?: Contexto; now?: () => number }): Promise<TResultadoMigracion> {
    const res: TResultadoMigracion = { importados: 0, omitidos: 0 };
    if (!existsSync(opciones.jsonPath)) return res;
    let crudo: unknown;
    try {
        crudo = JSON.parse(readFileSync(opciones.jsonPath, "utf8"));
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
        await almacen.saveCooldown({ app: opciones.app, contexto: opciones.contexto ?? "e2e", clave, duracionMs: Math.round(durationMs ?? 0), okAt: okAt ?? null, until, failAt: null });
        res.importados += 1;
    }
    // El JSON viejo ya no se escribe: se aparta con su nombre de migrado.
    try {
        renameSync(opciones.jsonPath, `${opciones.jsonPath}.migrado`);
    } catch {
        // Si no se puede renombrar (permisos), el JSON queda como estaba: la memoria ya está en SQLite.
    }
    return res;
}
