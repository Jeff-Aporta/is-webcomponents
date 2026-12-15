#!/usr/bin/env node
// @contexto INDICE.md · agents/scripts/README.md
// @ts-check
/**
 * inventario-pruebas-borradas.mjs — el INVENTARIO de las pruebas que el repo borró (y su guardián).
 *
 * El caso que lo motiva: el commit `b61a072` ("los dominios de interfaz salen del núcleo a la LIB
 * `iswc-ui-kit`") borró 336 ficheros de prueba (49.735 líneas) sin dejar constancia de a dónde
 * migraron. La auditoría lo marcaría como rojo (§6 M3: "si un diff borra un `*.test.*`, el informe
 * debe listar a dónde migró cada prueba; si no, rojo") y con razón: borrar pruebas sin inventario
 * es perder cobertura en silencio.
 *
 * Este script hace tres cosas:
 *
 *   1. RECORRER el historial y listar cada fichero de prueba BORRADO (ruta, commit, fecha y
 *      líneas borradas). Un renombrado NO es un borrado: el detector de renombres de git lo
 *      descarta (`--diff-filter=D` con detección de renombres activa).
 *   2. VERDICTO: para cada fichero borrado, busca un equivalente (el mismo nombre de base sin
 *      extensión) en el árbol actual del kit o en la LIB `iswc-ui-kit` (el manifiesto
 *      `inventario-pruebas-borradas.lib.json`): `MIGRADO` si lo hay, `NO_MIGRADO` si no.
 *   3. DOCUMENTAR: escribe (o comprueba) `agents/runbooks/pruebas-borradas.md` con el inventario.
 *
 * El script es IDEMPOTENTE (escribir dos veces da el mismo fichero) y DETERMINISTA (el mismo
 * historial da siempre el mismo inventario: todo va ordenado).
 *
 * Uso:
 *   node agents/scripts/inventario-pruebas-borradas.mjs --ayuda
 *   node agents/scripts/inventario-pruebas-borradas.mjs --json            # el inventario por stdout
 *   node agents/scripts/inventario-pruebas-borradas.mjs --escribir         # regenera el documento
 *   node agents/scripts/inventario-pruebas-borradas.mjs --verificar        # ¿el documento está al día?
 *   node agents/scripts/inventario-pruebas-borradas.mjs --refrescar-lib --lib=<ruta>
 *
 * Salida: 0 ok · 1 error (el inventario está desfasado) · 2 datos inválidos (no se puede leer).
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** La raíz del repo (el script vive en `agents/scripts/`). */
export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** El documento con el inventario. */
export const RUTA_DOC = 'agents/runbooks/pruebas-borradas.md';

/** El manifiesto con el árbol de pruebas de la LIB (se regenera con `--refrescar-lib`). */
export const RUTA_LIB = 'agents/scripts/inventario-pruebas-borradas.lib.json';

/** La LIB a la que migraron los dominios de interfaz. */
export const LIB_ID = 'iswc-ui-kit';

/** Los `pathspec` con los que se barren las pruebas del historial (todo menos `dist/`, que es build). */
export const PATHSPECS = [
  ':(glob)**/*.test.ts',
  ':(glob)**/*.test.mjs',
  ':(glob)**/*.test.js',
  ':(glob)**/*.spec.ts',
  ':(glob)**/*.spec.mjs',
  ':(glob)**/*.spec.js',
  ':(glob)**/_testing/**',
  ':(glob)tests/**',
  ':(glob)agents/tests/**',
  ':(exclude)dist/**',
];

/**
 * ¿Esta ruta es una prueba (o el soporte de una prueba)?
 *
 * - `*.test.*` y `*.spec.*`: el fichero de prueba de verdad.
 * - `_testing/` (una carpeta): el soporte de la demo (harness, runner, fixtures).
 * - `tests/**` y `agents/tests/**`: el árbol de pruebas del repo (y sus ayudantes).
 * - `dist/**` NO cuenta: son artefactos del build, no fuentes.
 *
 * @param {string} ruta
 * @returns {boolean}
 */
export function esFicheroDePrueba(ruta) {
  if (!ruta) return false;
  if (ruta.startsWith('dist/')) return false;
  if (ruta.endsWith('.md')) return false;
  if (/\.(test|spec)\.(ts|mts|cts|mjs|cjs|js|jsx|tsx)$/.test(basename(ruta))) return true;
  if (ruta.includes('/_testing/')) return true;
  if (ruta.startsWith('tests/')) return true;
  if (ruta.startsWith('agents/tests/')) return true;
  return false;
}

