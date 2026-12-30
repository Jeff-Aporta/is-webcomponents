// @contexto INDICE.md · agents/tests/README.md
// memoria.test.ts — la memoria de pruebas del proyecto (`usarMemoria`), con procesos de verdad.
//   M1 lo que pasa en verde desde una carpeta queda en pausa para otra carpeta del mismo proyecto.
//   M2 cada vuelta queda apuntada: la entera y la que pausó, con el tiempo que se ahorró.
//   M3 `COOLDOWN_SUELTA` vuelve a probar el archivo del cambio y deja los demás en pausa.
//   M4 los procesos hijos no abren la memoria: la apunta solo quien los lanza.
import { assertEquals } from "jsr:@std/assert@1";
import { join } from "node:path";
import { abrirAlmacen } from "../../plugins/iswc-salud/fns/almacen.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "what" });

const KIT = new URL("../../../", import.meta.url);
const PRUEBAS = new URL("src/vendor-distributions/shared/testing/pruebas.ts", KIT).href;
const MEMORIA = new URL("agents/plugins/iswc-salud/memoria.ts", KIT).href;

const corredor = [
    `import { usarMemoria } from ${JSON.stringify(MEMORIA)};`,
    `import { archivosDePrueba, correrPruebas } from ${JSON.stringify(PRUEBAS)};`,
    'usarMemoria("demo");',
    'const r = await correrPruebas({ archivos: archivosDePrueba(Deno.cwd()), raiz: Deno.cwd(), suite: "todo", aislar: { comando: [Deno.execPath(), "run", "-A", "--no-check"] }, log: () => {} });',
    'console.log("FIN" + JSON.stringify(r.resultados.map((x) => [x.nombre, x.ok, !!x.cooldown])));',
].join("\n");

const prueba = (nombre: string): string => [
    `import { definirPruebas } from ${JSON.stringify(PRUEBAS)};`,
    `export default definirPruebas([{ nombre: ${JSON.stringify(nombre)}, async correr() { if (globalThis.__iswcCooldown) throw new Error("el hijo abrió la memoria"); await new Promise((r) => setTimeout(r, 40)); } }]);`,
].join("\n");

test("salud/memoria: dos carpetas del mismo proyecto comparten la pausa y cada vuelta queda medida", async () => {
    const base = await Deno.makeTempDir({ prefix: "salud-memoria-" });
    try {
        for (const c of ["una", "otra"]) {
            await Deno.mkdir(join(base, c));
            await Deno.writeTextFile(join(base, c, "correr.ts"), corredor);
            await Deno.writeTextFile(join(base, c, "alfa.test.ts"), prueba("alfa"));
            await Deno.writeTextFile(join(base, c, "beta.test.ts"), prueba("beta"));
        }
        const correr = async (carpeta: string, suelta = ""): Promise<unknown> => {
            const env = { COOLDOWN_DIR: join(base, "memoria"), COOLDOWN_SUELTA: suelta };
            const r = await new Deno.Command(Deno.execPath(), { args: ["run", "-A", "--no-check", `--config=${new URL("deno.json", KIT).pathname.replace(/^\/(\w:)/, "$1")}`, "correr.ts"], cwd: join(base, carpeta), env, clearEnv: false }).output();
            const salida = new TextDecoder().decode(r.stdout);
            const fin = salida.split("FIN")[1];
            if (!fin) throw new Error(salida + new TextDecoder().decode(r.stderr));
            return JSON.parse(fin);
        };
        assertEquals(await correr("una"), [["alfa", true, false], ["beta", true, false]], "M4 y primera vuelta entera");
        assertEquals(await correr("otra"), [["alfa", true, true], ["beta", true, true]], "M1 en pausa desde la otra carpeta");
        assertEquals(await correr("otra", "alfa.test"), [["alfa", true, false], ["beta", true, true]], "M3 solo lo suelto");

        const almacen = await abrirAlmacen(join(base, "memoria", "demo.sqlite"));
        const [t] = await almacen.tiempos("demo");
        assertEquals([t?.suite, t?.enteras, t?.conPausa], ["todo", 1, 2], "M2 vueltas");
        assertEquals((t?.ahorroMs ?? 0) >= 100, true, "M2 ahorro");
        await almacen.cerrar();
    } finally {
        await Deno.remove(base, { recursive: true });
    }
});

export default lista();
