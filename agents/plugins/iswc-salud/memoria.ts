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
 * REGLA DURA: el cooldown no se salta jamás. Lo que cambió se suelta solo: si el archivo de la prueba cambió, su huella deja de
 * valer y la prueba corre de nuevo (§reglas 2 del plan de la memoria de pruebas).
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import process from "node:process";
import type { TestCooldown, TestCorrida } from "../../../src/vendor-distributions/shared/schemas.ts";
import { openStore } from "./fns/almacen.ts";
import { createCooldown, migrarCooldownsJson } from "./fns/cooldown.ts";
import type { TAlmacenSalud, TCooldownContexto } from "./schemas.ts";

/** La memoria de un proyecto, con la forma que piden los corredores del kit. */
export type Memoria = TestCooldown & Required<Pick<TestCooldown, "corrida">>;

/** Dónde vive la memoria de las pruebas (`COOLDOWN_DIR` la mueve; por defecto, la carpeta del equipo). */
export function memoryDir(): string {
    return process.env["COOLDOWN_DIR"] ?? join(homedir(), ".cooldown");
}

/** La raíz del repo: el ancestro más cercano con `.git` (fichero o carpeta: también vale un worktree). */
export function raizDelRepo(cwd: string = process.cwd()): string {
    let dir = resolve(cwd);
    for (;;) {
        if (existsSync(join(dir, ".git"))) return dir;
        const padre = dirname(dir);
        if (padre === dir) return resolve(cwd);
        dir = padre;
    }
}

/** El nombre del repo y el subproyecto (la carpeta dentro del repo desde la que se corre). */
export function donde(cwd: string = process.cwd()): { app: string; subproyecto: string } {
    const raiz = raizDelRepo(cwd);
    const sub = relative(raiz, resolve(cwd)).split(sep).join("/");
    return { app: basename(raiz), subproyecto: sub };
}

/** El almacén del proyecto. Trae una vez lo que hubiera en el JSON de antes (`~/.cooldown/<app>.json`) y lo aparta con su nombre de migrado. */
export async function openMemory(app: string): Promise<TAlmacenSalud> {
    const almacen = await openStore(join(memoryDir(), `${app}.sqlite`));
    await migrarCooldownsJson(almacen, { jsonPath: join(memoryDir(), `${app}.json`), app });
    return almacen;
}

/** El cooldown del proyecto con la forma que piden los corredores del kit. Se abre al primer uso. */
export function memoriaDe(app: string, opciones: { subproyecto?: string } = {}): Memoria {
    const subproyecto = (opciones.subproyecto ?? "").replace(/^\/+|\/+$/g, "");
    /** La clave lleva el subproyecto: `front-crm/x.test.ts::W-1` y `api-crm/x.test.ts::W-1` no se chocan. */
    const key = (id: string): string => (subproyecto ? `${subproyecto}/${id}` : id);
    let abierta: Promise<TAlmacenSalud> | null = null;
    const almacen = (): Promise<TAlmacenSalud> => abierta ??= openMemory(app);
    const cool = async (): Promise<TCooldownContexto> => createCooldown(await almacen(), { app, contexto: "e2e" });
    const memoria: Memoria = {
        async check(id, huella) {
            const c = await (await cool()).check(key(id), huella);
            return c.skip ? { skip: true, until: c.until, remainingMs: c.remainingMs } : { skip: false };
        },
        async record(id, ms, ok, factor, huella) {
            await (await cool()).record(key(id), ms, ok, factor, huella);
        },
        async run(id, fn, huella) {
            const c = await memoria.check(id, huella);
            if (c.skip) return { skipped: true, until: c.until, remainingMs: c.remainingMs };
            const t0 = Date.now();
            try {
                const value = await fn();
                const durationMs = Date.now() - t0;
                await memoria.record(id, durationMs, true, 1, huella);
                return { skipped: false, durationMs, value };
            } catch (e) {
                await memoria.record(id, Date.now() - t0, false, 1, huella);
                throw e;
            }
        },
        async entries() {
            const list = await (await almacen()).cooldowns(app, "e2e");
            return Object.fromEntries(list.map((c) => [c.clave, { durationMs: c.duracionMs, okAt: c.okAt, until: c.until, ...(c.failAt === null ? {} : { failAt: c.failAt }) }]));
        },
        async corrida(c: TestCorrida) {
            const a = await almacen();
            const dura = new Map((await a.cooldowns(app, "e2e")).map((x) => [x.clave, x.duracionMs]));
            const ahorroMs = c.enPausa.reduce((n, id) => n + (dura.get(key(id)) ?? 0), 0);
            const { suite, inicio, fin, total, rojos } = c;
            await a.registrarCorrida({ app, contexto: "e2e", suite, estado: rojos ? "rojo" : "verde", inicio, fin, duracionMs: fin - inicio, total, enPausa: c.enPausa.length, rojos, ahorroMs });
        },
    };
    return memoria;
}

/** Deja la memoria del proyecto puesta para los corredores de este proceso. */
export function usarMemoria(app: string, opciones: { subproyecto?: string } = {}): Memoria {
    const memoria = memoriaDe(app, opciones);
    globalThis.__iswcCooldown = () => memoria;
    return memoria;
}

/**
 * El corredor abre la memoria con el nombre del repo si nadie la puso (§contrato del plan): no hay camino sin memoria.
 * Lo registra el plugin al importarse; el nombre del repo sale de la raíz del proyecto y el subproyecto, de la carpeta actual.
 */
globalThis.__iswcOpenMemory = (app?: string, subproyecto?: string): Memoria => {
    const d = donde();
    return memoriaDe(app ?? d.app, { subproyecto: subproyecto ?? d.subproyecto });
};
