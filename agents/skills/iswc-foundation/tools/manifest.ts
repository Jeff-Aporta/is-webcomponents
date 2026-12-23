// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/tools/manifest.ts
// @contexto INDICE.md · agents/skills/README.md
/**
 * manifest.ts — regenera los manifiestos de templates (`templates/manifest.json` y `templates-lib/manifest.json`):
 * las listas que copian `create-iswc-app` y `create-iswc-lib`. Por HTTPS no se puede listar una carpeta: la
 * herramienta lee estas listas.
 *   deno run -A agents/skills/iswc-foundation/tools/manifest.ts           # escribe
 *   deno run -A agents/skills/iswc-foundation/tools/manifest.ts --check   # exit 1 si alguna está desactualizada
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Capas de templates: la de la app y la de la lib (esta segunda sobrescribe a la primera). */
const Layers = ['templates', 'templates-lib'];

const list = (T: string, dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = join(dir, e.name);
  return e.isDirectory() ? list(T, p) : [relative(T, p).split('\\').join('/')];
});

let desactualizado = false;
for (const layer of Layers) {
  const T = fileURLToPath(new URL(`../${layer}/`, import.meta.url));
  const archivos = list(T, T).filter((f) => f !== 'manifest.json').sort();
  const text = `${JSON.stringify({ archivos }, null, 2)}\n`;
  const route = join(T, 'manifest.json');
  if (Deno.args.includes('--check')) {
    let actual = '';
    try { actual = readFileSync(route, 'utf8'); } catch { /* falta */ }
    if (actual !== text) {
      console.error(`${layer}/manifest.json desactualizado: deno run -A agents/skills/iswc-foundation/tools/manifest.ts`);
      desactualizado = true;
    } else console.log(`${layer}/manifest.json al día (${archivos.length} archivos)`);
  } else {
    writeFileSync(route, text);
    console.log(`${layer}/manifest.json: ${archivos.length} archivos`);
  }
}
if (desactualizado) Deno.exit(1);
