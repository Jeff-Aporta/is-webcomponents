// @contexto INDICE.md · agents/tests/README.md
// almacen.test.ts — el SQLite de logs de tests (los dos contextos en las mismas tablas).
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
        const almacen = abrirAlmacen(ruta);
        const reciente = Date.now() - 60_000;
        const corrida = almacen.registrarCorrida({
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

        almacen.registrarChequeo({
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
        almacen.registrarChequeo({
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

        assertEquals(almacen.contar("salud_corridas"), 1, "A1 hay una corrida");
        assertEquals(almacen.contar("salud_chequeos"), 2, "A1 hay dos chequeos");

        const verde = almacen.ultimoChequeo("app-demo", "e2e", "suma");
        assertEquals(verde?.estado, "verde", "A1 el chequeo e2e se lee por contexto");
        assertEquals(almacen.ultimoChequeo("app-demo", "consistencia", "suma"), null, "A1 los contextos no se mezclan");
        const rojo = almacen.ultimoChequeo("app-demo", "consistencia", "cota");
        assertEquals(rojo?.evidencia, "429", "A1 la evidencia se guarda");

        almacen.guardarCooldown({
            app: "app-demo",
            contexto: "e2e",
            clave: "tests/x.test.ts::suma",
            duracionMs: 60_000,
            okAt: 1_000,
            until: 1_000 + 60_000,
            failAt: null,
        });
        const cd = almacen.leerCooldown("app-demo", "e2e", "tests/x.test.ts::suma");
        assertEquals(cd?.until, 61_000, "A2 el cooldown se lee");
        assertEquals(almacen.leerCooldown("app-demo", "consistencia", "tests/x.test.ts::suma"), null, "A2 el cooldown es por contexto");

        const viejo = Date.now() - 31 * DIA;
        almacen.registrarChequeo({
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
        const antes = almacen.contar("salud_chequeos");
        const fuera = almacen.purgar(30);
        assert(fuera > 0, "A3 la purga saca lo viejo");
        assert(almacen.contar("salud_chequeos") < antes, "A3 quedan menos chequeos");
        assert(almacen.ultimoChequeo("app-demo", "e2e", "viejo") === null, "A3 el registro viejo se fue");
        assert(almacen.ultimoChequeo("app-demo", "consistencia", "cota") !== null, "A3 el reciente se queda");

        const historia = almacen.historialChequeo("app-demo", "consistencia", "cota", 10);
        assertEquals(historia.length, 1, "A4 el historial trae el caso");
        almacen.cerrar();
    } finally {
        await cleanup();
    }
});

export default lista();
