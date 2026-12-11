// Bundle autocontenido de agents/skills/iswc-foundation/tools/create-iswc-lib.ts (scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-foundation/tools/create-iswc-lib.ts.
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/vendor-distributions/shared/tools/pin-update.mjs
var pin_update_exports = {};
__export(pin_update_exports, {
  ALIAS_KIT: () => ALIAS_KIT,
  CABECERA_VENDOR: () => CABECERA_VENDOR,
  ONLINE: () => ONLINE,
  SHA: () => SHA,
  VENDOR_KIT: () => VENDOR_KIT,
  VENDOR_LEGADO: () => VENDOR_LEGADO,
  aMinMjs: () => aMinMjs,
  actualizarPines: () => actualizarPines,
  avisoRutasRuntime: () => avisoRutasRuntime,
  avisoVendorLegado: () => avisoVendorLegado,
  inventario: () => inventario,
  mensajeNoPublicado: () => mensajeNoPublicado,
  opciones: () => opciones,
  protocolo: () => protocolo,
  publicado: () => publicado,
  rutasRuntimeMinJs: () => rutasRuntimeMinJs,
  ultimoPublicado: () => ultimoPublicado,
  ultimoSha: () => ultimoSha,
  ultimosShas: () => ultimosShas,
  urlAlias: () => urlAlias,
  vendorizarDeps: () => vendorizarDeps,
  verificarLocal: () => verificarLocal
});
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";
import process from "node:process";
import { pathToFileURL } from "node:url";
function opciones(o = {}) {
  const repo = String(o.repo || REPO_GITHUB);
  const nombre2 = repo.split("/")[1];
  const lista = (v, def) => v ? (Array.isArray(v) ? v : String(v).split(",")).map((s) => s.trim()).filter(Boolean) : def;
  return {
    root: o.root ? String(o.root) : process.cwd(),
    repo,
    owner: repo.split("/")[0],
    nombre: nombre2,
    nombres: [nombre2, ...lista(o.alias, ALIAS[nombre2] ?? [])],
    rama: String(o.rama || "main"),
    verificar: String(o.verificar || "dist/cdn/core/loader.min.mjs"),
    raices: lista(o.raices, RAICES_DEFAULT),
    saltar: new Set(lista(o.saltar, SALTAR_DEFAULT)),
    local: o.local ? String(o.local) : "",
    dryRun: !!o["dry-run"] || !!o.dryRun,
    sinDeps: !!o["sin-deps"] || !!o.sinDeps
  };
}
function archivos(op) {
  const out = [];
  const walk = (p) => {
    for (const e of readdirSync(p, { withFileTypes: true })) {
      const q = join(p, e.name);
      if (e.isDirectory()) {
        if (!op.saltar.has(e.name)) walk(q);
      } else if (EXT.test(e.name)) out.push(q);
    }
  };
  for (const r of op.raices) {
    const p = join(op.root, r);
    if (!existsSync(p)) continue;
    if (EXT.test(r)) out.push(p);
    else walk(p);
  }
  return out;
}
function regexes(op) {
  const reNombres = `(?:${op.nombres.map(esc).join("|")})`;
  return {
    reNombres,
    rePin: new RegExp(`(${reNombres})@([0-9a-zA-Z._-]+)`, "g"),
    // Forma raw por SHA (`raw.githubusercontent.com/<owner>/<repo>/<sha40>/…`): tan inmutable como `@sha`.
    // La usan los imports de `deno.json` (jsDelivr rechaza archivos nuevos de repos > 50 MB).
    reRaw: new RegExp(`(${esc(op.owner)}\\/)(${reNombres})\\/([0-9a-f]{40})\\/`, "g"),
    reMutable: new RegExp([
      `${reNombres}@(main|master|latest|[0-9a-f]{7,39}\\b)`,
      // rama, latest o SHA corto
      `${esc(op.owner)}\\/${reNombres}\\/(main|master)\\/`,
      // raw.githack / githubusercontent por rama
      // GitHub Pages DEL KIT (sirve siempre la última versión). El sitio propio de la app (`iswc.host`) no es un pin.
      `[a-z0-9-]+\\.github\\.io\\/${reNombres}(?![\\w-])`
    ].join("|"), "i"),
    // Módulo del kit con la extensión anterior a F3: prefijo (URL del kit hasta `dist/cdn/`, o el alias) + ruta con
    // carpeta (`core/`, `lib/`, `<cat>/`) + nombre sin puntos + `.min.js` final: `x.classic.js` y `x.preview.min.js`
    // no casan (el nombre lleva punto).
    reMinJs: new RegExp(
      `((?:cdn\\.jsdelivr\\.net\\/gh\\/${esc(op.owner)}\\/${reNombres}@[0-9a-zA-Z._-]+|raw\\.githack\\.com\\/${esc(op.owner)}\\/${reNombres}\\/[0-9a-zA-Z._-]+|[a-z0-9-]+\\.github\\.io\\/${reNombres})\\/dist\\/cdn\\/|${esc(ALIAS_KIT)})((?!${NO_MODULOS})[a-z0-9_-]+\\/(?:[\\w-]+\\/)*[\\w-]+)\\.min\\.js(?![\\w.])`,
      "gi"
    )
  };
}
function aMinMjs(texto, op = opciones()) {
  const { reMinJs } = regexes(op);
  let n = 0;
  const salida = texto.replace(reMinJs, (_m, pre, ruta) => {
    n += 1;
    return `${pre}${ruta}.min.mjs`;
  });
  return { salida, n };
}
function inventario(op = opciones()) {
  const { rePin, reRaw, reMutable } = regexes(op);
  const rel = (f) => relative(op.root, f).replace(/\\/g, "/");
  const pines = /* @__PURE__ */ new Map();
  const mutables = [];
  const legados = /* @__PURE__ */ new Set();
  for (const f of archivos(op)) {
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(rePin)) {
      if (!SHA.test(m[2])) continue;
      pines.set(m[2], (pines.get(m[2]) ?? /* @__PURE__ */ new Set()).add(rel(f)));
      if (m[1] !== op.nombre) legados.add(rel(f));
    }
    for (const m of t.matchAll(reRaw)) {
      pines.set(m[3], (pines.get(m[3]) ?? /* @__PURE__ */ new Set()).add(rel(f)));
      if (m[2] !== op.nombre) legados.add(rel(f));
    }
    t.split("\n").forEach((l, i) => {
      if (reMutable.test(l) && !ONLINE.test(l) && !CABECERA_VENDOR.test(l)) mutables.push(`${rel(f)}:${i + 1}: ${l.trim().slice(0, 140)}`);
    });
  }
  return { pines, mutables, legados };
}
function rutasRuntimeMinJs(op = opciones()) {
  const rel = (f) => relative(op.root, f).replace(/\\/g, "/");
  const avisos = [];
  for (const f of archivos(op)) {
    readFileSync(f, "utf8").split("\n").forEach((l, i) => {
      if (!LITERAL_MIN_JS.test(l) || !BASE_RUNTIME.test(l) || CABECERA_VENDOR.test(l)) return;
      if (aMinMjs(l, op).n) return;
      avisos.push(`${rel(f)}:${i + 1}: ${l.trim().slice(0, 140)}`);
    });
  }
  return avisos;
}
function avisoRutasRuntime(avisos) {
  if (!avisos.length) return "";
  return `AVISO: rutas .min.js del kit construidas en runtime (dan 404 en un SHA nuevo; c\xE1mbialas a .min.mjs a mano, no se reescriben):
  ${avisos.join("\n  ")}`;
}
async function estado(sha2, ruta, op) {
  const u = `https://cdn.jsdelivr.net/gh/${op.repo}@${sha2}/${ruta}`;
  const r = await fetch(u, { method: "HEAD", signal: AbortSignal.timeout(2e4) }).catch(() => null);
  log(`verificaci\xF3n ${u} \u2192 ${r?.status ?? "sin red"}`);
  return r?.status ?? 0;
}
async function publicado(sha2, op = opciones()) {
  const s = await estado(sha2, op.verificar, op);
  return s > 0 && s < 400;
}
function mensajeNoPublicado(sha2, op = opciones(), anteriorF3 = false) {
  if (anteriorF3) {
    return `[pin] ${op.repo}@${sha2} es anterior a F3: publica \`${op.verificar.replace(/\.min\.mjs$/, ".min.js")}\` pero no \`${op.verificar}\` (404). Pinea un SHA posterior (\`--nuevo=ultimo\`). Nada se toc\xF3.`;
  }
  return `[pin] ${op.repo}@${sha2} no responde en jsDelivr (${op.verificar}): publ\xEDcalo antes de pinear. Nada se toc\xF3.`;
}
async function esAnteriorF3(sha2, op) {
  if (!/\.min\.mjs$/.test(op.verificar)) return false;
  const s = await estado(sha2, op.verificar.replace(/\.min\.mjs$/, ".min.js"), op);
  return s > 0 && s < 400;
}
function avisoVendorLegado(op = opciones()) {
  if (!existsSync(join(op.root, VENDOR_LEGADO))) return "";
  const destino2 = existsSync(join(op.root, VENDOR_KIT)) ? ` (ya existe ${VENDOR_KIT}: fusiona a mano)` : "";
  return `ALERTA: ${VENDOR_LEGADO}/ usa el nombre hist\xF3rico del kit; ren\xF3mbrala a ${VENDOR_KIT}/ con \`git mv ${VENDOR_LEGADO} ${VENDOR_KIT}\`${destino2} y corre el codemod de nomenclatura del kit con --raiz=. (no se renombra sola)`;
}
async function vendorizarDeps(sha2, op = opciones(), traer = fetch) {
  const ruta = `${VENDOR_KIT}/deps.json`;
  if (op.sinDeps) return { estado: "omitido", ruta, motivo: "--sin-deps" };
  if (!existsSync(join(op.root, VENDOR_KIT))) return { estado: "sin-carpeta", ruta, motivo: `sin ${VENDOR_KIT}/` };
  const base = `https://cdn.jsdelivr.net/gh/${op.repo}@${sha2}/dist/cdn/`;
  const bajar = async (rel) => {
    const r = await traer(`${base}${rel}`, { signal: AbortSignal.timeout(2e4) }).catch(() => null);
    if (!r?.ok) return { error: `${base}${rel} \u2192 ${r?.status ?? "sin red"}` };
    try {
      return { json: JSON.parse(await r.text()) };
    } catch {
      return { error: `${base}${rel} no es JSON` };
    }
  };
  const indice = await bajar("deps.json");
  if (indice.error) return { estado: "error", ruta, motivo: indice.error };
  let json = indice.json;
  if (json && typeof json === "object" && json.categorias && typeof json.categorias === "object") {
    const unido = { sha: json.sha, tags: {}, core: {}, v: {} };
    for (const cat of [.../* @__PURE__ */ new Set([...Object.values(json.categorias), "core"])].sort()) {
      const parte = await bajar(`deps/${cat}.json`);
      if (parte.error) return { estado: "error", ruta, motivo: parte.error };
      Object.assign(unido.tags, parte.json.tags ?? {});
      Object.assign(unido.core, parte.json.core ?? {});
      Object.assign(unido.v, parte.json.v ?? {});
    }
    json = unido;
  }
  if (!json || typeof json !== "object" || typeof json.tags !== "object" || json.tags === null) {
    return { estado: "error", ruta, motivo: `${base}deps.json no es un deps.json (falta \`tags\` o \`categorias\`)` };
  }
  if (!op.dryRun) writeFileSync(join(op.root, ruta), `${JSON.stringify(json)}
`);
  return { estado: "escrito", ruta, motivo: `${Object.keys(json.tags).length} tags \u2190 ${op.repo}@${sha2.slice(0, 12)}` };
}
async function ultimoSha(op = opciones()) {
  const u = `https://api.github.com/repos/${op.repo}/commits/${op.rama}`;
  const r = await fetch(u, { headers: { Accept: "application/vnd.github.sha", "User-Agent": "iswc-pin", ...auth() }, signal: AbortSignal.timeout(2e4) }).catch(() => null);
  let t = r?.ok ? (await r.text()).trim() : "";
  if (!SHA.test(t)) {
    const j = await fetch(`https://data.jsdelivr.com/v1/package/resolve/gh/${op.repo}@${op.rama}`, { signal: AbortSignal.timeout(2e4) }).then((x) => x.ok ? x.json() : null).catch(() => null);
    t = SHA.test(String(j?.version ?? "")) ? String(j.version) : "";
    if (t) log(`HEAD de ${op.repo}@${op.rama} \u2192 ${t} (resuelto por jsDelivr; API de GitHub ${r?.status ?? "sin red"})`);
  }
  if (!t) log(`HEAD de ${op.repo}@${op.rama} \u2192 sin respuesta (${r?.status ?? "red"})`);
  else if (r?.ok) log(`HEAD de ${op.repo}@${op.rama} \u2192 ${t}`);
  return SHA.test(t) ? t : "";
}
async function ultimosShas(op = opciones(), n = 30) {
  const u = `https://api.github.com/repos/${op.repo}/commits?sha=${encodeURIComponent(op.rama)}&per_page=${n}`;
  const r = await fetch(u, { headers: { Accept: "application/vnd.github+json", "User-Agent": "iswc-pin", ...auth() }, signal: AbortSignal.timeout(2e4) }).catch(() => null);
  if (!r?.ok) return [];
  const lista = await r.json().catch(() => []);
  return Array.isArray(lista) ? lista.map((c) => String(c?.sha ?? "")).filter((s) => SHA.test(s)) : [];
}
async function ultimoPublicado(op = opciones()) {
  const head = await ultimoSha(op);
  if (!head) return { sha: "", head: "" };
  if (await publicado(head, op)) return { sha: head, head };
  log(`el HEAD ${head.slice(0, 12)} a\xFAn no est\xE1 en jsDelivr: se busca el \xFAltimo publicado`);
  for (const sha2 of (await ultimosShas(op)).filter((s) => s !== head)) if (await publicado(sha2, op)) return { sha: sha2, head };
  return { sha: "", head };
}
function verificarLocal(local, sha2 = "") {
  if (!local) return { accesible: false, motivo: "sin --local", head: "", tieneSha: null };
  if (!existsSync(local)) return { accesible: false, motivo: `no existe ${local} (ruta no accesible o mal configurada)`, head: "", tieneSha: null };
  const git = (...a) => execFileSync("git", ["-C", local, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  let head = "";
  try {
    head = git("rev-parse", "HEAD");
  } catch {
    return { accesible: false, motivo: `${local} no es un repo git accesible`, head: "", tieneSha: null };
  }
  let tieneSha = null;
  if (sha2) {
    try {
      git("cat-file", "-e", `${sha2}^{commit}`);
      tieneSha = true;
    } catch {
      tieneSha = false;
    }
  }
  return { accesible: true, motivo: "ok", head, tieneSha };
}
function fijarAlias(texto, nuevo, op, reNombres) {
  const reEntrada = new RegExp(`("${esc(ALIAS_KIT)}"\\s*:\\s*")([^"]*)(")`, "g");
  const deEsteRepo = new RegExp(`${esc(op.owner)}\\/${reNombres}[@/]`);
  let n = 0;
  const salida = texto.replace(reEntrada, (m, pre, url, post) => {
    if (!deEsteRepo.test(url)) return m;
    const canonica = urlAlias(nuevo, op);
    if (url === canonica) return m;
    n += 1;
    return `${pre}${canonica}${post}`;
  });
  return { salida, n };
}
function actualizarPines(nuevo, op = opciones(), viejos = null) {
  const { reNombres } = regexes(op);
  const rel = (f) => relative(op.root, f).replace(/\\/g, "/");
  const { pines } = inventario(op);
  const lista = viejos ?? [...pines.keys()].filter((s) => s !== nuevo);
  const shas = [...lista, nuevo].map(esc).join("|");
  const reViejo = new RegExp(`${reNombres}@(${shas})`, "g");
  const reViejoRaw = new RegExp(`(${esc(op.owner)}\\/)${reNombres}\\/(?:${shas})\\/`, "g");
  let n = 0;
  const tocados = [];
  for (const f of archivos(op)) {
    const t = readFileSync(f, "utf8");
    const conAlias = fijarAlias(t, nuevo, op, reNombres);
    const conMjs = aMinMjs(conAlias.salida, op);
    n += conAlias.n + conMjs.n;
    const next = conMjs.salida.replace(reViejo, (m) => {
      const r = `${op.nombre}@${nuevo}`;
      if (m !== r) n += 1;
      return r;
    }).replace(reViejoRaw, (m, pre) => {
      const r = `${pre}${op.nombre}/${nuevo}/`;
      if (m !== r) n += 1;
      return r;
    });
    if (next === t) continue;
    tocados.push(rel(f));
    if (!op.dryRun) writeFileSync(f, next);
  }
  return { viejos: lista, n, tocados };
}
async function protocolo(nuevoPedido, op = opciones(), viejo = "") {
  let nuevo = String(nuevoPedido).toLowerCase();
  let head = nuevo;
  if (nuevo === "ultimo") {
    const u = await ultimoPublicado(op);
    head = u.head;
    if (!u.head) {
      console.error(`[pin] sin red: no se pudo resolver el HEAD de ${op.repo}@${op.rama}. Nada se toc\xF3.`);
      return 4;
    }
    if (!u.sha) {
      console.error(`[pin] ning\xFAn commit reciente de ${op.repo}@${op.rama} responde en jsDelivr (${op.verificar}). Nada se toc\xF3.`);
      return 3;
    }
    nuevo = u.sha;
  }
  if (!SHA.test(nuevo)) {
    console.error(`[pin] --nuevo debe ser un SHA de 40 hex o "ultimo" (no rama, tag ni SHA corto): "${nuevoPedido}"`);
    return 2;
  }
  if (viejo && !SHA.test(String(viejo))) {
    console.error(`[pin] --viejo debe ser la cadena exacta de 40 hex: "${viejo}"`);
    return 2;
  }
  if (op.local) {
    const l = verificarLocal(op.local, head);
    if (!l.accesible) log(`checkout local omitido: ${l.motivo}`);
    else {
      log(`checkout local ${op.local}: HEAD ${l.head.slice(0, 12)}${l.head === head ? " = remoto" : ` \u2260 remoto ${head.slice(0, 12)}`}${l.tieneSha === false ? " (no tiene el SHA remoto: \xBFpull pendiente?)" : l.tieneSha ? " (tiene el SHA remoto)" : ""}`);
      if (l.head !== head && l.tieneSha) log("el checkout local va por delante del remoto: \xBFpush pendiente? Los pines siguen al \xFAltimo publicado");
    }
  }
  if (nuevoPedido !== "ultimo" && !await publicado(nuevo, op)) {
    console.error(mensajeNoPublicado(nuevo, op, await esAnteriorF3(nuevo, op)));
    return 3;
  }
  const legado = avisoVendorLegado(op);
  if (legado) log(legado);
  const r = actualizarPines(nuevo, op, viejo ? [String(viejo)] : null);
  log(`${r.viejos.map((s) => s.slice(0, 12)).join(", ") || "(ya homog\xE9neo)"} \u2192 ${nuevo.slice(0, 12)} \xB7 ${r.n} reemplazos en ${r.tocados.length} archivos${op.dryRun ? " (dry-run)" : ""}`);
  for (const f of r.tocados) log(`  ${f}`);
  let code = 0;
  const deps = await vendorizarDeps(nuevo, op);
  if (deps.estado === "escrito") log(`${deps.ruta}: ${deps.motivo}${op.dryRun ? " (dry-run)" : ""}`);
  else if (deps.estado === "error") {
    log(`ALERTA: ${deps.ruta} no se pudo vendorizar: ${deps.motivo}`);
    code = 1;
  } else if (!legado) log(`deps.json no se vendoriza (${deps.motivo})`);
  const { mutables } = inventario(op);
  if (mutables.length) {
    log(`ALERTA: quedan refs mutables (corr\xEDgelas a mano):
  ${mutables.join("\n  ")}`);
    return 1;
  }
  const runtime = avisoRutasRuntime(rutasRuntimeMinJs(op));
  if (runtime) log(runtime);
  if (!code) log("siguiente: build + tests del consumidor");
  return code;
}
function esPrincipal() {
  if (!/\/pin-update\.m?[jt]s(?:[?#].*)?$/.test(import.meta.url)) return false;
  if (import.meta.main === true) return true;
  const a = process.argv[1];
  if (!a) return false;
  if (import.meta.url === a) return true;
  try {
    return import.meta.url === pathToFileURL(a).href;
  } catch {
    return false;
  }
}
var REPO_GITHUB, NOMBRES_REPO, ALIAS, RAICES_DEFAULT, ALIAS_KIT, SALTAR_DEFAULT, VENDOR_KIT, VENDOR_LEGADO, NO_MODULOS, EXT, ONLINE, CABECERA_VENDOR, SHA, auth, esc, log, LITERAL_MIN_JS, BASE_RUNTIME, urlAlias;
var init_pin_update = __esm({
  async "src/vendor-distributions/shared/tools/pin-update.mjs"() {
    "use strict";
    REPO_GITHUB = "Jeff-Aporta/is-webcomponents";
    NOMBRES_REPO = ["iswc-base", "is-webcomponents", "iswc-root"];
    ALIAS = Object.fromEntries(NOMBRES_REPO.map((n) => [n, NOMBRES_REPO.filter((o) => o !== n)]));
    RAICES_DEFAULT = ["index.html", "sw.js", "staticwebapp.config.json", "manifest.json", "deno.json", "src", "view", "demo", "public"];
    ALIAS_KIT = "@jeff-aporta/iswc-base/";
    SALTAR_DEFAULT = ["node_modules", "vendor", "dist", ".tmp-scss", ".git"];
    VENDOR_KIT = "src/vendor/iswc-base";
    VENDOR_LEGADO = `src/vendor/${NOMBRES_REPO[NOMBRES_REPO.length - 1]}`;
    NO_MODULOS = "(?:vendor-distributions|skills|build)\\/";
    EXT = /\.(html|ts|js|mjs|json|css|scss|md)$/;
    ONLINE = /raw\.githubusercontent\.com\/[^/\s]+\/[^/\s]+\/main\/(?:dist\/cdn\/)?(?:vendor-distributions\/(?:shared\/tools\/(?:vendor|pin-update)|client\/tools\/(?:download-iconify|render-lote))\.(?:ts|mjs)|skills\/[^/\s]+\/tools\/[^/\s]+\.(?:ts|mjs))\b|--reload=https:\/\/raw\.githubusercontent\.com\/[^/\s]+\/[^/\s]+\/(?![\w-])/;
    CABECERA_VENDOR = /^\s*(?:(?:\/\/|<!--|#|\/?\*)\s*@vendor\s|"\$vendor"\s*:)/;
    SHA = /^[0-9a-f]{40}$/;
    auth = () => process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
    esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    log = (m) => console.log(`[pin] ${m}`);
    LITERAL_MIN_JS = /(['"`])[^'"`\n]*\.min\.js\1/;
    BASE_RUNTIME = /\b(?:selfBase|cdnUrl|baseUrl)\b|\bL\.host\b|\biswcLoader\.host\b/;
    urlAlias = (sha2, op = opciones()) => `https://cdn.jsdelivr.net/gh/${op.repo}@${sha2}/dist/cdn/`;
    if (esPrincipal()) {
      const args2 = Object.fromEntries(process.argv.slice(2).map((a) => {
        const [k, ...v] = a.replace(/^--/, "").split("=");
        return [k, v.length ? v.join("=") : true];
      }));
      const op = opciones(args2);
      log(`${op.repo} \xB7 ra\xEDces: ${op.raices.join(", ")}`);
      if (!args2.nuevo) {
        const { pines, mutables, legados } = inventario(op);
        for (const [sha2, fs] of pines) log(`  ${sha2}  (${fs.size} archivos)`);
        if (!pines.size) log("  sin pines de este repo");
        if (pines.size > 1) log("  ALERTA: pines heterog\xE9neos \u2192 --nuevo=<sha40|ultimo>");
        if (mutables.length) log(`  ALERTA: refs mutables:
    ${mutables.join("\n    ")}`);
        if (legados.size) log(`  ALERTA: nombre anterior del repo (\u2192 ${op.nombre}; se corrige con --nuevo):
    ${[...legados].join("\n    ")}`);
        const vendorLegado = avisoVendorLegado(op);
        if (vendorLegado) log(`  ${vendorLegado}`);
        const runtime = avisoRutasRuntime(rutasRuntimeMinJs(op));
        if (runtime) log(`  ${runtime}`);
        process.exit(pines.size > 1 || mutables.length || legados.size || vendorLegado ? 1 : 0);
      }
      process.exit(await protocolo(String(args2.nuevo), op, args2.viejo ? String(args2.viejo) : ""));
    }
  }
});

// agents/skills/iswc-foundation/tools/create-iswc-lib.ts
import { existsSync as existsSync2, mkdirSync, readdirSync as readdirSync2, readFileSync as readFileSync2, renameSync, symlinkSync, writeFileSync as writeFileSync2 } from "node:fs";
import { basename, dirname, join as join2, resolve } from "node:path";
import { fileURLToPath, pathToFileURL as pathToFileURL2 } from "node:url";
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
function txt(args2, clave) {
  const v = args2[clave];
  return typeof v === "string" ? v : void 0;
}
var carpeta = Deno.args.find((a) => !a.startsWith("--"));
if (!carpeta) {
  console.error("uso: create-iswc-lib <carpeta> [--prefijo=p] [--titulo=t] [--repo-lib=o/n] [--puerto=n] [--sha=sha40] [--repo=o/n] [--host=url]");
  Deno.exit(2);
}
var destino = resolve(carpeta);
if (existsSync2(destino) && readdirSync2(destino).length) {
  console.error(`create-iswc-lib: ${destino} existe y no est\xE1 vac\xEDa (no se pisa nada).`);
  Deno.exit(2);
}
var AQUI = new URL("./", import.meta.url);
var remoto = AQUI.protocol !== "file:";
var KIT = new URL("../../../", AQUI);
var kitLocal = args["kit-local"] ? resolve(String(args["kit-local"])) : null;
async function leer(url) {
  if (!remoto) return readFileSync2(fileURLToPath(url), "utf8");
  const r = await fetch(url);
  if (!r.ok) throw new Error(`create-iswc-lib: ${r.status} ${url.href}`);
  return r.text();
}
var REPO_KIT = txt(args, "repo") ?? import.meta.url.match(/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\//)?.[1] ?? import.meta.url.match(/cdn\.jsdelivr\.net\/gh\/([^/]+\/[^@]+)@/)?.[1] ?? "Jeff-Aporta/is-webcomponents";
function shaDelCheckout(ruta) {
  try {
    const r = new Deno.Command("git", { args: ["-C", ruta, "rev-parse", "HEAD"] }).outputSync();
    const sha2 = new TextDecoder().decode(r.stdout).trim();
    return /^[0-9a-f]{40}$/.test(sha2) ? sha2 : null;
  } catch {
    return null;
  }
}
async function shaPorDefecto() {
  const deUrl = import.meta.url.match(/@([0-9a-f]{40})\//)?.[1] ?? import.meta.url.match(/\/([0-9a-f]{40})\//)?.[1];
  if (deUrl) return deUrl;
  if (kitLocal) {
    const sha2 = shaDelCheckout(kitLocal);
    if (sha2) return sha2;
    throw new Error("create-iswc-lib: --kit-local no es un checkout de git (sin SHA)");
  }
  if (remoto) {
    const { opciones: opciones2, ultimoPublicado: ultimoPublicado2 } = await init_pin_update().then(() => pin_update_exports);
    const u = await ultimoPublicado2(opciones2({ repo: REPO_KIT, rama: "main" }));
    if (u.sha) return u.sha;
    throw new Error(`create-iswc-lib: no pude resolver el \xFAltimo commit publicado de ${REPO_KIT}@main (\xBFsin red?); pasa --sha=<sha40>`);
  }
  try {
    const r = await new Deno.Command("git", { args: ["-C", fileURLToPath(KIT), "rev-parse", "origin/main"] }).outputSync();
    const sha2 = new TextDecoder().decode(r.stdout).trim();
    if (/^[0-9a-f]{40}$/.test(sha2)) return sha2;
  } catch {
  }
  const pin = join2(fileURLToPath(KIT), "PIN");
  if (existsSync2(pin)) return readFileSync2(pin, "utf8").trim();
  throw new Error("create-iswc-lib: no s\xE9 el SHA del kit; pasa --sha=<sha40>");
}
var nombre = basename(destino);
var appId = nombre.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "lib";
var prefijo = (txt(args, "prefijo") ?? appId.split("-")[0] ?? "lib").toLowerCase();
if (!/^[a-z][a-z0-9]*$/.test(prefijo)) {
  console.error(`create-iswc-lib: prefijo inv\xE1lido "${prefijo}" (min\xFAsculas y d\xEDgitos, empieza por letra, sin guiones).`);
  Deno.exit(2);
}
var sha = txt(args, "sha") ?? await shaPorDefecto();
if (!/^[0-9a-f]{40}$/.test(sha)) {
  console.error(`create-iswc-lib: --sha debe ser un SHA de 40 hex (pines fijos), no "${sha}".`);
  Deno.exit(2);
}
var REPO_LIB = String(args["repo-lib"] ?? `${REPO_KIT.split("/")[0]}/${nombre}`);
if (!/^[\w.-]+\/[\w.-]+$/.test(REPO_LIB)) {
  console.error(`create-iswc-lib: --repo-lib debe ser "due\xF1o/repo", no "${REPO_LIB}".`);
  Deno.exit(2);
}
var MARCAS = {
  __APP__: nombre,
  __APP_ID__: appId,
  __PREFIJO__: prefijo,
  __CLASE__: prefijo[0].toUpperCase() + prefijo.slice(1),
  __TITULO__: txt(args, "titulo") ?? nombre,
  __SHA__: sha,
  __REPO__: REPO_KIT,
  __REPO_LIB__: REPO_LIB,
  __PUERTO__: txt(args, "puerto") ?? "4300"
};
var hostPorDefecto = `https://${REPO_LIB.split("/")[0].toLowerCase()}.github.io/${REPO_LIB.split("/")[1]}/`;
var host = txt(args, "host") ?? hostPorDefecto;
if (!/^https?:\/\/\S+$/.test(host)) {
  console.error(`create-iswc-lib: --host debe ser una URL http(s), no "${host}".`);
  Deno.exit(2);
}
MARCAS.__HOST__ = host.endsWith("/") ? host : `${host}/`;
var marcar = (s) => s.replace(/__(APP_ID|APP|REPO_LIB|PREFIJO|CLASE|TITULO|SHA|REPO|PUERTO|HOST)__/g, (m) => MARCAS[m] ?? m);
var EXCLUIDOS_LIB = ["view/hola/", "view/demo/components/", "src/js/components/", "tests/e2e/", "tests/vistas/bienvenida.test.ts"];
async function plantilla(rel) {
  return await leer(new URL(`../${rel}/manifest.json`, AQUI));
}
async function copiarCapa(capa, excluir) {
  const manifest = JSON.parse(await plantilla(capa));
  let n = 0;
  for (const rel of manifest.archivos) {
    if (excluir(rel)) continue;
    const texto = (await leer(new URL(`../${capa}/${rel}`, AQUI))).replace(/^[ \t]*(?:\/\/|<!--|#)[ \t]*@vendor \d{4}-\d\d-\d\dT[^\n]*\r?\n/m, "");
    const salida = join2(destino, marcar(rel));
    mkdirSync(dirname(salida), { recursive: true });
    writeFileSync2(salida, marcar(texto));
    n++;
  }
  return n;
}
var nApp = await copiarCapa("templates", (rel) => EXCLUIDOS_LIB.some((x) => rel === x || rel.startsWith(x)));
var nLib = await copiarCapa("templates-lib", () => false);
var mixinsApp = join2(destino, "src", "styles", "_mixins.scss");
if (existsSync2(mixinsApp)) {
  const destinoMixins = join2(destino, "src", "styles", "_app-mixins.scss");
  const texto = await Deno.readTextFile(mixinsApp);
  await Deno.writeTextFile(
    destinoMixins,
    `// _app-mixins.scss \u2014 los mixins DE LA APP (no los del kit).
// Los componentes que vienen de iswc-base usan \`@use 'mixins'\`: ese nombre es el de los mixins del KIT
// (vendorizados en .cache/iswc-base/scss/mixins.scss). Los de la app se renombran para no taparlos.
` + texto.replace(/^\/\/ _mixins\.scss[^\n]*\n/m, "")
  );
  await Deno.remove(mixinsApp);
}
if (kitLocal) {
  vendorLocal(kitLocal, sha);
} else {
  const r = await new Deno.Command(Deno.execPath(), {
    args: ["run", "-A", join2("scripts", "vendor", "vendor-iswc-tools.mjs")],
    cwd: destino,
    stdout: "inherit",
    stderr: "inherit"
  }).output();
  if (r.code) throw new Error(`create-iswc-lib: vendor-iswc-tools.mjs fall\xF3 (${r.code})`);
}
for (const rel of ["vendor/deno-utils/ficheros/atomico.mjs", "vendor/deno-utils/reintentos/reintentar.mjs", "vendor/deno-utils/vendor.json"]) {
  const texto = kitLocal ? readFileSync2(join2(kitLocal, rel), "utf8") : await (async () => {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO_KIT}/${sha}/${rel}`);
    if (!r.ok) throw new Error(`create-iswc-lib: ${r.status} ${rel}@${sha.slice(0, 12)} (m\xF3dulo compartido deno-utils)`);
    return r.text();
  })();
  mkdirSync(dirname(join2(destino, rel)), { recursive: true });
  writeFileSync2(join2(destino, rel), texto);
}
function vendorLocal(kit, pin) {
  const archivos2 = [
    ["tools/schemas.ts", "vendor-distributions/shared/schemas.ts"],
    ["tools/test-cooldown.ts", "vendor-distributions/shared/testing/test-cooldown.ts"],
    ["tools/pruebas.ts", "vendor-distributions/shared/testing/pruebas.ts"],
    ["tools/sync-entregable.ts", "vendor-distributions/shared/tools/sync-entregable.ts"],
    ["tools/pin-update.mjs", "vendor-distributions/shared/tools/pin-update.mjs"]
  ];
  const aplanar = (dest, texto) => dest.startsWith("tools/") ? texto.replace(/(['"])\.\.\/schemas\.(ts|js)\1/g, "$1./schemas.$2$1") : texto;
  for (const [rel, enKit] of archivos2) {
    const texto = readFileSync2(join2(kit, "src", enKit), "utf8");
    const destinoF = join2(destino, "src", "vendor", "iswc-base", rel);
    mkdirSync(dirname(destinoF), { recursive: true });
    writeFileSync2(destinoF, `// @vendor is-webcomponents@${pin} dist/cdn/${enKit}
// No editar: se cambia en el kit y se descarga con \`deno task vendor:iswc\`.
${aplanar(rel, texto)}`);
  }
  const deps = JSON.parse(readFileSync2(join2(kit, "dist", "cdn", "deps.json"), "utf8"));
  const unido = {
    sha: deps.sha,
    tags: {},
    core: {},
    v: {}
  };
  if (deps.categorias && typeof deps.categorias === "object") {
    for (const cat of [.../* @__PURE__ */ new Set([...Object.values(deps.categorias), "core"])].sort()) {
      const parte = JSON.parse(readFileSync2(join2(kit, "dist", "cdn", "deps", `${cat}.json`), "utf8"));
      Object.assign(unido.tags, parte.tags ?? {});
      Object.assign(unido.core, parte.core ?? {});
      Object.assign(unido.v, parte.v ?? {});
    }
  } else {
    Object.assign(unido.tags, deps.tags ?? {});
    Object.assign(unido.core, deps.core ?? {});
    Object.assign(unido.v, deps.v ?? {});
  }
  const destinoDeps = join2(destino, "src", "vendor", "iswc-base", "deps.json");
  mkdirSync(dirname(destinoDeps), { recursive: true });
  writeFileSync2(destinoDeps, `${JSON.stringify(unido)}
`);
  const skillKit = ["SKILL.md", "catalog.md", "reference.md", "PROMPT.md", "tools/build.md", "tools/local.md", "tools/migrate.md", "tools/runtime.md"];
  const baseSkill = ["agents/skills/iswc-base", "agents/skills/iswc-base"].find((b) => existsSync2(join2(kit, b, "SKILL.md"))) ?? "agents/skills/iswc-base";
  for (const rel of skillKit) {
    const origen = join2(kit, baseSkill, rel);
    if (!existsSync2(origen)) continue;
    const destinoSkill = join2(destino, "specs", "iswc", "kit", rel);
    mkdirSync(dirname(destinoSkill), { recursive: true });
    writeFileSync2(destinoSkill, `<!-- Copia de ${baseSkill}/${rel} del kit ${REPO_KIT}@${pin}. No editar: se refresca con \`deno task vendor:iswc\`. -->
${readFileSync2(origen, "utf8")}`);
  }
  const parciales = [
    ["src/styles/_kit.scss", "_kit.scss"],
    ["src/styles/kit/_familias.scss", "kit/_familias.scss"],
    ["src/styles/kit/_funciones.scss", "kit/_funciones.scss"],
    ["src/styles/kit/_mixins.scss", "kit/_mixins.scss"],
    ["src/core/diagram-kit.scss", "diagram-kit.scss"]
  ];
  let nScss = 0;
  for (const [origen, destinoRel] of parciales) {
    const origenF = join2(kit, origen);
    if (!existsSync2(origenF)) continue;
    const destinoF = join2(destino, ".cache", "iswc-base", "scss", destinoRel);
    mkdirSync(dirname(destinoF), { recursive: true });
    writeFileSync2(destinoF, `// @vendor ${REPO_KIT}@${pin} ${origen}
${readFileSync2(origenF, "utf8")}`);
    nScss++;
  }
  console.log(`[create-iswc-lib] vendor local <- ${kit}@${pin.slice(0, 12)} (${archivos2.length + 1} ficheros + skill del kit + ${nScss} parciales scss)`);
}
if (kitLocal) {
  const base = pathToFileURL2(kitLocal).href.replace(/\/$/, "");
  const ficheros = ["deno.json", join2("src", "utils", "build.ts"), join2("assets", "dl.js")];
  for (const rel of ficheros) {
    const ruta = join2(destino, rel);
    if (!existsSync2(ruta)) continue;
    let texto = readFileSync2(ruta, "utf8");
    texto = texto.replaceAll(`https://cdn.jsdelivr.net/gh/${REPO_KIT}@${sha}/dist/cdn/`, `${base}/dist/cdn/`).replaceAll(`https://raw.githubusercontent.com/${REPO_KIT}/${sha}/`, `${base}/`);
    writeFileSync2(ruta, texto);
  }
  const nmKit = join2(kitLocal, "node_modules");
  if (existsSync2(nmKit)) {
    const destinoNm = join2(destino, "node_modules");
    if (!existsSync2(destinoNm)) symlinkSync(nmKit, destinoNm, "dir");
    const pkgEsbuild = join2(nmKit, "esbuild", "package.json");
    const ruta = join2(destino, "deno.json");
    let texto = readFileSync2(ruta, "utf8").replace(/"nodeModulesDir": "auto"/, '"nodeModulesDir": "manual"');
    if (existsSync2(pkgEsbuild)) {
      const v = JSON.parse(readFileSync2(pkgEsbuild, "utf8")).version;
      if (v) texto = texto.replace(/"esbuild": "npm:esbuild@[^"]+"/, `"esbuild": "npm:esbuild@${v}"`);
      console.log(`[create-iswc-lib] node_modules del checkout (esbuild@${v ?? "?"})`);
    }
    writeFileSync2(ruta, texto);
  }
}
function aEstandarAgents() {
  const TEXTO = /\.(md|ts|mjs|json|html|yml|yaml|txt)$/;
  const SALTAR = /* @__PURE__ */ new Set(["node_modules", ".cache", ".git"]);
  let n = 0;
  const recorre = (dir) => {
    for (const e of readdirSync2(dir, { withFileTypes: true })) {
      const ruta = join2(dir, e.name);
      if (e.isDirectory()) {
        if (!SALTAR.has(e.name) && ruta !== join2(destino, "src", "vendor")) recorre(ruta);
      } else if (TEXTO.test(e.name)) {
        const antes = readFileSync2(ruta, "utf8");
        const despues = antes.replace(/join\(ROOT, 'specs'/g, "join(ROOT, 'agents', 'specs'").replace(/'ls-files', 'specs'/g, "'ls-files', 'agents/specs'").replace(/(?<![\w./-])specs\//g, "agents/specs/");
        if (despues !== antes) {
          writeFileSync2(ruta, despues);
          n++;
        }
      }
    }
  };
  recorre(destino);
  const specs = join2(destino, "specs");
  if (existsSync2(specs)) {
    mkdirSync(join2(destino, "agents"), { recursive: true });
    renameSync(specs, join2(destino, "agents", "specs"));
  }
  for (const sub of ["runbooks", "scripts", "skills"]) {
    mkdirSync(join2(destino, "agents", sub), { recursive: true });
    writeFileSync2(join2(destino, "agents", sub, ".gitkeep"), "");
  }
  return n;
}
var nAgents = aEstandarAgents();
console.log(`[create-iswc-lib] est\xE1ndar agents/: specs/ -> agents/specs/ (${nAgents} ficheros con rutas reescritas) + runbooks, scripts, skills`);
console.log(`
create-iswc-lib: ${nombre} creada en ${destino}
  prefijo   <${prefijo}-*>   \xB7   kit ${MARCAS.__REPO__}@${sha.slice(0, 12)}
  repo      ${REPO_LIB}   \xB7   published ${MARCAS.__HOST__}
  plantillas: ${nApp} (app) + ${nLib} (lib)

Siguiente:
  cd ${carpeta}
  deno install
  deno task build
  deno task serve        \u2192 http://127.0.0.1:${MARCAS.__PUERTO__}/  (galer\xEDa en la ra\xEDz)
  deno task test:all

Agentes: AGENTS.md \u2192 agents/specs/README.md \u2192 agents/specs/iswc/ (nuevo-componente, demo-componente, nueva-vista, actualizar-pin).
Para mover dominios del n\xFAcleo a esta LIB: migrar-a-plugin (ver references/18-crear-lib.md).
`);
