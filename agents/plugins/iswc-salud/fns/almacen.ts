// @contexto INDICE.md · agents/specs/testing.md
/**
 * fns/almacen.ts — los registros de pruebas de una app: corridas, chequeos, cooldowns y reconfirmaciones.
 *
 * Todo pasa por los controladores de DER: las tablas salen de la definición del plugin (`index.ts`) y aquí no se escribe SQL.
 * Cambiar de motor es cambiar la base que se le da a `createServer`. Lo de más de 30 días se purga solo.
 */
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createServer } from "@Jeff-Aporta/DER/src/02-controllers/server/index.ts";
import type { ServerPluginDef } from "@Jeff-Aporta/DER/src/02-controllers/server/schemas.ts";
import { sqliteDatabase } from "@Jeff-Aporta/DER/src/02-controllers/server/sqlite.ts";
import { ctrl, fila, filas, porPk } from "@Jeff-Aporta/DER/src/03-plugins/00-common/tablas.ts";
import { saludPlugin } from "../index.ts";
import type { Contexto, TCooldown, TCorrida, TFilaChequeo, TFilaSalud, TReconfirmacionFila, TResumenRepo, TResumenTiempos, TTablaSalud } from "../schemas.ts";
import { RETENTION_DAYS } from "../schemas.ts";

const MS_DIA = 86_400_000;
const HOJA = 500;
/** La columna de tiempo por la que se purga cada tabla. */
const TIEMPO: Record<TTablaSalud, string> = { corridas: "fin", chequeos: "fin", cooldowns: "registrado", reconfirmaciones: "fin" };

const num = (v: unknown): number => Number(v ?? 0);
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const texto = (v: unknown): string | null => (typeof v === "string" ? v : null);

const comoCooldown = (f: TFilaSalud): TCooldown => ({
    app: String(f["app"]),
    contexto: String(f["contexto"]) as Contexto,
    clave: String(f["clave"]),
    duracionMs: num(f["duracion_ms"]),
    okAt: numOrNull(f["ok_at"]),
    until: num(f["until"]),
    failAt: numOrNull(f["fail_at"]),
    huella: texto(f["huella"]),
});

const comoChequeo = (f: TFilaSalud): TFilaChequeo => ({
    app: String(f["app"]),
    contexto: String(f["contexto"]) as Contexto,
    suite: String(f["suite"]),
    caso: String(f["caso"]),
    estado: String(f["estado"]) as TFilaChequeo["estado"],
    inicio: num(f["inicio"]),
    fin: num(f["fin"]),
    duracionMs: num(f["duracion_ms"]),
    detalle: texto(f["detalle"]),
    evidencia: texto(f["evidencia"]),
    proxima: numOrNull(f["proxima"]),
});

const suma = (l: readonly TFilaSalud[], campo: string): number => l.reduce((n, f) => n + num(f[campo]), 0);
const media = (l: readonly TFilaSalud[]): number | null => (l.length ? Math.round(suma(l, "duracion_ms") / l.length) : null);

