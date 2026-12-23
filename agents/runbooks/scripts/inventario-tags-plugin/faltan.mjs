// @contexto INDICE.md · agents/runbooks/README.md
// faltan.mjs — qué tags publica el ecosistema y NO están en el inventario del kit.
//
//   node agents/runbooks/scripts/inventario-tags-plugin/faltan.mjs            # texto
//   node agents/runbooks/scripts/inventario-tags-plugin/faltan.mjs --json     # JSON
//
// Salida: 0 ok · 1 faltan tags · 2 datos inválidos (el REGISTRO no se puede leer).
// El REGISTRO (agents/scripts/quality/plugins.json) es la fuente de lo que publica cada plugin; el inventario
// (src/manifest.ts) es la lista de tags del kit. Las LIBs del kit son las de la familia `iswc-*`;
// las APPS del ecosistema (el CRM, la app de pedidos) las enruta el gateway, no el inventario.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const Registry = join(RAIZ, 'agents', 'scripts', 'quality', 'plugins.json');
const MANIFEST = join(RAIZ, 'src', 'manifest.ts');

const esLibDelKit = (repo) => /^Jeff-Aporta\/iswc-[\w-]+$/.test(String(repo ?? ''));

let registro;
try {
  registro = JSON.parse(readFileSync(Registry, 'utf8'));
} catch (e) {
  console.error(`faltan.mjs: no se puede leer el REGISTRO: ${e?.message ?? e}`);
  process.exit(2);
}
const plugins = Array.isArray(registro?.plugins) ? registro.plugins : [];
if (!plugins.length) {
  console.error('faltan.mjs: el REGISTRO no tiene plugins');
  process.exit(2);
}

const manifiesto = readFileSync(MANIFEST, 'utf8');
const inventario = new Map();
for (const m of manifiesto.matchAll(/\{ tag: '([^']+)'[^}]*\}/g)) {
  const tag = m[1];
  if (inventario.has(tag)) continue;
  const plugin = /plugin:\s*\{\s*repo:\s*'([^']+)'/.exec(m[0])?.[1] ?? null;
  const categoria = /category:\s*'([^']+)'/.exec(m[0])?.[1] ?? null;
  inventario.set(tag, { plugin, categoria });
}

const faltan = [];
for (const plugin of plugins) {
  if (!esLibDelKit(plugin.repo)) continue;
  for (const tag of plugin.tags ?? []) {
    if (inventario.has(tag)) continue;
    faltan.push({ tag, plugin: plugin.app, repo: plugin.repo });
  }
}

const json = process.argv.includes('--json');
if (json) {
  console.log(JSON.stringify({ faltan }, null, 2));
} else if (!faltan.length) {
  console.log('faltan.mjs: OK — el inventario del kit cubre los tags de todas las LIBs');
} else {
  console.log(`faltan.mjs: ${faltan.length} tags publicados sin inventario:`);
  for (const f of faltan) console.log(`  ${f.tag} (${f.plugin} · ${f.repo})`);
}
process.exit(faltan.length ? 1 : 0);
