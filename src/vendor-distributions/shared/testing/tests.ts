// @vendor 2026-12-15T02:24:07.230Z Jeff-Aporta/is-webcomponents@main src/vendor-distributions/shared/testing/tests.ts
// @doc https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
/**
 * Sistema comun de pruebas de las apps del kit (ISS en Node, ISW en Deno).
 *
 *   // tests/chat/traza.test.ts
 *   import { definirPruebas } from '<ISU>/tests.ts';
 *   export default definirPruebas([
 *     { nombre: 'traza: filtra por nivel', categoria: 'what', correr({ eq }) { ... } },
 *   ], { antes: abrirNavegador, despues: cerrarNavegador });
 *
 * `correrCarpeta` recorre `agents/tests/`, toma SOLO los `*.test.ts`, importa cada uno,
 * toma la lista que exporta por defecto y corre las pruebas UNA POR UNA, todas
 * con el mismo envoltorio: cooldown proporcional (`test-cooldown.ts`), timeout,
 * nivel `error`/`aviso` y reporte JSON homogeneo. El `nombre` es el id de la
 * prueba: unico en toda la corrida (un repetido aborta antes de correr nada) y
 * llave de su cooldown. Solo `node:*`: corre igual en Node (tsx) y en Deno.
 *
 * Perfil: shared. Vendor: `dist/cdn/vendor-distributions/shared/testing/pruebas.ts` → carpeta `ISU/` del consumidor (`tools/vendor.ts`, pin por fecha ISO). Imports relativos que deben viajar con él: `../schemas.ts` (sección `pruebas`), `./test-cooldown.ts`. El modo hijo de `aislar` es este mismo archivo con `--hijo <json>` (antes `pruebas-hijo.ts`).
 * Skill: agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 * Doc: https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@main/agents/skills/iswc-foundation/references/07-pruebas-y-gate.md
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import process from 'node:process';
import type { Buffer } from 'node:buffer';
import { formatMs, runQueue, testCooldownFromEnv } from './test-cooldown.ts';
import type { CtxTest, BodyT, HooksTests, ListTests, FolderOptions, CorridaOptions, ChildOptions, TOptions, Test, ReportTests, TestResult, TTest } from '../schemas.ts';

const TIMEOUT_DEFAULT = 30_000;

/** Señal interna de `ctx.saltar(motivo)`. */
class TestSaltada extends Error {}

/** Valida la lista que exporta un archivo de pruebas y le adjunta sus hooks. */
export function defineTests(list: Test[], hooks?: HooksTests): ListTests {
  const vistos = new Set<string>();
  for (const p of list) {
    if (!p || typeof p.nombre !== 'string' || !p.nombre.trim()) throw new Error('definirPruebas: cada prueba necesita un nombre (su id)');
    if (typeof p.correr !== 'function') throw new Error(`definirPruebas: "${p.nombre}" necesita correr()`);
    if (vistos.has(p.nombre)) throw new Error(`definirPruebas: id repetido "${p.nombre}"`);
    if (p.categoria && p.categoria !== 'what' && p.categoria !== 'how') throw new Error(`definirPruebas: "${p.nombre}" categoria invalida`);
    if (p.nivel && p.nivel !== 'error' && p.nivel !== 'aviso') throw new Error(`definirPruebas: "${p.nombre}" nivel invalido`);
    if (p.factorCooldown !== undefined && !(Number.isFinite(p.factorCooldown) && p.factorCooldown > 0)) throw new Error(`definirPruebas: "${p.nombre}" factorCooldown invalido (numero > 0)`);
    vistos.add(p.nombre);
  }
  const salida = list as ListTests;
  if (hooks) Object.defineProperty(salida, 'hooks', { value: hooks, enumerable: false });
  return salida;
}

/** `true` si el error es la señal de `ctx.saltar` (envoltorios que capturan errores deben relanzarla). */
export function esSaltada(e: unknown): boolean {
  return e instanceof TestSaltada;
}

/**
 * Registrador con la forma de `node:test` (`test(nombre, [opciones], fn)`,
 * `before`, `after`) que arma la lista del formato comun:
 *
 *   const { test, before, after, lista } = coleccionPruebas();
 *   test('mi id unico', async (t) => { assert.ok(...); });
 *   export default lista();
 */
