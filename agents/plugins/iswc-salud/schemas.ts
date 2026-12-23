// @contexto INDICE.md · agents/specs/testing.md
/**
 * schemas.ts (plugin iswc-salud) — contratos Zod y tipos del sistema de pruebas con dos contextos.
 *
 * El kit tiene UN SOLO sistema de pruebas: los contextos son `e2e` (lo de hoy en `agents/tests/`) y
 * `consistencia` (chequeos periódicos de salud de una API ya en funcionamiento). Los dos contextos
 * comparten la MISMA infraestructura: cooldown, corrida, resultado, traza y retención.
 *
 * - `e2e`: lo corre el gate de la app (`deno task test`, `test:all`).
 * - `consistencia`: lo corre el runner periódico de salud; un fallo entra en RECONFIRMACIÓN y, si
 *   persiste, se reporta al sistema de errores de DER.
 *
 * Todo lo que entra por fuera (JSON de definiciones, filas de SQLite) se valida con Zod.
 */
// `npm:` con la version fijada (no el `zod` del import map del kit): el plugin se consume
// por CDN, donde el import map del consumidor no gobierna el `zod` del kit.
import { z } from "npm:zod@^4.4.3";
import type { TSqliteDb } from "../../../src/vendor-distributions/shared/schemas.ts";
import { DAYS_RETENCION } from "../../../src/vendor-distributions/shared/testing/salud-sqlite.ts";

/** Los dos contextos del sistema de pruebas. */
export const Contexts = ["e2e", "consistencia"] as const;

/** Contexto de una corrida, un chequeo o un cooldown. */
export type Context = (typeof Contexts)[number];

/** Contexto validado. */
export const ZContext = z.enum(Contexts);

/** Los estados de un chequeo o de una corrida. */
export const States = ["verde", "rojo", "omitido", "pendiente"] as const;

/** Estado validado. */
export const ZState = z.enum(States);

export { DAYS_RETENCION };

/** Retención por defecto (días) de los registros del SQLite de logs. */
export const RETENCION_DEFECTO = DAYS_RETENCION;

/** Factor estándar de cooldown (mismo que el de los tests: 1 min de verde -> 24 h). */
export const FACTOR_COOLDOWN = 1440;

/**
 * Intervalo por defecto (minutos) entre corridas de los chequeos de consistencia.
 *
 * Decision del autor (11-dic-2026): «el delay entre test y test es mejor que sea cada 30 minutos;
 * 30 minutos es un tiempo prudente para ejecutar los tests con cooldown de inconsistencias».
 * Es la UNICA fuente del valor por defecto: cada API lo sobreescribe en su suite JSON
 * (`agents/salud/<api>.json`) con `intervaloMin`.
 */
export const INTERVALO_DEFECTO_MIN = 30;

/** Cómo se comprueba un caso de consistencia. */
export const TYPES_CHEQUEO = ["comando", "endpoint", "funcion"] as const;

/** Tipo de comprobación validado. */
export const ZTypeChequeo = z.enum(TYPES_CHEQUEO);

/** Reconfirmación de un fallo: cada cuánto se vuelve a mirar y cuánto dura la holgura. */
export const ZReconfirmacion = z.strictObject({
    cadaMin: z.number().int().positive(),
    holguraMin: z.number().int().positive(),
});

/** Reconfirmación validada. */
export type TReconfirmacion = z.infer<typeof ZReconfirmacion>;

/** Un caso base de salud de una API. */
export const ZChequeo = z.strictObject({
    caso: z.string().min(1),
    descripcion: z.string().min(1).optional(),
    tipo: ZTypeChequeo,
    comando: z.string().min(1).optional(),
    endpoint: z.string().min(1).optional(),
    funcion: z.string().min(1).optional(),
    criterio: z.string().min(1),
    intervaloMin: z.number().int().positive().optional(),
    timeoutMs: z.number().int().positive().default(60_000),
    reconfirmacion: ZReconfirmacion.optional(),
});

