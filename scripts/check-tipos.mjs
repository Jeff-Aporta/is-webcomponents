#!/usr/bin/env node
// @ts-check
/**
 * check-tipos.mjs — el check de tipos del repo, con la exclusión JUSTIFICADA de los
 * ficheros que no se pueden comprobar sin red.
 *
 * POR QUÉ ESTE SCRIPT Y NO SOLO `deno check`: `deno check` ABORTA en el primer import
 * remoto (`https://cdn.jsdelivr.net/…`) y entonces no se ve NINGÚN otro error del repo.
 * Además separa los errores de TIPO de los de ENTORNO (TS2307: el vendor sin vendorizar,
 * los artefactos de build que no existen, las dependencias que no están en el import map).
 *
 * Por qué existe: `deno check` ABORTA en el primer import remoto (`https://cdn.jsdelivr.net/…`),
 * así que sin este script no se ve NINGÚN otro error del repo. Los ficheros excluidos son
 * placeholders por diseño (el conversor de apps se baja del CDN en tiempo de build) y su
 * contenido NO se reescribe: son `src/utils/build.ts` de las plantillas y de los entregables.
 *
 * Uso: node scripts/check-tipos.mjs [--json]
 */
import { readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

const JSON_OUT = process.argv.includes('--json');

/** Ficheros que importan de un CDN (no se pueden comprobar sin red). */
const PLACEHOLDERS = [
  'agents/skills/iswc-foundation/templates/src/utils/build.ts',
  'agents/skills/iswc-foundation/templates-lib/src/utils/build.ts',
  'agents/skills/iswc-foundation/templates/src/js/iswc.ts',
  'entregables/apps/cuestralo-v2/src/utils/build.ts',
  'entregables/apps/front-crm/src/utils/build.ts',
];

/**
 * Zonas que NO son de este repo: las PLANTILLAS del estándar y los ENTREGABLES (apps
 * completas). Cada una tiene su propio `deno.json`, su propio import map y su propio
 * vendor: se typechean EN LA APP QUE LAS COPIA, no aquí. Sus imports apuntan al vendor
 * (`src/vendor/iswc-base/…`, que no existe hasta que la app lo vendoriza) y a Playwright
 * (que no está en su import map), así que aquí solo darían errores de ENTORNO.
 */
const ZONAS_DE_OTRA_APP = [
  'agents/skills/iswc-foundation/templates/',
  'agents/skills/iswc-foundation/templates-lib/',
  'entregables/apps/',
];

/** Los `.ts` versionados (excluye `dist/`, que se genera). */
function ficheros() {
  const salida = execFileSync('git', ['ls-files', '*.ts'], { encoding: 'utf8', maxBuffer: 64e6 });
  return salida.split('\n').filter(Boolean).filter((f) => !f.startsWith('dist/'));
}

const todos = ficheros();
const deOtraApp = todos.filter((f) => ZONAS_DE_OTRA_APP.some((z) => f.startsWith(z)));
const entrada = todos.filter((f) => !PLACEHOLDERS.includes(f) && !ZONAS_DE_OTRA_APP.some((z) => f.startsWith(z)));

const corrido = spawnSync('deno', ['check', '-q', ...entrada], { encoding: 'utf8', maxBuffer: 512e6 });
const codigo = corrido.status ?? 1;
const salida = `${corrido.stdout ?? ''}${corrido.stderr ?? ''}`;

const errores = [...salida.matchAll(/^(TS\d{4}) \[ERROR\]: (.*)$/gm)].map((m) => ({ codigo: m[1], texto: m[2] }));
/**
 * `TS2307` = "no encuentro el módulo": no es un error de TIPO sino de ENTORNO (el vendor
 * no está vendorizado en el kit, los artefactos de build no existen, las dependencias JSR
 * del import map de la plantilla no están en el del kit). Se cuentan aparte y se listan.
 */
const deTipo = errores.filter((e) => e.codigo !== 'TS2307');
const deEntorno = errores.filter((e) => e.codigo === 'TS2307');
const porFichero = {};
const detalle = [];
for (const bloque of salida.split(/\n(?=TS\d{4} \[ERROR\])/).filter((b) => /^TS\d{4}/.test(b))) {
  const loc = bloque.match(/at file:\/\/\/(.+?):(\d+):(\d+)/);
  const cod = bloque.match(/^TS(\d{4}) \[ERROR\]: (.*)/);
  if (!loc || !cod) continue;
  const f = loc[1].replace(/^\/root\/work\/_wt-tipado\//, '');
  porFichero[f] = (porFichero[f] ?? 0) + 1;
  detalle.push(`${f}:${loc[2]} TS${cod[1]} ${cod[2].slice(0, 60)}`);
}

if (JSON_OUT) {
  console.log(JSON.stringify({ ficheros: todos.length, comprobados: entrada.length, excluidos: PLACEHOLDERS, deOtraApp: deOtraApp.length, erroresDeTipo: deTipo.length, erroresDeEntorno: deEntorno.length, porFichero, detalle }, null, 2));
} else {
  console.log(`check-tipos: ${entrada.length} ficheros comprobados (${PLACEHOLDERS.length} por import remoto, ${deOtraApp.length} de otras apps)`);
  console.log(`errores de TIPO: ${deTipo.length} · errores de entorno (TS2307, vendor/artefactos): ${deEntorno.length}`);
  for (const [f, n] of Object.entries(porFichero).sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)} ${f}`);
  if (deTipo.length) console.log(salida.split('\n').slice(0, 60).join('\n'));
}
process.exit(codigo === 0 && deTipo.length === 0 ? 0 : 1);
