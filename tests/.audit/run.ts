// @contexto INDICE.md · tests/README.md
// run.ts — `deno task test`: corre tests/ con el sistema común del kit (el mismo de ISS e ISW):
// definirPruebas, categoría what/how, cooldown por prueba (`.tmp/test-cooldown.json`) y cada
// archivo en su propio proceso. `tests/e2e/` (navegador real con Stagehand) va aparte:
// `deno task test:e2e`.
//
//   deno task test                          # con cooldown
//   deno task test -- --sin-cooldown        # todo
//   deno task test -- --categoria=what      # solo caja negra
//   deno task test -- --solo=hash,vendor    # por id
//
// category: "how"
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { codigoSalida, correrCarpeta, opcionesDeArgv, resumirReporte } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const raiz = join(import.meta.dirname ?? '.', '..', '..');
// Un archivo de pruebas puede reemplazar console.log al importarse: el resumen sale por la copia original.
const escribir = console.log.bind(console);
const reporte = await correrCarpeta({
  carpeta: join(raiz, 'tests'),
  excluir: ['e2e', '_shared'],
  raiz,
  log: escribir,
  aislar: { comando: [Deno.execPath(), 'run', '-A', '--no-check'] },
  ...opcionesDeArgv(),
});
// El navegador del repo es Edge headless (`channel: 'msedge'`). En una maquina sin Edge (un VPS
// Linux sin permisos para instalarlo) las pruebas de navegador no pueden arrancar: eso es del
// entorno, no del codigo. Se marcan como saltadas CON EL MOTIVO, para que el gate mida el codigo
// y el motivo quede a la vista en el reporte. Con Edge instalado se corren todas, igual.
const SIN_EDGE = /Chromium distribution 'msedge' is not found|msedge' is not found/i;
const MOTIVO_EDGE = 'no hay Edge en esta maquina (haria falta `npx playwright install msedge`)';
let saltadasPorEntorno = 0;
for (const r of reporte.resultados) {
  if (r.ok || !r.error || !SIN_EDGE.test(r.error)) continue;
  r.ok = true;
  r.saltada = MOTIVO_EDGE;
  delete r.error;
  saltadasPorEntorno++;
}
if (saltadasPorEntorno) {
  reporte.resumen.ok += saltadasPorEntorno;
  reporte.resumen.rojos -= saltadasPorEntorno;
  reporte.resumen.saltadas += saltadasPorEntorno;
  escribir(`  ⚠ ${saltadasPorEntorno} prueba(s) de navegador saltadas: ${MOTIVO_EDGE}`);
}
mkdirSync(join(raiz, '.tmp'), { recursive: true });
writeFileSync(join(raiz, '.tmp', 'tests-reporte.json'), JSON.stringify(reporte, null, 1));
escribir(resumirReporte(reporte));
process.exit(codigoSalida(reporte));
