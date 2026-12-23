// @contexto INDICE.md · agents/specs/testing.md
/**
 * fns/almacen.ts — el SQLite de logs de tests (el almacén).
 *
 * UN solo fichero por app con las DOS tablas de contexto (`e2e` y `consistencia`) más las de soporte:
 * `salud_corridas`, `salud_chequeos`, `salud_cooldowns` y `salud_reconfirmaciones`. La columna
 * `contexto` filtra. Todo lo que se registra se purga a los 30 días (`DIAS_RETENCION`).
 *
 * El motor es `node:sqlite` (Node y Deno). El fichero se puede trackear en el repo de la app: es el
 * histórico de tests, no el estado de la app.
 */

import type { TStoreSalud, TCooldown, Context, TCorrida, TRowChequeo, TReconfirmacionRow } from "../schemas.ts";
import { RETENCION_DEFECTO } from "../schemas.ts";
import { openLogsSqlite, TABLAS_SALUD } from "../../../../src/vendor-distributions/shared/testing/salud-sqlite.ts";

const MS_DAY = 86_400_000;

const text = (v: unknown): string | null => (typeof v === "string" ? v : null);
const entero = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0));

/**
 * Abre (o crea) el SQLite de logs de una app y devuelve el almacén.
 * `rutaSqlite` es el fichero; `diasRetencion` governs la purga (30 por defecto).
 */
