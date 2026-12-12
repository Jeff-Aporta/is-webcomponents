// Bundle autocontenido de agents/skills/iswc-foundation/tools/probar-foundation.ts (agents/scripts/build-online.mjs): se ejecuta online con Deno desde @main. No editar: la fuente es agents/skills/iswc-foundation/tools/probar-foundation.ts.

// agents/skills/iswc-foundation/tools/probar-foundation.ts
import { join as join3 } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// src/vendor-distributions/shared/testing/test-cooldown.ts
import { existsSync as existsSync3, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { basename as basename2, join as join2 } from "node:path";
import process2 from "node:process";

// vendor/deno-utils/ficheros/atomico.mjs
import { writeFileSync, renameSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, basename, join } from "node:path";
function escribirAtomico(ruta, contenido, opciones = {}) {
  const { codificacion = "utf8", crearCarpeta = true } = opciones;
  const dir = dirname(ruta);
  if (crearCarpeta && !existsSync(dir)) mkdirSync(dir, { recursive: true });
  const temporal = join(dir, `.${basename(ruta)}.${process?.pid ?? "tmp"}.tmp`);
  try {
    writeFileSync(temporal, contenido, codificacion);
    renameSync(temporal, ruta);
  } catch (e) {
    try {
      rmSync(temporal, { force: true });
    } catch {
    }
    throw e;
  }
  return ruta;
}

// src/vendor-distributions/shared/testing/salud-sqlite.ts
import { existsSync as existsSync2, mkdirSync as mkdirSync2, readFileSync } from "node:fs";
import { dirname as dirname2 } from "node:path";
var DDL_SALUD = `
CREATE TABLE IF NOT EXISTS salud_corridas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,
  contexto TEXT NOT NULL,
  suite TEXT NOT NULL,
  estado TEXT NOT NULL,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  duracion_ms INTEGER NOT NULL,
  detalle TEXT
);
CREATE TABLE IF NOT EXISTS salud_chequeos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  corrida INTEGER,
  app TEXT NOT NULL,
  contexto TEXT NOT NULL,
  suite TEXT NOT NULL,
  caso TEXT NOT NULL,
  estado TEXT NOT NULL,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  duracion_ms INTEGER NOT NULL,
  detalle TEXT,
  evidencia TEXT,
  proxima INTEGER
);
CREATE TABLE IF NOT EXISTS salud_cooldowns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,
  contexto TEXT NOT NULL,
  clave TEXT NOT NULL,
  duracion_ms INTEGER NOT NULL DEFAULT 0,
  ok_at INTEGER,
  until INTEGER NOT NULL,
  fail_at INTEGER,
  registrado INTEGER NOT NULL DEFAULT 0,
  UNIQUE (app, contexto, clave)
);
CREATE TABLE IF NOT EXISTS salud_reconfirmaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,
  caso TEXT NOT NULL,
  intento INTEGER NOT NULL,
  inicio INTEGER NOT NULL,
  fin INTEGER NOT NULL,
  estado TEXT NOT NULL,
  detalle TEXT
);
CREATE INDEX IF NOT EXISTS ix_salud_chequeos_caso ON salud_chequeos (app, contexto, caso);
CREATE INDEX IF NOT EXISTS ix_salud_chequeos_proxima ON salud_chequeos (contexto, proxima);
CREATE INDEX IF NOT EXISTS ix_salud_corridas_inicio ON salud_corridas (contexto, inicio);
CREATE INDEX IF NOT EXISTS ix_salud_cooldowns_until ON salud_cooldowns (contexto, until);
CREATE INDEX IF NOT EXISTS ix_salud_reconfirmaciones_caso ON salud_reconfirmaciones (app, caso);
`;
function hayDriverSqlite() {
  return typeof globalThis.__iswcAbrirSqlite === "function";
}
function abrirLogsSqlite(rutaSqlite) {
  const abrir = globalThis.__iswcAbrirSqlite;
  if (!abrir) throw new Error("salud: el consumidor no ha registrado el motor SQLite (globalThis.__iswcAbrirSqlite)");
  mkdirSync2(dirname2(rutaSqlite), { recursive: true });
  const db = abrir(rutaSqlite);
  db.exec(DDL_SALUD);
  return db;
}
function migrarCooldownsJsonSqlite(db, opciones) {
  const ahora = opciones.now ?? (() => Date.now());
  const contexto = opciones.contexto ?? "e2e";
  const t = ahora();
  const res = { importados: 0, omitidos: 0, rutas: [] };
  if (!existsSync2(opciones.rutaJson)) return res;
  let crudo;
  try {
    crudo = JSON.parse(readFileSync(opciones.rutaJson, "utf8"));
  } catch {
    return res;
  }
  if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) return res;
  const insertar = db.prepare("INSERT INTO salud_cooldowns (app, contexto, clave, duracion_ms, ok_at, until, fail_at, registrado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (app, contexto, clave) DO UPDATE SET duracion_ms = excluded.duracion_ms, ok_at = excluded.ok_at, until = excluded.until, fail_at = excluded.fail_at, registrado = excluded.registrado");
  for (const [clave, valor] of Object.entries(crudo)) {
    if (!valor || typeof valor !== "object" || Array.isArray(valor)) {
      res.omitidos += 1;
      continue;
    }
    const e = valor;
    if (typeof e.until !== "number" || e.until <= 0 || e.until <= t) {
      res.omitidos += 1;
      continue;
    }
    insertar.run(opciones.app, contexto, clave, e.durationMs ?? 0, e.okAt ?? null, e.until, e.failAt ?? null, t);
    res.importados += 1;
    res.rutas.push(clave);
  }
  return res;
}

