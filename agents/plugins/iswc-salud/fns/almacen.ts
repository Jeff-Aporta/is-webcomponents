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
import type { Contexto, TCooldown, TCorrida, TFilaChequeo, TFilaSalud, TReconfirmacionFila, TResumenTiempos, TTablaSalud } from "../schemas.ts";
import { DIAS_RETENCION } from "../schemas.ts";

const MS_DIA = 86_400_000;
const HOJA = 500;
/** La columna de tiempo por la que se purga cada tabla. */
const TIEMPO: Record<TTablaSalud, string> = { corridas: "fin", chequeos: "fin", cooldowns: "registrado", reconfirmaciones: "fin" };

const numero = (v: unknown): number => Number(v ?? 0);
const numeroONulo = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const texto = (v: unknown): string | null => (typeof v === "string" ? v : null);

const comoCooldown = (f: TFilaSalud): TCooldown => ({
    app: String(f["app"]),
    contexto: String(f["contexto"]) as Contexto,
    clave: String(f["clave"]),
    duracionMs: numero(f["duracion_ms"]),
    okAt: numeroONulo(f["ok_at"]),
    until: numero(f["until"]),
    failAt: numeroONulo(f["fail_at"]),
});

const comoChequeo = (f: TFilaSalud): TFilaChequeo => ({
    app: String(f["app"]),
    contexto: String(f["contexto"]) as Contexto,
    suite: String(f["suite"]),
    caso: String(f["caso"]),
    estado: String(f["estado"]) as TFilaChequeo["estado"],
    inicio: numero(f["inicio"]),
    fin: numero(f["fin"]),
    duracionMs: numero(f["duracion_ms"]),
    detalle: texto(f["detalle"]),
    evidencia: texto(f["evidencia"]),
    proxima: numeroONulo(f["proxima"]),
});

const suma = (l: readonly TFilaSalud[], campo: string): number => l.reduce((n, f) => n + numero(f[campo]), 0);
const media = (l: readonly TFilaSalud[]): number | null => (l.length ? Math.round(suma(l, "duracion_ms") / l.length) : null);

/** Abre (o crea) los registros de pruebas en `ruta`. */
export async function abrirAlmacen(ruta: string, opciones: { diasRetencion?: number; ahora?: number } = {}) {
    if (ruta !== ":memory:") mkdirSync(dirname(ruta), { recursive: true });
    // Varios agentes a la vez sobre el mismo archivo: DER espera su turno para escribir.
    const db = sqliteDatabase(ruta);
    const salud = createServer(saludPlugin as ServerPluginDef, { db });
    for (const c of salud.list) await c.seed();

    const todas = async (tabla: TTablaSalud, where: TFilaSalud): Promise<TFilaSalud[]> => {
        const out: TFilaSalud[] = [];
        for (let page = 1;; page++) {
            const hoja = await filas<TFilaSalud>(salud, tabla, { where, page, pageSize: HOJA });
            out.push(...hoja);
            if (hoja.length < HOJA) return out;
        }
    };
    const alta = async (tabla: TTablaSalud, datos: TFilaSalud): Promise<number> => {
        const c = ctrl(salud, tabla);
        return numero(fila(await c.post(c.pojo(datos)))["id"]);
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

    const leerCooldown = async (app: string, contexto: Contexto, clave: string): Promise<TCooldown | null> => {
        const f = await porPk<TFilaSalud>(salud, "cooldowns", { app, contexto, clave });
        return f ? comoCooldown(f) : null;
    };

    const guardarCooldown = async (c: TCooldown): Promise<void> => {
        const cool = ctrl(salud, "cooldowns");
        const datos = cool.pojo({ app: c.app, contexto: c.contexto, clave: c.clave, duracion_ms: c.duracionMs, ok_at: c.okAt, until: c.until, fail_at: c.failAt, registrado: Date.now() });
        const cambiar = async (): Promise<boolean> => (await leerCooldown(c.app, c.contexto, c.clave)) !== null && (await cool.put(datos)) !== null;
        if (await cambiar()) return;
        try {
            await cool.post(datos);
        } catch (e) {
            // Otro proceso pudo crearla entre medias: entonces ya se puede cambiar.
            if (!(await cambiar())) throw e;
        }
    };

    const cooldowns = async (app: string, contexto: Contexto): Promise<TCooldown[]> => (await todas("cooldowns", { app, contexto })).map(comoCooldown);

    const historialChequeo = async (app: string, contexto: Contexto, caso: string, limite = 50): Promise<TFilaChequeo[]> =>
        (await filas<TFilaSalud>(salud, "chequeos", { where: { app, contexto, caso }, orderBy: "-fin", page: 1, pageSize: limite })).map(comoChequeo);
    const ultimoChequeo = async (app: string, contexto: Contexto, caso: string): Promise<TFilaChequeo | null> => (await historialChequeo(app, contexto, caso, 1))[0] ?? null;

    /** Lo que tardan las vueltas de cada suite: las enteras (nada en pausa) contra las que pausaron algo. */
    const tiempos = async (app: string): Promise<TResumenTiempos[]> => {
        const vueltas = await todas("corridas", { app });
        return [...new Set(vueltas.map((f) => String(f["suite"])))].map((suite) => {
            const suyas = vueltas.filter((f) => f["suite"] === suite);
            const enteras = suyas.filter((f) => !numero(f["en_pausa"]));
            const conPausa = suyas.filter((f) => numero(f["en_pausa"]) > 0);
            return { app, suite, enteras: enteras.length, conPausa: conPausa.length, mediaEnteraMs: media(enteras), mediaConPausaMs: media(conPausa), ahorroMs: suma(suyas, "ahorro_ms") };
        });
    };

    const purgar = async (dias: number, ahora = Date.now()): Promise<number> => {
        let total = 0;
        for (const tabla of Object.keys(TIEMPO) as TTablaSalud[]) {
            const c = ctrl(salud, tabla);
            const viejas = await todas(tabla, { [TIEMPO[tabla]]: { lt: ahora - dias * MS_DIA } });
            for (const f of viejas) await c.delete(c.pojo(f));
            total += viejas.length;
        }
        return total;
    };

    const contar = async (tabla: TTablaSalud, where: TFilaSalud = {}): Promise<number> => (await todas(tabla, where)).length;
    const cerrar = (): Promise<void> => db.kysely.destroy();

    await purgar(opciones.diasRetencion ?? DIAS_RETENCION, opciones.ahora ?? Date.now());
    return { registrarCorrida, registrarChequeo, registrarReconfirmacion, guardarCooldown, leerCooldown, cooldowns, ultimoChequeo, historialChequeo, tiempos, purgar, contar, cerrar };
}