export function coleccionTests(defaults: { timeoutMs?: number; categoria?: Test['categoria'] } = {}) {
  const pruebas: Test[] = [];
  const antes: Array<() => void | Promise<void>> = [];
  const despues: Array<() => void | Promise<void>> = [];
  function test(nombre: string, a?: TOptions | BodyT, b?: BodyT): void {
    const options: TOptions = typeof a === 'function' ? {} : (a ?? {});
    const cuerpo = typeof a === 'function' ? a : b;
    if (!cuerpo) throw new Error(`coleccionPruebas: "${nombre}" sin cuerpo`);
    const saltar = options.skip ? (typeof options.skip === 'string' ? options.skip : 'skip') : undefined;
    const timeoutMs = options.timeout ?? defaults.timeoutMs;
    pruebas.push({
      nombre,
      ...(defaults.categoria ? { categoria: defaults.categoria } : {}),
      ...(timeoutMs ? { timeoutMs } : {}),
      ...(saltar ? { saltar } : {}),
      async correr(ctx) {
        const limpiezas: Array<() => void | Promise<void>> = [];
        const t: TTest = {
          name: nombre,
          signal: ctx.signal,
          skip: (motivo) => ctx.saltar(motivo ?? 'skip'),
          diagnostic: (linea) => ctx.diag(String(linea)),
          after: (fn) => { limpiezas.push(fn); },
        };
        try {
          await cuerpo(t);
        } finally {
          for (const fn of limpiezas.reverse()) await fn();
        }
      },
    });
  }
  return {
    test,
    it: test,
    /** Agrega una prueba ya en el formato comun (`correr(ctx)` recibe expect/eq/aviso/diag/saltar). */
    prueba: (p: Test) => { pruebas.push(p); },
    before: (fn: () => void | Promise<void>) => { antes.push(fn); },
    after: (fn: () => void | Promise<void>) => { despues.push(fn); },
    list: (): ListTests => defineTests(pruebas, antes.length || despues.length ? {
      antes: async () => { for (const fn of antes) await fn(); },
      despues: async () => { for (const fn of despues) await fn(); },
    } : undefined),
  };
}

/** Lista exportada por un modulo de pruebas (`export default [...]`), o `null` si no exporta una. */
export function testsOf(modulo: unknown): ListTests | null {
  const list = (modulo as { default?: unknown } | null)?.default;
  return Array.isArray(list) ? defineTests(list as Test[], (list as ListTests).hooks) : null;
}

/** `*.test.ts` bajo `carpeta` (recursivo, orden alfabetico por ruta), sin `node_modules` ni carpetas ocultas o excluidas. */
export function filesOfTest(carpeta: string, excluir: readonly string[] = []): string[] {
  const out: string[] = [];
  const caminar = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name.startsWith('.') || excluir.includes(e.name)) continue;
        caminar(join(dir, e.name));
      } else if (e.name.endsWith('.test.ts')) out.push(join(dir, e.name));
    }
  };
  if (existsSync(carpeta)) caminar(carpeta);
  return out;
}

const normalizeText = (s: string) => s.toLowerCase().replace(/[-_]+/g, ' ');

/** Corre una prueba con su contexto y timeout. */
async function ejecutar(p: Test): Promise<{ error?: string; saltada?: string; notices: string[]; diag: string[] }> {
  const fallas: string[] = [];
  const notices: string[] = [];
  const diag: string[] = [];
  const ctrl = new AbortController();
  const ctx: CtxTest = {
    expect: (etiqueta, ok, detalle = '') => { if (!ok) fallas.push(detalle ? `${etiqueta} (${detalle})` : etiqueta); },
    eq: (etiqueta, actual, esperado) => {
      const a = JSON.stringify(actual);
      const e = JSON.stringify(esperado);
      if (a !== e) fallas.push(`${etiqueta} (actual=${a} esperado=${e})`);
    },
    aviso: (m) => { notices.push(m); },
    diag: (m) => { diag.push(m); },
    saltar: (motivo) => { throw new TestSaltada(motivo); },
    signal: ctrl.signal,
  };
  const ms = p.timeoutMs ?? TIMEOUT_DEFAULT;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.resolve().then(() => p.correr(ctx)),
      new Promise((_, rechazar) => { timer = setTimeout(() => { ctrl.abort(); rechazar(new Error(`timeout ${ms}ms`)); }, ms); }),
    ]);
  } catch (e) {
    if (e instanceof TestSaltada) return { saltada: e.message || 'saltada', notices, diag };
    fallas.unshift(e instanceof Error ? e.message : String(e));
  } finally {
    if (timer) clearTimeout(timer);
  }
  return { ...(fallas.length ? { error: `${fallas.length} falla(s): ${fallas.slice(0, 8).join('; ')}` } : {}), notices, diag };
}