/**
 * Los nombres GENÉRICOS: un `harness.mjs` no es el mismo fichero que otro `harness.mjs`, así que
 * no sirven para decir que una prueba migró. Un equivalente solo cuenta si su nombre identifica
 * al fichero (`button.test` sí; `harness` no).
 */
export const NOMBRES_GENERICOS = new Set([
  'harness', 'run', 'index', 'main', 'setup', 'teardown', 'util', 'utils', 'helper', 'helpers',
  'common', 'shared', 'lib', 'libs', 'fixture', 'fixtures', 'data', 'server', 'client', 'env',
  'config', 'constants', 'types', 'schemas', 'test', 'tests', 'spec', 'specs',
  'readme', 'changelog', 'license', 'makefile', 'dockerfile',
]);

/**
 * La CLAVE de equivalencia de un fichero: su nombre sin extensión (`button.test.mjs` y
 * `button.test.ts` son la MISMA prueba, escrita en otro lenguaje).
 *
 * @param {string} ruta
 * @returns {string}
 */
export function claveDeEquivalente(ruta) {
  const base = basename(ruta);
  const punto = base.lastIndexOf('.');
  if (punto <= 0) return base;
  return base.slice(0, punto);
}

/**
 * ¿Ese nombre base identifica a un fichero (y no es un nombre genérico)?
 *
 * @param {string} clave
 * @returns {boolean}
 */
export function esNombreIdentificable(clave) {
  if (!clave) return false;
  if (NOMBRES_GENERICOS.has(clave)) return false;
  return true;
}

/**
 * Indexa una lista de rutas por clave de equivalencia.
 *
 * @param {string[]} rutas
 * @returns {Map<string, string[]>} clave -> rutas (ordenadas).
 */
export function indexarPorClave(rutas) {
  /** @type {Map<string, string[]>} */
  const mapa = new Map();
  for (const r of rutas) {
    const clave = claveDeEquivalente(r);
    const lista = mapa.get(clave) ?? [];
    lista.push(r);
    mapa.set(clave, lista);
  }
  for (const lista of mapa.values()) lista.sort();
  return mapa;
}

/**
 * El veredicto de un fichero borrado: `MIGRADO` si hay un equivalente vivo (en el kit o en la LIB),
 * `NO_MIGRADO` si no. Se anota de dónde viene el equivalente.
 *
 * @param {string} ruta - El fichero borrado.
 * @param {Map<string, string[]>} kit - Equivalentes del árbol del kit.
 * @param {Map<string, string[]>} lib - Equivalentes del árbol de la LIB.
 * @returns {{estado: 'MIGRADO'|'NO_MIGRADO', equivalente: string, origen: 'kit'|'lib'|'ninguno'}}
 */
export function calcularVeredicto(ruta, kit, lib) {
  const clave = claveDeEquivalente(ruta);
  if (!esNombreIdentificable(clave)) return { estado: 'NO_MIGRADO', equivalente: '', origen: 'ninguno' };
  const enKit = kit.get(clave) ?? [];
  const enLib = lib.get(clave) ?? [];
  if (enKit.length) return { estado: 'MIGRADO', equivalente: enKit[0], origen: 'kit' };
  if (enLib.length) return { estado: 'MIGRADO', equivalente: enLib[0], origen: 'lib' };
  return { estado: 'NO_MIGRADO', equivalente: '', origen: 'ninguno' };
}

/**
 * Ejecuta git en la raíz del repo y devuelve su salida.
 *
 * @param {string} raiz
 * @param {string[]} args
 * @returns {string}
 */
