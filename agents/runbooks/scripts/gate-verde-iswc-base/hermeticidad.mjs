#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * hermeticidad.mjs — comprueba que nada versionado nombre una carpeta local de la máquina.
 *
 * QUE HACE:
 *   1. Reusa el núcleo del guardián del kit (`agents/tests/governance/repo/_hermeticity.mjs`), que es la
 *      única fuente de verdad de la regla.
 *   2. Devuelve las violaciones (rutas absolutas a carpetas de trabajo, `file:`/`link:`, symlinks…).
 *   3. Dice cómo arreglar cada una.
 *
 * USO:  node hermeticidad.mjs [--repo=<ruta>] [--simular]
 * SALIDA: JSON por stdout. Codigos: 0 ok · 1 hay violaciones · 2 datos invalidos.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const repo = arg('repo') ?? process.cwd();
const simular = argv.includes('--simular');

const nucleo = join(repo, 'agents', 'tests', 'gobernanza', '_hermeticity.mjs');
if (!existsSync(nucleo)) {
  console.log(JSON.stringify({ ok: false, codigo: 2, motivo: `no existe el núcleo del guardián ${nucleo}` }, null, 2));
  process.exit(2);
}

const { revisarHermeticidad } = await import(pathToFileURL(nucleo).href);
const violaciones = revisarHermeticidad(repo, []);

const out = {
  ok: violaciones.length === 0,
  codigo: violaciones.length === 0 ? 0 : 1,
  repo,
  violaciones: violaciones.length,
  detalle: violaciones,
  motivo: violaciones.length
    ? `${violaciones.length} referencia(s) fuera del proyecto`
    : 'nada versionado referencia rutas fuera del proyecto',
  como_arreglar: violaciones.length
    ? [
        'Nada versionado puede nombrar una carpeta local de la máquina (p. ej. la carpeta del PC o del VPS).',
        'Se sustituye por un marcador (`<raiz-local>`) o por una ruta DENTRO del proyecto.',
        'El guardián W-HERM-01 (agents/tests/governance/quality/hermeticity.test.ts) falla si queda alguna.',
      ]
    : [],
  simulado: simular,
};

console.log(JSON.stringify(out, null, 2));
process.exit(out.codigo);
