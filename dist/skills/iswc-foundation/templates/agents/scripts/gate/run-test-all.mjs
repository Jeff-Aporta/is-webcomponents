// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/scripts/gate/run-test-all.mjs
// @contexto INDICE.md · agents/skills/README.md
// run-test-all.mjs — bateria completa (`deno task test:all`; la usa tambien el gate del sync).
//
// Pasos, todos con el cooldown del kit (x600: un verde reciente no se repite, un rojo corre siempre):
//   1. build       - `deno task build`. Cooldown por tiempo Y huella de sus entradas: si cambio
//                    src/, view/, deno.json o el build de estilos, corre aunque este en cooldown.
//   2. check       - typecheck (`deno task check`). Mismo criterio de huella.
//   3. pin         - inventario de pines: un solo SHA de 40 hex, sin refs mutables.
//   4. test:health - agents/tests/ sin e2e; el cooldown es por prueba (runner del kit).
//   5. test:e2e    - agents/tests/e2e en navegador (Playwright); cooldown por prueba.
//
// Por defecto corre TODO y sale con el peor exit (todos los rojos de una vez); `--halt` corta en el
// primer rojo. `TEST_COOLDOWN=0` o `--sin-cooldown` corren todo (diagnostico; el sync nunca los usa).
//
// `--trigger` (plan maestro «PLAN-TRIGGERS-AGENTES» §3.3): si el gate sale rojo, escribe el
// contexto del agente en `.tmp/trigger-tests.md` y llama a
// `dsh-trigger <repo> --origen test-all --huella tests-<app>-<sha8>`. Si sale verde, actualiza la
// marca del ultimo verde (`.tmp/ultimo-verde.json`). Sin `--trigger` el gate se comporta igual que
// siempre: no escribe nada ni lanza nada.
import process from 'node:process';
import { crearGate } from './gate-cooldown.mjs';
import {
  contextoDsh,
  datosGit,
  escribirContexto,
  juntarRojos,
  leerReporte,
  llamarDshTrigger,
  marcarUltimoVerde,
  rojosDeSalida,
} from './trigger-dsh.mjs';

const RAIZ = process.cwd();
const halt = process.argv.includes('--halt');
const TRIGGER = process.argv.includes('--trigger');
const APP = '__APP__';
const REPO = '__APP_REPO__';
const banner = (s) => console.log(`\n${'='.repeat(72)}\n${s}\n${'='.repeat(72)}`);
const paso = crearGate({ raiz: RAIZ, log: (m) => console.log(`[test:all] ${m}`), err: (m) => console.error(`[test:all] ${m}`) });
const ENTRADAS = ['src', 'view', 'deno.json', 'agents/scripts/build'];

const pasos = [
  { id: 'build', label: 'build', cmd: 'deno', args: ['task', 'build'], entradas: ENTRADAS },
  { id: 'check', label: 'check', cmd: 'deno', args: ['task', 'check'], entradas: [...ENTRADAS, 'agents/tests'] },
  { id: 'pin', label: 'pin', cmd: 'deno', args: ['task', 'pin'], entradas: ['index.html', 'src', 'view', 'deno.json'] },
  { id: 'test:health', label: 'test:health', cmd: 'deno', args: ['run', '-A', 'agents/scripts/gate/test-health.mjs'], cooldown: false },
  { id: 'test:e2e', label: 'test:e2e', cmd: 'deno', args: ['run', '-A', 'agents/scripts/gate/e2e/run.ts'], cooldown: false },
];

const resumen = [];
const salidas = [];
let peor = 0;
for (const p of pasos) {
  banner(`[test:all] ${p.label}`);
  const t0 = Date.now();
  const code = paso({ ...p, capturar: TRIGGER });
  salidas.push(paso.ultimaSalida ?? '');
  resumen.push({ name: p.label, code, ms: Date.now() - t0 });
  if (code !== 0) {
    peor = Math.max(peor, code);
    if (halt) break;
  }
}
banner('[test:all] RESUMEN');
for (const s of resumen) console.log(`  ${s.name.padEnd(14)} ${(s.code === 0 ? 'PASS' : `FAIL(${s.code})`).padEnd(10)} ${s.ms}ms`);
console.log(`\n[test:all] peor exit = ${peor}`);

if (TRIGGER) {
  const { rama, sha } = datosGit(RAIZ);
  if (peor === 0) {
    const marca = marcarUltimoVerde(RAIZ, { sha, rama });
    console.log(`[test:all] verde: ultimo verde marcado en .tmp/ultimo-verde.json (${marca.sha.slice(0, 8)})`);
  } else {
    const { total, rojos, reporte } = leerReporte(RAIZ);
    const md = contextoDsh({
      raiz: RAIZ,
      app: APP,
      repo: REPO,
      pruebasRojas: juntarRojos(rojos, rojosDeSalida(salidas.join('\n'))),
      totalPruebas: total,
      rama,
      sha,
      extra: [
        `- App: \`${APP}\` (kit \`iswc-base\` pineado).`,
        `- Reporte de pruebas: \`${reporte ?? '(sin reporte)'}\`. Logs por paso: \`.tmp/gate-<paso>.log\`.`,
        '- Texto del triaje (paso 0): `specs/TRIAJE-REFACTOR.md`.',
      ].join('\n'),
    });
    const ruta = escribirContexto(RAIZ, md);
    console.log(`[test:all] contexto del trigger: ${ruta}`);
    const r = llamarDshTrigger({ raiz: RAIZ, repo: REPO, app: APP, sha, md });
    if (r.error) console.error(`[test:all] dsh-trigger no se pudo lanzar (${r.error}). El contexto queda en ${ruta}.`);
    else console.log(`[test:all] dsh-trigger: ${r.comando} -> rc=${r.code}${r.salida ? ` · ${r.salida.split('\n')[0]}` : ''}`);
  }
}

process.exit(peor);
