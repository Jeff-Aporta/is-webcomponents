// @contexto INDICE.md · agents/tests/README.md
// cooldown.test.ts — el cooldown sobre la MEMORIA de pruebas (plugin `iswc-salud`, guardada con DER).
//   C1 verde de 1 min -> 24 h de pausa; a los 1441 min vuelve a correr.
//   C2 un rojo queda con `until: -1` (corre siempre) y auditado.
//   C3 la memoria persiste: otra instancia del mismo repo la lee.
//   C4 `factorCooldown` x3: 1 min verde = 72 h.
//   C5 la huella del archivo: si el archivo de la prueba cambió, la prueba corre; si no, sigue en pausa.
//   C6 el subproyecto va en la clave: dos subproyectos del mismo repo no se chocan.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { join } from "node:path";
import { openStore } from "../../plugins/iswc-salud/fns/almacen.ts";
import { createCooldown } from "../../plugins/iswc-salud/fns/cooldown.ts";
import { memoriaDe } from "../../plugins/iswc-salud/memoria.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "what" });

const MIN = 60_000;
const HORA = 60 * MIN;

/** Un almacén de pruebas en una carpeta temporal (la memoria de un repo que no existe). */
const temporal = async (): Promise<{ dir: string; almacen: Awaited<ReturnType<typeof openStore>>; close: () => Promise<void> }> => {
    const dir = await Deno.makeTempDir({ prefix: "salud-cooldown-" });
    const almacen = await openStore(join(dir, "memoria.sqlite"));
    return { dir, almacen, close: async () => { await almacen.close(); await Deno.remove(dir, { recursive: true }); } };
};

test("salud/cooldown: el verde de 1 min pausa 24 h y el rojo corre siempre", async () => {
    const { almacen, close } = await temporal();
    try {
        let t = 1_000_000;
        const cd = createCooldown(almacen, { app: "app-demo", contexto: "e2e", now: () => t });
        const clave = "tests/x.test.ts::mi test";

        await cd.record(clave, MIN, true);
        assert((await cd.check(clave)).skip, "C1 el verde pausa la prueba");
        assertEquals((await cd.read(clave))?.until, t + 1440 * MIN, "C1 la pausa es duración x 1440");
        t += 1441 * MIN;
        assert(!(await cd.check(clave)).skip, "C1 pasada la ventana, la prueba corre");

        await cd.record(clave, MIN, false);
        const rojo = await cd.read(clave);
        assertEquals(rojo?.until, -1, "C2 el rojo queda con until -1");
        assertEquals(rojo?.okAt, null, "C2 el rojo no tiene okAt");
        assert(typeof rojo?.failAt === "number", "C2 el rojo registra failAt");
        assert(!(await cd.check(clave)).skip, "C2 el rojo corre siempre");
    } finally {
        await close();
    }
});

test("salud/cooldown: la memoria la lee otra instancia del mismo repo y el factor x3 estira la ventana", async () => {
    const { dir, almacen, close } = await temporal();
    try {
        let t = 1_000_000;
        const cd = createCooldown(almacen, { app: "app-demo", contexto: "e2e", now: () => t });
        await cd.record("tests/x.test.ts::normal", MIN, true);
        await cd.record("tests/x.test.ts::openai", MIN, true, 3);

        const otra = await openStore(join(dir, "memoria.sqlite"));
        const cd2 = createCooldown(otra, { app: "app-demo", contexto: "e2e", now: () => t });
        assert((await cd2.check("tests/x.test.ts::normal")).skip, "C3 otra instancia lee la misma memoria");
        assertEquals((await cd2.read("tests/x.test.ts::openai"))?.until, t + 3 * 1440 * MIN, "C4 x3: 1 min verde = 72 h");
        await otra.close();

        t += 25 * HORA;
        assert((await cd.check("tests/x.test.ts::openai")).skip, "C4 a las 25 h la x3 sigue en pausa");
        assert(!(await cd.check("tests/x.test.ts::normal")).skip, "C4 a las 25 h la normal ya corre");
    } finally {
        await close();
    }
});

test("salud/cooldown: si el archivo de la prueba cambió, su verde deja de valer", async () => {
    const { almacen, close } = await temporal();
    try {
        const cd = createCooldown(almacen, { app: "app-demo", contexto: "e2e" });
        const clave = "tests/x.test.ts::mi test";
        await cd.record(clave, 1000, true, 1, "huella-1");
        assert((await cd.check(clave, "huella-1")).skip, "C5 con la misma huella, la prueba sigue en pausa");
        assert(!(await cd.check(clave, "huella-2")).skip, "C5 con otra huella, la prueba corre");
        assertEquals((await cd.read(clave))?.huella, "huella-1", "C5 el verde guarda la huella del archivo");
        assert((await cd.check(clave)).skip, "C5 sin huella se decide solo por el tiempo");
        await cd.record("tests/x.test.ts::vieja", 1000, true);
        assert(!(await cd.check("tests/x.test.ts::vieja", "huella-1")).skip, "C5 una fila vieja (sin huella) corre: no se sabe si el archivo cambio");
    } finally {
        await close();
    }
});

test("salud/cooldown: la clave lleva el subproyecto y dos subproyectos no se chocan", async () => {
    const dir = await Deno.makeTempDir({ prefix: "salud-subproyecto-" });
    const antes = Deno.env.get("COOLDOWN_DIR");
    Deno.env.set("COOLDOWN_DIR", dir);
    try {
        const front = memoriaDe("app-demo", { subproyecto: "front-crm" });
        const api = memoriaDe("app-demo", { subproyecto: "api-crm" });
        await front.record("tests/x.test.ts::W-1", 1000, true);
        assert((await front.check("tests/x.test.ts::W-1")).skip, "C6 el subproyecto guarda su pausa");
        assert(!(await api.check("tests/x.test.ts::W-1")).skip, "C6 otro subproyecto no hereda la pausa");
        const claves = Object.keys(await front.entries());
        assertEquals(claves, ["front-crm/tests/x.test.ts::W-1"], "C6 la clave lleva el subproyecto");
    } finally {
        if (antes === undefined) Deno.env.delete("COOLDOWN_DIR");
        else Deno.env.set("COOLDOWN_DIR", antes);
        await Deno.remove(dir, { recursive: true });
    }
});

export default lista();
