// @vendor 2026-12-02T22:55:00.000Z Jeff-Aporta/is-webcomponents@main skills/iswc-foundation/templates/scripts/gate/trigger-dsh.mjs
// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * trigger-dsh.mjs — lo que hace el gate cuando sale rojo y viene con `--trigger`
 * (plan maestro «PLAN-TRIGGERS-AGENTES» §3.3).
 *
 * Piezas (las mismas en el kit y en las apps, para que el agente reciba el mismo contexto):
 *   1. La MARCA del último verde (`.tmp/ultimo-verde.json`): se actualiza al pasar en verde.
 *   2. El CONTEXTO (`.tmp/trigger-tests.md`): app, repo, rama y SHA, tests rojos con su salida,
 *      archivos de spec y de test, últimos commits y el diff resumido desde el último verde.
 *   3. La LLAMADA a `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`, con el
 *      contexto por stdin.
 *
 * `dsh-trigger` aún puede no estar instalado (lo instala el encargo `tr-01`): entonces la llamada
 * falla, pero el contexto queda escrito en `.tmp/trigger-tests.md` y el gate NO se pone rojo por
 * eso. Para las pruebas se puede apuntar a otro binario con `DSH_TRIGGER_BIN` (p. ej. un stub).
 *
 * `git` se usa por plumbing (sin shell): el nombre de la app y el repo van como argumentos.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { plantillaTestsDsh } from './plantilla-tests-dsh.ts';

/** Dónde queda el contexto que se le pasa al agente. */
export const RUTA_CONTEXTO = '.tmp/trigger-tests.md';
/** Dónde queda la marca del último verde. */
export const RUTA_MARCA = '.tmp/ultimo-verde.json';
/** Reports de pruebas que se leen para saber qué salió rojo (kit y app). */
export const REPORTS = ['.tmp/tests-reporte.json', '.tmp/test-health.json'];

/** Ejecuta git sin shell y devuelve la salida (o '' si falla). */
export function git(raiz, args) {
  const r = spawnSync('git', ['-C', raiz, ...args], { encoding: 'utf8', windowsHide: true });
  if (r.error) return '';
  return (r.stdout ?? '').trim();
}

/** Rama y SHA actuales (`main` y `a1b2c3…` si no hay repo). */
export function datosGit(raiz) {
  const rama = git(raiz, ['rev-parse', '--abbrev-ref', 'HEAD']) || 'desconocida';
  const sha = git(raiz, ['rev-parse', 'HEAD']) || 'desconocido';
  return { rama, sha };
}

/** Los últimos commits (sha corto, mensaje y fecha). */
export function ultimosCommits(raiz, n = 10) {
  const out = git(raiz, ['log', `-${n}`, '--pretty=format:%h|%s|%ad', '--date=short']);
  if (!out) return [];
  return out.split('\n').filter(Boolean).map((l) => {
    const [sha, mensaje, fecha] = l.split('|');
    return { sha, mensaje: mensaje ?? '', fecha: fecha ?? '' };
  });
}

/** La marca del último verde (null si no hay). */
export function leerUltimoVerde(raiz) {
  const f = join(raiz, RUTA_MARCA);
  if (!existsSync(f)) return null;
  try {
    const o = JSON.parse(readFileSync(f, 'utf8'));
    return o && typeof o === 'object' ? o : null;
  } catch {
    return null;
  }
}

/** Escribe la marca del último verde (se hace al pasar en verde). */
export function marcarUltimoVerde(raiz, { sha, rama }) {
  mkdirSync(join(raiz, '.tmp'), { recursive: true });
  const marca = { sha, rama, fecha: new Date().toISOString() };
  writeFileSync(join(raiz, RUTA_MARCA), JSON.stringify(marca, null, 2) + '\n', 'utf8');
  return marca;
}

/**
 * El diff resumido desde el último verde: qué se tocó, qué se renombró/movió y cuánto de `src/`.
 * Sin marca de último verde devuelve un texto que lo dice (el agente decide con `git log`).
 */
export function diffDesdeUltimoVerde(raiz, ultimoVerde) {
  if (!ultimoVerde?.sha) {
    return {
      resumen: '(sin marca de último verde: decide con `git log`)',
      archivos: [],
      renombres: [],
      archivosSrc: 0,
    };
  }
  const rango = `${ultimoVerde.sha}..HEAD`;
  const estado = git(raiz, ['diff', '--name-status', '--find-renames', rango]);
  const archivos = [];
  const renombres = [];
  let archivosSrc = 0;
  for (const l of estado.split('\n').filter(Boolean)) {
    const [tipo, a, b] = l.split('\t');
    const ruta = b ?? a ?? '';
    archivos.push(ruta);
    if (tipo?.startsWith('R')) renombres.push(`${a} → ${b}`);
    if (ruta.startsWith('src/')) archivosSrc++;
  }
  const stat = git(raiz, ['diff', '--stat', rango]) || '(sin diferencias)';
  const resumen = [
    `Rango: ${rango} (último verde: ${ultimoVerde.sha.slice(0, 8)}).`,
    `Archivos tocados: ${archivos.length} · de \`src/\`: ${archivosSrc} · renombres o movidas: ${renombres.length}`,
    renombres.length ? `Renombres/movidas:\n${renombres.map((r) => `  - ${r}`).join('\n')}` : 'Renombres/movidas: ninguna',
    '',
    stat,
  ].join('\n');
  return { resumen, archivos, renombres, archivosSrc };
}

