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

/** Los dos contextos del sistema de pruebas. */
export const CONTEXTOS = ["e2e", "consistencia"] as const;

/** Contexto de una corrida, un chequeo o un cooldown. */
export type Contexto = (typeof CONTEXTOS)[number];

/** Contexto validado. */
export const ZContexto = z.enum(CONTEXTOS);

/** Los estados de un chequeo o de una corrida. */
export const ESTADOS = ["verde", "rojo", "omitido", "pendiente"] as const;

/** Estado validado. */
export const ZEstado = z.enum(ESTADOS);

/** Días que vive un registro antes de purgarse. */
export const RETENTION_DAYS = 30;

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
export const TIPOS_CHEQUEO = ["comando", "endpoint", "funcion"] as const;

/** Tipo de comprobación validado. */
export const ZTipoChequeo = z.enum(TIPOS_CHEQUEO);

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
    tipo: ZTipoChequeo,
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
export const ZResultadoChequeo = z.strictObject({
    ok: z.boolean(),
    detalle: z.string().optional(),
    evidencia: z.string().optional(),
});

/** Resultado validado. */
export type TResultadoChequeo = z.infer<typeof ZResultadoChequeo>;

/** Una corrida (una vuelta del runner o del gate). */
export const ZCorrida = z.strictObject({
    app: z.string().min(1),
    contexto: ZContexto,
    suite: z.string().min(1),
    estado: ZEstado,
    inicio: z.number().int(),
    fin: z.number().int(),
    duracionMs: z.number().int().nonnegative(),
    total: z.number().int().nonnegative().optional(),
    enPausa: z.number().int().nonnegative().optional(),
    rojos: z.number().int().nonnegative().optional(),
    /** Lo que habrían tardado las que estaban en pausa. */
    ahorroMs: z.number().int().nonnegative().optional(),
    detalle: z.string().optional(),
});

/** Corrida validada. */
export type TCorrida = z.infer<typeof ZCorrida>;

/** El resultado de un caso base dentro de una corrida. */
/** Una fila de `salud_chequeos`: el caso, su estado y su evidencia. */
export const ZFilaChequeo = z.strictObject({
    app: z.string().min(1),
    contexto: ZContexto,
    suite: z.string().min(1),
    caso: z.string().min(1),
    estado: ZEstado,
    inicio: z.number().int(),
    fin: z.number().int(),
    duracionMs: z.number().int().nonnegative(),
    detalle: z.string().nullable().optional(),
    evidencia: z.string().nullable().optional(),
    proxima: z.number().int().nullable(),
});

/** Fila de chequeo validada. */
export type TFilaChequeo = z.infer<typeof ZFilaChequeo>;

/** Una fila de `salud_cooldowns`. */
export const ZCooldown = z.strictObject({
    app: z.string().min(1),
    contexto: ZContexto,
    clave: z.string().min(1),
    duracionMs: z.number().int().nonnegative(),
    okAt: z.number().int().nullable(),
    until: z.number().int(),
    failAt: z.number().int().nullable(),
    /** La huella del archivo de la prueba con su verde (si cambió, la prueba corre). */
    huella: z.string().nullable().optional(),
});

/** Cooldown validado. */
export type TCooldown = z.infer<typeof ZCooldown>;

/** Una fila de `salud_reconfirmaciones`: un intento de reconfirmar un fallo. */
export const ZReconfirmacionFila = z.strictObject({
    app: z.string().min(1),
    caso: z.string().min(1),
    intento: z.number().int().positive(),
    inicio: z.number().int(),
    fin: z.number().int(),
    estado: ZEstado,
    detalle: z.string().optional(),
});

/** Reconfirmación validada. */
export type TReconfirmacionFila = z.infer<typeof ZReconfirmacionFila>;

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

/** Las tablas del plugin y una fila suya tal como la da DER. */
export type TTablaSalud = "corridas" | "chequeos" | "cooldowns" | "reconfirmaciones";
export type TFilaSalud = Record<string, unknown>;

/** El almacén de los registros de pruebas (`fns/almacen.ts`), sobre los controladores de DER. */
export type TAlmacenSalud = Awaited<ReturnType<typeof import("./fns/almacen.ts").openStore>>;

/** Decision de cooldown para una clave. */
export type TDecisionCooldown = { skip: boolean; until: number; remainingMs: number };

/** El cooldown de un contexto sobre el almacén. */
export type TCooldownContexto = { /** ¿Está en pausa? Si la `huella` del archivo cambió, no: la prueba corre. */ check(clave: string, huella?: string): Promise<TDecisionCooldown>; /** Apunta la corrida: el verde fija el cooldown proporcional y guarda la `huella` del archivo. */ record(clave: string, duracionMs: number, ok: boolean, factorCooldown?: number, huella?: string): Promise<void>; read(clave: string): Promise<TCooldown | null> };

/** Lo que resume la memoria de un repo: qué está en pausa, cuánto se ahorra y qué falla. */
export const ZResumenRepo = z.strictObject({
    app: z.string().min(1),
    /** Pruebas en pausa ahora mismo. */
    enPausa: z.number().int().nonnegative(),
    /** Vueltas de prueba de hoy. */
    corridasHoy: z.number().int().nonnegative(),
    /** Minutos ahorrados por las pausas (suma de lo que habrían tardado). */
    ahorroMin: z.number().int().nonnegative(),
    /** Las 10 más lentas. */
    masLentas: z.array(z.strictObject({ clave: z.string(), duracionMs: z.number().int().nonnegative() })),
    /** Las rojas de ahora (la última corrida falló: corren siempre). */
    rojas: z.array(z.strictObject({ clave: z.string(), failAt: z.number().int().nonnegative() })),
});

/** Resumen validado. */
export type TResumenRepo = z.infer<typeof ZResumenRepo>;

/** Cuántas entradas del JSON de antes se trajeron. */
export type TResultadoMigracion = { importados: number; omitidos: number };

/** Lo que tardan las vueltas de una suite, enteras y con pruebas en pausa. */
export type TResumenTiempos = { app: string; suite: string; enteras: number; conPausa: number; mediaEnteraMs: number | null; mediaConPausaMs: number | null; ahorroMs: number };

/** Cómo se ejecuta un caso base (lo aporta el consumidor: comando, endpoint o función). */
export type TEjecutorChequeo = (chequeo: TChequeo) => Promise<TResultadoChequeo> | TResultadoChequeo;

/** Qué se reporta cuando una falla se CONFIRMA. */
export type TFallaConfirmada = { app: string; api: string; caso: string; criterio: string; admin: string; intentos: number; detalle: string; evidencia?: string; };

/** Quién reporta la falla confirmada (el sistema de errores de DER). */
export type TReportadorFalla = (falla: TFallaConfirmada) => void | Promise<void>;

/** Opciones de una vuelta del runner de consistencia. */
export type TOptsConsistencia = { /** La suite (definida en JSON) de la API. */ definicion: TSuiteConsistencia; /** El SQLite de logs de la app. */ almacen: TAlmacenSalud; /** Cómo se ejecuta cada caso base. */ ejecutar: TEjecutorChequeo; /** A quién se reporta la falla confirmada (el sistema de errores de DER). */ reportar?: TReportadorFalla; /** Reloj (las pruebas lo falsean). */ ahora?: () => number; /** Espera entre reconfirmaciones (las pruebas la falsean). */ dormir?: (ms: number) => Promise<void>; /** Nombre de la suite en las trazas (por defecto, el nombre de la API). */ suite?: string; };
