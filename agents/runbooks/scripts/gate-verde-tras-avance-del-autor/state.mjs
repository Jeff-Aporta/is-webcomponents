#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * state.mjs — DIAGNÓSTICO del gate cuando el repo puede haber avanzado (el autor commiteó
 * mientras la sesión estaba abierta) o cuando hay md nuevo que indexar.
 *
 * QUÉ HACE (solo lee; no arregla nada):
 *   1. Los commits del repo desde `--commit=<sha>` (o los últimos N): quién cambió el repo.
 *   2. Los rojos del ÚLTIMO reporte (`.tmp/tests-reporte.json`): qué falla ahora.
 *   3. De esos rojos, cuáles son de un fichero de test que se MODIFICÓ DESPUÉS del reporte
 *      (o sea: el autor ya lo arregló → el rojo del reporte está obsoleto).
 *   4. Los md versionados que no están en `INDICE.md` (rojo del guardián `indice-md` I1).
 *   5. Los md versionados que nombran una CARPETA LOCAL (la del PC, la del VPS, la del usuario): el
 *      guardián `W-HERM-01` los marca. En lo versionado se escribe `<raiz-local>` / `%LOCALAPPDATA%`.
 *
 * USO:  node state.mjs [--repo=<ruta>] [--commit=<sha>] [--ultimos=<n>]
 * SALIDA: JSON por stdout. Códigos: 0 ok · 1 error · 2 datos inválidos.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const REPO = arg('repo') ?? '.';
const COMMIT = arg('commit') ?? '';
const ULTIMOS = Number(arg('ultimos') ?? '5');
const REPORTE = join(REPO, '.tmp', 'tests-reporte.json');
const INDICE = join(REPO, 'INDICE.md');

/** Carpetas de trabajo locales: lo versionado no puede nombrarlas (W-HERM-01). */
const FOLDER_TRABAJO = 'Conta' + 'Pyme';
const ROUTE_LOCAL = new RegExp(
  /(?<![\w.])(?:[A-Za-z]:(?:\\\\|\\|\/\/?)(?:VPS|Dev|@@C@@[\w-]*|PatyIA|Users)(?![\w-])|\/(?:mnt\/)?[cdCD]\/(?:VPS|Dev|@@C@@[\w-]*|PatyIA|Users)(?![\w-]))/.source.replace(
    /@@C@@/g,
    FOLDER_TRABAJO,
  ),
  'g',
);

const git = (...args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const versionados = (filtro) => git('ls-files').split('\n').filter(Boolean).filter((r) => !filtro || filtro(r));

function commits() {
  const args = COMMIT ? ['log', '--oneline', `${COMMIT}..HEAD`] : ['log', '--oneline', `-${ULTIMOS}`];
  const out = git(...args).split('\n').filter(Boolean);
  return out.map((l) => {
    const [sha, ...resto] = l.split(' ');
    return { sha: sha.slice(0, 9), asunto: resto.join(' ') };
  });
}

function rojosDelReport() {
  if (!existsSync(REPORTE)) return { hay: false, rojos: [], mtime: 0 };
  const mtime = statSync(REPORTE).mtimeMs;
  const r = JSON.parse(readFileSync(REPORTE, 'utf8'));
  const rojos = (r.resultados ?? [])
    .filter((x) => !x.ok && x.nivel === 'error')
    .map((x) => ({ archivo: x.archivo, nombre: x.nombre, error: String(x.error ?? '').slice(0, 200) }));
  return { hay: true, rojos, mtime };
}

/** Un rojo cuyo fichero de test se tocó DESPUÉS del reporte: el autor ya lo arregló. */
function rojosObsoletos(rojos, mtimeReport) {
  const out = [];
  for (const r of rojos) {
    const p = join(REPO, r.archivo);
    if (!existsSync(p)) {
      out.push({ ...r, motivo: 'el fichero de prueba ya no existe (borrado o movido)' });
      continue;
    }
    if (statSync(p).mtimeMs > mtimeReport) {
      out.push({ ...r, motivo: 'el fichero de prueba se modificó DESPUÉS del reporte: el rojo está obsoleto' });
    }
  }
  return out;
}

/** Los md versionados que no están en INDICE.md (el guardián `indice-md` I1). */
function mdSinIndexar() {
  if (!existsSync(INDICE)) return { sinIndexar: [], indexFalta: true };
  const indice = readFileSync(INDICE, 'utf8');
  const mds = versionados((r) => r.endsWith('.md') && !r.startsWith('dist/') && !r.startsWith('WT/'));
  const sinIndexar = mds.filter((r) => !indice.includes(r) && !indice.includes(relative(REPO, join(REPO, r)).split(sep).join('/')));
  return { sinIndexar, indexFalta: false };
}

/** Los md versionados que nombran una carpeta local (W-HERM-01). */
function mdWithRouteLocal() {
  const out = [];
  for (const r of versionados((x) => x.endsWith('.md') && !x.startsWith('dist/'))) {
    const text = readFileSync(join(REPO, r), 'utf8');
    text.split('\n').forEach((linea, i) => {
      for (const m of linea.matchAll(ROUTE_LOCAL)) out.push({ fichero: r, linea: i + 1, route: m[0] });
    });
  }
  return out;
}

const notices = [];
if (!existsSync(join(REPO, '.git'))) notices.push('el repo no parece un repositorio git');
if (!existsSync(REPORTE)) notices.push(`sin reporte en ${relative(REPO, REPORTE)}: corre el gate antes de diagnosticar`);

const reporte = rojosDelReport();
const obsoletos = reporte.hay ? rojosObsoletos(reporte.rojos, reporte.mtime) : [];
const idx = mdSinIndexar();
const routes = mdWithRouteLocal();

const salida = {
  ok: notices.length === 0,
  codigo: notices.length ? 2 : 0,
  repo: REPO,
  commits: commits(),
  reporte: { existe: reporte.hay, mtime: reporte.hay ? new Date(reporte.mtime).toISOString() : null },
  rojos_actuales: reporte.rojos,
  rojos_obsoletos: obsoletos,
  md_sin_indexar: idx.sinIndexar,
  md_with_route_local: routes,
  notices,
};
if (salida.ok && (obsoletos.length || idx.sinIndexar.length || routes.length)) salida.codigo = 1;
console.log(JSON.stringify(salida, null, 2));
process.exit(salida.codigo);
