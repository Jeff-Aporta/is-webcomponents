// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/scripts/gate/test-health.mjs
// @contexto INDICE.md · agents/skills/README.md
// test-health.mjs — pruebas de salud: TODO `agents/tests/` menos `agents/tests/e2e` (eso lo corre test:e2e).
// Sistema comun del kit: recorre la carpeta, toma solo los *.test.ts, importa la lista que cada uno
// exporta por defecto (`definirPruebas`) y corre las pruebas UNA POR UNA, con cooldown (x600: un
// verde reciente no se repite; un rojo corre siempre). Un id repetido entre archivos aborta la corrida.
//   deno task test:health [--solo=a,b] [--categoria=what|how] [--sin-cooldown]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { codigoSalida, correrCarpeta, opcionesDeArgv, resumirReporte } from '../../../src/vendor/iswc-base/tools/pruebas.ts';

const raiz = Deno.cwd();
// La entrada de cada proceso hijo: el envoltorio que registra el motor SQLite de la app.
process.env['ISWC_TEST_ENTRY'] = join(raiz, 'agents', 'scripts', 'prueba-hijo.ts');
// Cada archivo en su proceso: varios instalan DOM, localStorage o fetch globales.
const reporte = await correrCarpeta({
  carpeta: join(raiz, 'agents', 'tests'),
  excluir: ['e2e'],
  raiz,
  aislar: { comando: [Deno.execPath(), 'run', '-A', '--no-check'] },
  ...opcionesDeArgv(),
});
console.log(resumirReporte(reporte));
mkdirSync(join(raiz, '.tmp'), { recursive: true });
writeFileSync(join(raiz, '.tmp', 'test-health.json'), JSON.stringify(reporte, null, 2));
Deno.exit(codigoSalida(reporte));
