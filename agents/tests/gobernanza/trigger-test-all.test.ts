// @contexto INDICE.md · agents/tests/README.md
// trigger-test-all.test.ts — guardián del trigger del gate (plan maestro §3.3):
//   T1 el umbral del triaje, como FUNCIÓN PURA: un refactor simulado se detecta y un fallo aislado no.
//   T2 la plantilla del contexto lleva TODAS las secciones que el contrato exige.
//   T3 un test roto a propósito en una app de ejemplo: el gate con `--trigger` escribe
//      `.tmp/trigger-tests.md` con todas las secciones y llama a `dsh-trigger` (aquí, un stub).
//   T4 el gate en VERDE con `--trigger` actualiza `.tmp/ultimo-verde.json` y NO llama a nadie.
//   T5 el gate del KIT (agents/scripts/triggers/test-all.mjs) en rojo también lanza el trigger.
//   T6 la app de ejemplo trae el trigger (plantillas) y el texto del triaje.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoTestCon } from '../_shared/deno-test.ts';
import {
  SECCIONES_CONTEXTO,
  plantillaTestsDsh,
} from '../../skills/iswc-foundation/templates/agents/scripts/gate/plantilla-tests-dsh.ts';
import {
  cambioEstructural,
  esRefactorMasivo,
  motivoTriaje,
  proporcionRojos,
  UMBRAL_ARCHIVOS_SRC,
  UMBRAL_PROPORCION_ROJOS,
} from '../../skills/iswc-foundation/templates/agents/scripts/gate/triaje-refactor.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const denoTest = denoTestCon(test);

const KIT = join(import.meta.dirname!, '..', '..', '..');
const TEMPLATES = join(KIT, 'agents', 'skills', 'iswc-foundation', 'templates', 'agents', 'scripts', 'gate');

