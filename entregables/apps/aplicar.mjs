#!/usr/bin/env node
/**
 * aplicar.mjs — copia los cambios de las apps (este mismo directorio) a sus repos.
 *
 *   node aplicar.mjs             → informa de lo que cambiaría (no escribe)
 *   node aplicar.mjs --aplicar   → lo escribe
 *
 * Los ficheros de cada app están en `<app>/<ruta dentro del repo>`: se copian tal cual al repo.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const aplicar = process.argv.includes('--aplicar');

/** Dónde vive cada app. */
const REPOS = {
  'cuestralo-v2': 'D:/VPS/transversales/muestralo-full/base/muestralo-cli',
  'front-crm': 'D:/VPS/projs/crm/front-crm',
};

/** Ficheros que se copian (los que hay en el entregable). */
function ficheros(dir, base = dir, out = []) {
  for (const nombre of readdirSync(dir)) {
    const p = join(dir, nombre);
    if (statSync(p).isDirectory()) ficheros(p, base, out);
    else out.push(relative(base, p).replaceAll('\\', '/'));
  }
  return out;
}

let cambios = 0;
let iguales = 0;
for (const [app, repo] of Object.entries(REPOS)) {
  const origen = join(aqui, app);
  if (!existsSync(origen)) {
    console.log(`· ${app}: no hay entregable`);
    continue;
  }
  if (!existsSync(repo)) {
    console.log(`· ${app}: no existe el repo ${repo}`);
    continue;
  }
  console.log(`\n${app} → ${repo}`);
  for (const rel of ficheros(origen)) {
    const destino = join(repo, rel);
    const nuevo = readFileSync(join(origen, rel));
    const viejo = existsSync(destino) ? readFileSync(destino) : null;
    if (viejo && viejo.equals(nuevo)) {
      iguales++;
      console.log(`  = ${rel} (ya estaba)`);
      continue;
    }
    cambios++;
    if (aplicar) {
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, nuevo);
      console.log(`  ✓ ${rel}`);
    } else {
      console.log(`  · ${rel} (cambiaría)`);
    }
  }
}

console.log(`\n${cambios} fichero(s) a cambiar, ${iguales} ya estaban. ${aplicar ? 'APLICADO.' : 'Sin escribir (usa --aplicar).'}`);
if (!aplicar && cambios > 0) console.log('Los cambios de HTML que hay que hacer a mano están en APLICAR.md.');
