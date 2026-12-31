// @contexto INDICE.md · agents/tests/README.md
// cooldown-guardian.test.ts — guardián (spec: agents/specs/testing.md S-T7): TODA prueba del kit corre dentro del sistema de
// cooldown (`src/vendor-distributions/shared/testing/test-cooldown.ts`, vía `deno-test.ts` o `pruebas.ts`).
//   C1 cada tarea `test*` de deno.json es composición de otras tareas o lanza un runner que entra al cooldown;
//      ninguna corre `deno test` directo.
//   C2 ningún script del kit lanza un runner de pruebas (`deno test`, `node --test`) sin pasar por el cooldown.
//   C3 caja negra del runner estándar (`denoTest`): un archivo verde entra en cooldown y la siguiente corrida lo
//      salta; uno rojo no entra y vuelve a correr. La memoria es SQLite (el plugin `iswc-salud`), no un JSON.
//   C4 rojo a la primera se reintenta de a uno: intermitente → verde con cooldown; persistente → rojo (until -1).
//   C5 REGLA DURA: por la terminal o el entorno no se puede apagar; `--sin-cooldown` y `TEST_COOLDOWN=0` paran la corrida.
//   C6 sin memoria no hay corredor: la memoria se abre con el nombre del repo (no hay camino sin memoria).
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
// El runner estándar (caja negra de C3/C4) se importa como `correrDenoTest`: `denoTest` es el
// registrador de casos de este archivo (denoTestCon). Con el mismo nombre, las corridas de C3/C4
// caían en el registrador y fallaban con «"undefined" sin cuerpo».
import { denoTest as correrDenoTest } from '../../../src/vendor-distributions/shared/testing/deno-test.ts';
import { testId } from '../../../src/vendor-distributions/shared/testing/test-cooldown.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { openStore } from '../../plugins/iswc-salud/fns/almacen.ts';
import { memoriaDe } from '../../plugins/iswc-salud/memoria.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);


