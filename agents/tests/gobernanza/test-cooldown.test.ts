// @contexto INDICE.md · agents/tests/README.md
// test-cooldown.test.ts — garantías del corredor común (`src/vendor-distributions/shared/testing/test-cooldown.ts`).
//   C1 el id de una prueba es su archivo (con `/`) + su nombre.
//   C2 el cooldown es proporcional (x1440): 1 min -> 24 h, 1 s -> 24 min, 13 ms -> 18.720 ms.
//   C3 `formatMs`: los segundos, los minutos y las horas.
//   C4 la huella del archivo: el mismo archivo, la misma huella; si cambia, otra.
//   C5 la memoria del proyecto (SQLite): el verde pausa la prueba y el rojo corre siempre.
//   C6 la memoria la leen dos instancias (dos carpetas) y no se pisan entre ellas.
//   C7 `factorCooldown` x3: 1 min verde = 72 h (la ventana se estira).
//   Q1-Q3 la cola estándar (runQueue, testConcurrency) vive en el mismo archivo.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { join } from 'node:path';
import { COOLDOWN_FACTOR, cooldownMs, fileFingerprint, formatMs, runQueue, TEST_CONCURRENCY, testConcurrency, testId } from '../../../src/vendor-distributions/shared/testing/test-cooldown.ts';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { memoriaDe } from '../../plugins/iswc-salud/memoria.ts';
import { denoTestCon } from '../_shared/deno-test.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);


const MIN = 60_000;
const HORA = 60 * MIN;

