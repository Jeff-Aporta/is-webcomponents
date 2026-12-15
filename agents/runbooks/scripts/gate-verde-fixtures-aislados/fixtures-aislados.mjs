#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * fixtures-aislados.mjs — busca las pruebas que comparten un TEMPORAL FIJO en `.tmp/`.
 *
 * QUE HACE:
 *   1. Recorre `agents/tests/` (y `agents/scripts/`) buscando rutas fijas de fixture: `join(RAIZ, '.tmp', '<algo>')`
 *      o `'.tmp/<algo>/...'` en un import o en una constante.
 *   2. Las marca como **COLISIÓN** si dos o más ficheros usan el MISMO `<algo>`, o si el fichero usa
 *      un temporal fijo sin `mkdtempSync` (el temporal se pisa entre dos gates en paralelo: una app que
 *      se borra mientras la otra la lee → «ENOTEMPTY: directory not empty, rm» / «ENOENT» / «Unexpected
 *      end of JSON input»).
 *   3. Indica el arreglo: `mkdtempSync(join(RAIZ, '.tmp', '<algo>-'))` + `after()` para borrar.
 *
 * USO:  node fixtures-aislados.mjs [--repo=<ruta>] [--simular]
 * SALIDA: JSON por stdout. Codigos: 0 ok (nada que arreglar) · 1 hay colisiones · 2 datos invalidos.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const repo = arg('repo') ?? process.cwd();
const simular = argv.includes('--simular');

const out = {
  ok: false,
  codigo: 1,
  repo,
  colisiones: [],
  fijos: [],
  aviso: 'Un temporal PROPIO por corrida (mkdtempSync) evita que dos gates en paralelo se pisen.',
};

if (!existsSync(repo)) {
  out.codigo = 2;
  out.motivo = `no existe el repo ${repo}`;
  console.log(JSON.stringify(out, null, 2));
  process.exit(2);
}

/** Ficheros de código que pueden tener un fixture temporal (sin worktrees ni carpetas ocultas). */
function codigoDe(dir, acc = []) {
  let entradas;
  try {
    entradas = readdirSync(dir, { withFileTypes: true });
  } catch { return acc; }
  for (const e of entradas) {
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.name === 'WT') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      codigoDe(p, acc);
      continue;
    }
    if (!/\.(ts|mjs|js|mts)$/.test(e.name)) continue;
    if (/\.test\.ts$/.test(e.name)) acc.push(p);
  }
  return acc;
}

/** ¿Usa `mkdtempSync` (temporal propio)? */
const usaMkdtemp = (txt) => /mkdtempSync/.test(txt);

/** Código sin comentarios, cadenas ni literales de regex (para no pescar menciones en prosa). */
function soloCodigo(txt) {
  return txt
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/.*$/gm, '$1 ')
    .replace(/\/(?![/*])(?:\\.|\[(?:[^\]\\]|\\.)*\]|[^/\\\n])+\/[gimsuy]*/g, ' REGLex ')
    .replace(/`(?:[^`\\]|\\.)*`/g, '""')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
}

/** Nombres de fixture fijos bajo `.tmp/`: `'.tmp', 'nombre'` o `'.tmp/nombre'`. */
function temporalesDe(txt) {
  const codigo = soloCodigo(txt);
  const salida = new Set();
  for (const m of codigo.matchAll(/\.tmp['"`]\s*,\s*['"`]([A-Za-z0-9._-]+)['"`]/g)) salida.add(m[1]);
  for (const m of codigo.matchAll(/\.tmp\/([A-Za-z0-9._-]+)/g)) salida.add(m[1]);
  return [...salida];
}

const usos = new Map();
for (const abs of codigoDe(repo)) {
  const txt = readFileSync(abs, 'utf8');
  const nombres = temporalesDe(txt);
  if (!nombres.length) continue;
  const rel = relative(repo, abs).replaceAll('\\', '/');
  const propio = usaMkdtemp(txt);
  for (const n of nombres) {
    if (!usos.has(n)) usos.set(n, []);
    usos.get(n).push({ fichero: rel, propio });
    if (!propio) out.fijos.push({ temporal: n, fichero: rel });
  }
}

for (const [temporal, ficheros] of usos) {
  if (ficheros.length > 1) {
    out.colisiones.push({
      temporal,
      ficheros: ficheros.map((f) => f.fichero),
      arreglo: `mkdtempSync(join(RAIZ, '.tmp', '${temporal}-')) en cada fichero + after(() => rmSync(BASE, …))`,
    });
  }
}

if (!out.colisiones.length && !out.fijos.length) {
  out.ok = true;
  out.codigo = 0;
  out.motivo = 'ninguna prueba usa un temporal fijo bajo .tmp/';
}
console.log(JSON.stringify(out, null, 2));
process.exit(simular ? 0 : out.codigo);