/**
 * Importa los archivos (en orden), valida que los ids sean unicos en toda la
 * corrida y corre las pruebas una por una. Un archivo que no carga es una prueba roja.
 * @throws si dos pruebas comparten id (el agente debe renombrar una).
 */
export async function correrTests(o: CorridaOptions): Promise<ReportTests> {
  const t0 = Date.now();
  const log = o.log ?? ((l: string) => console.log(l));
  const importar = o.importar ?? ((url: string) => import(url));
  // Sin `sinCooldown` manda el entorno (`TEST_COOLDOWN=0`, `--sin-cooldown`).
  const cooldown = testCooldownFromEnv({ ...(o.sinCooldown ? { disabled: true } : {}), ...(o.cooldownDb ? { dbPath: o.cooldownDb } : {}) });
  const envReintentos = process.env.TEST_REINTENTOS;
  const reintentos = Math.max(0, o.reintentos ?? (envReintentos ? Number(envReintentos) || 0 : 1));
  const grupos: Array<{ archivo: string; list: ListTests }> = [];
  const resultados: TestResult[] = [];

  for (const abs of o.archivos) {
    const archivo = relative(o.raiz, abs).replace(/\\/g, '/');
    try {
      const list = testsOf(await importar(pathToFileURL(abs).href));
      if (list) grupos.push({ archivo, list });
      else resultados.push({ archivo, nombre: `(sin lista) ${archivo}`, ok: false, nivel: 'error', categoria: null, durationMs: 0, error: 'el archivo no exporta por defecto su lista de pruebas (definirPruebas)', notices: [], diag: [] });
    } catch (e) {
      resultados.push({ archivo, nombre: `(carga) ${archivo}`, ok: false, nivel: 'error', categoria: null, durationMs: 0, error: `no carga: ${e instanceof Error ? e.message : String(e)}`, notices: [], diag: [] });
    }
  }

  // Ids unicos en TODA la corrida: un repetido aborta antes de correr nada.
  const dondeEsta = new Map<string, string[]>();
  for (const g of grupos) for (const p of g.list) dondeEsta.set(p.nombre, [...(dondeEsta.get(p.nombre) ?? []), g.archivo]);
  const repetidos = [...dondeEsta].filter(([, archivos]) => archivos.length > 1);
  if (repetidos.length) {
    throw new Error(`ids de prueba repetidos (cada prueba necesita un nombre unico):\n${repetidos.map(([id, a]) => `  - "${id}" en ${a.join(', ')}`).join('\n')}`);
  }

  const solo = (o.solo ?? []).map(normalizeText).filter(Boolean);
  const elegida = (p: Test) => (!o.categoria || p.categoria === o.categoria) && (!solo.length || solo.some((s) => normalizeText(p.nombre).includes(s)));

  // Los archivos AISLADOS (cada uno en su proceso) pueden correr a la vez: el proceso es el que
  // aísla los globales (DOM, localStorage, fetch), así que el paralelismo no los pisa. `concurrencia`
  // dice cuántos van a la vez (1 = uno tras otro, como antes). El orden del reporte se conserva.
  if (o.aislar) {
    const porFile = new Map<string, TestResult[]>();
    const pending: Array<{ archivo: string; list: ListTests }> = [];
    for (const { archivo, list } of grupos) {
      const elegidas = list.filter(elegida);
      // Sin nada que correr (todo saltado o en cooldown) no se lanza el proceso.
      if (!elegidas.some((p) => !p.saltar && !cooldown.check(p.nombre).skip)) {
        const saltadas: TestResult[] = [];
        for (const p of elegidas) {
          const c = cooldown.check(p.nombre);
          const r: TestResult = { archivo, nombre: p.nombre, nivel: p.nivel ?? 'error', categoria: p.categoria ?? null, ok: true, durationMs: 0, notices: [], diag: [] };
          if (p.saltar) r.saltada = p.saltar;
          else if (c.skip) r.cooldown = formatMs(c.remainingMs);
          saltadas.push(r);
        }
        porFile.set(archivo, saltadas);
        continue;
      }
      pending.push({ archivo, list });
    }
    const hechos = await runQueue(
      pending,
      async ({ archivo }) => {
        try {
          return await correrAislado(o, archivo, log);
        } catch (e) {
          const error = e instanceof Error ? e.message : String(e);
          log(`✗ ${archivo} — ${error.slice(0, 300)}`);
          const fallo: TestResult[] = [{ archivo, nombre: `(proceso) ${archivo}`, ok: false, nivel: 'error', categoria: null, durationMs: 0, error, notices: [], diag: [] }];
          return fallo;
        }
      },
      { concurrency: o.concurrencia },
    );
    for (let i = 0; i < pending.length; i++) porFile.set(pending[i]!.archivo, hechos[i] ?? []);
    for (const { archivo } of grupos) resultados.push(...(porFile.get(archivo) ?? []));
  }

  for (const { archivo, list } of grupos) {
    if (o.aislar) continue;
    let preparado = false;
    try {
      for (const prueba of list.filter(elegida)) {
        const base = { archivo, nombre: prueba.nombre, nivel: prueba.nivel ?? 'error', categoria: prueba.categoria ?? null } as const;
        if (prueba.saltar) { resultados.push({ ...base, ok: true, durationMs: 0, saltada: prueba.saltar, notices: [], diag: [] }); continue; }
        const c = cooldown.check(prueba.nombre);
        if (c.skip) { resultados.push({ ...base, ok: true, durationMs: 0, cooldown: formatMs(c.remainingMs), notices: [], diag: [] }); continue; }
        if (!preparado && list.hooks?.antes) {
          try {
            await list.hooks.antes();
          } catch (e) {
            resultados.push({ ...base, ok: false, durationMs: 0, error: `antes() del archivo fallo: ${e instanceof Error ? e.message : String(e)}`, notices: [], diag: [] });
            break;
          }
        }
        preparado = true;
        const t = Date.now();
        let r = await ejecutar(prueba);
        // Rojo a la primera: se reintenta (red, LLM, streaming). Si pasa, queda como aviso `intermitente`.
        for (let k = 0; r.error && !r.saltada && base.nivel === 'error' && k < reintentos; k++) {
          const primero = r.error;
          log(`↻ ${prueba.nombre}: rojo a la primera, se reintenta — ${primero.slice(0, 200)}`);
          r = await ejecutar(prueba);
          if (!r.error) r = { ...r, notices: [`intermitente: falló a la primera (${primero.slice(0, 300)})`, ...r.notices] };
        }
        const durationMs = Date.now() - t;
        if (r.saltada) { resultados.push({ ...base, ok: true, durationMs, saltada: r.saltada, notices: r.notices, diag: r.diag }); log(`- ${prueba.nombre} (saltada: ${r.saltada})`); continue; }
        // Una prueba de nivel `aviso` nunca pone rojo: su falla queda como aviso.
        const ok = !r.error || base.nivel === 'aviso';
        const notices = r.error && base.nivel === 'aviso' ? [r.error, ...r.notices] : r.notices;
        cooldown.record(prueba.nombre, durationMs, !r.error, prueba.factorCooldown);
        const res: TestResult = { ...base, ok, durationMs, notices, diag: r.diag, ...(r.error && base.nivel === 'error' ? { error: r.error } : {}) };
        log(`${ok ? (notices.length ? '!' : '✓') : '✗'} ${prueba.nombre} (${formatMs(durationMs)})${res.error ? ` — ${res.error.slice(0, 300)}` : ''}`);
        resultados.push(res);
      }
    } finally {
      if (preparado && list.hooks?.despues) {
        try { await list.hooks.despues(); } catch (e) { log(`! despues() de ${archivo} fallo: ${e instanceof Error ? e.message : String(e)}`); }
      }
    }
  }

  return {
    kind: 'iswc.pruebas',
    version: 2,
    resumen: {
      total: resultados.length,
      ok: resultados.filter((r) => r.ok).length,
      rojos: resultados.filter((r) => !r.ok).length,
      notices: resultados.filter((r) => r.notices.length).length,
      saltadas: resultados.filter((r) => r.saltada).length,
      cooldown: resultados.filter((r) => r.cooldown).length,
      durationMs: Date.now() - t0,
    },
    resultados,
  };
}

