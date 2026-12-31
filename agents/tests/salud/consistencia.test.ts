// @contexto INDICE.md · agents/tests/README.md
// consistencia.test.ts — el runner de consistencia (chequeos periódicos de salud de una API).
//   C1 un caso en verde se registra y la vuelta siguiente lo omite (cooldown).
//   C2 un caso en rojo entra en RECONFIRMACIÓN: cada intento queda registrado.
//   C3 si la falla persiste al acabar la holgura, se REPORTA al sistema de errores (con el admin).
//   C4 si la reconfirmación pasa, no se reporta nada.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { join } from "node:path";
import { abrirAlmacen } from "../../plugins/iswc-salud/fns/almacen.ts";
import { correrConsistencia } from "../../plugins/iswc-salud/fns/consistencia.ts";
import type { TFallaConfirmada, TSuiteConsistencia } from "../../plugins/iswc-salud/schemas.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "how" });

const SUITE: TSuiteConsistencia = {
    app: "app-demo",
    api: "api-demo",
    admin: "admin-demo",
    intervaloMin: 30,
    checks: [
        {
            caso: "cota-superada",
            tipo: "endpoint",
            endpoint: "https://api.demo/health",
            criterio: "http 200",
            timeoutMs: 1_000,
            reconfirmacion: { cadaMin: 1, holguraMin: 2 },
        },
    ],
};

test("salud/consistencia: verde se omite en la vuelta siguiente; el rojo se reconfirma y se reporta", async () => {
    const dir = await Deno.makeTempDir({ prefix: "salud-consistencia-" });
    try {
        const almacen = await abrirAlmacen(join(dir, "logs.sqlite"));
        let t = 1_000_000;
        const ahora = (): number => t;
        const dormir = async (ms: number): Promise<void> => {
            t += ms;
        };

        // C1: el caso pasa.
        const verde = await correrConsistencia({
            definicion: SUITE,
            almacen,
            ejecutar: () => ({ ok: true, detalle: "ok" }),
            ahora,
            dormir,
        });
        assertEquals(verde.corridos, 1, "C1 el caso se corre");
        assertEquals(verde.verdes, 1, "C1 el caso queda verde");
        assertEquals(verde.reportados, 0, "C1 no se reporta nada");
        assertEquals((await almacen.ultimoChequeo("app-demo", "consistencia", "cota-superada"))?.estado, "verde", "C1 el resultado se registra");

        const segunda = await correrConsistencia({
            definicion: SUITE,
            almacen,
            ejecutar: () => ({ ok: true, detalle: "ok" }),
            ahora,
            dormir,
        });
        assertEquals(segunda.omitidos, 1, "C1 la vuelta siguiente lo omite (cooldown)");
        assertEquals(segunda.corridos, 0, "C1 no se vuelve a correr");

        // C2 y C3: el caso falla y la falla persiste -> reconfirmación y reporte.
        t += 31 * 60_000;
        const reportadas: TFallaConfirmada[] = [];
        let intentos = 0;
        const rojo = await correrConsistencia({
            definicion: SUITE,
            almacen,
            ejecutar: () => {
                intentos += 1;
                return { ok: false, detalle: `cota superada (${intentos})` };
            },
            reportar: (falla) => {
                reportadas.push(falla);
            },
            ahora,
            dormir,
        });
        assertEquals(rojo.rojos, 1, "C2 el caso queda rojo");
        assertEquals(rojo.reportados, 1, "C3 la falla confirmada se reporta");
        assertEquals(reportadas.length, 1, "C3 el reporte sale una vez");
        assertEquals(reportadas[0]?.admin, "admin-demo", "C3 el reporte lleva el admin de la API");
        assertEquals(reportadas[0]?.caso, "cota-superada", "C3 el reporte lleva el caso");
        assert((reportadas[0]?.intentos ?? 0) >= 2, "C2 hubo reconfirmaciones (mas de un intento)");
        assertEquals(await almacen.contar("reconfirmaciones"), 2, "C2 cada reconfirmación queda registrada");

        // C4: si la reconfirmación pasa, no se reporta.
        t += 31 * 60_000;
        let llamadas = 0;
        const pasan = await correrConsistencia({
            definicion: SUITE,
            almacen,
            ejecutar: () => {
                llamadas += 1;
                return { ok: llamadas > 1, detalle: llamadas > 1 ? "ok" : "falla pasajera" };
            },
            reportar: (falla) => {
                reportadas.push(falla);
            },
            ahora,
            dormir,
        });
        assertEquals(pasan.reportados, 0, "C4 una reconfirmación en verde no reporta");
        await almacen.cerrar();
    } finally {
        await Deno.remove(dir, { recursive: true });
    }
});

export default lista();
