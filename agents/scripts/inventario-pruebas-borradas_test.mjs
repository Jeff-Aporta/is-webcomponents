#!/usr/bin/env node
// @contexto INDICE.md · agents/scripts/README.md
// @ts-check
/**
 * inventario-pruebas-borradas_test.mjs — la prueba del script del inventario de pruebas borradas.
 *
 * Node puro (sin dependencias): se puede correr sola (`node agents/scripts/inventario-pruebas-borradas_test.mjs`)
 * y el guardián del repo la importa (`agents/tests/gobernanza/pruebas-borradas.test.ts`) para que
 * sus casos entren en el gate y en el cooldown.
 *
 * Cada caso es una función que lanza si algo no cuadra. Al final se imprime `# pass N` (el
 * formato de `node:test`) y el código de salida es 1 si algún caso falla.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LIB_ID,
  NOMBRES_GENERICOS,
  PATHSPECS,
  RAIZ,
  RUTA_DOC,
  RUTA_LIB,
  calcularVeredicto,
  claveDeEquivalente,
  compararInventarios,
  construirInventario,
  correrCli,
  contarLineasDeBorrados,
  esFicheroDePrueba,
  esNombreIdentificable,
  git,
  gitConfig,
  indexarPorClave,
  inventarioAMd,
  leerArbolKit,
  leerBorradasDePruebas,
  leerManifiestoLib,
  leerPinLib,
  mdAInventario,
  refrescarManifiestoLib,
} from './inventario-pruebas-borradas.mjs';

/**
 * Un repo de mentira con un fichero de prueba que se borra en el segundo commit.
 *
 * @returns {string}
 */
function repoConBorrado() {
  const carpeta = mkdtempSync(join(tmpdir(), 'iswc-inventario-'));
  const gitEn = (args) => execFileSync('git', args, { cwd: carpeta, encoding: 'utf8' });
  gitEn(['init', '-q']);
  gitEn(['config', 'user.email', 'prueba@iswc.test']);
  gitEn(['config', 'user.name', 'prueba']);
  execFileSync('mkdir', ['-p', join(carpeta, 'tests', 'navegador')], { encoding: 'utf8' });
  writeFileSync(join(carpeta, 'tests', 'navegador', 'x.test.ts'), 'a\nb\nc\n', 'utf8');
  gitEn(['add', '-A']);
  gitEn(['commit', '-q', '-m', 'uno']);
  gitEn(['rm', '-q', 'tests/navegador/x.test.ts']);
  gitEn(['commit', '-q', '-m', 'dos: borra la prueba']);
  return carpeta;
}

/**
 * Corre una función sin que ensucie la salida del gate (el script imprime su ayuda).
 *
 * @param {() => unknown} fn
 * @returns {unknown}
 */
function enSilencio(fn) {
  const log = console.log;
  const error = console.error;
  console.log = () => {};
  console.error = () => {};
  try {
    return fn();
  } finally {
    console.log = log;
    console.error = error;
  }
}