/**
 * Lee el reporte de pruebas y devuelve el total y los rojos con su salida.
 * Formato: el que escribe el runner común (`pruebas.ts`): `{ resultados: [{ nombre, archivo, ok, error }] }`.
 */
export function leerReporte(raiz) {
  for (const rel of REPORTS) {
    const f = join(raiz, rel);
    if (!existsSync(f)) continue;
    let o;
    try {
      o = JSON.parse(readFileSync(f, 'utf8'));
    } catch {
      continue;
    }
    const res = Array.isArray(o?.resultados) ? o.resultados : Array.isArray(o) ? o : [];
    if (!res.length) continue;
    const rojos = res
      .filter((r) => r && r.ok === false)
      .map((r) => ({ nombre: r.nombre ?? '(sin nombre)', archivo: r.archivo, salida: r.error ?? '' }));
    return { total: res.length, rojos, reporte: rel };
  }
  return { total: 0, rojos: [], reporte: null };
}

/**
 * Los rojos que se leen de la SALIDA de un paso (el runner común imprime `✗ <nombre> — <error>`).
 * Sirve para los pasos que no dejan reporte JSON (el e2e de la app).
 */
export function rojosDeSalida(texto) {
  const out = [];
  for (const l of String(texto ?? '').split('\n')) {
    const m = l.match(/^\s*✗\s+(.+?)(?:\s+—\s+(.*))?$/);
    if (m) out.push({ nombre: m[1].trim(), salida: (m[2] ?? '').trim() });
  }
  return out;
}

/** Junta los rojos del reporte con los de la salida (sin repetir). */
export function juntarRojos(reporteRojos, salidaRojos) {
  const out = [];
  const porNombre = new Map();
  for (const r of [...(reporteRojos ?? []), ...(salidaRojos ?? [])]) {
    const nombre = r.nombre ?? '';
    const i = porNombre.get(nombre);
    if (i === undefined) {
      porNombre.set(nombre, out.length);
      out.push(r);
      continue;
    }
    // El mismo rojo visto en el reporte y en la salida: se queda el que trae el archivo.
    if (!out[i].archivo && r.archivo) out[i] = { ...out[i], ...r };
  }
  return out;
}

/** Los archivos de spec y de test que el encargo tiene que mirar. */
export function archivosDeContexto(raiz, pruebasRojas) {
  const tests = new Set();
  for (const p of pruebasRojas) if (p.archivo) tests.add(p.archivo);
  const areas = new Set([...tests].map((t) => t.split('/').slice(0, 2).join('/')).filter(Boolean));
  const todosSpecs = git(raiz, ['ls-files', 'specs']).split('\n').filter(Boolean);
  // Los specs del area de los tests rojos primero; si no hay area, los primeros del repo.
  const delArea = todosSpecs.filter((s) =>
    [...areas].some((a) => s.startsWith(`${a}/`) || s.includes(a.split('/').pop() ?? ''))
  );
  const specs = (delArea.length ? delArea : todosSpecs).slice(0, 20);
  return { archivosSpec: specs, archivosTest: [...tests] };
}

/** El markdown del contexto (plantilla pura + lo juntado aquí). */
export function contextoDsh({ raiz, app, repo, pruebasRojas, extra, rama, sha, totalPruebas }) {
  const ultimoVerde = leerUltimoVerde(raiz);
  const diff = diffDesdeUltimoVerde(raiz, ultimoVerde);
  const { archivosSpec, archivosTest } = archivosDeContexto(raiz, pruebasRojas);
  return plantillaTestsDsh({
    app,
    repo,
    rama: rama ?? 'desconocida',
    sha,
    pruebasRojas,
    totalPruebas,
    archivosSpec,
    archivosTest,
    commits: ultimosCommits(raiz),
    diffResumen: diff.resumen,
    ultimoVerde: ultimoVerde ?? undefined,
    extra,
  });
}

/** Escribe `.tmp/trigger-tests.md` y devuelve la ruta. */
export function escribirContexto(raiz, md) {
  mkdirSync(join(raiz, '.tmp'), { recursive: true });
  const f = join(raiz, RUTA_CONTEXTO);
  writeFileSync(f, md, 'utf8');
  return f;
}

/** Cita un argumento para la línea de comandos (Windows: cmd.exe). */
const cita = (a) => (/[\s"]/.test(a) ? `"${a.replaceAll('"', '\\"')}"` : a);

/**
 * Llama a `dsh-trigger` con el contexto por stdin.
 *
 *   dsh-trigger <carpeta> --origen test-all --huella tests-<app>-<sha8>
 *
 * `DSH_TRIGGER_BIN` permite apuntar a otro binario (un stub en las pruebas). Devuelve
 * `{ code, salida, error }`; nunca lanza.
 */
export function llamarDshTrigger({ raiz, repo, app, sha, md }) {
  const bin = (process.env.DSH_TRIGGER_BIN || 'dsh-trigger').trim();
  const partes = bin.split(/\s+/).filter(Boolean);
  const huella = `tests-${app}-${String(sha).slice(0, 8)}`;
  const args = [...partes.slice(1), repo, '--origen', 'test-all', '--huella', huella];
  const linea = [...partes.slice(0, 1), ...args].map(cita).join(' ');
  const r = spawnSync(linea, {
    input: md ?? '',
    encoding: 'utf8',
    cwd: raiz,
    shell: true,
    windowsHide: true,
  });
  if (r.error) return { code: -1, salida: '', error: String(r.error.message ?? r.error), comando: linea };
  const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim();
  return { code: r.status ?? -1, salida, error: null, comando: linea };
}
