// Bundle autocontenido de agents/skills/iswc-foundation/tools/migrar-a-plugin.ts (agents/scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-foundation/tools/migrar-a-plugin.ts.

// agents/skills/iswc-foundation/tools/migrar-a-plugin.ts
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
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
var lista = (v) => (typeof v === "string" ? v : "").split(",").map((s) => s.trim()).filter(Boolean);
if (!args.base || !args.plugin || !args.dominios) {
  console.error("uso: migrar-a-plugin --base <iswc-base> --plugin <carpeta> --dominios <a,b> [--excluir media/icon,media/icons] [--compartir overlays/utils/_surface-bar.scss] [--sha-plugin <sha40>] [--simular]");
  Deno.exit(2);
}
var BASE = resolve(String(args.base));
var PLUGIN = resolve(String(args.plugin));
var DOMINIOS = lista(args.dominios);
var EXCLUIR = lista(args.excluir);
var COMPARTIR = lista(args.compartir);
var SHA_PLUGIN = args["sha-plugin"] ? String(args["sha-plugin"]) : null;
var SIMULAR = Boolean(args.simular);
var RENOMBRAR = Boolean(args["renombrar-tags"]);
if (!existsSync(BASE) || !existsSync(PLUGIN)) {
  console.error(`migrar-a-plugin: ${!existsSync(BASE) ? BASE : PLUGIN} no existe`);
  Deno.exit(2);
}
if (SHA_PLUGIN && !/^[0-9a-f]{40}$/.test(SHA_PLUGIN)) {
  console.error(`migrar-a-plugin: --sha-plugin debe ser un SHA de 40 hex, no "${SHA_PLUGIN}"`);
  Deno.exit(2);
}
function prefijoDelPlugin() {
  const ruta = join(PLUGIN, "src", "js", "kit-tags.ts");
  const m = existsSync(ruta) ? readFileSync(ruta, "utf8").match(/export const PREFIJO\s*=\s*'([^']+)'/)?.[1] : null;
  if (!m) throw new Error("migrar-a-plugin: el plugin no declara PREFIJO en src/js/kit-tags.ts");
  return m;
}
var PREFIJO = prefijoDelPlugin();
var APP = basename(PLUGIN).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
var informe = {
  ok: true,
  simulado: SIMULAR,
  base: BASE,
  plugin: PLUGIN,
  app: APP,
  prefijo: PREFIJO,
  dominios: [],
  componentes: [],
  tags: [],
  ficherosCopiados: 0,
  ficherosEliminados: 0,
  importsReescritos: 0,
  depsAnadidos: 0,
  subcomponentes: [],
  avisos: [],
  errores: []
};
var avisos = informe.avisos;
var errores = informe.errores;
function listarDominio(origen) {
  const out = [];
  const visitar = (dir, prefijo) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = prefijo ? `${prefijo}/${e.name}` : e.name;
      if (e.isDirectory()) visitar(join(dir, e.name), rel);
      else out.push(rel);
    }
  };
  if (existsSync(origen)) visitar(origen, "");
  return out;
}
function coincide(dominio, rel, lista2) {
  for (const ex of lista2) {
    const [d, ...resto] = ex.split("/");
    if (d !== dominio) continue;
    const sub = resto.join("/");
    if (!sub) return true;
    if (rel === sub || rel.startsWith(`${sub}/`)) return true;
    const sinExt = rel.replace(/\.[^.]+$/, "");
    if (sinExt === sub) return true;
  }
  return false;
}
function excluido(dominio, rel) {
  return coincide(dominio, rel, EXCLUIR);
}
function compartido(dominio, rel) {
  return coincide(dominio, rel, COMPARTIR);
}
function tagDe(ficheroJson, ficheroTs) {
  if (existsSync(ficheroJson)) {
    try {
      const def = JSON.parse(readFileSync(ficheroJson, "utf8"));
      if (def.tag) return def.tag;
    } catch {
    }
  }
  if (existsSync(ficheroTs)) {
    const m = readFileSync(ficheroTs, "utf8").match(/static\s+(?:override\s+)?tag\s*=\s*'([^']+)'/);
    if (m) return m[1];
  }
  return null;
}
function relativa(desde, hasta) {
  let r = relative(dirname(desde), hasta).split("\\").join("/");
  if (!r.startsWith(".")) r = `./${r}`;
  return r;
}
var movidos = new Set(DOMINIOS);
var tagsPorDominio = /* @__PURE__ */ new Map();
var subTags = [];
var rutaPorTag = /* @__PURE__ */ new Map();
var copiadosPorDominio = /* @__PURE__ */ new Map();
var compartidosPorDominio = /* @__PURE__ */ new Map();
var fichaPorDominio = /* @__PURE__ */ new Map();
var fichaSubPorDominio = /* @__PURE__ */ new Map();
for (const dominio of DOMINIOS) {
  const origen = join(BASE, "src", "components", dominio);
  const destino = join(PLUGIN, "src", "js", "components", PREFIJO, dominio);
  const yaMovido = !existsSync(origen);
  const copiaEnPlugin = listarDominio(destino).length > 0;
  if (yaMovido) {
    avisos.push(`el dominio "${dominio}" no est\xE1 en ${join("src", "components", dominio)} de la base (ya movido): se leen sus tags de la copia del plugin`);
  }
  const raizLectura = yaMovido || copiaEnPlugin ? destino : origen;
  const ficheros = listarDominio(raizLectura);
  const copiados = [];
  const excluidos = [];
  const compartidos = [];
  for (const rel of ficheros) {
    if (!compartido(dominio, rel) && excluido(dominio, rel)) {
      excluidos.push(rel);
      continue;
    }
    const de = join(raizLectura, rel);
    const a = join(destino, rel);
    if (!SIMULAR && !yaMovido) {
      mkdirSync(dirname(a), { recursive: true });
      writeFileSync(a, readFileSync(de));
    }
    copiados.push(rel);
    if (compartido(dominio, rel)) compartidos.push(rel);
    informe.ficherosCopiados++;
  }
  const tsDelDominio = copiados.filter((r) => r.endsWith(".ts"));
  const tags = [];
  const subcomponentes = [];
  for (const rel of copiados) {
    if (!rel.endsWith(".json")) continue;
    const t = tagDe(join(raizLectura, rel), join(raizLectura, rel.replace(/\.json$/, ".ts")));
    if (!t) continue;
    const propio = tsDelDominio.find((r) => tagDe(join(raizLectura, r), join(raizLectura, r)) === t);
    if (!propio) {
      subcomponentes.push({ tag: t, ficha: rel });
      if (!fichaSubPorDominio.has(dominio)) fichaSubPorDominio.set(dominio, /* @__PURE__ */ new Map());
      fichaSubPorDominio.get(dominio).set(t, rel);
      try {
        const md = readFileSync(join(raizLectura, rel.replace(/\.json$/, ".md")), "utf8");
        const src = md.match(/^source:\s*\.\/([^\s]+?)\.ts\s*$/m)?.[1];
        if (src) rutaPorTag.set(t, `js/components/${PREFIJO}/${dominio}/${src}`);
      } catch {
      }
      continue;
    }
    tags.push(t);
    rutaPorTag.set(t, `js/components/${PREFIJO}/${dominio}/${propio.replace(/\.ts$/, "")}`);
    if (!fichaPorDominio.has(dominio)) fichaPorDominio.set(dominio, /* @__PURE__ */ new Map());
    fichaPorDominio.get(dominio).set(t, rel);
  }
  tagsPorDominio.set(dominio, tags);
  for (const s of subcomponentes) subTags.push(s.tag);
  copiadosPorDominio.set(dominio, copiados);
  compartidosPorDominio.set(dominio, compartidos);
  if (subcomponentes.length) {
    informe.subcomponentes.push(...subcomponentes.map((s) => ({ dominio, ...s })));
  }
  informe.dominios.push({ dominio, origen: relative(BASE, origen), destino: relative(PLUGIN, destino), ficheros: copiados.length, excluidos, compartidos, tags });
}
for (const [dominio, tags] of tagsPorDominio) {
  const destino = join(PLUGIN, "src", "js", "components", PREFIJO, dominio);
  for (const rel of listarDominio(destino)) {
    if (!/\.(ts|mjs|js)$/.test(rel)) continue;
    const ruta = join(destino, rel);
    const original = readFileSync(ruta, "utf8");
    let texto = original;
    const desde = `src/js/components/${PREFIJO}/${dominio}/${rel}`;
    texto = texto.replace(/(['"])(@jeff-aporta\/iswc-base\/components\/)([^'"]+)\1/g, (todo, q, _pre, rutaKit) => {
      const partes = rutaKit.split("/");
      const dom = partes[0];
      if (!movidos.has(dom)) return todo;
      const destinoRel = `js/components/${PREFIJO}/${rutaKit.replace(/\.js$/, "")}`;
      const enPlugin = join(PLUGIN, "src", destinoRel);
      if (!existsSync(`${enPlugin}.ts`) && !existsSync(enPlugin)) return todo;
      return `${q}${relativa(desde, `src/${destinoRel}`)}${q}`;
    });
    const raizPlugin = join(PLUGIN, "src", "js", "components", PREFIJO);
    const raizNucleo = join(BASE, "src", "components");
    texto = texto.replace(/(from\s*|import\s*\(\s*|import\s*)(['"])(\.\.?\/[^'"]+)\2/g, (todo, pre, q, rel2) => {
      const dirFichero = dirname(join(raizPlugin, dominio, rel2));
      const sinExt = rel2.replace(/\.[^./]+$/, "");
      const candidatas = [rel2, `${sinExt}.ts`, `${sinExt}.mjs`].map((c) => resolve(dirFichero, c));
      if (candidatas.some((p) => existsSync(p))) return todo;
      const enNucleo = candidatas.map((p) => join(raizNucleo, relative(raizPlugin, p))).find((p) => existsSync(p));
      if (!enNucleo) return todo;
      const relCore = relative(raizNucleo, enNucleo).split("\\").join("/");
      return `${pre}${q}@jeff-aporta/iswc-base/components/${relCore.replace(/\.ts$/, ".js")}${q}`;
    });
    if (texto !== original) {
      if (!SIMULAR) writeFileSync(ruta, texto);
      informe.importsReescritos++;
    }
  }
  void tags;
}
for (const [dominio, copiados] of copiadosPorDominio) {
  const destino = join(PLUGIN, "src", "js", "components", PREFIJO, dominio);
  for (const rel of copiados) {
    if (!rel.endsWith(".scss")) continue;
    const ruta = join(destino, rel);
    const original = readFileSync(ruta, "utf8");
    const texto = original.replace(/(@use\s+['"])(\.\.[^'"]*)(['"])/g, (todo, a, rutaUp, b) => {
      const nombre = basename(rutaUp).replace(/\.scss$/, "");
      return `${a}${nombre}${b}`;
    });
    if (texto === original) continue;
    if (!SIMULAR) writeFileSync(ruta, texto);
    informe.importsReescritos++;
  }
}
var tagPorRuta = /* @__PURE__ */ new Map();
for (const [dominio, tags] of tagsPorDominio) {
  const dir = join(BASE, "src", "components", dominio);
  for (const rel of listarDominio(dir)) {
    if (!rel.endsWith(".json")) continue;
    const t = tagDe(join(dir, rel), join(dir, rel.replace(/\.json$/, ".ts")));
    if (t) tagPorRuta.set(`${dominio}/${rel.replace(/\.json$/, "")}.js`, t);
  }
  void tags;
}
for (const dominio of DOMINIOS) {
  const origen = join(BASE, "src", "components", dominio);
  if (!existsSync(origen)) continue;
  const aBorrar = listarDominio(origen).filter((rel) => !excluido(dominio, rel) && !compartido(dominio, rel));
  if (SIMULAR) {
    informe.ficherosEliminados++;
    continue;
  }
  if (aBorrar.length) {
    const r = await new Deno.Command("git", {
      args: ["-C", BASE, "rm", "--quiet", "--ignore-unmatch", ...aBorrar.map((rel) => `src/components/${dominio}/${rel}`)],
      stdout: "inherit",
      stderr: "inherit"
    }).output();
    if (r.code) {
      errores.push(`git rm de src/components/${dominio} fall\xF3 (rc=${r.code})`);
      continue;
    }
    for (const rel of aBorrar) {
      const dir = join(BASE, "src", "components", dominio, dirname(rel));
      try {
        Deno.removeSync(dir);
      } catch {
      }
    }
  }
  informe.ficherosEliminados++;
}
var ALIAS = `@jeff-aporta/${APP}/`;
for (const cat of readdirSync(join(BASE, "src", "components"), { withFileTypes: true }).filter((e) => e.isDirectory())) {
  if (movidos.has(cat.name)) continue;
  for (const rel of listarDominio(join(BASE, "src", "components", cat.name))) {
    if (!/\.(ts|mjs|js)$/.test(rel)) continue;
    const ruta = join(BASE, "src", "components", cat.name, rel);
    const original = readFileSync(ruta, "utf8");
    if (!/@jeff-aporta\/iswc-base\/components\//.test(original)) continue;
    const usados = /* @__PURE__ */ new Set();
    let texto = original.replace(/import\(\s*(['"])@jeff-aporta\/iswc-base\/components\/([^'"]+)\1\s*\)/g, (todo, q, rutaKit) => {
      const tag = tagPorRuta.get(rutaKit.replace(/\.js$/, ".js"));
      if (!tag) return todo;
      usados.add(tag);
      return `customElements.whenDefined('${tag}').then(() => undefined)`;
    });
    for (const m of texto.matchAll(/from\s*(['"])@jeff-aporta\/iswc-base\/components\/([^'"]+)\1/g)) {
      const dom = m[2].split("/")[0];
      if (!movidos.has(dom)) continue;
      avisos.push(`${join("src", "components", cat.name, rel)}: import est\xE1tico de ${m[2]} (componente movido): rev\xEDsalo a mano (el n\xFAcleo no puede importar un plugin)`);
    }
    if (!usados.size) continue;
    const etiqueta = texto.match(/static\s+(?:override\s+)?tag\s*=\s*'([^']+)'/)?.[1];
    if (etiqueta) {
      const nuevo = etiquetaDe(texto, etiqueta, [...usados]);
      if (nuevo && nuevo !== texto) {
        texto = nuevo;
        informe.depsAnadidos++;
      }
    }
    if (texto !== original) {
      if (!SIMULAR) writeFileSync(ruta, texto);
      informe.importsReescritos++;
    }
  }
}
function etiquetaDe(texto, tag, tags) {
  const reTag = new RegExp(`(^[ \\t]*)static\\s+(?:override\\s+)?tag\\s*=\\s*'${tag}';`, "m");
  const m = texto.match(reTag);
  if (!m) return null;
  const sangria = m[1];
  const reDeps = /(^([ \t]*)static\s+(override\s+)?deps\s*=\s*\[([^\]]*)\];)/m;
  const md = texto.match(reDeps);
  if (md) {
    const actuales = md[4].split(",").map((s) => s.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean);
    const nuevos = [.../* @__PURE__ */ new Set([...actuales, ...tags])];
    if (nuevos.length === actuales.length) return null;
    const conOverride = md[3] ? "override " : "";
    return texto.replace(reDeps, `${md[2]}static ${conOverride}deps = [${nuevos.map((t) => `'${t}'`).join(", ")}];`);
  }
  return texto.replace(reTag, `${m[0]}
${sangria}static override deps = [${tags.map((t) => `'${t}'`).join(", ")}];`);
}
function insertarLinea(texto, ancla, linea) {
  const m = texto.match(ancla);
  if (!m) return null;
  const sangria = `${m[0].match(/^[ \t]*/)?.[0] ?? ""}  `;
  return texto.replace(ancla, `${m[0]}
${sangria}${linea}`);
}
if (tagsPorDominio.size && SHA_PLUGIN) {
  const rutaDen = join(BASE, "deno.json");
  if (existsSync(rutaDen)) {
    const textoDen = readFileSync(rutaDen, "utf8");
    const repo = String(args["repo-plugin"] ?? `Jeff-Aporta/${basename(PLUGIN)}`);
    const url = `https://cdn.jsdelivr.net/gh/${repo}@${SHA_PLUGIN}/dist/cdn/`;
    if (!textoDen.includes(`"${ALIAS}"`)) {
      const nuevo = insertarLinea(textoDen, /("imports"\s*:\s*\{)/, `"${ALIAS}": "${url}",`);
      if (nuevo) {
        if (!SIMULAR) writeFileSync(rutaDen, nuevo);
        informe.importsReescritos++;
      } else avisos.push('deno.json de la base: no se encontr\xF3 el bloque "imports" (revisa el alias a mano)');
    }
  }
}
var todosTags = [...tagsPorDominio.values()].flat();
informe.tags.push(...todosTags);
if (tagsPorDominio.size) {
  const rutaTags = join(PLUGIN, "src", "js", "kit-tags.ts");
  const textoTags = readFileSync(rutaTags, "utf8");
  const listaTags = [...todosTags, ...subTags].map((t) => `'${t}'`).join(", ");
  const rutas = [...rutaPorTag.entries()].map(([t, r]) => `  '${t}': '${r}',`).join("\n");
  let nuevo = textoTags.replace(/export const APP_TAGS: readonly string\[\] = \[[^\]]*\];/, `export const APP_TAGS: readonly string[] = [${listaTags}];`).replace(/export const RUTAS: Record<string, string> = \{[^}]*\};/, `export const RUTAS: Record<string, string> = {
${rutas}
};`);
  if (!/export const APP_TAGS: readonly string\[\] = \[[^\]]*\];/.test(textoTags) || !/export const RUTAS: Record<string, string> = \{[^}]*\};/.test(textoTags)) {
    avisos.push("el kit-tags.ts del plugin no ten\xEDa APP_TAGS/RUTAS con la forma esperada: revisa a mano");
  }
  if (!SIMULAR) writeFileSync(rutaTags, nuevo);
  const rutaManifest = join(PLUGIN, "view", "demo", "manifest.json");
  const entradas = [];
  for (const [dominio, fichas] of fichaPorDominio) {
    for (const [t, ficha] of fichas) {
      if (!rutaPorTag.has(t)) continue;
      entradas.push({ tag: t, file: `../../src/js/components/${PREFIJO}/${dominio}/${ficha}` });
    }
  }
  for (const [dominio, fichas] of fichaSubPorDominio) {
    for (const [t, ficha] of fichas) {
      if (!rutaPorTag.has(t)) continue;
      entradas.push({ tag: t, file: `../../src/js/components/${PREFIJO}/${dominio}/${ficha}` });
    }
  }
  if (!SIMULAR) {
    mkdirSync(dirname(rutaManifest), { recursive: true });
    writeFileSync(rutaManifest, `${JSON.stringify(entradas, null, 2)}
`);
  }
  informe.componentes.push(...entradas.map((e) => ({ tag: e.tag, file: e.file })));
}
if (SHA_PLUGIN) {
  const repo = String(args["repo-plugin"] ?? `Jeff-Aporta/${basename(PLUGIN)}`);
  const rutaReg = join(BASE, "agents", "scripts", "plugins.json");
  if (existsSync(rutaReg)) {
    const textoReg = readFileSync(rutaReg, "utf8");
    const entrada = `{ "app": "${APP}", "repo": "${repo}", "rama": "main", "prefijo": "${PREFIJO}-", "sha": "${SHA_PLUGIN}", "tags": ${JSON.stringify([...todosTags, ...subTags])} }`;
    if (!textoReg.includes(`"app": "${APP}"`)) {
      const nuevo = insertarLinea(textoReg, /("plugins"\s*:\s*\[)/, `${entrada},`);
      if (nuevo) {
        if (!SIMULAR) writeFileSync(rutaReg, nuevo);
      } else avisos.push('agents/scripts/plugins.json de la base: no se encontr\xF3 el bloque "plugins" (registra el plugin a mano)');
    }
  }
  const rutaMan = join(BASE, "src", "manifest.ts");
  if (existsSync(rutaMan)) {
    const textoMan = readFileSync(rutaMan, "utf8");
    let nuevoMan = textoMan;
    for (const t of [...todosTags, ...subTags]) {
      const re = new RegExp(`(\\{ tag: '${t}',[^\\n]*?)(\\s*\\},)`);
      if (!re.test(nuevoMan)) continue;
      const actual = re.exec(nuevoMan)?.[1] ?? "";
      if (actual.includes("plugin:")) continue;
      const limpio = actual.replace(/,?\s*(script|style|page): '[^']*'/g, "");
      nuevoMan = nuevoMan.replace(re, `${limpio}, plugin: { repo: '${repo}', url: 'https://github.com/${repo}' }$2`);
    }
    if (nuevoMan !== textoMan) {
      if (!SIMULAR) writeFileSync(rutaMan, nuevoMan);
    } else avisos.push("src/manifest.ts de la base: no se encontr\xF3 ninguna entrada de los tags movidos (\xBFya estaban movidas?)");
  }
  const rutaSchema = join(BASE, "src", "manifest.schemas.ts");
  if (existsSync(rutaSchema)) {
    const textoSchema = readFileSync(rutaSchema, "utf8");
    if (!/^\s*plugin:\s*z\.object/m.test(textoSchema)) {
      const nuevoSchema = textoSchema.replace(
        /(\n\s*module: z\.boolean\(\)\.optional\(\),)/,
        `
  /** Marca \xABPlugin\xBB: el componente vive en otro repo (con su enlace). */
  plugin: z.object({ repo: z.string(), url: z.string().optional() }).optional(),$1`
      );
      if (!SIMULAR) writeFileSync(rutaSchema, nuevoSchema);
    }
  }
}
informe.ok = errores.length === 0;
if (!args.json) {
  console.log(`migrar-a-plugin${SIMULAR ? " (SIMULACI\xD3N: no se escribi\xF3 nada)" : ""}: ${DOMINIOS.join(", ")} \u2192 ${PLUGIN}`);
  console.log(`  app ${APP} \xB7 prefijo ${PREFIJO}- \xB7 componentes ${todosTags.length}`);
  for (const a of avisos) console.log(`  AVISO: ${a}`);
  for (const e of errores) console.log(`  ERROR: ${e}`);
}
console.log(JSON.stringify(informe, null, 2));
Deno.exit(informe.ok ? 0 : 1);
