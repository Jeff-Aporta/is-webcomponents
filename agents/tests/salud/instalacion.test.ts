// @contexto INDICE.md · agents/tests/README.md
// instalacion.test.ts — la memoria de pruebas se instala por CDN (bloque de `07-pruebas-y-gate.md`).
//   I1 el bloque de instalación cabe en 10 líneas y pinea el plugin, el runner y el DER por CDN.
//   I2 un repo VACÍO que solo copia el bloque corre con memoria: el SQLite se crea y la segunda vuelta se pausa.
//   I3 el plugin publicado se trae por CDN (ruta y pin), no por copia en `vendor/`.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { coleccionPruebas } from "../../../src/vendor-distributions/shared/testing/pruebas.ts";

const { test, lista } = coleccionPruebas({ categoria: "what" });

const KIT = new URL("../../../", import.meta.url);
const BLOQUE = new URL("agents/skills/iswc-foundation/references/07-pruebas-y-gate.md", KIT);
/** El plugin y el runner, tal como los baja el consumidor: por CDN con SHA. */
const PLUGIN_CDN = "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@__SHA__/agents/plugins/iswc-salud/";
const TESTING_CDN = "https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@__SHA__/dist/cdn/vendor-distributions/shared/testing/";
const DER_CDN = "https://cdn.jsdelivr.net/gh/Jeff-Aporta/DER@c0f12ed82e18fa1b2fcf37c4084bcd862ded6906/";

/** Los dos bloques del apartado de instalación: el del `deno.json` y el del guion de la memoria. */
const bloques = async (): Promise<{ json: string; ts: string }> => {
    const md = await Deno.readTextFile(BLOQUE);
    const fences = [...md.matchAll(/```(\w*)\n([\s\S]*?)```/g)].map((m) => ({ lang: m[1], cuerpo: m[2] }));
    const json = fences.find((f) => f.lang === "json" && f.cuerpo.includes("@iswc/salud/"));
    const ts = fences.find((f) => f.lang === "ts" && f.cuerpo.includes("usarMemoria"));
    assert(json, "I1 el bloque de instalación tiene el JSON del deno.json");
    assert(ts, "I1 el bloque de instalación tiene el guion de la memoria");
    return { json: json!.cuerpo, ts: ts!.cuerpo };
};