/** Los casos de la prueba (cada uno lanza si no cuadra). */
const CASOS = [
  {
    nombre: 'esFicheroDePrueba: distingue las pruebas de lo que no lo son',
    correr() {
      assert.equal(esFicheroDePrueba('tests/navegador/scrollspy-restore.test.ts'), true);
      assert.equal(esFicheroDePrueba('demos/actions/button/_testing/button.test.mjs'), true);
      assert.equal(esFicheroDePrueba('demos/actions/button/_testing/harness.mjs'), true);
      assert.equal(esFicheroDePrueba('agents/tests/gobernanza/x.test.ts'), true);
      assert.equal(esFicheroDePrueba('agents/tests/_shared/ayuda.ts'), true);
      assert.equal(esFicheroDePrueba('dist/cdn/skills/x/templates/tests/y.test.ts'), false);
      assert.equal(esFicheroDePrueba('src/components/button.ts'), false);
      assert.equal(esFicheroDePrueba('tests/README.md'), false);
      assert.equal(esFicheroDePrueba(''), false);
    },
  },
  {
    nombre: 'claveDeEquivalente: la misma prueba en dos lenguajes es la misma clave',
    correr() {
      assert.equal(claveDeEquivalente('demos/forms/select/_testing/select.test.mjs'), 'select.test');
      assert.equal(claveDeEquivalente('agents/tests/e2e/select.test.ts'), 'select.test');
      assert.equal(claveDeEquivalente('tests/_shared/alias.ts'), 'alias');
    },
  },
  {
    nombre: 'esNombreIdentificable: un nombre genérico no identifica a un fichero',
    correr() {
      assert.equal(esNombreIdentificable('select.test'), true);
      assert.equal(esNombreIdentificable('harness'), false);
      assert.equal(esNombreIdentificable('run'), false);
      assert.equal(NOMBRES_GENERICOS.has('harness'), true);
    },
  },
  {
    nombre: 'indexarPorClave y calcularVeredicto: el equivalente se busca por clave',
    correr() {
      const kit = indexarPorClave(['agents/tests/e2e/select.test.ts']);
      const lib = indexarPorClave(['agents/tests/forms/spinner.test.ts']);
      const migrado = calcularVeredicto('demos/forms/select/_testing/select.test.mjs', kit, lib);
      assert.equal(migrado.estado, 'MIGRADO');
      assert.equal(migrado.equivalente, 'agents/tests/e2e/select.test.ts');
      assert.equal(migrado.origen, 'kit');
      const enLib = calcularVeredicto('demos/feedback/spinner/_testing/spinner.test.mjs', kit, lib);
      assert.equal(enLib.estado, 'MIGRADO');
      assert.equal(enLib.origen, 'lib');
      const perdido = calcularVeredicto('tests/navegador/scrollspy-restore.test.ts', kit, lib);
      assert.equal(perdido.estado, 'NO_MIGRADO');
      assert.equal(perdido.equivalente, '');
      const generico = calcularVeredicto('demos/x/_testing/harness.mjs', kit, lib);
      assert.equal(generico.estado, 'NO_MIGRADO');
    },
  },
  {
    nombre: 'leerBorradasDePruebas: ve el fichero que el commit borró y sus líneas',
    correr() {
      const carpeta = repoConBorrado();
      try {
        const borradas = leerBorradasDePruebas(carpeta);
        assert.equal(borradas.length, 1);
        assert.equal(borradas[0].ruta, 'tests/navegador/x.test.ts');
        assert.equal(borradas[0].lineas, 3);
        assert.ok(borradas[0].commit.length === 40);
        assert.ok(borradas[0].fecha.length === 10);
      } finally {
        rmSync(carpeta, { recursive: true, force: true });
      }
    },
  },
  {
    nombre: 'contarLineasDeBorrados: cuenta las líneas del fichero como estaba',
    correr() {
      // el fichero BORRADO se cuenta tal como estaba ANTES del commit que lo borró (el primer padre)
      const texto = git(RAIZ, ['show', 'HEAD^:AGENTS.md']);
      const esperado = texto.endsWith('\n') ? texto.split('\n').length - 1 : texto.split('\n').length;
      const lineas = contarLineasDeBorrados(RAIZ, [{ ruta: 'AGENTS.md', commit: 'HEAD' }]);
      assert.equal(lineas.get('AGENTS.md'), esperado);
      assert.ok((lineas.get('AGENTS.md') ?? 0) > 100);
    },
  },
  {
    nombre: 'leerArbolKit: el árbol del kit sin dist/',
    correr() {
      const arbol = leerArbolKit(RAIZ);
      assert.ok(arbol.includes('agents/scripts/check-formato.mjs'));
      assert.ok(arbol.includes('AGENTS.md'));
      assert.equal(arbol.some((r) => r.startsWith('dist/')), false);
      assert.ok(arbol.length > 100);
    },
  },
  {
    nombre: 'leerPinLib y leerManifiestoLib: el pin de la LIB y su manifiesto',
    correr() {
      const pin = leerPinLib(RAIZ);
      assert.match(pin, /^[0-9a-f]{40}$/);
      const manifiesto = leerManifiestoLib(RAIZ);
      assert.equal(manifiesto.sha, pin);
      assert.equal(manifiesto.repo.includes(LIB_ID), true);
      assert.ok(manifiesto.pruebas.length > 0);
      assert.ok(manifiesto.pruebas.includes('agents/tests/e2e/01.tree-view.test.ts'));
    },
  },
  {
    nombre: 'construirInventario: el resumen por commit cuadra con las entradas',
    correr() {
      const borradas = [
        { ruta: 'a.test.ts', commit: 'c1', fecha: '2026-01-01', asunto: 'x', lineas: 10 },
        { ruta: 'b.test.ts', commit: 'c1', fecha: '2026-01-01', asunto: 'x', lineas: 5 },
        { ruta: 'c.test.ts', commit: 'c2', fecha: '2026-01-02', asunto: 'y', lineas: 1 },
      ];
      const inventario = construirInventario(borradas, ['a.test.ts'], []);
      assert.equal(inventario.entradas.length, 3);
      assert.equal(inventario.resumen.length, 2);
      assert.equal(inventario.resumen[0].ficheros, 2);
      assert.equal(inventario.resumen[0].lineas, 15);
      assert.equal(inventario.resumen[0].migrados, 1);
      assert.equal(inventario.resumen[0].noMigrados, 1);
      assert.equal(inventario.resumen[1].ficheros, 1);
    },
  },
  {
    nombre: 'inventarioAMd y mdAInventario: el Markdown se vuelve a leer igual',
    correr() {
      const borradas = [
        { ruta: 'tests/navegador/x.test.ts', commit: 'c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1', fecha: '2026-01-01', asunto: 'x', lineas: 7 },
        { ruta: 'tests/navegador/y.test.ts', commit: 'c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1', fecha: '2026-01-01', asunto: 'x', lineas: 9 },
      ];
      const inventario = construirInventario(borradas, [], []);
      const manifiesto = { repo: 'https://github.com/Jeff-Aporta/iswc-ui-kit', rama: 'main', sha: 'a'.repeat(40), pruebas: [] };
      const md = inventarioAMd(inventario, manifiesto, 'a'.repeat(40));
      assert.ok(md.includes('## 5. El inventario fichero a fichero'));
      assert.ok(md.includes('`tests/navegador/x.test.ts`'));
      const filas = mdAInventario(md);
      assert.equal(filas.length, 2);
      assert.equal(filas[0].ruta, 'tests/navegador/x.test.ts');
      assert.equal(filas[0].lineas, 7);
      assert.equal(filas[0].estado, 'NO_MIGRADO');
      assert.equal(filas[1].ruta, 'tests/navegador/y.test.ts');
    },
  },
  {
    nombre: 'compararInventarios: ve lo que falta, lo que sobra y lo que cambia',
    correr() {
      const borradas = [
        { ruta: 'a.test.ts', commit: 'c1', fecha: '2026-01-01', asunto: 'x', lineas: 10 },
        { ruta: 'b.test.ts', commit: 'c1', fecha: '2026-01-01', asunto: 'x', lineas: 5 },
      ];
      const inventario = construirInventario(borradas, [], []);
      const filas = mdAInventario(inventarioAMd(inventario, { repo: '', rama: '', sha: '', pruebas: [] }, ''));
      const cmp = compararInventarios(filas, inventario);
      assert.equal(cmp.faltan.length, 0);
      assert.equal(cmp.sobran.length, 0);
      assert.equal(cmp.veredictos.length, 0);
      assert.equal(cmp.lineas.length, 0);
      const sinB = compararInventarios(filas.filter((f) => f.ruta !== 'b.test.ts'), inventario);
      assert.deepEqual(sinB.faltan, ['b.test.ts (c1)']);
      const conC = compararInventarios([...filas, { ruta: 'c.test.ts', commit: 'c1', fecha: '2026-01-01', lineas: 1, estado: 'NO_MIGRADO', equivalente: '' }], inventario);
      assert.deepEqual(conC.sobran, ['c.test.ts']);
    },
  },
  {
    nombre: 'git y gitConfig: leen el repo',
    correr() {
      assert.equal(git(RAIZ, ['rev-parse', '--is-inside-work-tree']).trim(), 'true');
      assert.equal(gitConfig(RAIZ, 'no.existe.esta.clave'), '');
      assert.ok(gitConfig(RAIZ, 'remote.origin.url').length > 0);
    },
  },
  {
    nombre: 'refrescarManifiestoLib: sin checkout de la LIB avisa',
    correr() {
      assert.throws(() => refrescarManifiestoLib(RAIZ, 'no-existe-la-lib'), /no hay checkout de la LIB/);
    },
  },
  {
    nombre: 'correrCli: --ayuda y sin opciones no tocan nada',
    correr() {
      assert.equal(enSilencio(() => correrCli(['--ayuda'])), 0);
      assert.equal(enSilencio(() => correrCli([])), 0);
      assert.equal(enSilencio(() => correrCli(['--refrescar-lib'])), 2);
    },
  },
  {
    nombre: 'las rutas y los pathspec del script son los del repo',
    correr() {
      assert.equal(RUTA_DOC, 'agents/runbooks/pruebas-borradas.md');
      assert.equal(RUTA_LIB, 'agents/scripts/inventario-pruebas-borradas.lib.json');
      assert.equal(LIB_ID, 'iswc-ui-kit');
      assert.ok(PATHSPECS.includes(':(glob)**/*.test.ts'));
      assert.ok(PATHSPECS.includes(':(exclude)dist/**'));
    },
  },
];

/**
 * Corre los casos y devuelve los que fallan.
 *
 * @returns {{total: number, fallos: string[]}}
 */
export function correrPruebas() {
  const fallos = [];
  for (const caso of CASOS) {
    try {
      caso.correr();
    } catch (e) {
      fallos.push(caso.nombre + ': ' + String((/** @type {{message?: string}} */ (e)).message ?? e));
    }
  }
  return { total: CASOS.length, fallos };
}

/** El_entry point: solo cuando el fichero se ejecuta (no cuando se importa). */
const ES_MODULO = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (ES_MODULO) {
  const r = correrPruebas();
  for (const fallo of r.fallos) console.error('ROJO  ' + fallo);
  console.log('# pass ' + String(r.total - r.fallos.length) + ' # fail ' + String(r.fallos.length));
  process.exit(r.fallos.length ? 1 : 0);
}
