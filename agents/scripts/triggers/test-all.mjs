// @contexto INDICE.md · agents/scripts/README.md
/**
 * test-all.mjs — el gate del kit (`deno task test:all` y sus variantes) con soporte de `--trigger`
 * (plan maestro «PLAN-TRIGGERS-AGENTES» §3.3).
 *
 * Antes era una cadena de tareas: `deno task typecheck && deno task test && deno task audit`.
 * Ahora es un runner: los MISMOS pasos, en el MISMOS orden, con el MISMO atajo (`&&` corta en el
 * primer rojo) y el MISMO código de salida… y además sabe qué hacer cuando el gate sale rojo y
 * viene con `--trigger`:
 *
 *   deno task test:all              # como antes: typecheck + test + audit
 *   deno task test:all --trigger    # si sale rojo: escribe .tmp/trigger-tests.md y llama a dsh-trigger
 *   deno task test:all:e2e --trigger   # idem con la variante e2e
 *
 * Con `--trigger` se corren TODOS los pasos (para reunir todos los rojos, no solo el primero) y al
 * final:
 *   - verde  -> se actualiza la marca del último verde (`.tmp/ultimo-verde.json`);
 *   - rojo   -> se escribe el contexto (`.tmp/trigger-tests.md`) y se llama a
 *               `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`.
 *
 * `dsh-trigger` puede no estar instalado: la llamada falla, pero el contexto queda escrito y el
 * gate NO se pone rojo por eso. Para las pruebas, `DSH_TRIGGER_BIN` apunta a otro binario (stub).
 *
 * Los pasos se lanzan como `deno task <tarea>`: cada uno conserva su cooldown y su salida.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import {
  contextoDsh,
  datosGit,
  escribirContexto,
  juntarRojos,
  leerReporte,
  llamarDshTrigger,
  marcarUltimoVerde,
  rojosDeSalida,
} from '../../skills/iswc-foundation/templates/agents/scripts/gate/trigger-dsh.mjs';

const RAIZ = process.cwd();
const argv = process.argv.slice(2);
const TRIGGER = argv.includes('--trigger');
const VARIANTE = argv.find((a) => a.startsWith('--variante='))?.slice('--variante='.length) ?? 'base';
/** Los argumentos que sobran van al ÚLTIMO paso (como antes: la cadena `&&` los dejaba al final). */
const EXTRA = argv.filter((a) => a !== '--trigger' && !a.startsWith('--variante='));

/** Los pasos del gate, por variante. Los mismos comandos que usaba la cadena `&&`. */
const PASOS = {
  typecheck: { id: 'typecheck', args: ['task', 'typecheck'] },
  test: { id: 'test', args: ['task', 'test'] },
  audit: { id: 'audit', args: ['task', 'audit'] },
  tour: { id: 'tour', args: ['task', 'tour:interactions'] },
  'e2e-ux': { id: 'e2e-ux', args: ['task', 'test:e2e', '--only=10-ux-proposals'] },
  e2e: { id: 'e2e', args: ['task', 'test:e2e'] },
  demos: { id: 'demos', args: ['task', 'test:demos'] },
  'demos-visual': { id: 'demos-visual', args: ['task', 'test:demos:visual'] },
};
const VARIANTES = {
  base: ['typecheck', 'test', 'audit', 'demos-visual'],
  e2e: ['typecheck', 'test', 'audit', 'demos-visual', 'e2e'],
  demos: ['typecheck', 'test', 'audit', 'demos-visual', 'demos'],
  full: ['typecheck', 'test', 'audit', 'demos-visual', 'tour', 'e2e-ux', 'e2e', 'demos'],
};

const nombres = VARIANTES[VARIANTE];
if (!nombres) {
  console.error(`test-all: variante desconocida «${VARIANTE}» (una de: ${Object.keys(VARIANTES).join(', ')})`);
  process.exit(2);
}

const banner = (s) => console.log(`\n${'='.repeat(72)}\n${s}\n${'='.repeat(72)}`);

