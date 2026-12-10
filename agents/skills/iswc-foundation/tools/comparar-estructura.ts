// @contexto INDICE.md · agents/skills/README.md
/**
 * comparar-estructura — compara la ESTRUCTURA de dos proyectos ISWC (una LIB y otra) y dice qué falta o sobra.
 *
 *   deno run -A --reload=https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/ \
 *     https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/dist/cdn/skills/iswc-foundation/tools/comparar-estructura.mjs \
 *     --referencia <dir> --candidato <dir> [--dominio <rel> ...] [--json]
 *
 * Qué compara: las CARPETAS y los ARCHIVOS (el esqueleto) y las TAREAS de `deno.json`.
 * Qué IGNORA: el DOMINIO (los componentes, los schemas, las vistas, las pruebas y las herramientas que son
 * de cada proyecto) y lo generado (dist, node_modules, vendor, iconos bajados, lock, artefactos).
 *
 * Código de salida: 0 si la arquitectura coincide · 1 si falta o sobra algo · 2 si el uso está mal.
 * Es un CALIBRADOR: el orquestador lo usa para ver si una LIB nueva tiene la misma arquitectura que la de
 * referencia (p. ej. `iswc-diagrams`) sin tener que leerlas entera.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Flags: `--k=v` y `--k v` (los dos formatos). */
function parseArgs(argv: string[]): Record<string, string | true> {
  const out: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith('--')) continue;
    const [k, ...v] = a.slice(2).split('=');
    if (v.length) out[k!] = v.join('=');
    else if (i + 1 < argv.length && !argv[i + 1]!.startsWith('--')) out[k!] = argv[++i]!;
    else out[k!] = true;
  }
  return out;
}
const args = parseArgs(Deno.args);
const Flags = (a: string): string[] => (Array.isArray(a) ? a : String(a).split(',')).map((s) => s.trim()).filter(Boolean);

if (!args.referencia || !args.candidato) {
  console.error('uso: comparar-estructura --referencia <dir> --candidato <dir> [--dominio <rel> ...] [--json]');
  Deno.exit(2);
}
const REFERENCIA = String(args.referencia);
const CANDIDATO = String(args.candidato);
for (const d of [REFERENCIA, CANDIDATO]) {
  if (!existsSync(d) || !statSync(d).isDirectory()) {
    console.error(`comparar-estructura: ${d} no es una carpeta`);
    Deno.exit(2);
  }
}

/**
 * Reglas de DOMINIO: lo que cada proyecto tiene de su cuenta y NO cuenta para la arquitectura.
 * Cada regla es un prefijo de ruta (se quitan las comillas y el subruta `**`).
 */
const DOMINIO_POR_DEFECTO = [
  'src/js/components', // los componentes propios (el dominio)
  'src/js/consts/schemas', // los schemas (los del dominio)
  'src/palettes', // las paletas (contenido)
  'view', // las vistas (salvo view/demo): se filtra por regla de segundo nivel
  'agents/tests', // las pruebas del dominio (salvo iconos/ y vistas/): se filtra por regla de segundo nivel
  'labs', // los labs (salvo README.md)
  'assets/iconify', // los iconos bajados (generados)
  'src/vendor', // las tools del kit vendorizadas (generadas)
  'specs/iswc/kit', // la skill del kit vendorizada (generada)
  'agents/scripts/gen-import-map.mjs', // herramienta del dominio
  'agents/scripts/migrar-fichas.mjs', // herramienta del dominio
];

/** Ficheros generados que nunca cuentan. */
const GENERADOS = new Set(['deno.lock', 'dev-token.json', 'package-lock.json', '.DS_Store']);

/** Sub-carpetas que SÍ son estructura (el resto de `agents/tests/`, `view/` y `src/js/` es del dominio). */
const ESTRUCTURA_TESTS = new Set(['iconos', 'vistas']);
const ESTRUCTURA_VIEWS = new Set(['demo']);
const ESTRUCTURA_SRC_JS = new Set(['base', 'consts']);

/** Ficheros de `agents/tests/` que son estructura (el resto, del dominio). */
const ESTRUCTURA_TESTS_FICHEROS = new Set(['agents/tests/vistas/contrato-componentes.test.ts']);

const dominioExtra = Flags(args.dominio ?? '');

/** ¿La ruta es del dominio (se ignora en la comparación)? */
function esDominio(rel: string): boolean {
  if (dominioExtra.some((d) => rel === d || rel.startsWith(`${d}/`))) return true;
  if (GENERADOS.has(rel)) return true;
  if (rel.endsWith('.png') || rel.endsWith('.svg')) return true;
  if (rel.includes('/.artifacts/') || rel.startsWith('.artifacts/')) return true;
  if (rel === 'node_modules' || rel.startsWith('node_modules/')) return true;
  if (rel.startsWith('dist/') || rel.startsWith('.tmp')) return true;
  if (rel.startsWith('.cache/')) return true;
  // `src/js/<carpeta>/`: la lógica de cada proyecto (además de `base/` y `consts/`) es del dominio.
  if (rel.startsWith('src/js/')) {
    const carpeta = rel.split('/')[2] ?? '';
    if (carpeta && !ESTRUCTURA_SRC_JS.has(carpeta)) return true;
  }
  // `view/<vista>/` es del dominio; `view/demo/` es estructura.
  if (rel.startsWith('view/')) {
    const vista = rel.split('/')[1] ?? '';
    if (vista && !ESTRUCTURA_VIEWS.has(vista)) return true;
  }
  // `agents/tests/<carpeta>/`: solo `iconos/` y `vistas/` son estructura, y en `vistas/` solo el contrato de componentes.
  if (rel.startsWith('agents/tests/')) {
    const carpeta = rel.split('/')[2] ?? '';
    if (carpeta && !ESTRUCTURA_TESTS.has(carpeta)) return true;
    if (carpeta === 'vistas' && !ESTRUCTURA_TESTS_FICHEROS.has(rel)) return true;
  }
  // `labs/`: el README es estructura; el resto, experimentos del dominio.
  if (rel.startsWith('labs/') && rel !== 'labs/README.md') return true;
  for (const d of DOMINIO_POR_DEFECTO) {
    if (d === 'view' || d === 'agents/tests' || d === 'labs') continue;
    if (rel === d || rel.startsWith(`${d}/`)) return true;
  }
  return false;
}

