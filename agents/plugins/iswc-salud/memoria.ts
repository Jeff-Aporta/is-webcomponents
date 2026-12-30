// @contexto INDICE.md · agents/specs/testing.md
/**
 * memoria.ts — LA MEMORIA DE PRUEBAS DE UN PROYECTO: cooldown y tiempos en un solo sitio por equipo.
 *
 * La usan todos los corredores y todos los agentes, en cualquier carpeta de trabajo: lo que uno pasó en verde no lo repite otro.
 * Vive en `~/.cooldown/<app>.sqlite` (`COOLDOWN_DIR` cambia la carpeta) y la guarda DER (`fns/almacen.ts`).
 *
 *   import { usarMemoria } from "@iswc/salud/memoria.ts";
 *   usarMemoria("crm");          // antes de lanzar pruebas; `pruebas.ts` y `deno-test.ts` la toman solos
 *
 * REGLA DURA: el cooldown no se salta jamás. Lo que cubre tu cambio se suelta con `COOLDOWN_SUELTA=<trozos de sus archivos>`.
 */
import { homedir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import type { TestCooldown } from "../../../src/vendor-distributions/shared/schemas.ts";
import { abrirAlmacen } from "./fns/almacen.ts";
import { crearCooldown, migrarCooldownsJson } from "./fns/cooldown.ts";
import type { TAlmacenSalud, TCooldownContexto } from "./schemas.ts";

/** ¿Este archivo cubre el cambio (`COOLDOWN_SUELTA`)? Para los corredores que no son los del kit. */
export { sueltaCooldown } from "../../../src/vendor-distributions/shared/testing/test-cooldown.ts";

const carpeta = (): string => process.env["COOLDOWN_DIR"] ?? join(homedir(), ".cooldown");

/** El almacén del proyecto. Trae una vez lo que hubiera en el JSON de antes (`~/.cooldown/<app>.json`). */
export async function abrirMemoria(app: string): Promise<TAlmacenSalud> {
    const almacen = await abrirAlmacen(join(carpeta(), `${app}.sqlite`));
    if (!(await almacen.contar("cooldowns", { app }))) await migrarCooldownsJson(almacen, { rutaJson: join(carpeta(), `${app}.json`), app });
    return almacen;
}

/** El cooldown del proyecto con la forma que piden los corredores del kit. Se abre al primer uso. */
export function memoriaDe(app: string): TestCooldown & Required<Pick<TestCooldown, "corrida">> {
    let abierta: Promise<TAlmacenSalud> | null = null;
    const almacen = (): Promise<TAlmacenSalud> => abierta ??= abrirMemoria(app);
    const cool = async (): Promise<TCooldownContexto> => crearCooldown(await almacen(), { app, contexto: "e2e" });
    const memoria: TestCooldown & Required<Pick<TestCooldown, "corrida">> = {
        async check(id) {
            const c = await (await cool()).check(id);
            return c.skip ? { skip: true, until: c.until, remainingMs: c.remainingMs } : { skip: false };
        },
        async record(id, ms, ok, factor) {
            await (await cool()).record(id, ms, ok, factor);
        },
        async run(id, fn) {
            const c = await memoria.check(id);
            if (c.skip) return { skipped: true, until: c.until, remainingMs: c.remainingMs };
            const t0 = Date.now();
            try {
                const value = await fn();
                const durationMs = Date.now() - t0;
                await memoria.record(id, durationMs, true);
                return { skipped: false, durationMs, value };
            } catch (e) {
                await memoria.record(id, Date.now() - t0, false);
                throw e;
            }
        },
        async entries() {
            const lista = await (await almacen()).cooldowns(app, "e2e");
            return Object.fromEntries(lista.map((c) => [c.clave, { durationMs: c.duracionMs, okAt: c.okAt, until: c.until, ...(c.failAt === null ? {} : { failAt: c.failAt }) }]));
        },
        async corrida(c) {
            const a = await almacen();
            const dura = new Map((await a.cooldowns(app, "e2e")).map((x) => [x.clave, x.duracionMs]));
            const ahorroMs = c.enPausa.reduce((n, id) => n + (dura.get(id) ?? 0), 0);
            const { suite, inicio, fin, total, rojos } = c;
            await a.registrarCorrida({ app, contexto: "e2e", suite, estado: rojos ? "rojo" : "verde", inicio, fin, duracionMs: fin - inicio, total, enPausa: c.enPausa.length, rojos, ahorroMs });
        },
    };
    return memoria;
}

/** Deja la memoria del proyecto puesta para los corredores de este proceso. */
export function usarMemoria(app: string): ReturnType<typeof memoriaDe> {
    const memoria = memoriaDe(app);
    globalThis.__iswcCooldown = () => memoria;
    return memoria;
}