/** Corre un paso y devuelve su código y su salida (por consola y por log). */
function correr(paso, conArgs) {
  const args = conArgs ? [...paso.args, ...conArgs] : paso.args;
  banner(`[test:all] ${paso.id}`);
  const t0 = Date.now();
  const r = spawnSync('deno', args, {
    cwd: RAIZ,
    encoding: 'utf8',
    windowsHide: true,
    shell: process.platform === 'win32',
    stdio: ['inherit', 'pipe', 'pipe'],
  });
  const salida = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (salida) process.stdout.write(salida);
  const code = r.status ?? 1;
  if (TRIGGER) {
    // Solo con `--trigger` se guarda el log del paso (lo usa el contexto del agente).
    mkdirSync(join(RAIZ, '.tmp'), { recursive: true });
    writeFileSync(join(RAIZ, '.tmp', `gate-${paso.id}.log`), salida, 'utf8');
  }
  console.log(`[test:all] ${paso.id} ${code === 0 ? 'OK' : `FALLO (rc=${code})`} (${Date.now() - t0}ms)`);
  return { code, salida };
}

const resumen = [];
const salidas = [];
let peor = 0;
for (let i = 0; i < nombres.length; i++) {
  const paso = PASOS[nombres[i]];
  const esUltimo = i === nombres.length - 1;
  const r = correr(paso, esUltimo ? EXTRA : []);
  salidas.push(r.salida);
  resumen.push({ name: paso.id, code: r.code });
  if (r.code !== 0) {
    peor = Math.max(peor, r.code);
    if (!TRIGGER) break; // con --trigger se corren todos: el contexto lleva TODOS los rojos
  }
}

banner('[test:all] RESUMEN');
for (const s of resumen) console.log(`  ${s.name.padEnd(12)} ${(s.code === 0 ? 'PASS' : `FAIL(${s.code})`).padEnd(10)}`);
console.log(`\n[test:all] peor exit = ${peor}`);

const { rama, sha } = datosGit(RAIZ);

// Sin `--trigger` el gate se comporta EXACTAMENTE como antes: no escribe nada ni lanza nada.
if (TRIGGER) {
  if (peor === 0) {
    const marca = marcarUltimoVerde(RAIZ, { sha, rama });
    console.log(`[test:all] verde: último verde marcado en .tmp/ultimo-verde.json (${marca.sha.slice(0, 8)})`);
    process.exit(0);
  }

  const { total, rojos, reporte } = leerReporte(RAIZ);
  const md = contextoDsh({
    raiz: RAIZ,
    app: 'iswc-base',
    repo: 'Jeff-Aporta/is-webcomponents',
    pruebasRojas: juntarRojos(rojos, rojosDeSalida(salidas.join('\n'))),
    totalPruebas: total,
    rama,
    sha,
    extra: [
      '- Kit: `iswc-base` (galería de Web Components). El gate es `deno task test:all` (typecheck + test + audit).',
      `- Reporte de pruebas: \`${reporte ?? '(sin reporte)'}\`. Logs por paso: \`.tmp/gate-<paso>.log\`.`,
      '- Texto del triaje (paso 0): `agents/skills/iswc-foundation/TRIAJE-REFACTOR.md`.',
    ].join('\n'),
  });
  const ruta = escribirContexto(RAIZ, md);
  console.log(`[test:all] contexto del trigger: ${ruta}`);
  const r = llamarDshTrigger({ raiz: RAIZ, repo: 'Jeff-Aporta/is-webcomponents', app: 'iswc-base', sha, md });
  if (r.error) console.error(`[test:all] dsh-trigger no se pudo lanzar (${r.error}). El contexto queda en ${ruta}.`);
  else console.log(`[test:all] dsh-trigger: ${r.comando} → rc=${r.code}${r.salida ? ` · ${r.salida.split('\n')[0]}` : ''}`);
}

process.exit(peor);