const Brand = '@@iswc.pruebas@@';

/** Reporte que entrega el hijo (`pruebas.ts --hijo`); `null` si la línea no trae uno válido. */
function readReport(json: string): ReportTests | null {
  let v: unknown;
  try { v = JSON.parse(json); } catch { return null; }
  return esReport(v) ? v : null;
}

function esReport(v: unknown): v is ReportTests {
  if (typeof v !== 'object' || v === null) return false;
  const resumen: unknown = Reflect.get(v, 'resumen');
  return Array.isArray(Reflect.get(v, 'resultados')) && typeof resumen === 'object' && resumen !== null;
}

/** Corre un archivo en un proceso hijo (este mismo `pruebas.ts` con `--hijo <json>`) y devuelve sus resultados. */
function correrAislado(o: CorridaOptions, archivo: string, log: (l: string) => void): Promise<TestResult[]> {
  // Sin `new URL`: un archivo de pruebas puede reemplazar el URL global al importarse.
  // El runner puede ser LOCAL (`file:`) o REMOTO (el kit por CDN, `https:`): con un URL remoto no hay
  // ruta en disco, asi que se relanza el propio URL.
  const hijo = import.meta.url.startsWith('file:') ? fileURLToPath(import.meta.url) : import.meta.url;
  const options: ChildOptions = { archivo: join(o.raiz, archivo), raiz: o.raiz, solo: o.solo, categoria: o.categoria, sinCooldown: o.sinCooldown, cooldownDb: o.cooldownDb, reintentos: o.reintentos };
  const [cmd, ...flags] = o.aislar?.comando ?? [];
  if (!cmd) return Promise.reject(new Error('pruebas: `aislar.comando` vacío; se necesita el ejecutable (p. ej. ["node", "--import", "tsx"])'));
  return new Promise((resolve) => {
    // La entrada del hijo puede ser OTRA (el consumidor): `ISWC_TEST_ENTRY` la pone. Asi el consumidor
  // registra su motor (SQLite) antes de que el codigo compartido lo use, sin que este lo importe.
  const entrada = process.env.ISWC_TEST_ENTRY ?? hijo;
  const p = spawn(cmd, [...flags, entrada, '--hijo', JSON.stringify(options)], { cwd: o.raiz, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    // En un objeto: el narrowing de TS no sigue asignaciones hechas dentro de los callbacks.
    const estado: { reporte: ReportTests | null } = { reporte: null };
    let resto = '';
    let errores = '';
    p.stdout.on('data', (d: Buffer | string) => {
      const lineas = (resto + String(d)).split(/\r?\n/);
      resto = lineas.pop() ?? '';
      for (const l of lineas) {
        if (l.startsWith(Brand)) estado.reporte = readReport(l.slice(Brand.length));
        else if (l.trim()) log(l);
      }
    });
    p.stderr.on('data', (d: Buffer | string) => { errores = (errores + String(d)).slice(-4000); });
    p.on('close', (codigo: number | null) => {
      if (resto.startsWith(Brand)) estado.reporte = readReport(resto.slice(Brand.length));
      const r = estado.reporte;
      if (r) { resolve(r.resultados); return; }
      const error = `el proceso del archivo termino (codigo ${codigo}) sin reporte: ${errores.trim().slice(-800)}`;
      log(`✗ ${archivo} — ${error.slice(0, 300)}`);
      resolve([{ archivo, nombre: `(proceso) ${archivo}`, ok: false, nivel: 'error', categoria: null, durationMs: 0, error, notices: [], diag: [] }]);
    });
  });
}

/** Línea con la que el hijo entrega su reporte al padre. */
export function lineaReport(r: ReportTests): string {
  return Brand + JSON.stringify(r);
}

/** Recorre una carpeta (`agents/tests/`), toma los `*.test.ts` y los corre con `correrPruebas`. */
export function correrFolder(o: FolderOptions): Promise<ReportTests> {
  const { carpeta, excluir, ...resto } = o;
  return correrTests({ ...resto, archivos: filesOfTest(carpeta, excluir) });
}

/** Codigo de salida de un reporte: 0 si no hay rojos. */
export function codeSalida(r: ReportTests): number {
  return r.resumen.rojos ? 1 : 0;
}

/** Resumen legible de un reporte (rojos y avisos primero). */
export function resumirReport(r: ReportTests): string {
  const lineas = [`[pruebas] total=${r.resumen.total} ok=${r.resumen.ok} rojos=${r.resumen.rojos} avisos=${r.resumen.notices} cooldown=${r.resumen.cooldown} saltadas=${r.resumen.saltadas} (${formatMs(r.resumen.durationMs)})`];
  for (const x of r.resultados.filter((y) => !y.ok)) lineas.push(`  ROJO  ${x.nombre} [${x.archivo}]: ${x.error ?? ''}`.slice(0, 600));
  for (const x of r.resultados.filter((y) => y.ok && y.notices.length)) lineas.push(`  AVISO ${x.nombre}: ${x.notices.join(' | ')}`.slice(0, 600));
  return lineas.join('\n');
}

/** `process.argv` -> opciones comunes (`--solo=a,b`, `--categoria=what`, `--sin-cooldown`). */
export function ofArgvOptions(argv: string[] = process.argv.slice(2)): Pick<CorridaOptions, 'solo' | 'categoria' | 'sinCooldown'> {
  const valor = (k: string) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const cat = valor('categoria');
  return {
    solo: valor('solo')?.split(',').map((s) => s.trim()).filter(Boolean),
    ...(cat === 'what' || cat === 'how' ? { categoria: cat } : {}),
    sinCooldown: argv.includes('--sin-cooldown'),
  };
}

// ── Modo hijo de `correrPruebas({ aislar })` (antes `pruebas-hijo.ts`) ──────────────────────────
// `<runtime> pruebas.ts --hijo <json>`: corre UN archivo de pruebas y entrega su reporte al padre en
// una línea marcada. Lo lanza `correrAislado`; no se usa a mano. Sin `Deno.*` ni top-level await:
// compila igual con lib DOM (ISW) que con deno.ns, y el ISS carga los .ts como CommonJS (tsx).
function esChild(): boolean {
  const i = process.argv.indexOf('--hijo');
  if (i < 0 || !process.argv[i + 1] || !process.argv[1]) return false;
  // Con `ISWC_TEST_ENTRY` la entrada es el envoltorio del consumidor (el que registra su motor):
  // entonces el hijo es este proceso aunque la entrada no sea este fichero.
  if (process.env.ISWC_TEST_ENTRY) return true;
  try {
    const propia = import.meta.url;
    // Local (`file:`): la ruta del proceso es la de este modulo.
    if (propia.startsWith('file:')) return resolve(process.argv[1]) === fileURLToPath(propia);
    // Remoto (el kit por CDN): Deno NO pone el URL en `argv[1]` (pone su propio shim), asi que el signo
    // de que este modulo es la ENTRADA del proceso es `import.meta.main`.
    return (import.meta as { main?: boolean }).main === true;
  } catch { return false;
  }
}

async function correrComoChild(): Promise<void> {
  const o = JSON.parse(process.argv[process.argv.indexOf('--hijo') + 1]!) as ChildOptions;
  const { archivo, ...resto } = o;
  const reporte = await correrTests({ ...resto, archivos: [archivo] });
  console.log(lineaReport(reporte));
}

// Las pruebas pueden dejar timers o sockets vivos: el hijo termina al entregar. Una sola vez por proceso:
// si el archivo de pruebas importa este módulo por otra URL (ruta corta 8.3 de Windows, symlink), la
// segunda copia también se vería «hijo» y correría el archivo dos veces sobre la misma página.
const G_CHILD = globalThis as typeof globalThis & { iswc_tests_child?: boolean };
if (esChild() && !G_CHILD.iswc_tests_child && (G_CHILD.iswc_tests_child = true)) correrComoChild().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
