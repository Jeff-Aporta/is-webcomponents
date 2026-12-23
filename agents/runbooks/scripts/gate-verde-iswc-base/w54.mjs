#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
/**
 * w54.mjs — busca los type/interface top-level que W54 prohíbe en los `.ts` de `src/`.
 *
 * QUE HACE:
 *   1. Recorre los `.ts` de `src/` (salvo `node_modules`, `dist` y carpetas ocultas).
 *   2. Marca los ficheros con `type`/`interface` top-level que NO están en un `*.schemas.ts`
 *      (el sitio donde deben vivir los contratos).
 *   3. Dice, por cada ofensor, a qué `*.schemas.ts` sibling habría que moverlo.
 *
 * USO:  node w54.mjs [--repo=<ruta-del-kit>] [--simular]
 * SALIDA: JSON por stdout. Codigos: 0 ok · 1 hay ofensores · 2 datos invalidos.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const argv = process.argv.slice(2);
const arg = (n) => argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const repo = arg('repo') ?? process.cwd();
const simular = argv.includes('--simular');

if (!existsSync(join(repo, 'src'))) {
  console.log(JSON.stringify({ ok: false, codigo: 2, motivo: 'no hay src/ en el repo indicado' }, null, 2));
  process.exit(2);
}

/** Andén que ya cuenta como contratos (W54 los salta). */
const EXENTOS = [/\.schemas\.ts$/, /\.d\.ts$/, /[\\/]schemas\.ts$/];

async function* walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'node_modules' || e.name === 'dist' || e.name.startsWith('.')) continue;
      yield* walk(p);
    } else {
      yield p;
    }
  }
}

const ofensores = [];
for await (const p of walk(join(repo, 'src'))) {
  if (!p.endsWith('.ts')) continue;
  if (EXENTOS.some((re) => re.test(p))) continue;
  if (p.includes('/_testing/') || p.includes('.test.')) continue;
  const text = readFileSync(p, 'utf8');
  const types = (text.match(/^(?:export\s+)?type\s+\w+/gm) ?? []).length;
  const ifs = (text.match(/^(?:export\s+)?interface\s+\w+/gm) ?? []).length;
  if (types || ifs) {
    const rel = relative(repo, p).replaceAll('\\', '/');
    // El destino natural: un *.schemas.ts hermano con el nombre del módulo.
    const destino = rel.replace(/\.ts$/, '.schemas.ts');
    ofensores.push({ fichero: rel, type: types, interface: ifs, destination_sugerido: destino });
  }
}

const out = {
  ok: ofensores.length === 0,
  codigo: ofensores.length === 0 ? 0 : 1,
  repo,
  ofensores: ofensores.length,
  detalle: ofensores,
  notices: simular
    ? ['simular: no se ha modificado nada']
    : [
        'Regla: los type/interface top-level viven en un *.schemas.ts (Zod) y se importan desde ahí.',
        'El fichero shared/schemas.ts es la EXCEPCIÓN del kit (contratos del vendor por secciones).',
      ],
  motivo: ofensores.length ? `${ofensores.length} fichero(s) con type/interface top-level` : 'sin ofensores',
};

console.log(JSON.stringify(out, null, 2));
process.exit(out.codigo);
