// @contexto INDICE.md · agents/scripts/README.md
/**
 * salud.ts — la CLI del sistema de pruebas con dos contextos (`e2e` | `consistencia`).
 *
 * Comandos:
 *   migrar   --json <cooldown.json> [--sqlite <logs.sqlite>] [--app <app>]
 *             Migra los cooldowns del JSON legacy al SQLite de logs (conserva los vigentes).
 *   correr   --suite <suite.json> [--sqlite <logs.sqlite>] [--reportar <baseUrl>]
 *             Corre una vuelta de consistencia de la suite: casos base, reconfirmación y reporte
 *             al sistema de errores de DER.
 *   estado   [--sqlite <logs.sqlite>]
 *             Muestra el último estado por contexto (corridas, casos, cooldowns).
 *   tiempos  --app <app>
 *             Cuánto tardan las pruebas del proyecto, enteras y con cooldown, y el tiempo ahorrado (`~/.cooldown/<app>.sqlite`).
 *   resumen  --app <app>
 *             Qué está en pausa, cuántas corridas hubo hoy, los minutos ahorrados, las 10 más lentas y las rojas de ahora.
 *   purgar   [--dias 30] [--sqlite <logs.sqlite>]
 *             Purga los registros con más de N días (retención: 30).
 *
 * Rutas: `SALUD_SQLITE` (o `--sqlite`) es el SQLite de logs de la app; `--suite` es el JSON con los
 * casos base de la API (el que se siembra en cada API).
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { openStore } from "../plugins/iswc-salud/fns/almacen.ts";
import { openMemory, memoryDir } from "../plugins/iswc-salud/memoria.ts";
import { migrarCooldownsJson } from "../plugins/iswc-salud/fns/cooldown.ts";
import { correrConsistencia } from "../plugins/iswc-salud/fns/consistencia.ts";
import type { TChequeo, TReportadorFalla, TResultadoChequeo } from "../plugins/iswc-salud/schemas.ts";
import { ZSuiteConsistencia } from "../plugins/iswc-salud/schemas.ts";


const RAIZ = Deno.cwd();

/** Opción de la CLI (`--clave valor` o `--clave`). */
function opcion(nombre: string, porDefecto?: string): string | undefined {
    const i = Deno.args.indexOf(`--${nombre}`);
    if (i < 0) return porDefecto;
    const valor = Deno.args[i + 1];
    if (valor === undefined || valor.startsWith("--")) return "";
    return valor;
}

/** La ruta del SQLite de logs de la app. */
function rutaSqlite(): string {
    return opcion("sqlite") ?? Deno.env.get("SALUD_SQLITE") ?? join(RAIZ, ".tmp", "test-logs.sqlite");
}

/** Ejecuta un comando y devuelve si salió bien. */
async function correrComando(comando: string, timeoutMs: number): Promise<{ ok: boolean; detalle: string }> {
    const partes = comando.split(" ").filter(Boolean);
    const ejecutable = partes[0] ?? "";
    const args = partes.slice(1);
    if (!ejecutable) return { ok: false, detalle: "comando vacio" };
    return new Promise<{ ok: boolean; detalle: string }>((resolver) => {
        const hijo = spawn(ejecutable, args, { cwd: RAIZ });
        let salida = "";
        hijo.stdout.on("data", (d: Uint8Array) => salida += new TextDecoder().decode(d));
        hijo.stderr.on("data", (d: Uint8Array) => salida += new TextDecoder().decode(d));
        const reloj = setTimeout(() => hijo.kill(), timeoutMs);
        hijo.on("close", (code: number | null) => {
            clearTimeout(reloj);
            resolver({ ok: code === 0, detalle: `rc=${code ?? -1} ${salida.trim().slice(0, 800)}`.trim() });
        });
    });
}

/** Comprueba un endpoint (una llamada HTTP a la API viva). */
async function correrEndpoint(url: string, timeoutMs: number): Promise<{ ok: boolean; detalle: string }> {
    try {
        const control = new AbortController();
        const reloj = setTimeout(() => control.abort(), timeoutMs);
        const res = await fetch(url, { signal: control.signal });
        clearTimeout(reloj);
        return { ok: res.ok, detalle: `http=${res.status}` };
    } catch (e) {
        return { ok: false, detalle: e instanceof Error ? e.message : String(e) };
    }
}

/** El ejecutor de casos base según su tipo. */
async function ejecutarChequeo(chequeo: TChequeo): Promise<TResultadoChequeo> {
    if (chequeo.tipo === "comando") {
        if (!chequeo.comando) return { ok: false, detalle: "chequeo de tipo comando sin comando" };
        return correrComando(chequeo.comando, chequeo.timeoutMs);
    }
    if (chequeo.tipo === "endpoint") {
        if (!chequeo.endpoint) return { ok: false, detalle: "chequeo de tipo endpoint sin endpoint" };
        return correrEndpoint(chequeo.endpoint, chequeo.timeoutMs);
    }
    return { ok: false, detalle: `el tipo ${chequeo.tipo} necesita un ejecutor en proceso (no lo corre la CLI)` };
}

