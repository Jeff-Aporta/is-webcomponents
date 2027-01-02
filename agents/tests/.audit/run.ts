// @contexto INDICE.md · agents/tests/README.md
// run.ts — `deno task test`: corre agents/tests/ con el sistema común del kit (el mismo de ISS e ISW):
// definirPruebas, categoría what/how, cooldown por prueba (memoria del proyecto: `~/.cooldown/iswc-base.sqlite`, guardada con DER) y cada
// archivo en su propio proceso. `agents/tests/e2e/` (navegador real con Playwright) va aparte:
// `deno task test:e2e`.
//
//   deno task test                          # con cooldown
//   deno task test -- --categoria=what      # solo caja negra
//   deno task test -- --solo=hash,vendor    # por id
//
// El `localStorage` de Deno es SQLite y vive en el `DENO_DIR`: si esa carpeta no se puede
// escribir, las pruebas que guardan estado fallan con «attempt to write a readonly
// database» (es del entorno, no del código). Antes de lanzar nada se deja un `DENO_DIR`
// escribible: los archivos de pruebas corren en su propio proceso y heredan el entorno.
//
// La caché de npm también tiene que ser escribible (`npm pack` escribe en ella): si no,
// la prueba del tarball sale en rojo con «npm error code EACCES».
//
// Y el cerrojo del repo (`.tmp/build.lock`): `dist/cdn/` se borra y se rehace en cada build,
// y las pruebas leen ese dist. Si dos gates del mismo repo corren a la vez (el del gestor y
// el de una sesion), el build del uno borra el dist mientras el otro lo esta leyendo: salen
// rojos fantasma («dist/cdn/_chunks/ vacio», «ENOENT: deps/core.json») que no son fallos de
// codigo. El cerrojo es UNO solo y exclusivo: el build lo toma para construir y el gate lo
// toma para leer; quien llega segundo espera.
//
// category: "how"
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { codigoSalida, correrCarpeta, opcionesDeArgv, resumirReporte } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { denoDirEscribible } from '../_shared/deno-dir.ts';
import { npmCacheEscribible } from '../_shared/npm-cache.ts';
import { usarMemoria } from '../../plugins/iswc-salud/memoria.ts';
import { soltarCerrojo, tomarCerrojo } from '../../scripts/lock.mjs';