export function git(raiz, args) {
  try {
    return execFileSync('git', args, {
      cwd: raiz,
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (e) {
    const fallo = /** @type {{stdout?: string, message?: string}} */ (e);
    const salida = String(fallo.stdout ?? '');
    if (salida) return salida;
    throw new Error('git ' + args.join(' ') + ' fallo: ' + String(fallo.message ?? e));
  }
}

/**
 * Las líneas de cada fichero borrado (las del fichero tal como estaba en el commit anterior).
 *
 * Se cuentan con UN `git cat-file --batch`: se le pide el blob de cada fichero (en el primer
 * padre del commit que lo borró) y se cuentan sus saltos de línea. Es lo mismo que dice el
 * `--numstat` de git, pero en un solo proceso.
 *
 * @param {string} raiz
 * @param {{ruta: string, commit: string}[]} entradas
 * @returns {Map<string, number>} ruta -> líneas.
 */
export function contarLineasDeBorrados(raiz, entradas) {
  /** @type {Map<string, number>} */
  const lineas = new Map();
  if (!entradas.length) return lineas;
  const consultas = entradas.map((e) => e.commit + '^:' + e.ruta);
  const proceso = spawnSync('git', ['cat-file', '--batch'], {
    cwd: raiz,
    input: consultas.join('\n') + '\n',
    maxBuffer: 1 << 28,
  });
  const buf = /** @type {Buffer} */ (proceso.stdout ?? Buffer.alloc(0));
  let pos = 0;
  for (let i = 0; i < entradas.length; i++) {
    const fin = buf.indexOf(10, pos);
    if (fin < 0) break;
    const cabecera = buf.toString('utf8', pos, fin);
    pos = fin + 1;
    const partes = cabecera.split(' ');
    const tamano = Number(partes[2]);
    if (!Number.isFinite(tamano) || tamano < 0) continue;
    let n = 0;
    for (let k = pos; k < pos + tamano; k++) {
      if (buf[k] === 10) n++;
    }
    if (tamano > 0 && buf[pos + tamano - 1] !== 10) n++;
    pos += tamano + 1;
    lineas.set(entradas[i].ruta, n);
  }
  return lineas;
}

/**
 * Los ficheros de prueba BORRADOS por el historial, con su commit y sus líneas.
 *
 * El escaneo es de dos tiempos: `git log --diff-filter=D --name-only` (rápido) da las rutas, y
 * `git cat-file --batch` da las líneas borradas. Un renombrado no aparece: git lo clasifica
 * como `R` y `--diff-filter=D` lo deja fuera.
 *
 * @param {string} raiz
 * @returns {{ruta: string, commit: string, fecha: string, asunto: string, lineas: number}[]}
 */
export function leerBorradasDePruebas(raiz) {
  const salida = git(raiz, [
    'log',
    '--diff-filter=D',
    '--name-only',
    '--format=%x00C %H %ad %s',
    '--date=short',
    '--',
    ...PATHSPECS,
  ]);
  /** @type {{ruta: string, commit: string, fecha: string, asunto: string, lineas: number}[]} */
  const borradas = [];
  /** @type {{commit: string, fecha: string, asunto: string, rutas: string[]}[]} */
  const commits = [];
  for (const trozo of salida.split('\0')) {
    if (!trozo.trim()) continue;
    const lineas = trozo.split('\n');
    const cabecera = lineas[0].trim();
    if (!cabecera.startsWith('C ')) continue;
    const partes = cabecera.slice(2).split(' ');
    const commit = partes[0] ?? '';
    const fecha = partes[1] ?? '';
    const asunto = partes.slice(2).join(' ');
    const rutas = lineas.slice(1).map((l) => l.trim()).filter((l) => l && esFicheroDePrueba(l));
    if (!rutas.length) continue;
    commits.push({ commit, fecha, asunto, rutas });
  }
  /** @type {{ruta: string, commit: string}[]} */
  const planas = [];
  for (const c of commits) {
    for (const ruta of c.rutas) planas.push({ ruta, commit: c.commit });
  }
  const lineas = contarLineasDeBorrados(raiz, planas);
  for (const c of commits) {
    for (const ruta of c.rutas) {
      borradas.push({
        ruta,
        commit: c.commit,
        fecha: c.fecha,
        asunto: c.asunto,
        lineas: lineas.get(ruta) ?? 0,
      });
    }
  }
  borradas.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.commit.localeCompare(b.commit) || a.ruta.localeCompare(b.ruta));
  return borradas;
}

/**
 * Los ficheros VIVOS del kit (el árbol actual, sin `dist/`).
 *
 * @param {string} raiz
 * @returns {string[]}
 */
export function leerArbolKit(raiz) {
  const salida = git(raiz, ['ls-files']);
  return salida.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('dist/'));
}

/**
 * El pin de la LIB que registra el repo (`agents/scripts/plugins.json`): el SHA de lo publicado.
 *
 * @param {string} raiz
 * @returns {string}
 */
export function leerPinLib(raiz) {
  const ruta = join(raiz, 'agents', 'scripts', 'plugins.json');
  if (!existsSync(ruta)) return '';
  const datos = JSON.parse(readFileSync(ruta, 'utf8'));
  const plugins = Array.isArray(datos.plugins) ? datos.plugins : [];
  for (const p of plugins) {
    if (p && p.app === LIB_ID && typeof p.sha === 'string') return p.sha;
  }
  return '';
}

/**
 * El manifiesto de la LIB (sus ficheros de prueba en el SHA pineado).
 *
 * @param {string} raiz
 * @returns {{repo: string, rama: string, sha: string, pruebas: string[]}}
 */
export function leerManifiestoLib(raiz) {
  const ruta = join(raiz, 'agents', 'scripts', 'inventario-pruebas-borradas.lib.json');
  if (!existsSync(ruta)) return { repo: '', rama: '', sha: '', pruebas: [] };
  const datos = JSON.parse(readFileSync(ruta, 'utf8'));
  const pruebas = Array.isArray(datos.pruebas) ? datos.pruebas : [];
  return {
    repo: typeof datos.repo === 'string' ? datos.repo : '',
    rama: typeof datos.rama === 'string' ? datos.rama : '',
    sha: typeof datos.sha === 'string' ? datos.sha : '',
    pruebas: pruebas.filter((p) => typeof p === 'string').sort(),
  };
}

/**
 * El inventario completo: las pruebas borradas con su veredicto, y el resumen por commit.
 *
 * @param {{ruta: string, commit: string, fecha: string, asunto: string, lineas: number}[]} borradas
 * @param {string[]} arbolKit
 * @param {string[]} arbolLib
 * @returns {{entradas: {ruta: string, commit: string, fecha: string, asunto: string, lineas: number, estado: string, equivalente: string, origen: string}[], resumen: {commit: string, fecha: string, asunto: string, ficheros: number, lineas: number, migrados: number, noMigrados: number}[]}}
 */
export function construirInventario(borradas, arbolKit, arbolLib) {
  const kit = indexarPorClave(arbolKit);
  const lib = indexarPorClave(arbolLib);
  const entradas = borradas.map((b) => {
    const v = calcularVeredicto(b.ruta, kit, lib);
    return { ...b, estado: v.estado, equivalente: v.equivalente, origen: v.origen };
  });
  /** @type {Map<string, {commit: string, fecha: string, asunto: string, ficheros: number, lineas: number, migrados: number, noMigrados: number}>} */
  const porCommit = new Map();
  for (const e of entradas) {
    const c = porCommit.get(e.commit) ?? {
      commit: e.commit,
      fecha: e.fecha,
      asunto: e.asunto,
      ficheros: 0,
      lineas: 0,
      migrados: 0,
      noMigrados: 0,
    };
    c.ficheros++;
    c.lineas += e.lineas;
    if (e.estado === 'MIGRADO') c.migrados++;
    else c.noMigrados++;
    porCommit.set(e.commit, c);
  }
  const resumen = [...porCommit.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.commit.localeCompare(b.commit));
  return { entradas, resumen };
}

/**
 * El inventario en Markdown (el documento que se versiona).
 *
 * @param {{entradas: {ruta: string, commit: string, fecha: string, asunto: string, lineas: number, estado: string, equivalente: string, origen: string}[], resumen: {commit: string, fecha: string, asunto: string, ficheros: number, lineas: number, migrados: number, noMigrados: number}[]}} inventario
 * @param {{repo: string, rama: string, sha: string, pruebas: string[]}} manifiestoLib
 * @param {string} pinLib
 * @returns {string}
 */
export function inventarioAMd(inventario, manifiestoLib, pinLib) {
  const { entradas, resumen } = inventario;
  const totalFicheros = entradas.length;
  const totalLineas = entradas.reduce((n, e) => n + e.lineas, 0);
  const migrados = entradas.filter((e) => e.estado === 'MIGRADO').length;
  const noMigrados = totalFicheros - migrados;
  const md = [];
  md.push('---');
  md.push('title: Pruebas borradas — el inventario y su guardián');
  md.push('Estado: vigente');
  md.push('Autor: Jeff Aporta');
  md.push('tags: [iswc-base, runbooks, pruebas]');
  md.push('aliases: [pruebas-borradas]');
  md.push('---');
  md.push('');
  md.push('# Pruebas borradas — el inventario y su guardián');
  md.push('');
  md.push('> Generado por `agents/scripts/inventario-pruebas-borradas.mjs`. **No se edita a mano:**');
  md.push('> el guardián `agents/tests/gobernanza/pruebas-borradas.test.ts` lo compara con el');
  md.push('> historial y sale en ROJO si el documento y el repo dejan de cuadrar.');
  md.push('');
  md.push('## 1. Qué es esto');
  md.push('');
  md.push('Borrar una prueba sin decir a dónde fue es perder cobertura en silencio. Este documento es');
  md.push('el inventario de TODO lo que el repo borró: cada fichero de prueba que desapareció, en qué');
  md.push('commit y con cuántas líneas, y si su equivalente vive hoy en el kit o en la LIB.');
  md.push('');
  md.push('- **Qué se borró**: ' + String(totalFicheros) + ' ficheros de prueba, ' + String(totalLineas) + ' líneas, en ' + String(resumen.length) + ' commits.');
  md.push('- **Migrado**: ' + String(migrados) + ' (hay un fichero vivo con el mismo nombre de base).');
  md.push('- **NO_MIGRADO**: ' + String(noMigrados) + ' (no hay equivalente: la cobertura se perdió con el fichero).');
  md.push('');
  md.push('## 2. El caso grande: `b61a072` y su hijo `3226cd01`');
  md.push('');
  const casoB61 = entradas.filter((e) => e.commit.startsWith('b61a072'));
  const caso3226 = entradas.filter((e) => e.commit.startsWith('3226cd01'));
  const helpersB61 = casoB61.filter((e) => e.ruta.startsWith('tests/_shared/'));
  const pruebasB61 = casoB61.filter((e) => !e.ruta.startsWith('tests/_shared/'));
  const dePrueba = pruebasB61.filter((e) => /\.test\.(mjs|ts|js)$/.test(e.ruta));
  const harnesses = pruebasB61.filter((e) => e.ruta.endsWith('harness.mjs'));
  const runners = pruebasB61.filter((e) => e.ruta.endsWith('run.mjs'));
  const sum = (lista) => lista.reduce((n, e) => n + e.lineas, 0);
  md.push('El commit `b61a072` ("los dominios de interfaz salen del núcleo a la LIB `iswc-ui-kit`",');
  md.push('2026-12-05) borró **' + String(pruebasB61.length) + ' ficheros de prueba** (' + String(dePrueba.length) + ' `*.test.mjs`/`*.test.ts` + ' + String(harnesses.length) + ' `harness.mjs`');
  md.push('+ ' + String(runners.length) + ' `run.mjs`), **' + String(sum(pruebasB61)) + ' líneas**, más **' + String(helpersB61.length) + ' ayudantes compartidos** de `tests/_shared/`');
  md.push('(' + String(sum(helpersB61)) + ' líneas; el séptimo, `alias.ts`, se movió, no se borró).');
  md.push('Su hijo `3226cd01` borró además **' + String(caso3226.length) + ' fichero de prueba** (' + String(sum(caso3226)) + ' líneas).');
  md.push('Entre los dos se llevaron las pruebas de navegador del núcleo:');
  md.push('');
  md.push('- `tests/navegador/scrollspy-restore.test.ts` (-461 líneas)');
  md.push('- `tests/navegador/velo-modal.test.ts` (-21 líneas)');
  md.push('- `tests/navegador/slots-pg-contract.test.ts` (-143 líneas, lo borró `3226cd01`)');
  md.push('- y **todas** las pruebas de `demos/**/_testing/**` (los `*.test.mjs` y los `*.stagehand.test.mjs` de cada demo).');
  md.push('');
  md.push('**Por qué no se repusieron aquí**: los componentes que esas pruebas probaban ya no viven en');
  md.push('este repo. Salieron a la LIB `iswc-ui-kit` (protocolo 17): el núcleo publica los tags de');
  md.push('interfación por el loader de plugins, no por su propio `src/`. Reponer las pruebas aquí');
  md.push('no compila: no hay nada que probar.');
  md.push('');
  md.push('**Y por qué no se migraron allí**: la LIB `iswc-ui-kit` sí tiene hoy su propio árbol de');
  md.push('pruebas (`agents/tests/`, ' + String(manifiestoLib.pruebas.length) + ' ficheros en el SHA `' + manifiestoLib.sha + '`),');
  md.push('pero **no hay equivalencia 1:1** con las borradas: el inventario de este documento lo dice');
  md.push('fichero a fichero. Lo que falta en la LIB son las pruebas de navegador que el núcleo se');
  md.push('dejó al migrar (`scrollspy-restore`, `velo-modal`, `slots-pg-contract` y las de cada demo).');
  md.push('');
  md.push('**Lo que queda pendiente (en la LIB, no aquí)**:');
  md.push('');
  md.push('1. Portar a la LIB las pruebas de navegador borradas (`scrollspy-restore`, `velo-modal`,');
  md.push('   `slots-pg-contract`) como pruebas e2e de la LIB.');
  md.push('2. Cubrir con pruebas las demos que la LIB publica y cuyos contratos hoy no tienen prueba propia.');
  md.push('3. Al mover un dominio del núcleo a una LIB, el commit que lo mueve deja la lista de las');
  md.push('   pruebas que se van y su destino (esta tabla es esa lista).');
  md.push('');
  md.push('## 3. La LIB de destino');
  md.push('');
  md.push('- Repositorio: `' + manifiestoLib.repo + '` (rama `' + manifiestoLib.rama + '`).');
  md.push('- SHA pineado en el repo: `' + pinLib + '`.');
  md.push('- Manifiesto con su árbol de pruebas: `agents/scripts/inventario-pruebas-borradas.lib.json` (' + String(manifiestoLib.pruebas.length) + ' ficheros).');
  md.push('');
  md.push('Se refresca con el checkout local de la LIB:');
  md.push('');
  md.push('```bash');
  md.push('node agents/scripts/inventario-pruebas-borradas.mjs --refrescar-lib --lib=<ruta del checkout de la LIB>');
  md.push('node agents/scripts/inventario-pruebas-borradas.mjs --escribir');
  md.push('```');
  md.push('');
  md.push('## 4. Resumen por commit');
  md.push('');
  md.push('| Commit | Fecha | Ficheros | Líneas | Migrados | NO_MIGRADOS | Asunto |');
  md.push('|---|---|---|---|---|---|---|');
  for (const c of resumen) {
    md.push('| `' + c.commit.slice(0, 8) + '` | ' + c.fecha + ' | ' + String(c.ficheros) + ' | ' + String(c.lineas) + ' | ' + String(c.migrados) + ' | ' + String(c.noMigrados) + ' | ' + c.asunto + ' |');
  }
  md.push('');
  md.push('## 5. El inventario fichero a fichero');
  md.push('');
  md.push('| # | Fichero borrado | Commit | Fecha | Líneas | Estado | Equivalente |');
  md.push('|---|---|---|---|---|---|---|');
  entradas.forEach((e, i) => {
    const equiv = e.equivalente ? '`' + e.equivalente + '` (' + e.origen + ')' : '—';
    md.push('| ' + String(i + 1) + ' | `' + e.ruta + '` | `' + e.commit.slice(0, 8) + '` | ' + e.fecha + ' | ' + String(e.lineas) + ' | ' + e.estado + ' | ' + equiv + ' |');
  });
  md.push('');
  md.push('## 6. Cómo se regenera y cómo se verifica');
  md.push('');
  md.push('```bash');
  md.push('# el inventario, por pantalla (JSON)');
  md.push('node agents/scripts/inventario-pruebas-borradas.mjs --json');
  md.push('# ¿el documento está al día con el historial? (código 1 = desfasado)');
  md.push('node agents/scripts/inventario-pruebas-borradas.mjs --verificar');
  md.push('# regenerar el documento');
  md.push('node agents/scripts/inventario-pruebas-borradas.mjs --escribir');
  md.push('```');
  md.push('');
  md.push('## 7. El guardián');
  md.push('');
  md.push('`agents/tests/gobernanza/pruebas-borradas.test.ts` (en `deno task test`):');
  md.push('');
  md.push('1. **Rojo** si el historial borró un fichero de prueba que no está en este inventario.');
  md.push('2. **Rojo** si este inventario menciona un fichero que el historial no puede justificar.');
  md.push('3. **Rojo** si el veredicto (MIGRADO / NO_MIGRADO) de una fila ya no es el de verdad.');
  md.push('4. **Rojo** si el manifiesto de la LIB está viejo (su SHA no es el pin que registra el repo).');
  md.push('');
  md.push('Con eso, borrar pruebas sin registrarlas sale en rojo en el gate.');
  md.push('');
  return md.join('\n');
}

/**
 * Lee el inventario de un documento Markdown (la tabla de la sección 5).
 *
 * @param {string} md
 * @returns {{ruta: string, commit: string, fecha: string, lineas: number, estado: string, equivalente: string}[]}
 */
export function mdAInventario(md) {
  /** @type {{ruta: string, commit: string, fecha: string, lineas: number, estado: string, equivalente: string}[]} */
  const filas = [];
  for (const linea of md.split('\n')) {
    if (!linea.startsWith('| ')) continue;
    const celdas = linea.split('|').slice(1, -1).map((c) => c.trim());
    if (celdas.length < 7) continue;
    if (celdas[5] !== 'MIGRADO' && celdas[5] !== 'NO_MIGRADO') continue;
    const ruta = celdas[1].replace(/^`/, '').replace(/`$/, '');
    const commit = celdas[2].replace(/^`/, '').replace(/`$/, '');
    const fecha = celdas[3];
    const lineas = Number(celdas[4]);
    const estado = celdas[5];
    const equivalente = celdas[6] === '—' ? '' : celdas[6].replace(/^`/, '').replace(/`.*$/, '');
    filas.push({ ruta, commit, fecha, lineas, estado, equivalente });
  }
  return filas;
}

/**
 * Compara el inventario de un documento con el inventario recalculado.
 *
 * @param {{ruta: string, commit: string, fecha: string, lineas: number, estado: string, equivalente: string}[]} filas
 * @param {{entradas: {ruta: string, commit: string, fecha: string, lineas: number, estado: string, equivalente: string}[]}} inventario
 * @returns {{faltan: string[], sobran: string[], veredictos: string[], lineas: string[]}}
 */
export function compararInventarios(filas, inventario) {
  const porRuta = new Map(filas.map((f) => [f.ruta, f]));
  const calculadas = new Map(inventario.entradas.map((e) => [e.ruta, e]));
  const faltan = [];
  const sobran = [];
  const veredictos = [];
  const lineas = [];
  for (const e of inventario.entradas) {
    const f = porRuta.get(e.ruta);
    if (!f) {
      faltan.push(e.ruta + ' (' + e.commit.slice(0, 8) + ')');
      continue;
    }
    if (f.estado !== e.estado) veredictos.push(e.ruta + ': dice ' + f.estado + ' y es ' + e.estado);
    if (f.commit.slice(0, 8) !== e.commit.slice(0, 8)) veredictos.push(e.ruta + ': dice el commit ' + f.commit + ' y es ' + e.commit.slice(0, 8));
    if (f.lineas !== e.lineas) lineas.push(e.ruta + ': dice ' + f.lineas + ' líneas y son ' + e.lineas);
  }
  for (const f of filas) {
    if (!calculadas.has(f.ruta)) sobran.push(f.ruta);
  }
  return { faltan, sobran, veredictos, lineas };
}

// -----------------------------------------------------------------------------------------
// CLI
// -----------------------------------------------------------------------------------------

/** El AYUDA del script. */
const AYUDA = [
  'inventario-pruebas-borradas.mjs — el inventario de las pruebas borradas del repo',
  '',
  '  --ayuda            esta ayuda',
  '  --json             el inventario por stdout (JSON)',
  '  --escribir        regenera ' + RUTA_DOC,
  '  --verificar       comprueba que el documento está al día (código 1 si no)',
  '  --refrescar-lib   regenera ' + RUTA_LIB + ' (necesita --lib)',
  '  --lib=<ruta>      checkout local de la LIB ' + LIB_ID,
  '',
  'Salida: 0 ok · 1 error · 2 datos inválidos',
].join('\n');

/**
 * Una clave de configuración de git de otro repo ('' si no existe).
 *
 * @param {string} raiz
 * @param {string} clave
 * @returns {string}
 */
export function gitConfig(raiz, clave) {
  try {
    return execFileSync('git', ['config', '--get', clave], {
      cwd: raiz,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

/**
 * Refresca el manifiesto de la LIB (sus ficheros de prueba en el SHA pineado).
 *
 * @param {string} raiz
 * @param {string} rutaLib
 * @returns {{repo: string, rama: string, sha: string, pruebas: string[]}}
 */
export function refrescarManifiestoLib(raiz, rutaLib) {
  const sha = leerPinLib(raiz);
  if (!sha) throw new Error('el repo no registra el pin de la LIB ' + LIB_ID + ' (agents/scripts/plugins.json)');
  if (!existsSync(rutaLib)) throw new Error('no hay checkout de la LIB en ' + rutaLib);
  const salida = execFileSync('git', ['ls-tree', '-r', '--name-only', sha], {
    cwd: rutaLib,
    encoding: 'utf8',
    maxBuffer: 1 << 28,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const pruebas = salida.split('\n').map((l) => l.trim()).filter((l) => l && esFicheroDePrueba(l)).sort();
  const remoto = gitConfig(rutaLib, 'remote.origin.url');
  const repo = remoto.replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/');
  const rama = gitConfig(rutaLib, 'remote.origin.head').replace('refs/heads/', '') || 'main';
  const manifiesto = { repo, rama, sha, pruebas };
  writeFileSync(join(raiz, 'agents', 'scripts', 'inventario-pruebas-borradas.lib.json'), JSON.stringify(manifiesto, null, 2) + '\n', 'utf8');
  return manifiesto;
}

/** El CLI del script. */
export function correrCli(argv) {
  const opciones = ['--json', '--escribir', '--verificar', '--refrescar-lib'];
  if (argv.includes('--ayuda') || !argv.some((a) => opciones.includes(a))) {
    console.log(AYUDA);
    return 0;
  }
  const raiz = process.cwd();
  const lib = argv.find((a) => a.startsWith('--lib='))?.slice('--lib='.length) ?? '';
  try {
    if (argv.includes('--refrescar-lib')) {
      if (!lib) {
        console.error('inventario-pruebas-borradas: --refrescar-lib necesita --lib=<ruta del checkout de la LIB>');
        return 2;
      }
      const manifiesto = refrescarManifiestoLib(raiz, lib);
      console.log('manifiesto de la LIB escrito: ' + manifiesto.pruebas.length + ' ficheros de prueba en ' + manifiesto.sha);
      return 0;
    }
    const borradas = leerBorradasDePruebas(raiz);
    const arbolKit = leerArbolKit(raiz);
    const manifiestoLib = leerManifiestoLib(raiz);
    const pinLib = leerPinLib(raiz);
    const inventario = construirInventario(borradas, arbolKit, manifiestoLib.pruebas);
    const md = inventarioAMd(inventario, manifiestoLib, pinLib);
    if (argv.includes('--json')) {
      console.log(JSON.stringify({ pinLib, manifiestoLib, ...inventario }, null, 2));
      return 0;
    }
    const rutaDoc = join(raiz, RUTA_DOC);
    if (argv.includes('--escribir')) {
      writeFileSync(rutaDoc, md, 'utf8');
      console.log('inventario escrito: ' + RUTA_DOC + ' (' + inventario.entradas.length + ' ficheros borrados)');
      return 0;
    }
    if (argv.includes('--verificar')) {
      if (!existsSync(rutaDoc)) {
        console.error('inventario-pruebas-borradas: no existe ' + RUTA_DOC + ' (genéralo con --escribir)');
        return 1;
      }
      const filas = mdAInventario(readFileSync(rutaDoc, 'utf8'));
      const cmp = compararInventarios(filas, inventario);
      const problemas = [];
      if (cmp.faltan.length) problemas.push(cmp.faltan.length + ' prueba(s) borrada(s) sin registrar:\n  ' + cmp.faltan.join('\n  '));
      if (cmp.sobran.length) problemas.push(cmp.sobran.length + ' fila(s) del inventario que el historial no justifica:\n  ' + cmp.sobran.join('\n  '));
      if (cmp.veredictos.length) problemas.push(cmp.veredictos.length + ' veredicto(s) desfasado(s):\n  ' + cmp.veredictos.join('\n  '));
      if (cmp.lineas.length) problemas.push(cmp.lineas.length + ' recuento de líneas desfasado(s):\n  ' + cmp.lineas.join('\n  '));
      if (manifiestoLib.sha !== pinLib) problemas.push('el manifiesto de la LIB está viejo (' + manifiestoLib.sha + ') y el repo pinea ' + pinLib);
      if (problemas.length) {
        console.error('inventario-pruebas-borradas: ROJO\n' + problemas.join('\n'));
        return 1;
      }
      console.log('inventario-pruebas-borradas: VERDE (' + inventario.entradas.length + ' pruebas borradas registradas)');
      return 0;
    }
    console.log(AYUDA);
    return 0;
  } catch (e) {
    const fallo = /** @type {{message?: string}} */ (e);
    console.error('inventario-pruebas-borradas: ' + String(fallo.message ?? e));
    return 2;
  }
}

/** El_entry point: solo cuando el script se ejecuta (no cuando se importa). */
const ES_MODULO = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (ES_MODULO) {
  process.exit(correrCli(process.argv.slice(2)));
}