test("salud/instalacion: el bloque de instalación cabe en 10 líneas y pinea todo por CDN", async () => {
    const { json, ts } = await bloques();
    const lineas = [...json.split("\n"), ...ts.split("\n")].filter((l) => l.trim().length);
    assert(lineas.length <= 10, `I1 el bloque tiene ${lineas.length} líneas (deben ser menos de 10)`);
    assert(json.includes(PLUGIN_CDN), "I1 el plugin se baja por CDN con el SHA del kit");
    assert(json.includes(TESTING_CDN), "I1 el runner se baja por CDN con el SHA del kit");
    assert(json.includes(DER_CDN), "I1 el DER va pineado por SHA");
    assert(/[0-9a-f]{40}\//.test(json), "I1 el pin del DER son 40 hex");
    assert(json.includes('"zod"') && json.includes('"kysely"'), "I1 el bloque declara lo que usa el plugin por debajo");
    assert(ts.includes('usarMemoria("mi-app")'), "I1 el guion pone la memoria con el nombre del repo");
    // Cada línea del bloque va pineada: un SHA (el del kit, el del DER) o una versión exacta.
    // El pin del kit va por jsDelivr (`@<sha>/`) y el del módulo compartido por ruta (`/<sha>/`): valen los dos.
    for (const l of json.split("\n").map((x) => x.trim()).filter(Boolean)) {
        const pineada = /@__SHA__\//.test(l) || /[0-9a-f]{40}\//.test(l) || /npm:[^"]+@[\d.]+/.test(l);
        assert(pineada, `I1 la línea va pineada: ${l}`);
    }
});

test("salud/instalacion: un repo vacío que solo copia el bloque corre con memoria", async () => {
    const { json, ts } = await bloques();
    const repo = await Deno.makeTempDir({ prefix: "salud-instalacion-" });
    try {
        // El repo copia el bloque tal cual; solo se sustituyen las rutas del kit por el checkout (mientras no esté publicado).
        const imports = JSON.parse(`{${json.replace(/,\s*$/, "")}}`) as Record<string, string>;
        const locales: Record<string, string> = {
            "@iswc/salud/": new URL("agents/plugins/iswc-salud/", KIT).href,
            "@iswc/pruebas/": new URL("src/vendor-distributions/shared/testing/", KIT).href,
        };
        for (const [de, a] of Object.entries(locales)) imports[de] = a;
        await Deno.writeTextFile(join(repo, "deno.json"), JSON.stringify({ imports, nodeModulesDir: "auto" }, null, 2));
        await Deno.mkdir(join(repo, "agents", "scripts"), { recursive: true });
        await Deno.writeTextFile(join(repo, "agents", "scripts", "memoria.ts"), ts.replace('"mi-app"', '"repo-vacio"'));
        await Deno.writeTextFile(join(repo, "alfa.test.ts"), [
            'import { definirPruebas } from "@iswc/pruebas/pruebas.ts";',
            'export default definirPruebas([{ nombre: "I2 alfa", async correr() { await new Promise((r) => setTimeout(r, 40)); } }]);',
            "",
        ].join("\n"));
        await Deno.writeTextFile(join(repo, "correr.ts"), [
            'import "./agents/scripts/memoria.ts";',
            'import { correrPruebas } from "@iswc/pruebas/pruebas.ts";',
            'const r = await correrPruebas({ archivos: ["alfa.test.ts"], raiz: Deno.cwd(), suite: "todo", log: () => {} });',
            'console.log("FIN" + JSON.stringify(r.resultados.map((x) => [x.nombre, x.ok, !!x.cooldown])));',
            "",
        ].join("\n"));

        const memoria = join(repo, "memoria");
        const correr = async (): Promise<unknown> => {
            const r = await new Deno.Command(Deno.execPath(), {
                args: ["run", "-A", "--no-check", "--config", join(repo, "deno.json"), "correr.ts"],
                cwd: repo,
                env: { COOLDOWN_DIR: memoria },
                clearEnv: false,
            }).output();
            const output = new TextDecoder().decode(r.stdout);
            const fin = output.split("FIN")[1];
            if (!fin) throw new Error(`${output}\n${new TextDecoder().decode(r.stderr)}`);
            return JSON.parse(fin);
        };
        assertEquals(await correr(), [["I2 alfa", true, false]], "I2 la primera vuelta corre");
        assert(existsSync(join(memoria, "repo-vacio.sqlite")), "I2 la memoria es un SQLite del proyecto");
        assert(!existsSync(join(memoria, "repo-vacio.json")), "I2 no queda ningún JSON de cooldown");
        assertEquals(await correr(), [["I2 alfa", true, true]], "I2 la segunda vuelta se pausa");
    } finally {
        await Deno.remove(repo, { recursive: true });
    }
});

test("salud/instalacion: el plugin vive en el kit y no se copia en vendor", async () => {
    for (const f of ["agents/plugins/iswc-salud/index.ts", "agents/plugins/iswc-salud/schemas.ts", "agents/plugins/iswc-salud/memoria.ts", "agents/plugins/iswc-salud/fns/almacen.ts"]) {
        assert(existsSync(new URL(f, KIT)), `I3 falta ${f}`);
    }
    const vendor = new URL("src/vendor-distributions/", KIT);
    const copie = [...Deno.readDirSync(vendor)].filter((e) => e.isDirectory && e.name.includes("salud"));
    assertEquals(copie.map((e) => e.name), [], "I3 el plugin no se copia en vendor");
});

export default lista();
