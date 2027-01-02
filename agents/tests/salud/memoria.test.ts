// @contexto INDICE.md · agents/tests/README.md
// memoria.test.ts — la memoria de pruebas del proyecto (`usarMemoria`), con procesos de verdad.
//   M1 lo que pasa en verde desde una carpeta queda en pausa para otra carpeta del mismo proyecto.
//   M2 cada vuelta queda apuntada: la entera y la que pausó, con el tiempo que se ahorró.
//   M3 si el ARCHIVO de una prueba cambia, esa prueba vuelve a correr y las demás siguen en pausa.
//   M4 los procesos hijos no abren la memoria: la apunta solo quien los lanza.
//   M5 una corrida cortada a la mitad conserva los verdes ya hechos.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { join } from "node:path";
import { openStore } from "../../plugins/iswc-salud/fns/almacen.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "what" });

const KIT = new URL("../../../", import.meta.url);
const TESTS = new URL("src/vendor-distributions/shared/testing/pruebas.ts", KIT).href;
const MEMORIA = new URL("agents/plugins/iswc-salud/memoria.ts", KIT).href;

const corredor = [
    `import { usarMemoria } from ${JSON.stringify(MEMORIA)};`,
    `import { archivosDePrueba, correrPruebas } from ${JSON.stringify(TESTS)};`,
    'usarMemoria("demo");',
    'const r = await correrPruebas({ archivos: archivosDePrueba(Deno.cwd()), raiz: Deno.cwd(), suite: "todo", aislar: { comando: [Deno.execPath(), "run", "-A", "--no-check"] }, log: () => {} });',
    'console.log("FIN" + JSON.stringify(r.resultados.map((x) => [x.nombre, x.ok, !!x.cooldown])));',
].join("\n");

/** El mismo corredor, pero SIN aislar: las pruebas van una tras otra en el mismo proceso (para poder cortarlo). */
const corredorEnUnProceso = [
    `import { usarMemoria } from ${JSON.stringify(MEMORIA)};`,
    `import { archivosDePrueba, correrPruebas } from ${JSON.stringify(TESTS)};`,
    'usarMemoria("demo");',
    'const r = await correrPruebas({ archivos: archivosDePrueba(Deno.cwd()), raiz: Deno.cwd(), suite: "todo", log: () => {} });',
    'console.log("FIN" + JSON.stringify(r.resultados.map((x) => [x.nombre, x.ok, !!x.cooldown])));',
].join("\n");

const testFile = (nombre: string): string => [
    `import { definirPruebas } from ${JSON.stringify(TESTS)};`,
    `export default definirPruebas([{ nombre: ${JSON.stringify(nombre)}, async correr() { if (globalThis.__iswcCooldown) throw new Error("el hijo abrio la memoria"); await new Promise((r) => setTimeout(r, 40)); } }]);`,
].join("\n");

test("salud/memoria: dos carpetas del mismo proyecto comparten la pausa y cada vuelta queda medida", async () => {
    const base = await Deno.makeTempDir({ prefix: "salud-memoria-" });
    try {
        for (const c of ["una", "otra"]) {
            await Deno.mkdir(join(base, c));
            await Deno.writeTextFile(join(base, c, "correr.ts"), corredor);
            await Deno.writeTextFile(join(base, c, "alfa.test.ts"), testFile("alfa"));
            await Deno.writeTextFile(join(base, c, "beta.test.ts"), testFile("beta"));
        }
        const correr = async (carpeta: string): Promise<unknown> => {
            const env = { COOLDOWN_DIR: join(base, "memoria") };
            const r = await new Deno.Command(Deno.execPath(), { args: ["run", "-A", "--no-check", `--config=${new URL("deno.json", KIT).pathname.replace(/^\/(\w:)/, "$1")}`, "correr.ts"], cwd: join(base, carpeta), env, clearEnv: false }).output();
            const out = new TextDecoder().decode(r.stdout);
            const fin = out.split("FIN")[1];
            if (!fin) throw new Error(out + new TextDecoder().decode(r.stderr));
            return JSON.parse(fin);
        };
        assertEquals(await correr("una"), [["alfa", true, false], ["beta", true, false]], "M4 y primera vuelta entera");
        assertEquals(await correr("otra"), [["alfa", true, true], ["beta", true, true]], "M1 en pausa desde la otra carpeta");

        // M3: cambia el archivo de `alfa`: su prueba vuelve a correr y `beta` sigue en pausa.
        await Deno.writeTextFile(join(base, "otra", "alfa.test.ts"), `${testFile("alfa")}\n// el archivo cambio\n`);
        assertEquals(await correr("otra"), [["alfa", true, false], ["beta", true, true]], "M3 solo corre la del archivo que cambio");
        // M3: cambia el OTRO archivo: `beta` corre y `alfa` sigue en pausa.
        await Deno.writeTextFile(join(base, "otra", "beta.test.ts"), `${testFile("beta")}\n// el archivo cambio\n`);
        assertEquals(await correr("otra"), [["alfa", true, true], ["beta", true, false]], "M3 cambiar otro archivo no suelta el primero");

        const almacen = await openStore(join(base, "memoria", "demo.sqlite"));
        const [t] = await almacen.tiempos("demo");
        assertEquals([t?.suite, t?.enteras, t?.conPausa], ["todo", 1, 3], "M2 vueltas");
        assertEquals((t?.ahorroMs ?? 0) >= 100, true, "M2 ahorro");
        await almacen.close();
    } finally {
        await Deno.remove(base, { recursive: true });
    }
});

test("salud/memoria: una corrida cortada a la mitad conserva los verdes ya hechos", async () => {
    const base = await Deno.makeTempDir({ prefix: "salud-corte-" });
    try {
        await Deno.writeTextFile(join(base, "correr.ts"), corredorEnUnProceso);
        // La primera prueba tarda 100 ms (verde); la segunda se queda esperando: la corrida se corta en medio.
        await Deno.writeTextFile(join(base, "alfa.test.ts"), [
            `import { definirPruebas } from ${JSON.stringify(TESTS)};`,
            "export default definirPruebas([",
            '  { nombre: "verde-rapido", async correr() { await new Promise((r) => setTimeout(r, 100)); } },',
            '  { nombre: "a-medias", async correr() { await new Promise((r) => setTimeout(r, 60000)); } },',
            "]);",
            "",
        ].join("\n"));
        const config = new URL("deno.json", KIT).pathname.replace(/^\/(\w:)/, "$1");
        const hijo = new Deno.Command(Deno.execPath(), {
            args: ["run", "-A", "--no-check", `--config=${config}`, "correr.ts"],
            cwd: base,
            env: { COOLDOWN_DIR: join(base, "memoria") },
            clearEnv: false,
        }).spawn();
        const reloj = setTimeout(() => {
            try {
                hijo.kill("SIGTERM");
            } catch {
                // la corrida ya habia terminado
            }
        }, 3000);
        await hijo.status;
        clearTimeout(reloj);
        // Lo verde que se hizo antes del corte sigue en la memoria; lo que no llegó a correr, nada.
        const almacen = await openStore(join(base, "memoria", "demo.sqlite"));
        const verde = await almacen.readCooldown("demo", "e2e", "verde-rapido");
        assert((verde?.until ?? 0) > Date.now(), "M5 el verde ya hecho sigue guardado");
        assertEquals((await almacen.readCooldown("demo", "e2e", "a-medias"))?.until ?? 0, 0, "M5 la prueba a medio hacer no cuenta");
        await almacen.close();
    } finally {
        await Deno.remove(base, { recursive: true });
    }
});

export default lista();