denoTest('test-cooldown: C1-C3 el id, la ventana proporcional y el formato de los tiempos', async () => {
  const dir = await Deno.makeTempDir({ prefix: 'cooldown-' });
  try {
    const id = testId('tests\\x.test.ts', 'mi test');
    assertEquals(id, 'tests/x.test.ts::mi test', 'C1 el id usa "/" y une con "::"');

    assertEquals(COOLDOWN_FACTOR, 1440, 'C2 factor estándar x1440');
    assertEquals(cooldownMs(MIN), 24 * HORA, 'C2 1 min -> 24 h');
    assertEquals(cooldownMs(1_000), 24 * MIN, 'C2 1 s -> 24 min');
    assertEquals(cooldownMs(13), 18_720, 'C2 13 ms -> 18.720 ms');
    assertEquals(cooldownMs(HORA, 0.5), 30 * MIN, 'C2 factor inyectable (x0,5 = regla vieja)');

    assertEquals(formatMs(950), '1s', 'C3 los segundos');
    assertEquals(formatMs(95_000), '1m 35s', 'C3 los minutos');
    assertEquals(formatMs(3_600_000), '1h 0m', 'C3 las horas');
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

denoTest('test-cooldown: C4 la huella del archivo cambia cuando cambia el archivo', async () => {
  const dir = await Deno.makeTempDir({ prefix: 'cooldown-huella-' });
  try {
    const f = join(dir, 'x.test.ts');
    await Deno.writeTextFile(f, 'const a = 1;\n');
    const before = fileFingerprint(f);
    assertEquals(before.length, 16, 'C4 la huella es corta');
    assertEquals(fileFingerprint(f), before, 'C4 el mismo archivo, la misma huella');
    await Deno.writeTextFile(f, 'const a = 2;\n');
    assert(fileFingerprint(f) !== before, 'C4 si el archivo cambia, cambia la huella');
    assertEquals(fileFingerprint(join(dir, 'no-existe.ts')), '', 'C4 un archivo que no está no tiene huella');
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

/**
 * C5-C7 La memoria del proyecto (el SQLite del plugin `iswc-salud`) es la que usa el corredor:
 * el verde pausa la prueba, el rojo corre siempre, dos instancias (dos carpetas) la comparten y el
 * `factorCooldown` estira la ventana.
 */
denoTest('test-cooldown: C5-C7 la memoria del proyecto: el verde pausa, el rojo corre, dos instancias la comparten', async () => {
  const dir = await Deno.makeTempDir({ prefix: 'cooldown-memoria-' });
  const previous = Deno.env.get('COOLDOWN_DIR');
  Deno.env.set('COOLDOWN_DIR', dir);
  try {
    const memory = memoriaDe('demo');
    // El verde de 1 min pausa la prueba (x1440 = 24 h).
    await memory.record('P5 verde', MIN, true);
    const verde = await memory.check('P5 verde');
    assert(verde.skip, 'C5 el verde pausa la prueba');
    assert((verde.remainingMs ?? 0) > 0, 'C5 la pausa dice cuánto falta');
    const entryVerde = (await memory.entries())['P5 verde'];
    assertEquals((entryVerde?.until ?? 0) - (entryVerde?.okAt ?? 0), Math.round(MIN * 1440), 'C5 la ventana es duración x 1440');
    assertEquals(entryVerde?.durationMs, MIN, 'C5 la entrada guarda cuánto tardó');
    // El rojo corre siempre y queda auditado con until -1.
    await memory.record('P5 rojo', MIN, false);
    const rojo = await memory.check('P5 rojo');
    assert(!rojo.skip, 'C5 el rojo corre siempre');
    const entryRojo = (await memory.entries())['P5 rojo'];
    assertEquals(entryRojo?.until, -1, 'C5 el rojo queda con until -1');
    assertEquals(entryRojo?.okAt, null, 'C5 el rojo no tiene okAt');
    assert(typeof entryRojo?.failAt === 'number', 'C5 el rojo registra failAt');
    // C6 Otra instancia (otra carpeta del mismo proyecto) lee la misma memoria.
    const otra = memoriaDe('demo');
    assert((await otra.check('P5 verde')).skip, 'C6 la otra instancia ve la pausa');
    assert(!(await otra.check('P5 rojo')).skip, 'C6 la otra instancia no pausa el rojo');
    // C6 Y no se pisan: cada una graba lo suyo en la misma memoria.
    await otra.record('P5 de la otra', MIN, true);
    const keys = Object.keys(await memory.entries()).sort();
    assertEquals(keys, ['P5 de la otra', 'P5 rojo', 'P5 verde'], 'C6 la memoria guarda lo de las dos instancias');
    assertEquals(Object.keys(await otra.entries()).length, 3, 'C6 las dos instancias ven lo mismo');
    // C7 El factor estira la ventana: 1 min verde = 72 h.
    await memory.record('P5 x3', MIN, true, 3);
    const x3 = (await memory.entries())['P5 x3'];
    assertEquals((x3?.until ?? 0) - (x3?.okAt ?? 0), Math.round(MIN * 1440 * 3), 'C7 x3: 1 min -> 72 h');
    assert((x3?.until ?? 0) > (entryVerde?.until ?? 0), 'C7 la ventana del x3 es más larga');
    assert((await memory.check('P5 x3')).skip, 'C7 la x3 queda en pausa');
    await memory.record('P5 x1', MIN, true);
    const x1 = (await memory.entries())['P5 x1'];
    assertEquals((x1?.until ?? 0) - (x1?.okAt ?? 0), Math.round(MIN * 1440), 'C7 sin factor: 1 min -> 24 h');
  } finally {
    if (previous === undefined) Deno.env.delete('COOLDOWN_DIR');
    else Deno.env.set('COOLDOWN_DIR', previous);
    await Deno.remove(dir, { recursive: true });
  }
});

// Cola estándar (antes test-queue.test.ts):
//   Q1 nunca más de `concurrency` a la vez (default 3) y llega a usarlos.
//   Q2 resultados en el orden de entrada.
//   Q3 testConcurrency: valor válido o 3.
denoTest('test-cooldown: Q1-Q3 cola estándar: 3 a la vez por defecto, orden de entrada, concurrencia configurable', async () => {
  let activos = 0, pico = 0;
  const items = [50, 10, 30, 5, 20, 1, 15];
  const res = await runQueue(items, async (ms, i) => {
    pico = Math.max(pico, ++activos);
    await new Promise((r) => setTimeout(r, ms));
    activos--;
    return i;
  });
  assertEquals(pico, TEST_CONCURRENCY, 'Q1 usa exactamente 3 trabajadores');
  assertEquals(res, [0, 1, 2, 3, 4, 5, 6], 'Q2 orden de entrada');

  pico = 0;
  await runQueue(items, async () => { pico = Math.max(pico, ++activos); await new Promise((r) => setTimeout(r, 5)); activos--; }, { concurrency: 1 });
  assertEquals(pico, 1, 'Q1 concurrency 1 es serial');

  assertEquals(testConcurrency('5'), 5);
  assertEquals(testConcurrency(undefined), 3);
  assertEquals(testConcurrency('x'), 3);
  assertEquals(testConcurrency(0), 3);
});

export default lista();