const raiz = join(import.meta.dirname ?? '.', '..', '..', '..');
// Un archivo de pruebas puede reemplazar console.log al importarse: el resumen sale por la copia original.
const escribir = console.log.bind(console);
// Las pruebas heredan el entorno: si el `DENO_DIR` no se puede escribir, se prepara uno
// escribible (dentro de `.tmp/`) antes de lanzarlas.
const denoDir = denoDirEscribible(raiz);
if (denoDir && denoDir !== process.env['DENO_DIR']) {
  process.env['DENO_DIR'] = denoDir;
  escribir(`  · DENO_DIR escribible para las pruebas: ${denoDir}`);
}
const npmCache = npmCacheEscribible(raiz);
if (npmCache && npmCache !== process.env['npm_config_cache']) {
  process.env['npm_config_cache'] = npmCache;
  escribir(`  · caché de npm escribible para las pruebas: ${npmCache}`);
}
// Cerrojo del repo: espera a que termine el build que este corriendo (si hay uno) y lo
// retiene mientras se leen las hojas de `dist/cdn/`.
const cerrojo = await tomarCerrojo({ ruta: join(raiz, '.tmp', 'build.lock'), nombre: 'gate' });
if (!cerrojo.ok) {
  escribir(`  · ${cerrojo.motivo}`);
  process.exit(1);
}
process.on('exit', () => soltarCerrojo({ ruta: join(raiz, '.tmp', 'build.lock'), pid: cerrojo.pid }));
// La entrada de cada proceso hijo: el envoltorio que aísla el almacén del proceso
// (`agents/scripts/prueba-hijo.ts`). El codigo compartido no importa `node:sqlite`.
process.env['ISWC_TEST_ENTRY'] = join(raiz, 'agents', 'scripts', 'prueba-hijo.ts');
usarMemoria('iswc-base');
const reporte = await correrCarpeta({
  carpeta: join(raiz, 'agents', 'tests'),
  excluir: ['e2e', '_shared'],
  raiz,
  log: escribir,
  // `--no-lock`: una prueba puede importar un módulo REMOTO (el núcleo real de DER que sirve el API
  // de prueba); con el lock abierto, cada corrida dejaría su entrada (y sus puertos) en `deno.lock`.
  aislar: { comando: [Deno.execPath(), 'run', '-A', '--no-check', '--no-lock'] },
  // Los archivos van en su propio proceso: se pueden correr a la vez sin pisarse (el proceso es el
  // que aísla los globales). `ISWC_TEST_CONCURRENCIA` (o 3) dice cuántos a la vez: el gate del kit
  // tarda así menos de la mitad que con los archivos de uno en uno.
  concurrencia: Number(process.env['ISWC_TEST_CONCURRENCIA'] ?? 3),
  ...opcionesDeArgv(),
});
// El navegador del repo es Edge headless (`channel: 'msedge'`). En una maquina sin Edge (un VPS
// Linux sin permisos para instalarlo) las pruebas de navegador no pueden arrancar: eso es del
// entorno, no del codigo. Se marcan como saltadas CON EL MOTIVO, para que el gate mida el codigo
// y el motivo quede a la vista en el reporte. Con Edge instalado se corren todas, igual.
const SIN_EDGE = /Chromium distribution 'msedge' is not found|msedge' is not found/i;
const MOTIVO_EDGE = 'no hay Edge en esta maquina (haria falta `npx playwright install msedge`)';
// La MISMA razón (no hay Edge en la maquina) escrita por la propia prueba que lo detecta: si su motivo
// no esta en la lista blanca de mas abajo, un salto de entorno sale como rojo y tumba el gate.
const MOTIVO_EDGE_PROPIA = 'no hay navegador (Edge) en esta máquina';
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
// Un salto es ROJO (PROFUNDA.md §7, encargo rescate-iswc): toda prueba saltada falla con su motivo, salvo la
// lista blanca de ENTORNO (motivos de la maquina, no del codigo). Añadir un motivo exige documentarlo aqui.
//   - sin Edge: la maquina no tiene `msedge` (ver arriba).
//   - sin Edge, escrito por la propia prueba (`no hay navegador (Edge) en esta máquina`): la misma razón.
//   (El modelo local de la prueba semantica NO es motivo de salto: la IA que corre local se instala en la
//   maquina, en ~/.cache/huggingface/hub o en TEST_E5_MODEL_DIR. Sin el modelo la prueba es roja.)
const MOTIVOS_DE_ENTORNO = [MOTIVO_EDGE, MOTIVO_EDGE_PROPIA];
let saltadasRojas = 0;
for (const r of reporte.resultados) {
  if (!r.saltada || MOTIVOS_DE_ENTORNO.some((m) => String(r.nombre).includes(`[SALTADA: ${m}`) || String(r.saltada).startsWith(m))) continue;
  r.ok = false;
  r.error = `prueba saltada (un salto es rojo): ${r.saltada}`;
  delete r.saltada;
  saltadasRojas++;
}
if (saltadasRojas) {
  reporte.resumen.ok -= saltadasRojas;
  reporte.resumen.rojos += saltadasRojas;
  reporte.resumen.saltadas -= saltadasRojas;
  escribir(`  ✗ ${saltadasRojas} prueba(s) saltadas fuera de la lista blanca de entorno: cuentan como rojas`);
}
mkdirSync(join(raiz, '.tmp'), { recursive: true });
writeFileSync(join(raiz, '.tmp', 'tests-reporte.json'), JSON.stringify(reporte, null, 1));
escribir(resumirReporte(reporte));
process.exit(codigoSalida(reporte));