/** Ficheros (relativos, con `/`) de un proyecto, sin los del dominio ni los generados. */
function esqueleto(raiz: string): string[] {
  const out: string[] = [];
  const visitar = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      const rel = relative(raiz, p).split('\\').join('/');
      if (e.isDirectory()) {
        if (rel === 'node_modules' || rel === 'dist' || rel === '.git' || rel.startsWith('.tmp')) continue;
        visitar(p);
      } else {
        if (rel === 'node_modules' || rel === 'dist') continue;
        if (esDominio(rel)) continue;
        out.push(rel);
      }
    }
  };
  visitar(raiz);
  return out.sort();
}

/** Carpetas que contienen los ficheros del esqueleto. */
function carpetasDe(ficheros: string[]): string[] {
  const set = new Set<string>();
  for (const f of ficheros) {
    const partes = f.split('/');
    for (let i = 1; i < partes.length; i++) set.add(partes.slice(0, i).join('/'));
  }
  return [...set].sort();
}

/** Tareas de `deno.json` (claves de `tasks`). */
function tareas(raiz: string): string[] {
  const ruta = join(raiz, 'deno.json');
  if (!existsSync(ruta)) return [];
  try {
    const cfg = JSON.parse(readFileSync(ruta, 'utf8')) as { tasks?: Record<string, string> };
    return Object.keys(cfg.tasks ?? {}).sort();
  } catch {
    return [];
  }
}

const refFicheros = esqueleto(REFERENCIA);
const candFicheros = esqueleto(CANDIDATO);
const setRef = new Set(refFicheros);
const setCand = new Set(candFicheros);
const faltan = refFicheros.filter((f) => !setCand.has(f));
const sobran = candFicheros.filter((f) => !setRef.has(f));
const refCarpetas = carpetasDe(refFicheros);
const candCarpetas = carpetasDe(candFicheros);
const setRefC = new Set(refCarpetas);
const setCandC = new Set(candCarpetas);
const carpetasFaltan = refCarpetas.filter((c) => !setCandC.has(c));
const carpetasSobran = candCarpetas.filter((c) => !setRefC.has(c));
const refTareas = tareas(REFERENCIA);
const candTareas = tareas(CANDIDATO);
const setRefT = new Set(refTareas);
const setCandT = new Set(candTareas);
const tareasFaltan = refTareas.filter((t) => !setCandT.has(t));
const tareasSobran = candTareas.filter((t) => !setRefT.has(t));

const ok = !faltan.length && !sobran.length && !carpetasFaltan.length && !carpetasSobran.length && !tareasFaltan.length && !tareasSobran.length;
const informe = {
  ok,
  referencia: REFERENCIA,
  candidato: CANDIDATO,
  archivos: { referencia: refFicheros.length, candidato: candFicheros.length, faltan, sobran },
  carpetas: { referencia: refCarpetas.length, candidato: candCarpetas.length, faltan: carpetasFaltan, sobran: carpetasSobran },
  tareas: { referencia: refTareas.length, candidato: candTareas.length, faltan: tareasFaltan, sobran: tareasSobran },
};

if (args.json) {
  console.log(JSON.stringify(informe, null, 2));
} else {
  console.log(`comparar-estructura: ${CANDIDATO} vs ${REFERENCIA}`);
  console.log(`  archivos  ref=${refFicheros.length} cand=${candFicheros.length} · carpetas ref=${refCarpetas.length} cand=${candCarpetas.length} · tareas ref=${refTareas.length} cand=${candTareas.length}`);
  if (faltan.length) console.log(`  FALTAN (${faltan.length}):\n${faltan.map((f) => `    - ${f}`).join('\n')}`);
  if (sobran.length) console.log(`  SOBRAN (${sobran.length}):\n${sobran.map((f) => `    + ${f}`).join('\n')}`);
  if (carpetasFaltan.length) console.log(`  FALTAN carpetas (${carpetasFaltan.length}):\n${carpetasFaltan.map((f) => `    - ${f}/`).join('\n')}`);
  if (carpetasSobran.length) console.log(`  SOBRAN carpetas (${carpetasSobran.length}):\n${carpetasSobran.map((f) => `    + ${f}/`).join('\n')}`);
  if (tareasFaltan.length) console.log(`  FALTAN tareas (${tareasFaltan.length}):\n${tareasFaltan.map((t) => `    - ${t}`).join('\n')}`);
  if (tareasSobran.length) console.log(`  SOBRAN tareas (${tareasSobran.length}):\n${tareasSobran.map((t) => `    + ${t}`).join('\n')}`);
  console.log(ok ? '  VERDE: la arquitectura coincide' : '  ROJO: la arquitectura NO coincide');
}
Deno.exit(ok ? 0 : 1);