/** Reporta la falla confirmada al sistema de errores de DER (best effort: nunca rompe la vuelta). */
function reportarA(baseUrl: string): TReportadorFalla {
    const base = baseUrl.replace(/\/$/, "");
    return async (falla): Promise<void> => {
        const descripcion = `Falla de consistencia confirmada (${falla.intentos} intentos). Criterio: ${falla.criterio}. Detalle: ${falla.detalle}. App: ${falla.app}. Admin: ${falla.admin}. Evidencia: ${falla.evidencia ?? "sin evidencia"}.`;
        try {
            const llave = await llaveDelDia(base);
            const res = await fetch(`${base}/errores/reportar`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ titulo: `Salud de ${falla.api}: ${falla.caso}`, descripcion, llave }),
            });
            if (!res.ok) console.error(`[salud] el sistema de errores respondio ${res.status}: ${falla.caso}`);
        } catch (e) {
            console.error(`[salud] no se pudo reportar la falla de ${falla.caso}: ${e instanceof Error ? e.message : String(e)}`);
        }
    };
}

/** La llave publica del dia del sistema de errores (la pide el propio API: `GET /errores/llave`). */
async function llaveDelDia(base: string): Promise<string> {
    const dada = opcion("llave") ?? Deno.env.get("SALUD_LLAVE");
    if (dada) return dada;
    const res = await fetch(`${base}/errores/llave`);
    if (!res.ok) throw new Error(`el API no dio la llave del dia (http ${res.status})`);
    const doc: unknown = await res.json();
    const llave = doc && typeof doc === "object" && !Array.isArray(doc) ? (doc as Record<string, unknown>)["llave"] : undefined;
    if (typeof llave !== "string" || !llave) throw new Error("el API no devolvio la llave del dia");
    return llave;
}

async function cmdMigrar(): Promise<number> {
    const almacen = await openStore(rutaSqlite());
    const app = opcion("app") ?? "app";
    const json = opcion("json") ?? join(memoryDir(), `${app}.json`);
    const res = await migrarCooldownsJson(almacen, { jsonPath: json, app });
    await almacen.close();
    console.log(`[salud] migracion: ${res.importados} cooldowns importados, ${res.omitidos} omitidos (de ${json})`);
    return 0;
}

async function cmdCorrer(): Promise<number> {
    const rutaSuite = opcion("suite");
    if (!rutaSuite || !existsSync(rutaSuite)) {
        console.error("[salud] falta --suite <suite.json>");
        return 2;
    }
    const crudo: unknown = JSON.parse(readFileSync(rutaSuite, "utf8"));
    const def = ZSuiteConsistencia.parse(crudo);
    const almacen = await openStore(rutaSqlite());
    const baseUrl = opcion("reportar");
    const resumen = await correrConsistencia({
        definicion: def,
        almacen,
        ejecutar: ejecutarChequeo,
        reportar: baseUrl ? reportarA(baseUrl) : undefined,
    });
    await almacen.close();
    console.log(`[salud] ${JSON.stringify(resumen)}`);
    return resumen.reportados > 0 ? 1 : 0;
}

async function cmdEstado(): Promise<number> {
    const almacen = await openStore(rutaSqlite());
    const salida: Record<string, unknown> = {};
    for (const contexto of ["e2e", "consistencia"] as const) {
        salida[contexto] = {
            corridas: await almacen.contar("corridas", { contexto }),
            chequeos: await almacen.contar("chequeos", { contexto }),
            cooldowns: await almacen.contar("cooldowns", { contexto }),
        };
    }
    await almacen.close();
    console.log(JSON.stringify(salida, null, 2));
    return 0;
}

const minutos = (ms: number | null): string => (ms === null ? "sin datos" : ms < 60_000 ? `${Math.round(ms / 1000)} s` : `${(ms / 60_000).toFixed(1)} min`);

async function cmdTiempos(): Promise<number> {
    const app = opcion("app");
    if (!app) {
        console.error("[salud] falta --app <app>");
        return 2;
    }
    const almacen = await openMemory(app);
    const suites = await almacen.tiempos(app);
    await almacen.close();
    if (!suites.length) console.log(`[salud] ${app}: todavía no hay vueltas guardadas`);
    for (const f of suites) console.log(`${f.suite}: entera ${minutos(f.mediaEnteraMs)} (${f.enteras}) · con cooldown ${minutos(f.mediaConPausaMs)} (${f.conPausa}) · ahorrado ${minutos(f.ahorroMs)}`);
    return 0;
}

async function cmdResumen(): Promise<number> {
    const app = opcion("app");
    if (!app) {
        console.error("[salud] falta --app <app>");
        return 2;
    }
    const almacen = await openMemory(app);
    const r = await almacen.resumen(app);
    await almacen.close();
    console.log(`[salud] ${r.app}: ${r.enPausa} en pausa · ${r.corridasHoy} corridas hoy · ${r.ahorroMin} min ahorrados`);
    for (const l of r.masLentas) console.log(`  lenta: ${l.clave} (${minutos(l.duracionMs)})`);
    for (const l of r.rojas) console.log(`  roja: ${l.clave}`);
    return 0;
}

async function cmdPurgar(): Promise<number> {
    const dias = Number(opcion("dias", "30"));
    const almacen = await openStore(rutaSqlite());
    const count = await almacen.purgar(Number.isFinite(dias) && dias > 0 ? dias : 30);
    await almacen.close();
    console.log(`[salud] purga: ${count} registros con mas de ${dias} dias`);
    return 0;
}

async function main(): Promise<number> {
    const comando = Deno.args[0] ?? "estado";
    if (comando === "migrar") return cmdMigrar();
    if (comando === "correr") return cmdCorrer();
    if (comando === "estado") return cmdEstado();
    if (comando === "tiempos") return cmdTiempos();
    if (comando === "resumen") return cmdResumen();
    if (comando === "purgar") return cmdPurgar();
    console.error("[salud] comandos: migrar | correr | estado | tiempos | resumen | purgar");
    return 2;
}

Deno.exit(await main());