/** Un repo de ejemplo con un test rojo a propósito (una app minima: deno.json + tests). */
function appDeEjemplo(dir: string, { rojo = true }: { rojo?: boolean } = {}): string {
  mkdirSync(join(dir, 'agents', 'tests'), { recursive: true });
  mkdirSync(join(dir, 'src', 'vendor', 'iswc-base', 'tools'), { recursive: true });
  // El cooldown no es lo que se prueba: la app de ejemplo trae un doble mínimo.
  writeFileSync(
    join(dir, 'src', 'vendor', 'iswc-base', 'tools', 'test-cooldown.ts'),
    [
      'export function testCooldownFromEnv() {',
      '  return { check: () => ({ skip: false }), record: () => {} };',
      '}',
      'export function formatMs(ms: number) { return `${ms}ms`; }',
      '',
    ].join('\n'),
    'utf8',
  );
  // Los pasos del gate de la app de ejemplo.
  writeFileSync(join(dir, 'build.ts'), "console.log('build ok');\n", 'utf8');
  writeFileSync(join(dir, 'check.ts'), "console.log('check ok');\n", 'utf8');
  writeFileSync(join(dir, 'pin.ts'), "console.log('pin ok');\n", 'utf8');
  // El test rojo: escribe el reporte que el gate lee y sale con codigo 1.
  writeFileSync(
    join(dir, 'agents', 'tests', 'rojo.ts'),
    [
      "console.log('✗ prueba-roja [W-ROJA-1] — falla a propósito (trigger-test-all)');",
      "await Deno.mkdir('.tmp', { recursive: true });",
      'await Deno.writeTextFile(".tmp/test-health.json", JSON.stringify({ resultados: [',
      '  { nombre: "prueba-roja [W-ROJA-1]", archivo: "agents/tests/rojo.test.ts", ok: false, error: "falla a propósito (trigger-test-all)", avisos: [], diag: [] },',
      '  { nombre: "prueba-verde [W-VERDE-1]", archivo: "agents/tests/verde.test.ts", ok: true, avisos: [], diag: [] },',
      '] }));',
      rojo ? 'Deno.exit(1);' : "console.log('✓ prueba-verde [W-VERDE-1] (1ms)');",
      '',
    ].join('\n'),
    'utf8',
  );
  writeFileSync(
    join(dir, 'deno.json'),
    JSON.stringify(
      {
        tasks: {
          // Los pasos del gate de la app (plantilla iswc-foundation).
          build: 'deno run -A build.ts',
          check: 'deno run -A check.ts',
          pin: 'deno run -A pin.ts',
          // Los del gate del kit (agents/scripts/triggers/test-all.mjs).
          typecheck: 'deno run -A check.ts',
          test: 'deno run -A agents/tests/rojo.ts',
          audit: 'deno run -A pin.ts',
        },
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );
  // Un repo git: el contexto lleva rama, SHA, commits y el diff desde el ultimo verde.
  const git = (args: string[]) => spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', windowsHide: true });
  git(['init', '-q']);
  git(['config', 'user.email', 'trigger@example.test']);
  git(['config', 'user.name', 'trigger test']);
  git(['add', '-A']);
  git(['commit', '-q', '-m', 'app de ejemplo']);
  return dir;
}

/** El stub de `dsh-trigger`: graba sus argumentos y el contexto que recibe por stdin. */
function stubDshTrigger(dir: string): { args: string; entrada: string } {
  writeFileSync(
    join(dir, 'stub.ts'),
    [
      'const args = Deno.args.join(" ");',
      'const entrada = await new Response(Deno.stdin.readable).text();',
      'await Deno.writeTextFile("stub-args.txt", args);',
      'await Deno.writeTextFile("stub-entrada.txt", entrada);',
      'console.log("stub dsh-trigger: " + args);',
      '',
    ].join('\n'),
    'utf8',
  );
  return { args: join(dir, 'stub-args.txt'), entrada: join(dir, 'stub-entrada.txt') };
}

const leer = (f: string): string => (existsSync(f) ? readFileSync(f, 'utf8') : '');

denoTest('trigger: T1a el umbral del triaje detecta un refactor simulado', () => {
  assertEquals(UMBRAL_PROPORCION_ROJOS, 0.4, 'el umbral de proporcion es 40 %');
  assertEquals(UMBRAL_ARCHIVOS_SRC, 30, 'el umbral de archivos de src/ es 30');
  // Refactor simulado: mas de la mitad de las pruebas rojas y cambio estructural.
  const refactor = {
    totalPruebas: 100,
    pruebasRojas: 60,
    renombresOMovidosModulosPublicos: true,
    archivosSrcTocados: 5,
  };
  assert(esRefactorMasivo(refactor), 'un refactor con 60 % de rojos y renombres ES refactor masivo');
  assert(cambioEstructural(refactor), 'hay renombres de modulos publicos');
  assert(proporcionRojos(refactor) > UMBRAL_PROPORCION_ROJOS);
  // El otro camino del umbral: muchos archivos de src/ tocados (sin renombres).
  const muchos = {
    totalPruebas: 50,
    pruebasRojas: 26,
    renombresOMovidosModulosPublicos: false,
    archivosSrcTocados: 31,
  };
  assert(esRefactorMasivo(muchos), '31 archivos de src/ con 52 % de rojos ES refactor masivo');
  assert(motivoTriaje(refactor).includes('refactor masivo'), motivoTriaje(refactor));
});

denoTest('trigger: T1b el umbral del triaje NO marca un fallo aislado', () => {
  const aislado = {
    totalPruebas: 100,
    pruebasRojas: 1,
    renombresOMovidosModulosPublicos: false,
    archivosSrcTocados: 0,
  };
  assert(!esRefactorMasivo(aislado), 'un fallo aislado no es refactor masivo');
  assert(motivoTriaje(aislado).includes('no es refactor masivo'), motivoTriaje(aislado));
  // Muchos rojos pero sin cambio estructural: tampoco es refactor masivo.
  const sinEstructura = {
    totalPruebas: 10,
    pruebasRojas: 9,
    renombresOMovidosModulosPublicos: false,
    archivosSrcTocados: 2,
  };
  assert(!esRefactorMasivo(sinEstructura), '9 de 10 rojos sin cambio estructural no es refactor masivo');
  // Cambio estructural pero pocos rojos: tampoco.
  const pocosRojos = {
    totalPruebas: 100,
    pruebasRojas: 10,
    renombresOMovidosModulosPublicos: true,
    archivosSrcTocados: 0,
  };
  assert(!esRefactorMasivo(pocosRojos), '10 % de rojos no pasa el umbral');
  // El borde: exactamente 40 % NO es "mas del 40 %".
  const borde = {
    totalPruebas: 10,
    pruebasRojas: 4,
    renombresOMovidosModulosPublicos: true,
    archivosSrcTocados: 0,
  };
  assert(!esRefactorMasivo(borde), 'exactamente el 40 % no pasa el umbral (es "mas del 40 %")');
  // Sin pruebas no hay refactor masivo.
  assert(
    !esRefactorMasivo({
      totalPruebas: 0,
      pruebasRojas: 0,
      renombresOMovidosModulosPublicos: true,
      archivosSrcTocados: 99,
    }),
  );
});

denoTest('trigger: T2 la plantilla del contexto lleva todas las secciones del contrato', () => {
  const md = plantillaTestsDsh({
    app: 'app-ejemplo',
    repo: 'Jeff-Aporta/ejemplo',
    rama: 'main',
    sha: 'abcdef1234567890',
    pruebasRojas: [{
      nombre: 'prueba-roja [W-ROJA-1]',
      archivo: 'agents/tests/rojo.test.ts',
      salida: 'falla a propósito',
    }],
    totalPruebas: 2,
    archivosSpec: ['specs/foundation/10-plataforma.md'],
    archivosTest: ['agents/tests/rojo.test.ts'],
    commits: [{ sha: 'abcdef1234', mensaje: 'un commit', fecha: '2026-12-02' }],
    diffResumen: '2 archivos cambiados',
    ultimoVerde: { sha: '1111111111', fecha: '2026-12-01' },
    extra: 'API: https://ejemplo.test',
  });
  for (const seccion of SECCIONES_CONTEXTO) {
    assert(md.includes(seccion), `la plantilla no lleva la seccion «${seccion}»`);
  }
  // Los datos que el contrato exige (app, repo, rama, SHA, la salida del rojo, la marca del verde).
  assert(
    md.includes('app-ejemplo') && md.includes('Jeff-Aporta/ejemplo') && md.includes('main') &&
      md.includes('abcdef1234567890'),
  );
  assert(md.includes('falla a propósito'), 'la salida del test rojo va en el contexto');
  assert(md.includes('.tmp/ultimo-verde.json'), 'el contexto dice donde vive la marca del ultimo verde');
  assert(md.includes('https://ejemplo.test'), 'la personalización de la app llega al contexto');
});

// T3, T4 y T5: el gate de verdad con `--trigger` y un stub de dsh-trigger en su lugar.
//   T3 el gate de la APP (el de la plantilla) sale rojo: escribe el contexto y llama al trigger.
//   T4 el gate de la APP sale verde: marca el ultimo verde y no llama a nadie.
//   T5 el gate del KIT (agents/scripts/triggers/test-all.mjs, el que usa `deno task test:all`) en rojo.
for (const caso of [
  {
    id: 'T3',
    runner: 'app',
    nombre: 'rojo: escribe el contexto y llama a dsh-trigger',
    rojo: true,
    esperaTrigger: true,
  },
  {
    id: 'T4',
    runner: 'app',
    nombre: 'verde: marca el ultimo verde y no llama a nadie',
    rojo: false,
    esperaTrigger: false,
  },
  {
    id: 'T5',
    runner: 'kit',
    nombre: 'el gate del kit en rojo tambien lanza el trigger',
    rojo: true,
    esperaTrigger: true,
  },
] as const) {
  denoTest({
    name: `trigger: ${caso.id} app de ejemplo — ${caso.nombre}`,
    sanitizeResources: false,
    sanitizeOps: false,
    async fn() {
      const dir = join(KIT, '.tmp', `trigger-test-all-${Deno.pid}-${caso.id}`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      try {
        appDeEjemplo(dir, { rojo: caso.rojo });
        // El gate de la app (el de la plantilla) en la app de ejemplo.
        for (const f of [
          'gate-cooldown.mjs',
          'run-test-all.mjs',
          'trigger-dsh.mjs',
          'plantilla-tests-dsh.ts',
          'triaje-refactor.ts',
        ]) {
          const destino = join(dir, 'agents', 'scripts', 'gate', f);
          mkdirSync(join(dir, 'agents', 'scripts', 'gate'), { recursive: true });
          // Los marcadores de la plantilla, como hace create-iswc-app.
          const texto = readFileSync(join(TEMPLATES, f), 'utf8')
            .replaceAll('__APP_REPO__', 'Jeff-Aporta/app-ejemplo')
            .replaceAll('__APP__', 'app-ejemplo')
            .replaceAll('__PREFIJO__', 'app')
            .replaceAll('__SHA__', 'a'.repeat(40));
          writeFileSync(destino, texto, 'utf8');
        }
        // El gate de la app usa el driver de SQLite (lo importa gate-cooldown.mjs): sin el, el gate ni arranca.
        {
          const origen = join(TEMPLATES, '..', 'sqlite-driver.ts');
          const destino = join(dir, 'agents', 'scripts', 'sqlite-driver.ts');
          mkdirSync(join(dir, 'agents', 'scripts'), { recursive: true });
          writeFileSync(destino, readFileSync(origen, 'utf8'), 'utf8');
        }
        // El paso de e2e de la app de ejemplo (no es lo que se prueba aqui).
        mkdirSync(join(dir, 'agents', 'scripts', 'gate', 'e2e'), { recursive: true });
        writeFileSync(join(dir, 'agents', 'scripts', 'gate', 'e2e', 'run.ts'), "console.log('e2e ok');\n", 'utf8');
        // El paso de tests de la app de ejemplo: corre el test (que escribe el reporte) y sale con su codigo.
        writeFileSync(
          join(dir, 'agents', 'scripts', 'gate', 'test-health.mjs'),
          [
            "import { spawnSync } from 'node:child_process';",
            "const r = spawnSync(Deno.execPath(), ['run', '-A', 'agents/tests/rojo.ts'], { cwd: Deno.cwd(), stdio: 'inherit' });",
            'Deno.exit(r.status ?? 1);',
            '',
          ].join('\n'),
          'utf8',
        );
        const stub = stubDshTrigger(dir);
        const runner = caso.runner === 'app'
          ? join(dir, 'agents', 'scripts', 'gate', 'run-test-all.mjs')
          : join(KIT, 'agents', 'scripts', 'triggers', 'test-all.mjs');
        const r = spawnSync(
          Deno.execPath(),
          ['run', '-A', '--no-check', runner, '--trigger'],
          {
            cwd: dir,
            encoding: 'utf8',
            windowsHide: true,
            env: {
              ...process.env,
              DSH_TRIGGER_BIN: `${Deno.execPath()} run -A ${join(dir, 'stub.ts')}`,
              TEST_COOLDOWN: '0',
            },
          },
        );
        const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
        assertEquals(r.status, caso.rojo ? 1 : 0, `el gate sale con el codigo del test: ${salida}`);

        const contexto = join(dir, '.tmp', 'trigger-tests.md');
        const marca = join(dir, '.tmp', 'ultimo-verde.json');
        if (caso.esperaTrigger) {
          assert(existsSync(contexto), `el gate rojo tiene que escribir .tmp/trigger-tests.md: ${salida}`);
          const md = readFileSync(contexto, 'utf8');
          for (const seccion of SECCIONES_CONTEXTO) {
            assert(md.includes(seccion), `el contexto no lleva la seccion «${seccion}»`);
          }
          assert(md.includes('prueba-roja [W-ROJA-1]'), 'el contexto lleva el test rojo');
          assert(md.includes('falla a propósito'), 'el contexto lleva la salida del rojo');
          assert(md.includes('agents/tests/rojo.test.ts'), 'el contexto lleva el archivo de test');
          // El stub recibio la llamada con el contrato de §3.1.
          const args = leer(stub.args);
          assert(args.includes('--origen test-all'), `la llamada al trigger no dice el origen: ${args}`);
          const app = caso.runner === 'app' ? 'app-ejemplo' : 'iswc-base';
          assert(
            new RegExp(`--huella tests-${app}-[0-9a-f]{8}`).test(args),
            `la huella no es tests-<app>-<sha8>: ${args}`,
          );
          // Y recibio el contexto por stdin.
          assert(leer(stub.entrada).includes('prueba-roja [W-ROJA-1]'), 'el stub recibio el contexto por stdin');
          // La marca del ultimo verde NO se toca si el gate esta rojo.
          assert(!existsSync(marca), 'con el gate rojo no se marca el ultimo verde');
        } else {
          assert(existsSync(marca), 'el gate verde tiene que actualizar .tmp/ultimo-verde.json');
          const o = JSON.parse(readFileSync(marca, 'utf8'));
          assert(typeof o.sha === 'string' && o.sha.length === 40, `la marca lleva el SHA: ${JSON.stringify(o)}`);
          assert(!existsSync(contexto), 'el gate verde no escribe el contexto del trigger');
          assertEquals(leer(stub.args), '', 'el gate verde no llama a dsh-trigger');
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  });
}

denoTest('trigger: T7 sin `--trigger` el gate se comporta EXACTAMENTE como antes', async () => {
  const dir = join(KIT, '.tmp', `trigger-test-all-${Deno.pid}-T7`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  try {
    appDeEjemplo(dir, { rojo: true });
    for (const f of [
      'gate-cooldown.mjs',
      'run-test-all.mjs',
      'trigger-dsh.mjs',
      'plantilla-tests-dsh.ts',
      'triaje-refactor.ts',
    ]) {
      const destino = join(dir, 'agents', 'scripts', 'gate', f);
      mkdirSync(join(dir, 'agents', 'scripts', 'gate'), { recursive: true });
      const texto = readFileSync(join(TEMPLATES, f), 'utf8')
        .replaceAll('__APP_REPO__', 'Jeff-Aporta/app-ejemplo')
        .replaceAll('__APP__', 'app-ejemplo')
        .replaceAll('__PREFIJO__', 'app')
        .replaceAll('__SHA__', 'a'.repeat(40));
      writeFileSync(destino, texto, 'utf8');
    }
    mkdirSync(join(dir, 'agents', 'scripts', 'gate', 'e2e'), { recursive: true });
    writeFileSync(join(dir, 'agents', 'scripts', 'gate', 'e2e', 'run.ts'), "console.log('e2e ok');\n", 'utf8');
    writeFileSync(
      join(dir, 'agents', 'scripts', 'gate', 'test-health.mjs'),
      [
        "import { spawnSync } from 'node:child_process';",
        "const r = spawnSync(Deno.execPath(), ['run', '-A', 'agents/tests/rojo.ts'], { cwd: Deno.cwd(), stdio: 'inherit' });",
        'Deno.exit(r.status ?? 1);',
        '',
      ].join('\n'),
      'utf8',
    );
    const stub = stubDshTrigger(dir);
    const r = spawnSync(
      Deno.execPath(),
      ['run', '-A', '--no-check', join(dir, 'agents', 'scripts', 'gate', 'run-test-all.mjs')],
      {
        cwd: dir,
        encoding: 'utf8',
        windowsHide: true,
        env: {
          ...process.env,
          DSH_TRIGGER_BIN: `${Deno.execPath()} run -A ${join(dir, 'stub.ts')}`,
          TEST_COOLDOWN: '0',
        },
      },
    );
    const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
    // El gate sigue saliendo en rojo (igual que antes).
    assertEquals(r.status, 1, `el gate rojo sigue en rojo: ${salida}`);
    // Pero no escribe NADA ni llama a nadie.
    assert(!existsSync(join(dir, '.tmp', 'trigger-tests.md')), 'sin --trigger no se escribe el contexto');
    assert(!existsSync(join(dir, '.tmp', 'ultimo-verde.json')), 'sin --trigger no se marca el último verde');
    assertEquals(leer(stub.args), '', 'sin --trigger no se llama a dsh-trigger');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

denoTest('trigger: T6 la app de ejemplo trae el trigger y el texto del triaje', () => {
  // El manifiesto de plantillas (lo que copia create-iswc-app) lista las piezas del trigger.
  const manifest = JSON.parse(
    readFileSync(join(KIT, 'agents', 'skills', 'iswc-foundation', 'templates', 'manifest.json'), 'utf8'),
  ) as { archivos: string[] };
  for (const f of [
    'agents/scripts/gate/plantilla-tests-dsh.ts',
    'agents/scripts/gate/triaje-refactor.ts',
    'agents/scripts/gate/trigger-dsh.mjs',
  ]) {
    assert(manifest.archivos.includes(f), `la plantilla ${f} no esta en templates/manifest.json`);
    assert(existsSync(join(KIT, 'agents', 'skills', 'iswc-foundation', 'templates', f)), `falta la plantilla ${f}`);
  }
  // El texto del triaje vive en el kit y create-iswc-app lo deja en la app.
  const triaje = join(KIT, 'agents', 'skills', 'iswc-foundation', 'TRIAJE-REFACTOR.md');
  assert(existsSync(triaje), 'falta agents/skills/iswc-foundation/TRIAJE-REFACTOR.md');
  const texto = readFileSync(triaje, 'utf8');
  for (const frase of ['más del 40 %', '30', 'protocolo de borrado', 'paso 0']) {
    assert(texto.includes(frase), `el texto del triaje no habla de «${frase}»`);
  }
  const creator = readFileSync(
    join(KIT, 'agents', 'skills', 'iswc-foundation', 'tools', 'create-iswc-app.ts'),
    'utf8',
  );
  assert(creator.includes('TRIAJE-REFACTOR.md'), 'create-iswc-app no lleva el texto del triaje a la app');
  // Y el gate de la plantilla acepta `--trigger`.
  const runner = readFileSync(join(TEMPLATES, 'run-test-all.mjs'), 'utf8');
  assert(runner.includes('--trigger'), 'el gate de la app no acepta --trigger');
});

export default lista();