// src/vendor-distributions/shared/testing/test-cooldown.ts
var COOLDOWN_FACTOR = 1440;
function cooldownMs(durationMs, factor = COOLDOWN_FACTOR) {
  return Math.max(0, Math.round(durationMs * factor));
}
function formatMs(ms) {
  const s = Math.max(0, Math.round(ms / 1e3));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${r}s` : `${r}s`;
}
function testId(file, name) {
  return `${file.replace(/\\/g, "/")}::${name}`;
}
function createTestCooldown(opts) {
  const factor = opts.factor ?? COOLDOWN_FACTOR;
  const now = opts.now ?? Date.now;
  let db = null;
  const leer = () => {
    try {
      const v = existsSync3(opts.dbPath) ? JSON.parse(readFileSync2(opts.dbPath, "utf8")) : {};
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  };
  const load = () => db ??= leer();
  const grabar = (id, entrada) => {
    const fresco = leer();
    fresco[id] = entrada;
    escribirAtomico(opts.dbPath, JSON.stringify(fresco, null, 2) + "\n");
    if (db) db[id] = entrada;
  };
  const check = (id) => {
    if (opts.disabled) return { skip: false };
    const e = load()[id];
    const t = now();
    return e && e.until > t ? { skip: true, until: e.until, remainingMs: e.until - t } : { skip: false };
  };
  const record = (id, durationMs, ok, factorCooldown = 1) => {
    if (opts.disabled) return;
    const t = now();
    const ms = cooldownMs(durationMs, factor * factorCooldown);
    grabar(id, ok ? { durationMs, okAt: t, until: t + ms, cooldownMin: Math.round(ms / 600) / 100, ...factorCooldown !== 1 ? { factorCooldown } : {} } : { durationMs, okAt: null, until: -1, failAt: t });
  };
  const run = async (id, fn) => {
    const c = check(id);
    if (c.skip) return { skipped: true, until: c.until, remainingMs: c.remainingMs };
    const t0 = now();
    try {
      const value = await fn();
      const durationMs = now() - t0;
      record(id, durationMs, true);
      return { skipped: false, durationMs, value };
    } catch (e) {
      record(id, now() - t0, false);
      throw e;
    }
  };
  return { check, record, run, entries: () => leer() };
}
function createTestCooldownSqlite(opts) {
  const factor = opts.factor ?? COOLDOWN_FACTOR;
  const now = opts.now ?? Date.now;
  const app2 = opts.app ?? (process2.env.TEST_COOLDOWN_APP ?? basename2(process2.cwd()));
  const db = abrirLogsSqlite(opts.dbPath);
  const leer = (id) => {
    const fila = db.prepare("SELECT duracion_ms, ok_at, until, fail_at FROM salud_cooldowns WHERE app = ? AND contexto = ? AND clave = ?").get(app2, "e2e", id);
    if (!fila) return null;
    const until = Number(fila.until ?? -1);
    const okAt = fila.ok_at === null ? null : Number(fila.ok_at);
    return {
      durationMs: Number(fila.duracion_ms ?? 0),
      okAt,
      until,
      ...okAt !== null ? { cooldownMin: Math.round((until - okAt) / 600) / 100 } : {},
      ...fila.fail_at === null ? {} : { failAt: Number(fila.fail_at) }
    };
  };
  const check = (id) => {
    if (opts.disabled) return { skip: false };
    const e = leer(id);
    const t = now();
    if (e && e.until > t) return { skip: true, until: e.until, remainingMs: e.until - t };
    return { skip: false };
  };
  const record = (id, durationMs, ok, factorCooldown = 1) => {
    if (opts.disabled) return;
    const t = now();
    const ms = cooldownMs(durationMs, factor * factorCooldown);
    db.prepare("INSERT INTO salud_cooldowns (app, contexto, clave, duracion_ms, ok_at, until, fail_at, registrado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (app, contexto, clave) DO UPDATE SET duracion_ms = excluded.duracion_ms, ok_at = excluded.ok_at, until = excluded.until, fail_at = excluded.fail_at, registrado = excluded.registrado").run(
      app2,
      "e2e",
      id,
      ms,
      ok ? t : null,
      ok ? t + ms : -1,
      ok ? null : t,
      t
    );
  };
  const run = async (id, fn) => {
    const c = check(id);
    if (c.skip) return { skipped: true, until: c.until, remainingMs: c.remainingMs };
    const t0 = now();
    try {
      const value = await fn();
      const durationMs = now() - t0;
      record(id, durationMs, true);
      return { skipped: false, durationMs, value };
    } catch (e) {
      record(id, now() - t0, false);
      throw e;
    }
  };
  const entries = () => {
    const filas = db.prepare("SELECT clave, duracion_ms, ok_at, until, fail_at FROM salud_cooldowns WHERE app = ? AND contexto = ?").all(app2, "e2e");
    const out = {};
    for (const f of filas) {
      const until = Number(f.until ?? -1);
      const okAt = f.ok_at === null ? null : Number(f.ok_at);
      out[String(f.clave)] = {
        durationMs: Number(f.duracion_ms ?? 0),
        okAt,
        until,
        ...okAt !== null ? { cooldownMin: Math.round((until - okAt) / 600) / 100 } : {},
        ...f.fail_at === null ? {} : { failAt: Number(f.fail_at) }
      };
    }
    return out;
  };
  return { check, record, run, entries };
}
function testCooldownFromEnv(opts = {}) {
  const dbPath = opts.dbPath ?? process2.env.TEST_COOLDOWN_DB ?? join2(process2.cwd(), ".tmp", "test-cooldown.sqlite");
  const base = {
    disabled: process2.env.TEST_COOLDOWN === "0" || process2.argv.includes("--sin-cooldown"),
    ...opts
  };
  if (dbPath.endsWith(".json")) return createTestCooldown({ ...base, dbPath });
  if (!hayDriverSqlite()) return createTestCooldown({ ...base, dbPath: join2(process2.cwd(), ".tmp", "test-cooldown.json") });
  const app2 = process2.env.TEST_COOLDOWN_APP ?? basename2(process2.cwd());
  const cd = createTestCooldownSqlite({ ...base, dbPath, app: app2 });
  const legacy = join2(process2.cwd(), ".tmp", "test-cooldown.json");
  if (existsSync3(legacy)) {
    const db = abrirLogsSqlite(dbPath);
    const ya = Number(db.prepare("SELECT COUNT(*) AS n FROM salud_cooldowns WHERE app = ? AND contexto = ?").get(app2, "e2e")?.n ?? 0);
    if (ya === 0) migrarCooldownsJsonSqlite(db, { rutaJson: legacy, app: app2 });
    db.close();
  }
  return cd;
}
var COOLDOWN_LLAVE_MS = 24 * 60 * 6e4;

// agents/skills/iswc-foundation/tools/probar-foundation.ts
var AQUI = fileURLToPath(new URL("./", import.meta.url));
var COOLDOWN = testCooldownFromEnv();
var ID = testId("agents/skills/iswc-foundation/tools/probar-foundation.ts", "*");
var enCooldown = COOLDOWN.check(ID);
if (enCooldown.skip) {
  console.log(`[cooldown] ~ probar-foundation (faltan ${formatMs(enCooldown.remainingMs)}); --sin-cooldown para forzar`);
  Deno.exit(0);
}
var INICIO = Date.now();
var pasar = Deno.args.filter((a) => a.startsWith("--sha=") || a.startsWith("--repo="));
if (!pasar.some((a) => a.startsWith("--sha="))) {
  const r = new Deno.Command("git", { args: ["-C", join3(AQUI, "..", "..", ".."), "rev-parse", "origin/main"] }).outputSync();
  const sha = new TextDecoder().decode(r.stdout).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("probar-foundation: no pude leer origin/main del kit; pasa --sha=<sha40>");
  pasar.push(`--sha=${sha}`);
}
if (!pasar.some((a) => a.startsWith("--repo="))) {
  const r = new Deno.Command("git", { args: ["-C", join3(AQUI, "..", "..", ".."), "remote", "get-url", "origin"] }).outputSync();
  const repo = new TextDecoder().decode(r.stdout).trim().match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/)?.[1];
  if (repo) pasar.push(`--repo=${repo}`);
}
async function correr(cmd, cwd, env = {}) {
  console.log(`
[probar-foundation] $ ${cmd.join(" ")}`);
  const r = await new Deno.Command(cmd[0], { args: cmd.slice(1), cwd, env, stdout: "inherit", stderr: "inherit" }).output();
  return r.code;
}
async function herramientaDeIconosLocal(app2) {
  const dl = join3(app2, "assets", "dl.js");
  const texto = await Deno.readTextFile(dl);
  const url = texto.match(/from '([^']+)'/)?.[1];
  if (!url) return 1;
  const ok = await fetch(url, { method: "HEAD" }).then((r) => r.ok).catch(() => false);
  if (ok) return 0;
  const local = pathToFileURL(join3(AQUI, "..", "..", "..", "src", "vendor-distributions", "client", "tools", "download-iconify.ts")).href;
  await Deno.writeTextFile(dl, texto.replace(url, local));
  console.log(`[probar-foundation] la herramienta online no responde \u2192 assets/dl.js usa ${local}`);
  return 0;
}
if (await correr([Deno.execPath(), "run", "-A", join3(AQUI, "manifest.ts"), "--check"], AQUI)) {
  COOLDOWN.record(ID, Date.now() - INICIO, false);
  Deno.exit(1);
}
var tmp = await Deno.makeTempDir({ prefix: "iswc-foundation-" });
var app = join3(tmp, "app-prueba");
var code = await correr([Deno.execPath(), "run", "-A", join3(AQUI, "create-iswc-app.ts"), app, "--prefijo=prueba", "--titulo=App de prueba", ...pasar], AQUI);
if (!code) code = await herramientaDeIconosLocal(app);
if (!code) code = await correr([Deno.execPath(), "install"], app);
if (!code) code = await correr([Deno.execPath(), "task", "test:all"], app, { TEST_COOLDOWN: "0" });
console.log(`
[probar-foundation] ${code ? `ROJO (rc=${code})` : "VERDE"} \xB7 app en ${app}`);
COOLDOWN.record(ID, Date.now() - INICIO, !code);
if (!Deno.args.includes("--conservar") && !code) await Deno.remove(tmp, { recursive: true });
Deno.exit(code);
