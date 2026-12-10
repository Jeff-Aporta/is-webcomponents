// Bundle autocontenido de agents/skills/iswc-foundation/tools/manifest.ts (agents/scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-foundation/tools/manifest.ts.

// agents/skills/iswc-foundation/tools/manifest.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
var CAPAS = ["templates", "templates-lib"];
var listar = (T, dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  return e.isDirectory() ? listar(T, p) : [relative(T, p).split("\\").join("/")];
});
var desactualizado = false;
for (const capa of CAPAS) {
  const T = fileURLToPath(new URL(`../${capa}/`, import.meta.url));
  const archivos = listar(T, T).filter((f) => f !== "manifest.json").sort();
  const texto = `${JSON.stringify({ archivos }, null, 2)}
`;
  const ruta = join(T, "manifest.json");
  if (Deno.args.includes("--check")) {
    let actual = "";
    try {
      actual = readFileSync(ruta, "utf8");
    } catch {
    }
    if (actual !== texto) {
      console.error(`${capa}/manifest.json desactualizado: deno run -A agents/skills/iswc-foundation/tools/manifest.ts`);
      desactualizado = true;
    } else console.log(`${capa}/manifest.json al d\xEDa (${archivos.length} archivos)`);
  } else {
    writeFileSync(ruta, texto);
    console.log(`${capa}/manifest.json: ${archivos.length} archivos`);
  }
}
if (desactualizado) Deno.exit(1);