/** Abre (o crea) los registros de pruebas en `ruta`. */
export async function openStore(ruta: string, opciones: { diasRetencion?: number; ahora?: number } = {}) {
    if (ruta !== ":memory:") mkdirSync(dirname(ruta), { recursive: true });
    // Varios agentes a la vez sobre el mismo archivo: DER espera su turno para escribir.
    const db = sqliteDatabase(ruta);
    const salud = createServer(saludPlugin as ServerPluginDef, { db });
    for (const c of salud.list) await c.seed();

    const allRows = async (table: TTablaSalud, where: TFilaSalud): Promise<TFilaSalud[]> => {
        const out: TFilaSalud[] = [];
        for (let page = 1;; page++) {
            const hoja = await filas<TFilaSalud>(salud, table, { where, page, pageSize: HOJA });
            out.push(...hoja);
            if (hoja.length < HOJA) return out;
        }
    };
    const alta = async (table: TTablaSalud, data: TFilaSalud): Promise<number> => {
        const c = ctrl(salud, table);
        return num(fila(await c.post(c.pojo(data)))["id"]);
    };

    const registrarCorrida = (c: TCorrida): Promise<number> => alta("corridas", {
        app: c.app, contexto: c.contexto, suite: c.suite, estado: c.estado, inicio: c.inicio, fin: c.fin, duracion_ms: c.duracionMs,
        total: c.total ?? null, en_pausa: c.enPausa ?? null, rojos: c.rojos ?? null, ahorro_ms: c.ahorroMs ?? null, detalle: c.detalle ?? null,
    });

    const registrarChequeo = (c: TFilaChequeo, corrida?: number): Promise<number> => alta("chequeos", {
        corrida: corrida ?? null, app: c.app, contexto: c.contexto, suite: c.suite, caso: c.caso, estado: c.estado, inicio: c.inicio, fin: c.fin,
        duracion_ms: c.duracionMs, detalle: c.detalle ?? null, evidencia: c.evidencia ?? null, proxima: c.proxima ?? null,
    });

    const registrarReconfirmacion = (r: TReconfirmacionFila): Promise<number> => alta("reconfirmaciones", {
        app: r.app, caso: r.caso, intento: r.intento, inicio: r.inicio, fin: r.fin, estado: r.estado, detalle: r.detalle ?? null,
    });

    const readCooldown = async (app: string, contexto: Contexto, clave: string): Promise<TCooldown | null> => {
        const f = await porPk<TFilaSalud>(salud, "cooldowns", { app, contexto, clave });
        return f ? comoCooldown(f) : null;
    };

    const saveCooldown = async (c: TCooldown): Promise<void> => {
        const cool = ctrl(salud, "cooldowns");
        const data = cool.pojo({ app: c.app, contexto: c.contexto, clave: c.clave, duracion_ms: c.duracionMs, ok_at: c.okAt, until: c.until, fail_at: c.failAt, registrado: Date.now(), huella: c.huella ?? null });
        const cambiar = async (): Promise<boolean> => (await readCooldown(c.app, c.contexto, c.clave)) !== null && (await cool.put(data)) !== null;
        if (await cambiar()) return;
        try {
            await cool.post(data);
        } catch (e) {
            // Otro proceso pudo crearla entre medias: entonces ya se puede cambiar.
            if (!(await cambiar())) throw e;
        }
    };

    const cooldowns = async (app: string, contexto: Contexto): Promise<TCooldown[]> => (await allRows("cooldowns", { app, contexto })).map(comoCooldown);

    /** Lo que resume la memoria del repo: qué está en pausa, cuánto se ahorra y qué está rojo. */
    const resumen = async (app: string, opciones: { now?: number; top?: number } = {}): Promise<TResumenRepo> => {
        const now = opciones.now ?? Date.now();
        const top = opciones.top ?? 10;
        const cools = await cooldowns(app, "e2e");
        const enPausa = cools.filter((c) => c.until > now).length;
        const masLentas = [...cools].sort((a, b) => b.duracionMs - a.duracionMs).slice(0, top).map((c) => ({ clave: c.clave, duracionMs: c.duracionMs }));
        const rojas = cools.filter((c) => c.until <= 0).sort((a, b) => (b.failAt ?? 0) - (a.failAt ?? 0)).slice(0, top).map((c) => ({ clave: c.clave, failAt: c.failAt ?? 0 }));
        const vueltas = await allRows("corridas", { app });
        const since = now - MS_DIA;
        const runsToday = vueltas.filter((f) => num(f["fin"]) >= since).length;
        const ahorroMin = Math.round(suma(vueltas, "ahorro_ms") / 60_000);
        return { app, enPausa, corridasHoy: runsToday, ahorroMin, masLentas, rojas };
    };

    const historialChequeo = async (app: string, contexto: Contexto, caso: string, limite = 50): Promise<TFilaChequeo[]> =>
        (await filas<TFilaSalud>(salud, "chequeos", { where: { app, contexto, caso }, orderBy: "-fin", page: 1, pageSize: limite })).map(comoChequeo);
    const lastCheck = async (app: string, contexto: Contexto, caso: string): Promise<TFilaChequeo | null> => (await historialChequeo(app, contexto, caso, 1))[0] ?? null;

    /** Lo que tardan las vueltas de cada suite: las enteras (nada en pausa) contra las que pausaron algo. */
    const tiempos = async (app: string): Promise<TResumenTiempos[]> => {
        const vueltas = await allRows("corridas", { app });
        return [...new Set(vueltas.map((f) => String(f["suite"])))].map((suite) => {
            const suyas = vueltas.filter((f) => f["suite"] === suite);
            const enteras = suyas.filter((f) => !num(f["en_pausa"]));
            const withPause = suyas.filter((f) => num(f["en_pausa"]) > 0);
            return { app, suite, enteras: enteras.length, conPausa: withPause.length, mediaEnteraMs: media(enteras), mediaConPausaMs: media(withPause), ahorroMs: suma(suyas, "ahorro_ms") };
        });
    };

    const purgar = async (dias: number, now = Date.now()): Promise<number> => {
        let count = 0;
        for (const table of Object.keys(TIEMPO) as TTablaSalud[]) {
            const c = ctrl(salud, table);
            const viejas = await allRows(table, { [TIEMPO[table]]: { lt: now - dias * MS_DIA } });
            for (const f of viejas) await c.delete(c.pojo(f));
            count += viejas.length;
        }
        return count;
    };

    const contar = async (table: TTablaSalud, where: TFilaSalud = {}): Promise<number> => (await allRows(table, where)).length;
    const close = (): Promise<void> => db.kysely.destroy();

    await purgar(opciones.diasRetencion ?? RETENTION_DAYS, opciones.ahora ?? Date.now());
    return { registrarCorrida, registrarChequeo, registrarReconfirmacion, saveCooldown, readCooldown, cooldowns, lastCheck, historialChequeo, tiempos, resumen, purgar, contar, close };
}
