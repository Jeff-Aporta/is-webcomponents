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
 * Las tablas las crea y las escribe DER (`fns/almacen.ts`): aquí no hay SQL. Entidades:
 *   salud_corridas         una vuelta: cuánto tardó, cuántas pruebas estaban en pausa y el tiempo que eso ahorró
 *   salud_chequeos         el resultado de cada caso base (con su contexto: e2e | consistencia)
 *   salud_cooldowns        el cooldown de cada clave (con su contexto)
 *   salud_reconfirmaciones los intentos de reconfirmar una falla de consistencia
 */
import { administrable, autoincrement, exposed, pk, security } from "@Jeff-Aporta/DER/src/00-common/banderas.ts";
import type { PluginDef } from "@Jeff-Aporta/DER/src/00-common/schemas.ts";

export * from "./schemas.ts";

/** El nombre del plugin (el espacio de nombres que se sirve por URL). */
export const NOMBRE_PLUGIN = "salud";

/** La definición del plugin de salud (JSON transversal): las trazas de los tests del ecosistema. */
export const saludPlugin: PluginDef = {
    name: NOMBRE_PLUGIN,
    entities: {
        corridas: {
            name: "@name.corrida",
            singular: "salud-corrida",
            plural: "salud-corridas",
            table: "salud_corridas",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk, autoincrement },
                    app: { type: "string", length: 120 },
                    contexto: { type: "string", length: 20 },
                    suite: { type: "string", length: 160 },
                    estado: { type: "string", length: 12 },
                    inicio: { type: "int" },
                    fin: { type: "int" },
                    duracion_ms: { type: "int" },
                    total: { type: "int" },
                    en_pausa: { type: "int" },
                    rojos: { type: "int" },
                    ahorro_ms: { type: "int" },
                    detalle: { type: "text" },
                },
            },
        },
        chequeos: {
            name: "@name.chequeo",
            singular: "salud-chequeo",
            plural: "salud-chequeos",
            table: "salud_chequeos",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk, autoincrement },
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
            singular: "salud-cooldown",
            plural: "salud-cooldowns",
            table: "salud_cooldowns",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    app: { type: "string", length: 120, pk },
                    contexto: { type: "string", length: 20, pk },
                    clave: { type: "string", length: 400, pk },
                    duracion_ms: { type: "int" },
                    ok_at: { type: "int" },
                    until: { type: "int" },
                    fail_at: { type: "int" },
                    registrado: { type: "int" },
                    /** La huella del archivo de la prueba: si cambia, su verde deja de valer. */
                    huella: { type: "string", length: 80 },
                },
            },
        },
        reconfirmaciones: {
            name: "@name.reconfirmacion",
            singular: "salud-reconfirmacion",
            plural: "salud-reconfirmaciones",
            table: "salud_reconfirmaciones",
            exposed,
            administrable,
            security,
            schema: {
                columns: {
                    id: { type: "int", pk, autoincrement },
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
