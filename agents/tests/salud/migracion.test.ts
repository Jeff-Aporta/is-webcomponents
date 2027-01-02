// @contexto INDICE.md · agents/tests/README.md
// migracion.test.ts — la migración del cooldown de JSON al SQLite de logs.
//   M1 los cooldowns VIGENTES se importan con su `until` intacto; los vencidos y los rojos, no.
//   M2 el cooldown migrado se respeta (la clave se salta) y el vencido, no.
//   M3 la migración es idempotente (repetirla no duplica ni cambia nada).
//   M4 e2e y consistencia comparten tabla, con su `contexto`.
//   M5 el JSON se lee UNA vez y queda con su nombre de migrado: no queda ningún JSON de cooldown vivo.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { openStore } from "../../plugins/iswc-salud/fns/almacen.ts";
import { createCooldown, migrarCooldownsJson } from "../../plugins/iswc-salud/fns/cooldown.ts";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "how" });

test("salud/migracion: el JSON de cooldowns migra a SQLite conservando los vigentes", async () => {
    const dir = await Deno.makeTempDir({ prefix: "salud-migracion-" });
    try {
        const jsonPath = join(dir, "cooldown-legacy.json");
        const rutaSqlite = join(dir, "logs.sqlite");
        const now = 1_000_000;
        await Deno.writeTextFile(jsonPath, JSON.stringify({
            "tests/x.test.ts::vigente": { durationMs: 60_000, okAt: now - 1_000, until: now + 3_600_000, cooldownMin: 60 },
            "tests/x.test.ts::vencido": { durationMs: 60_000, okAt: now - 7_200_000, until: now - 3_600_000, cooldownMin: 60 },
            "tests/x.test.ts::rojo": { durationMs: 60_000, okAt: null, until: -1, failAt: now - 500 },
        }));

        const almacen = await openStore(rutaSqlite);
        const res = await migrarCooldownsJson(almacen, { jsonPath, app: "app-demo", now: () => now });
        assertEquals(res.importados, 1, "M1 solo se importa el vigente");
        assertEquals(res.omitidos, 2, "M1 el vencido y el rojo se omiten");

        const cd = createCooldown(almacen, { app: "app-demo", contexto: "e2e", now: () => now });
        assert((await cd.check("tests/x.test.ts::vigente")).skip, "M2 el cooldown vigente se respeta");
        assert(!(await cd.check("tests/x.test.ts::vencido")).skip, "M2 el vencido no se salta");
        assert(!(await cd.check("tests/x.test.ts::rojo")).skip, "M2 el rojo corre siempre");
        assertEquals((await cd.read("tests/x.test.ts::vigente"))?.until, now + 3_600_000, "M2 el `until` se conserva intacto");

        const otra = await migrarCooldownsJson(almacen, { jsonPath, app: "app-demo", now: () => now });
        assertEquals(otra.importados, 0, "M3 la migración es idempotente: el JSON ya no está");
        assertEquals(await almacen.contar("cooldowns"), 1, "M3 no se duplican filas");
        assert(!existsSync(jsonPath), "M5 el JSON de cooldown ya no vive");
        assert(existsSync(`${jsonPath}.migrado`), "M5 el JSON viejo queda con su nombre de migrado");

        const cdConsistencia = createCooldown(almacen, { app: "app-demo", contexto: "consistencia", now: () => now });
        await cdConsistencia.record("tests/x.test.ts::vigente", 60_000, true);
        assertEquals(await almacen.contar("cooldowns"), 2, "M4 los dos contextos viven en la misma tabla");
        assert((await cdConsistencia.check("tests/x.test.ts::vigente")).skip, "M4 el contexto de consistencia es el suyo");
        assert((await cd.check("tests/x.test.ts::vigente")).skip, "M4 el de e2e sigue vigente");
        await almacen.close();
    } finally {
        await Deno.remove(dir, { recursive: true });
    }
});

export default lista();
