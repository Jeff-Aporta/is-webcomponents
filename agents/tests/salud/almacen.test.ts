// @contexto INDICE.md · agents/tests/README.md
// almacen.test.ts — el SQLite de logs de tests (los dos contextos en las mismas tablas).
//   A5 los tiempos separan las vueltas enteras de las que pausaron algo, y suman lo ahorrado.
//   A6 varias escrituras a la vez de la misma clave dejan una sola fila.
//   A1 las tablas se crean y se guardan corridas y chequeos con su `contexto`.
//   A2 el cooldown se guarda y se lee por (app, contexto, clave).
//   A3 la purga saca lo que tiene mas de 30 dias y deja lo reciente.
//   A4 el historial de un caso base se lee del mas reciente al mas viejo.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { join } from "node:path";
import { abrirAlmacen } from "../../plugins/iswc-salud/fns/almacen.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "how" });

const DIA = 86_400_000;

async function temporal(): Promise<{ dir: string; cleanup: () => Promise<void> }> {
    const dir = await Deno.makeTempDir({ prefix: "salud-almacen-" });
    return { dir, cleanup: async () => await Deno.remove(dir, { recursive: true }) };
}

test("salud/almacen: un SQLite con las dos tablas de contexto, cooldown y purga de 30 dias", async () => {
    const { dir, cleanup } = await temporal();
    try {
        const ruta = join(dir, "logs.sqlite");
        const almacen = await abrirAlmacen(ruta);
        const reciente = Date.now() - 60_000;
        const corrida = await almacen.registrarCorrida({
            app: "app-demo",
            contexto: "consistencia",
            suite: "api-demo",
            estado: "verde",
            inicio: reciente,
            fin: reciente + 1_000,
            duracionMs: 1_000,
            detalle: "corrida de prueba",
        });
        assert(corrida > 0, "A1 la corrida devuelve id");

        await almacen.registrarChequeo({
            app: "app-demo",
            contexto: "e2e",
            suite: "unitarias",
            caso: "suma",
            estado: "verde",
            inicio: reciente,
            fin: reciente + 500,
            duracionMs: 500,
            detalle: "",
            evidencia: null,
            proxima: 2_000,
        }, corrida);
        await almacen.registrarChequeo({
            app: "app-demo",
            contexto: "consistencia",
            suite: "api-demo",
            caso: "cota",
            estado: "rojo",
            inicio: reciente,
            fin: reciente + 800,
            duracionMs: 800,
            detalle: "cota superada",
            evidencia: "429",
            proxima: reciente + 2_000,
        }, corrida);

        assertEquals(await almacen.contar("corridas"), 1, "A1 hay una corrida");
        assertEquals(await almacen.contar("chequeos"), 2, "A1 hay dos chequeos");

        const verde = await almacen.ultimoChequeo("app-demo", "e2e", "suma");
        assertEquals(verde?.estado, "verde", "A1 el chequeo e2e se lee por contexto");
        assertEquals(await almacen.ultimoChequeo("app-demo", "consistencia", "suma"), null, "A1 los contextos no se mezclan");
        const rojo = await almacen.ultimoChequeo("app-demo", "consistencia", "cota");
        assertEquals(rojo?.evidencia, "429", "A1 la evidencia se guarda");

        await almacen.guardarCooldown({
            app: "app-demo",
            contexto: "e2e",
            clave: "tests/x.test.ts::suma",
            duracionMs: 60_000,
            okAt: 1_000,
            until: 1_000 + 60_000,
            failAt: null,
        });
        const cd = await almacen.leerCooldown("app-demo", "e2e", "tests/x.test.ts::suma");
        assertEquals(cd?.until, 61_000, "A2 el cooldown se lee");
        assertEquals(await almacen.leerCooldown("app-demo", "consistencia", "tests/x.test.ts::suma"), null, "A2 el cooldown es por contexto");

        const viejo = Date.now() - 31 * DIA;
        await almacen.registrarChequeo({
            app: "app-demo",
            contexto: "e2e",
            suite: "unitarias",
            caso: "viejo",
            estado: "verde",
            inicio: viejo,
            fin: viejo + 10,
            duracionMs: 10,
            detalle: "",
            evidencia: null,
            proxima: null,
        });
        const antes = await almacen.contar("chequeos");
        const fuera = await almacen.purgar(30);
        assert(fuera > 0, "A3 la purga saca lo viejo");
        assert((await almacen.contar("chequeos")) < antes, "A3 quedan menos chequeos");
        assert((await almacen.ultimoChequeo("app-demo", "e2e", "viejo")) === null, "A3 el registro viejo se fue");
        assert((await almacen.ultimoChequeo("app-demo", "consistencia", "cota")) !== null, "A3 el reciente se queda");

        const historia = await almacen.historialChequeo("app-demo", "consistencia", "cota", 10);
        assertEquals(historia.length, 1, "A4 el historial trae el caso");
        await almacen.cerrar();
    } finally {
        await cleanup();
    }
});

test("salud/almacen: los tiempos comparan las vueltas enteras con las que pausaron pruebas", async () => {
    const { dir, cleanup } = await temporal();
    try {
        const almacen = await abrirAlmacen(join(dir, "logs.sqlite"));
        const vuelta = (duracionMs: number, enPausa: number, ahorroMs: number): Promise<number> => almacen.registrarCorrida({ app: "app-demo", contexto: "e2e", suite: "navegador", estado: "verde", inicio: Date.now() - duracionMs, fin: Date.now(), duracionMs, total: 10, enPausa, rojos: 0, ahorroMs });
        await vuelta(100_000, 0, 0);
        await vuelta(140_000, 0, 0);
        await vuelta(20_000, 8, 90_000);
        assertEquals(await almacen.tiempos("app-demo"), [{ app: "app-demo", suite: "navegador", enteras: 2, conPausa: 1, mediaEnteraMs: 120_000, mediaConPausaMs: 20_000, ahorroMs: 90_000 }], "A5 medias y ahorro");
        assertEquals(await almacen.tiempos("otra"), [], "A5 cada app ve lo suyo");

        await Promise.all(Array.from({ length: 12 }, (_, i) => almacen.guardarCooldown({ app: "app-demo", contexto: "e2e", clave: "a la vez", duracionMs: i, okAt: 1, until: 2, failAt: null })));
        assertEquals(await almacen.contar("cooldowns"), 1, "A6 una sola fila");
        await almacen.cerrar();
    } finally {
        await cleanup();
    }
});

export default lista();