export function openStore(rutaSqlite: string, options: { diasRetencion?: number; ahora?: number } = {}): TStoreSalud {
    const db = openLogsSqlite(rutaSqlite);
    const dias = options.diasRetencion ?? RETENCION_DEFECTO;

    const registerCorrida = (corrida: TCorrida): number => {
        db.prepare("INSERT INTO salud_corridas (app, contexto, suite, estado, inicio, fin, duracion_ms, detalle) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
            corrida.app,
            corrida.contexto,
            corrida.suite,
            corrida.estado,
            corrida.inicio,
            corrida.fin,
            corrida.duracionMs,
            corrida.detalle ?? null,
        );
        return Number(db.prepare("SELECT last_insert_rowid() AS id").get()?.id ?? 0);
    };

    const registerChequeo = (chequeo: TRowChequeo, corrida?: number): number => {
        db.prepare("INSERT INTO salud_chequeos (corrida, app, contexto, suite, caso, estado, inicio, fin, duracion_ms, detalle, evidencia, proxima) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
            corrida ?? null,
            chequeo.app,
            chequeo.contexto,
            chequeo.suite,
            chequeo.caso,
            chequeo.estado,
            chequeo.inicio,
            chequeo.fin,
            chequeo.duracionMs,
            chequeo.detalle ?? null,
            chequeo.evidencia ?? null,
            chequeo.proxima ?? null,
        );
        return Number(db.prepare("SELECT last_insert_rowid() AS id").get()?.id ?? 0);
    };

    const registerReconfirmacion = (fila: TReconfirmacionRow): number => {
        db.prepare("INSERT INTO salud_reconfirmaciones (app, caso, intento, inicio, fin, estado, detalle) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
            fila.app,
            fila.caso,
            fila.attempt,
            fila.inicio,
            fila.fin,
            fila.estado,
            fila.detalle ?? null,
        );
        return Number(db.prepare("SELECT last_insert_rowid() AS id").get()?.id ?? 0);
    };

    const saveCooldown = (cooldown: TCooldown): void => {
        db.prepare("INSERT INTO salud_cooldowns (app, contexto, clave, duracion_ms, ok_at, until, fail_at, registrado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (app, contexto, clave) DO UPDATE SET duracion_ms = excluded.duracion_ms, ok_at = excluded.ok_at, until = excluded.until, fail_at = excluded.fail_at, registrado = excluded.registrado").run(
            cooldown.app,
            cooldown.contexto,
            cooldown.clave,
            cooldown.duracionMs,
            cooldown.okAt,
            cooldown.until,
            cooldown.failAt,
            Date.now(),
        );
    };

    const readCooldown = (app: string, contexto: Context, clave: string): TCooldown | null => {
        const fila = db.prepare("SELECT app, contexto, clave, duracion_ms, ok_at, until, fail_at FROM salud_cooldowns WHERE app = ? AND contexto = ? AND clave = ?").get(app, contexto, clave);
        if (!fila) return null;
        return {
            app: String(fila.app),
            contexto: String(fila.contexto) as Context,
            clave: String(fila.clave),
            duracionMs: entero(fila.duracion_ms),
            okAt: fila.ok_at === null ? null : entero(fila.ok_at),
            until: entero(fila.until),
            failAt: fila.fail_at === null ? null : entero(fila.fail_at),
        };
    };

    const cooldowns = (app: string, contexto: Context): TCooldown[] => {
        const filas = db.prepare("SELECT app, contexto, clave, duracion_ms, ok_at, until, fail_at FROM salud_cooldowns WHERE app = ? AND contexto = ? ORDER BY clave").all(app, contexto);
        return filas.map((f) => ({
            app: String(f.app),
            contexto: String(f.contexto) as Context,
            clave: String(f.clave),
            duracionMs: entero(f.duracion_ms),
            okAt: f.ok_at === null ? null : entero(f.ok_at),
            until: entero(f.until),
            failAt: f.fail_at === null ? null : entero(f.fail_at),
        }));
    };

    const rowChequeo = (f: Record<string, unknown>): TRowChequeo => ({
        app: String(f.app),
        contexto: String(f.contexto) as Context,
        suite: String(f.suite),
        caso: String(f.caso),
        estado: String(f.estado) as TRowChequeo["estado"],
        inicio: entero(f.inicio),
        fin: entero(f.fin),
        duracionMs: entero(f.duracion_ms),
        detalle: text(f.detalle),
        evidencia: text(f.evidencia),
        proxima: f.proxima === null ? null : entero(f.proxima),
    });

    const lastChequeo = (app: string, contexto: Context, caso: string): TRowChequeo | null => {
        const f = db.prepare("SELECT app, contexto, suite, caso, estado, inicio, fin, duracion_ms, detalle, evidencia, proxima FROM salud_chequeos WHERE app = ? AND contexto = ? AND caso = ? ORDER BY fin DESC LIMIT 1").get(app, contexto, caso);
        return f ? rowChequeo(f as Record<string, unknown>) : null;
    };

    const historyChequeo = (app: string, contexto: Context, caso: string, limite = 50): TRowChequeo[] => {
        const filas = db.prepare("SELECT app, contexto, suite, caso, estado, inicio, fin, duracion_ms, detalle, evidencia, proxima FROM salud_chequeos WHERE app = ? AND contexto = ? AND caso = ? ORDER BY fin DESC LIMIT ?").all(app, contexto, caso, limite);
        return filas.map((f) => rowChequeo(f as Record<string, unknown>));
    };

    const purgar = (dias: number, ahora = Date.now()): number => {
        const limite = ahora - dias * MS_DAY;
        let total = 0;
        for (const tabla of Object.keys(TABLAS_SALUD)) {
            const res = db.prepare(`DELETE FROM ${tabla} WHERE ${TABLAS_SALUD[tabla] ?? "fin"} < ?`).run(limite);
            total += Number(res.changes ?? 0);
        }
        return total;
    };

    const contar = (tabla: string): number => {
        if (!Object.keys(TABLAS_SALUD).includes(tabla)) return 0;
        return entero(db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}`).get()?.n ?? 0);
    };

    const contarContext = (tabla: string, contexto: Context): number => {
        if (!Object.keys(TABLAS_SALUD).includes(tabla)) return 0;
        if (tabla === "salud_cooldowns") {
            return entero(db.prepare(`SELECT COUNT(*) AS n FROM ${tabla} WHERE contexto = ?`).get(contexto)?.n ?? 0);
        }
        return entero(db.prepare(`SELECT COUNT(*) AS n FROM ${tabla} WHERE contexto = ?`).get(contexto)?.n ?? 0);
    };

    const cerrar = (): void => db.close();

    purgar(dias, options.ahora ?? Date.now());

    return { db, registerCorrida, registerChequeo, registerReconfirmacion, saveCooldown, readCooldown, cooldowns, lastChequeo, historyChequeo, purgar, contar, contarContext, cerrar };
}