const KIT = join(import.meta.dirname!, '..', '..', '..');
const ESTE = relative(KIT, import.meta.filename!).replaceAll('\\', '/');
/** Módulos del sistema de cooldown: importar cualquiera de ellos es "entrar al cooldown". */
const COOLDOWN = /from\s+['"][^'"]*\/(?:deno-test|test-cooldown|pruebas)\.(?:ts|js|mjs)['"]/;
/** Lanzar un runner de pruebas: `deno test …` en un string, `['test', …]` como argumentos de un spawn, `node --test`. */
//  El arreglo `['test', …]` solo cuenta como argumentos de un spawn (`spawn(…, ['test', …])`,
//  `new Deno.Command(…, { args: ['test', …] })`): una lista cualquiera que empiece por 'test'
//  (p. ej. `const nombres = ['test', 'lista']` del codemod a-definir-pruebas) no lanza nada.
const LANZA_PRUEBAS = /['"`]deno test\b|(?:spawn|spawnSync|execFile|execFileSync)\s*\([^;]*?\[\s*['"]test['"]\s*,|args\s*:\s*\[\s*['"]test['"]\s*,|['"]--test['"]/;
const RAICES = ['src', 'scripts', 'skills', 'demos'];
const SALTAR = new Set(['node_modules', 'dist', 'vendor']);

function sinComentarios(t: string): string {
  return t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/[^\n]*/g, '$1');
}

function archivos(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) { if (!SALTAR.has(n) && !n.startsWith('.')) archivos(p, out); continue; }
    if (/\.(ts|mts|mjs|js)$/.test(n) && !/\.test\.(ts|mjs|js)$/.test(n) && !n.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

denoTest('cooldown: C1 cada tarea test* de deno.json es composición o un runner que entra al cooldown', () => {
  const tareas: Record<string, string> = JSON.parse(readFileSync(join(KIT, 'deno.json'), 'utf8')).tasks;
  const malas: string[] = [];
  for (const [nombre, comando] of Object.entries(tareas)) {
    if (!/^test(?::|$)/.test(nombre)) continue;
    for (const parte of comando.split(/&&|\|\||;/).map((s) => s.trim()).filter(Boolean)) {
      const tarea = parte.match(/^deno task ([\w:-]+)/)?.[1];
      if (tarea) {
        if (!(tarea in tareas)) malas.push(`${nombre}: compone una tarea inexistente (${tarea})`);
        continue;
      }
      if (/^deno test\b/.test(parte)) { malas.push(`${nombre}: corre deno test directo (${parte})`); continue; }
      const script = parte.match(/^deno run\b.*?\s([\w./-]+\.(?:ts|mjs|js))\b/)?.[1];
      if (!script) { malas.push(`${nombre}: no se reconoce el runner de «${parte}»`); continue; }
      const ruta = join(KIT, script);
      if (!existsSync(ruta)) { malas.push(`${nombre}: ${script} no existe`); continue; }
      if (!COOLDOWN.test(readFileSync(ruta, 'utf8'))) malas.push(`${nombre}: ${script} no entra al cooldown`);
    }
  }
  assertEquals(malas, []);
});

denoTest('cooldown: C2 ningún script lanza pruebas sin pasar por el cooldown', () => {
  // Calibración del detector: caza los lanzadores reales y no las listas sueltas.
  for (const lanza of [
    `spawn('deno', ['test', '-A', f])`,
    `new Deno.Command(Deno.execPath(), { args: ['test', '-A'] })`,
    'const cmd = `deno test -A ${f}`',
    `spawn('node', ['--test', f])`,
  ]) assert(LANZA_PRUEBAS.test(lanza), `debe detectar: ${lanza}`);
  for (const no of [`const nombres = ['test', 'lista'];`, `const x = { tasks: ['test', 'build'] };`]) {
    assert(!LANZA_PRUEBAS.test(no), `no debe detectar: ${no}`);
  }
  const malos: string[] = [];
  for (const r of RAICES) {
    for (const p of archivos(join(KIT, r))) {
      const rel = relative(KIT, p).replaceAll('\\', '/');
      if (rel === ESTE) continue;
      const codigo = readFileSync(p, 'utf8');
      if (LANZA_PRUEBAS.test(sinComentarios(codigo)) && !COOLDOWN.test(codigo) && !rel.endsWith('shared/testing/deno-test.ts')) malos.push(rel);
    }
  }
  assertEquals(malos, [], `lanzan pruebas por fuera del cooldown (usar denoTest/runQueue+cooldown):\n${malos.join('\n')}`);
});

// C3 El runner estándar: el verde entra en cooldown (la siguiente corrida lo salta) y el rojo no (vuelve a correr).
//    No hay forma de correr sin cooldown: la memoria es la del proyecto (SQLite), siempre.
const C3 = { verde: [true, false], rojo: [true, true] } as const;

denoTest({
  name: `cooldown: C3 denoTest con cooldown: verde ${C3.verde.join('/')} · rojo ${C3.rojo.join('/')}`,
  sanitizeResources: false,
  sanitizeOps: false,
  async fn() {
    const dir = join(KIT, '.tmp', `cooldown-guardian-${Deno.pid}`);
    mkdirSync(dir, { recursive: true });
    const previous = Deno.env.get('COOLDOWN_DIR');
    Deno.env.set('COOLDOWN_DIR', dir);
    try {
      const contador = join(dir, 'corridas.txt');
      const escribir = (nombre: string, cuerpo: string) => {
        const f = join(dir, `${nombre}.test.ts`);
        // Fixture para `deno test`: usa Deno.test (no el registrador del kit, que no existe ahí).
        writeFileSync(f, `Deno.test('${nombre}', async () => {\n  Deno.writeTextFileSync(${JSON.stringify(contador)}, '${nombre}\\n', { append: true });\n${cuerpo}\n});\n`);
        return f;
      };
      // El verde dura >= 50 ms: su cooldown (× 1440) supera de sobra la duración de esta prueba.
      const verde = escribir('verde', '  await new Promise((r) => setTimeout(r, 60));');
      const rojo = escribir('rojo-a-proposito', "  throw new Error('rojo a propósito (cooldown-guardian C3)');");
      const corridas: { verde: boolean; rojo: boolean }[] = [];
      for (let i = 0; i < 2; i++) {
        writeFileSync(contador, '');
        const cooldown = memoriaDe('demo');
        const codigo = await correrDenoTest([verde, rojo], { args: ['-A', '--no-check'], cooldown, reintentos: 0 });
        assert(codigo !== 0, 'el rojo hace fallar la corrida');
        const lineas = readFileSync(contador, 'utf8').split('\n');
        corridas.push({ verde: lineas.includes('verde'), rojo: lineas.includes('rojo-a-proposito') });
      }
      assertEquals(corridas.map((x) => x.verde), [...C3.verde]);
      assertEquals(corridas.map((x) => x.rojo), [...C3.rojo]);
      assert(existsSync(join(dir, 'demo.sqlite')), 'la memoria es un SQLite del proyecto');
      assert(!existsSync(join(dir, 'demo.json')), 'no queda ningún JSON de cooldown');
      const almacen = await openStore(join(dir, 'demo.sqlite'));
      const id = (f: string) => testId(relative(Deno.cwd(), f).replaceAll('\\', '/'), '*');
      assert(((await almacen.readCooldown('demo', 'e2e', id(verde)))?.until ?? 0) > Date.now(), 'el verde queda en pausa');
      assertEquals((await almacen.readCooldown('demo', 'e2e', id(rojo)))?.until, -1, 'el rojo queda auditado con until -1');
      await almacen.close();
    } finally {
      if (previous === undefined) Deno.env.delete('COOLDOWN_DIR');
      else Deno.env.set('COOLDOWN_DIR', previous);
      rmSync(dir, { recursive: true, force: true });
    }
  },
});

// C4 Rojo a la primera: se reintenta de a uno (como `pruebas.ts`). Si el reintento pasa, la corrida es verde y el
//    archivo entra en cooldown; si sigue rojo, la corrida falla y queda con until -1.
const C4 = [
  { caso: 'intermitente (rojo y luego verde)', fallosAntesDeVerde: 1, codigoVerde: true, corridas: 2 },
  { caso: 'rojo persistente', fallosAntesDeVerde: 99, codigoVerde: false, corridas: 2 },
] as const;

for (const c of C4) {
  denoTest({
    name: `cooldown: C4 denoTest reintenta de a uno — ${c.caso}`,
    sanitizeResources: false,
    sanitizeOps: false,
    async fn() {
      const dir = join(KIT, '.tmp', `cooldown-guardian-${Deno.pid}-c4-${c.fallosAntesDeVerde}`);
      mkdirSync(dir, { recursive: true });
      const previous = Deno.env.get('COOLDOWN_DIR');
      Deno.env.set('COOLDOWN_DIR', dir);
      try {
        const contador = join(dir, 'corridas.txt');
        writeFileSync(contador, '');
        const f = join(dir, 'intermitente.test.ts');
        writeFileSync(f, [
          "Deno.test('intermitente', async () => {",
          `  const previas = Deno.readTextFileSync(${JSON.stringify(contador)}).split('\\n').filter(Boolean).length;`,
          `  Deno.writeTextFileSync(${JSON.stringify(contador)}, 'x\\n', { append: true });`,
          '  await new Promise((r) => setTimeout(r, 60));',
          `  if (previas < ${c.fallosAntesDeVerde}) throw new Error('rojo a propósito (cooldown-guardian C4)');`,
          '});',
          '',
        ].join('\n'));
        const codigo = await correrDenoTest([f], { args: ['-A', '--no-check'], cooldown: memoriaDe('demo'), reintentos: 1 });
        assertEquals(codigo === 0, c.codigoVerde);
        assertEquals(readFileSync(contador, 'utf8').split('\n').filter(Boolean).length, c.corridas, 'una corrida + un reintento');
        const almacen = await openStore(join(dir, 'demo.sqlite'));
        const entry = await almacen.readCooldown('demo', 'e2e', testId(relative(Deno.cwd(), f).replaceAll('\\', '/'), '*'));
        await almacen.close();
        if (c.codigoVerde) assert((entry?.until ?? 0) > Date.now(), JSON.stringify(entry));
        else assertEquals(entry?.until, -1);
      } finally {
        if (previous === undefined) Deno.env.delete('COOLDOWN_DIR');
        else Deno.env.set('COOLDOWN_DIR', previous);
        rmSync(dir, { recursive: true, force: true });
      }
    },
  });
}

denoTest({
  name: 'cooldown C5 REGLA DURA: el cooldown no se salta jamás, ni con --sin-cooldown ni con TEST_COOLDOWN=0',
  fn() {
    const modulo = JSON.stringify(new URL('../../../src/vendor-distributions/shared/testing/test-cooldown.ts', import.meta.url).href);
    const memoria = JSON.stringify(new URL('../../plugins/iswc-salud/memoria.ts', import.meta.url).href);
    // El guion corre en su propio proceso: las banderas y el entorno son del proceso, no del módulo.
    const guion = (conMemoria: boolean): string => `${conMemoria ? `await import(${memoria});` : ''}const { testCooldownFromEnv } = await import(${modulo}); testCooldownFromEnv(); console.log('abierto');`;
    const runWith = (args: string[], env: Record<string, string>, conMemoria: boolean) => {
      // El config del kit: sin él, el módulo `data:` no hereda el mapa de imports y la memoria no carga.
      const r = new Deno.Command(Deno.execPath(), { args: ['run', '-A', '--no-check', '--config', join(KIT, 'deno.json'), `data:text/typescript,${encodeURIComponent(guion(conMemoria))}`, ...args], env }).outputSync();
      return { codigo: r.code, texto: new TextDecoder().decode(r.stdout) + new TextDecoder().decode(r.stderr) };
    };
    const env = { TEST_COOLDOWN: '', COOLDOWN_DIR: join(KIT, '.tmp', 'cooldown-guardian-c5') };
    const first = runWith([], env, true);
    assertEquals(first.codigo, 0, `sin nada raro, abre: ${first.texto.slice(0, 600)}`);
    // Las banderas viejas PARAN la corrida (por eso el código sale distinto de 0).
    const oldFlag = '--sin-cooldown'; // el cooldown no se salta jamás
    for (const r of [runWith([oldFlag], env, true), runWith([], { ...env, TEST_COOLDOWN: '0' }, true)]) {
      assert(r.codigo !== 0 && r.texto.includes('no se salta jamás'), r.texto.slice(0, 300));
    }
    // C6: sin memoria no hay corredor (no hay camino sin memoria: ni JSON ni bandera).
    const noMemory = runWith([], env, false);
    assert(noMemory.codigo !== 0 && /no hay camino sin memoria/i.test(noMemory.texto), noMemory.texto.slice(0, 300));
  },
});

export default lista();