/** Caso base validado. */
export type TChequeo = z.infer<typeof ZChequeo>;

/** La suite de consistencia de UNA API: sus casos base y quién atiende sus fallos. */
export const ZSuiteConsistencia = z.strictObject({
    app: z.string().min(1),
    api: z.string().min(1),
    admin: z.string().min(1),
    intervaloMin: z.number().int().positive().default(INTERVALO_DEFECTO_MIN),
    checks: z.array(ZChequeo).min(1),
});

/** Suite validada. */
export type TSuiteConsistencia = z.infer<typeof ZSuiteConsistencia>;

/** Resultado de ejecutar un caso base. */
export const ZResultChequeo = z.strictObject({
    ok: z.boolean(),
    detalle: z.string().optional(),
    evidencia: z.string().optional(),
});

/** Resultado validado. */
export type TResultChequeo = z.infer<typeof ZResultChequeo>;

/** Una corrida (una vuelta del runner o del gate). */
export const ZCorrida = z.strictObject({
    app: z.string().min(1),
    contexto: ZContext,
    suite: z.string().min(1),
    estado: ZState,
    inicio: z.number().int(),
    fin: z.number().int(),
    duracionMs: z.number().int().nonnegative(),
    detalle: z.string().optional(),
});

/** Corrida validada. */
export type TCorrida = z.infer<typeof ZCorrida>;

/** El resultado de un caso base dentro de una corrida. */
/** Una fila de `salud_chequeos`: el caso, su estado y su evidencia. */
export const ZRowChequeo = z.strictObject({
    app: z.string().min(1),
    contexto: ZContext,
    suite: z.string().min(1),
    caso: z.string().min(1),
    estado: ZState,
    inicio: z.number().int(),
    fin: z.number().int(),
    duracionMs: z.number().int().nonnegative(),
    detalle: z.string().nullable().optional(),
    evidencia: z.string().nullable().optional(),
    proxima: z.number().int().nullable(),
});

/** Fila de chequeo validada. */
export type TRowChequeo = z.infer<typeof ZRowChequeo>;

/** Una fila de `salud_cooldowns`. */
export const ZCooldown = z.strictObject({
    app: z.string().min(1),
    contexto: ZContext,
    clave: z.string().min(1),
    duracionMs: z.number().int().nonnegative(),
    okAt: z.number().int().nullable(),
    until: z.number().int(),
    failAt: z.number().int().nullable(),
});

/** Cooldown validado. */
export type TCooldown = z.infer<typeof ZCooldown>;

/** Una fila de `salud_reconfirmaciones`: un intento de reconfirmar un fallo. */
export const ZReconfirmacionRow = z.strictObject({
    app: z.string().min(1),
    caso: z.string().min(1),
    attempt: z.number().int().positive(),
    inicio: z.number().int(),
    fin: z.number().int(),
    estado: ZState,
    detalle: z.string().optional(),
});

/** Reconfirmación validada. */
export type TReconfirmacionRow = z.infer<typeof ZReconfirmacionRow>;

/** La entrada del cooldown legacy (JSON) que se migra a SQLite. */
export const ZEntradaCooldownLegacy = z.strictObject({
    durationMs: z.number().nonnegative().optional(),
    okAt: z.number().nullable().optional(),
    until: z.number().int(),
    cooldownMin: z.number().optional(),
    failAt: z.number().nullable().optional(),
});

/** Entrada legacy validada. */
export type TEntradaCooldownLegacy = z.infer<typeof ZEntradaCooldownLegacy>;

/** Resumen de una vuelta del runner de consistencia. */
export const ZResumenConsistencia = z.strictObject({
    app: z.string().min(1),
    corridos: z.number().int().nonnegative(),
    omitidos: z.number().int().nonnegative(),
    verdes: z.number().int().nonnegative(),
    rojos: z.number().int().nonnegative(),
    reportados: z.number().int().nonnegative(),
});

