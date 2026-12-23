// @contexto INDICE.md · agents/specs/testing.md
/**
 * index.ts — el plugin `salud` del kit (iswc): el sistema ÚNICO de pruebas con dos contextos.
 *
 * El plugin se DEFINE aquí (en iswc) y se CONSTRUYE sobre el core de DER (no es un plugin dentro de
 * DER): usa las banderas y los tipos de `@Jeff-Aporta/DER` pineado por SHA. Quien lo monta es la
 * app o la API; su lógica de negocio (qué caso base se comprueba y cómo) vive en la app, en el JSON
 * de la suite.
 *
 * Los tiempos son epoch en milisegundos (`int`): los usa el cooldown y la retención.
 *
 * Entidades (las mismas tablas del SQLite de logs que usa el runner):
 *   salud_corridas         una vuelta del gate o del runner de consistencia
 *   salud_chequeos         el resultado de cada caso base (con su contexto: e2e | consistencia)
 *   salud_cooldowns        el cooldown de cada clave (con su contexto)
 *   salud_reconfirmaciones los intentos de reconfirmar una falla de consistencia
 */
import { administrable, exposed, pk, security } from "@Jeff-Aporta/DER/src/00-common/banderas.ts";
import type { PluginDef } from "@Jeff-Aporta/DER/src/00-common/schemas.ts";

export * from "./schemas.ts";
export * from "./fns/almacen.ts";
export * from "./fns/cooldown.ts";
export * from "./fns/consistencia.ts";

/** El nombre del plugin (el espacio de nombres que se sirve por URL). */
export const NOMBRE_PLUGIN = "salud";

/** La definición del plugin de salud (JSON transversal): las trazas de los tests del ecosistema. */
export const saludPlugin: PluginDef = {
    name: NOMBRE_PLUGIN,
    entities: {
        corridas: {
            name: "@name.corrida",
            singular: "@singular",
            plural: "@plural",
            table: "salud_corridas",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk },
                    app: { type: "string", length: 120 },
                    contexto: { type: "string", length: 20 },
                    suite: { type: "string", length: 160 },
                    estado: { type: "string", length: 12 },
                    inicio: { type: "int" },
                    fin: { type: "int" },
                    duracion_ms: { type: "int" },
                    detalle: { type: "text" },
                },
            },
        },
        chequeos: {
            name: "@name.chequeo",
            singular: "@singular",
            plural: "@plural",
            table: "salud_chequeos",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk },
                    corrida: { type: "int" },
                    app: { type: "string", length: 120 },
                    contexto: { type: "string", length: 20 },
                    suite: { type: "string", length: 160 },
                    caso: { type: "string", length: 160 },
                    estado: { type: "string", length: 12 },
                    inicio: { type: "int" },
                    fin: { type: "int" },
                    duracion_ms: { type: "int" },
                    detalle: { type: "text" },
                    evidencia: { type: "text" },
                    proxima: { type: "int" },
                },
            },
        },
        cooldowns: {
            name: "@name.cooldown",
            singular: "@singular",
            plural: "@plural",
            table: "salud_cooldowns",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk },
                    app: { type: "string", length: 120 },
                    contexto: { type: "string", length: 20 },
                    clave: { type: "string", length: 240 },
                    duracion_ms: { type: "int" },
                    ok_at: { type: "int" },
                    until: { type: "int" },
                    fail_at: { type: "int" },
                    registrado: { type: "int" },
                },
            },
        },
        reconfirmaciones: {
            name: "@name.reconfirmacion",
            singular: "@singular",
            plural: "@plural",
            table: "salud_reconfirmaciones",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk },
                    app: { type: "string", length: 120 },
                    caso: { type: "string", length: 160 },
                    intento: { type: "int" },
                    inicio: { type: "int" },
                    fin: { type: "int" },
                    estado: { type: "string", length: 12 },
                    detalle: { type: "text" },
                },
            },
        },
    },
};
