// Bundle autocontenido de agents/skills/iswc-foundation/tools/comparar-estructura.ts (agents/scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-foundation/tools/comparar-estructura.ts.

// agents/skills/iswc-foundation/tools/comparar-estructura.ts
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const [k, ...v] = a.slice(2).split("=");
    if (v.length) out[k] = v.join("=");
    else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
    else out[k] = true;
  }
  return out;
}
var args = parseArgs(Deno.args);
var Flags = (a) => (Array.isArray(a) ? a : String(a).split(",")).map((s) => s.trim()).filter(Boolean);
if (!args.referencia || !args.candidato) {
  console.error("uso: comparar-estructura --referencia <dir> --candidato <dir> [--dominio <rel> ...] [--json]");
  Deno.exit(2);
}
var REFERENCIA = String(args.referencia);
var CANDIDATO = String(args.candidato);
for (const d of [REFERENCIA, CANDIDATO]) {
  if (!existsSync(d) || !statSync(d).isDirectory()) {
    console.error(`comparar-estructura: ${d} no es una carpeta`);
    Deno.exit(2);
  }
}
var DOMINIO_POR_DEFECTO = [
  "src/js/components",
  // los componentes propios (el dominio)
  "src/js/consts/schemas",
  // los schemas (los del dominio)
  "src/palettes",
  // las paletas (contenido)
  "view",
  // las vistas (salvo view/demo): se filtra por regla de segundo nivel
  "agents/tests",
  // las pruebas del dominio (salvo iconos/ y vistas/): se filtra por regla de segundo nivel
  "labs",
  // los labs (salvo README.md)
  "assets/iconify",
  // los iconos bajados (generados)
  "src/vendor",
  // las tools del kit vendorizadas (generadas)
  "specs/iswc/kit",
  // la skill del kit vendorizada (generada)
  "agents/scripts/gen-import-map.mjs",
  // herramienta del dominio
  "agents/scripts/migrar-fichas.mjs"
  // herramienta del dominio
];
var GENERADOS = /* @__PURE__ */ new Set(["deno.lock", "dev-token.json", "package-lock.json", ".DS_Store"]);
var ESTRUCTURA_TESTS = /* @__PURE__ */ new Set(["iconos", "vistas"]);
var ESTRUCTURA_VIEWS = /* @__PURE__ */ new Set(["demo"]);
var ESTRUCTURA_SRC_JS = /* @__PURE__ */ new Set(["base", "consts"]);
var ESTRUCTURA_TESTS_FICHEROS = /* @__PURE__ */ new Set(["agents/tests/vistas/contrato-componentes.test.ts"]);
var dominioExtra = Flags(args.dominio ?? "");
function esDominio(rel) {
  if (dominioExtra.some((d) => rel === d || rel.startsWith(`${d}/`))) return true;
  if (GENERADOS.has(rel)) return true;
  if (rel.endsWith(".png") || rel.endsWith(".svg")) return true;
  if (rel.includes("/.artifacts/") || rel.startsWith(".artifacts/")) return true;
  if (rel === "node_modules" || rel.startsWith("node_modules/")) return true;
  if (rel.startsWith("dist/") || rel.startsWith(".tmp")) return true;
  if (rel.startsWith(".cache/")) return true;
  if (rel.startsWith("src/js/")) {
    const carpeta = rel.split("/")[2] ?? "";
    if (carpeta && !ESTRUCTURA_SRC_JS.has(carpeta)) return true;
  }
  if (rel.startsWith("view/")) {
    const vista = rel.split("/")[1] ?? "";
    if (vista && !ESTRUCTURA_VIEWS.has(vista)) return true;
  }
  if (rel.startsWith("agents/tests/")) {
    const carpeta = rel.split("/")[2] ?? "";
    if (carpeta && !ESTRUCTURA_TESTS.has(carpeta)) return true;
    if (carpeta === "vistas" && !ESTRUCTURA_TESTS_FICHEROS.has(rel)) return true;
  }
  if (rel.startsWith("labs/") && rel !== "labs/README.md") return true;
  for (const d of DOMINIO_POR_DEFECTO) {
    if (d === "view" || d === "agents/tests" || d === "labs") continue;
    if (rel === d || rel.startsWith(`${d}/`)) return true;
  }
  return false;
}
function esqueleto(raiz) {
  const out = [];
  const visitar = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      const rel = relative(raiz, p).split("\\").join("/");
      if (e.isDirectory()) {
        if (rel === "node_modules" || rel === "dist" || rel === ".git" || rel.startsWith(".tmp")) continue;
        visitar(p);
      } else {
        if (rel === "node_modules" || rel === "dist") continue;
        if (esDominio(rel)) continue;
        out.push(rel);
      }
    }
  };
  visitar(raiz);
  return out.sort();
}
function carpetasDe(ficheros) {
  const set = /* @__PURE__ */ new Set();
  for (const f of ficheros) {
    const partes = f.split("/");
    for (let i = 1; i < partes.length; i++) set.add(partes.slice(0, i).join("/"));
  }
  return [...set].sort();
}
function tareas(raiz) {
  const ruta = join(raiz, "deno.json");
  if (!existsSync(ruta)) return [];
  try {
    const cfg = JSON.parse(readFileSync(ruta, "utf8"));
    return Object.keys(cfg.tasks ?? {}).sort();
  } catch {
    return [];
  }
}
var refFicheros = esqueleto(REFERENCIA);
var candFicheros = esqueleto(CANDIDATO);
var setRef = new Set(refFicheros);
var setCand = new Set(candFicheros);
var faltan = refFicheros.filter((f) => !setCand.has(f));
var sobran = candFicheros.filter((f) => !setRef.has(f));
var refCarpetas = carpetasDe(refFicheros);
var candCarpetas = carpetasDe(candFicheros);
var setRefC = new Set(refCarpetas);
var setCandC = new Set(candCarpetas);
var carpetasFaltan = refCarpetas.filter((c) => !setCandC.has(c));
var carpetasSobran = candCarpetas.filter((c) => !setRefC.has(c));
var refTareas = tareas(REFERENCIA);
var candTareas = tareas(CANDIDATO);
var setRefT = new Set(refTareas);
var setCandT = new Set(candTareas);
var tareasFaltan = refTareas.filter((t) => !setCandT.has(t));
var tareasSobran = candTareas.filter((t) => !setRefT.has(t));
var ok = !faltan.length && !sobran.length && !carpetasFaltan.length && !carpetasSobran.length && !tareasFaltan.length && !tareasSobran.length;
var informe = {
  ok,
  referencia: REFERENCIA,
  candidato: CANDIDATO,
  archivos: { referencia: refFicheros.length, candidato: candFicheros.length, faltan, sobran },
  carpetas: { referencia: refCarpetas.length, candidato: candCarpetas.length, faltan: carpetasFaltan, sobran: carpetasSobran },
  tareas: { referencia: refTareas.length, candidato: candTareas.length, faltan: tareasFaltan, sobran: tareasSobran }
};
if (args.json) {
  console.log(JSON.stringify(informe, null, 2));
} else {
  console.log(`comparar-estructura: ${CANDIDATO} vs ${REFERENCIA}`);
  console.log(`  archivos  ref=${refFicheros.length} cand=${candFicheros.length} \xB7 carpetas ref=${refCarpetas.length} cand=${candCarpetas.length} \xB7 tareas ref=${refTareas.length} cand=${candTareas.length}`);
  if (faltan.length) console.log(`  FALTAN (${faltan.length}):
${faltan.map((f) => `    - ${f}`).join("\n")}`);
  if (sobran.length) console.log(`  SOBRAN (${sobran.length}):
${sobran.map((f) => `    + ${f}`).join("\n")}`);
  if (carpetasFaltan.length) console.log(`  FALTAN carpetas (${carpetasFaltan.length}):
${carpetasFaltan.map((f) => `    - ${f}/`).join("\n")}`);
  if (carpetasSobran.length) console.log(`  SOBRAN carpetas (${carpetasSobran.length}):
${carpetasSobran.map((f) => `    + ${f}/`).join("\n")}`);
  if (tareasFaltan.length) console.log(`  FALTAN tareas (${tareasFaltan.length}):
${tareasFaltan.map((t) => `    - ${t}`).join("\n")}`);
  if (tareasSobran.length) console.log(`  SOBRAN tareas (${tareasSobran.length}):
${tareasSobran.map((t) => `    + ${t}`).join("\n")}`);
  console.log(ok ? "  VERDE: la arquitectura coincide" : "  ROJO: la arquitectura NO coincide");
}
Deno.exit(ok ? 0 : 1);