/** Resumen validado. */
export type TResumenConsistencia = z.infer<typeof ZResumenConsistencia>;

/** El almacén de logs de tests (SQLite): las dos tablas de contexto y las de soporte. */
export type TStoreSalud = { /** La base SQLite subyacente (la usan los que migran o consultan directo). */ db: TSqliteDb; /** Registra una corrida y devuelve su id. */ registerCorrida(corrida: TCorrida): number; /** Registra el resultado de un caso base y devuelve su id. */ registerChequeo(chequeo: TRowChequeo, corrida?: number): number; /** Registra un intento de reconfirmación. */ registerReconfirmacion(fila: TReconfirmacionRow): number; /** Guarda (o replaces) el cooldown de una clave. */ saveCooldown(cooldown: TCooldown): void; /** El cooldown vigente de una clave (o `null`). */ readCooldown(app: string, contexto: Context, clave: string): TCooldown | null; /** Todos los cooldowns de una app y un contexto. */ cooldowns(app: string, contexto: Context): TCooldown[]; /** El último resultado de un caso base (para saber si toca correr). */ lastChequeo(app: string, contexto: Context, caso: string): TRowChequeo | null; /** Los resultados de un caso base (historial). */ historyChequeo(app: string, contexto: Context, caso: string, limite?: number): TRowChequeo[]; /** Purga los registros con más de `dias` días; devuelve cuántos se fueron. */ purgar(dias: number, ahora?: number): number; /** Cuántas filas hay en una tabla. */ contar(tabla: string): number; /** Cuántas filas hay en una tabla de un contexto (`e2e` | `consistencia`). */ contarContext(tabla: string, contexto: Context): number; /** Cierra la base. */ cerrar(): void; };

/** Decision de cooldown para una clave. */
export type TDecisionCooldown = { skip: boolean; until: number; remainingMs: number };

/** El cooldown de un contexto sobre el almacén. */
export type TCooldownSqlite = { /** ¿Toca correr esta clave? */ check(clave: string): TDecisionCooldown; /** Registra el resultado de una corrida (verde: cooldown; rojo: sin cooldown). */ record(clave: string, duracionMs: number, ok: boolean, factorCooldown?: number): void; /** El cooldown vigente de una clave (o `null`). */ leer(clave: string): TCooldown | null; };

/** Resultado de migrar los cooldowns del JSON legacy al SQLite. */
export type TResultMigracion = { importados: number; omitidos: number; routes: string[] };

/** Cómo se ejecuta un caso base (lo aporta el consumidor: comando, endpoint o función). */
export type TEjecutorChequeo = (chequeo: TChequeo) => Promise<TResultChequeo> | TResultChequeo;

/** Qué se reporta cuando una falla se CONFIRMA. */
export type TFallaConfirmada = { app: string; api: string; caso: string; criterio: string; admin: string; intentos: number; detalle: string; evidencia?: string; };

/** Quién reporta la falla confirmada (el sistema de errores de DER). */
export type TReportadorFalla = (falla: TFallaConfirmada) => void | Promise<void>;

/** Opciones de una vuelta del runner de consistencia. */
export type TOptsConsistencia = { /** La suite (definida en JSON) de la API. */ definicion: TSuiteConsistencia; /** El SQLite de logs de la app. */ almacen: TStoreSalud; /** Cómo se ejecuta cada caso base. */ ejecutar: TEjecutorChequeo; /** A quién se reporta la falla confirmada (el sistema de errores de DER). */ reportar?: TReportadorFalla; /** Reloj (las pruebas lo falsean). */ ahora?: () => number; /** Espera entre reconfirmaciones (las pruebas la falsean). */ dormir?: (ms: number) => Promise<void>; /** Nombre de la suite en las trazas (por defecto, el nombre de la API). */ suite?: string; };
