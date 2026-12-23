#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
// registry.mjs — el REGISTRO de plugins del kit (`agents/scripts/quality/plugins.json`): lo que hace que
// `L.load('<tag de plugin>')` sepa de qué repo y SHA sale el tag.
//
//   node registry.mjs --base <iswc-base> [--plugin <carpeta del plugin>] [--repo <nombre del repo>]
//
// Comprueba: (a) todo plugin con `sha` declara tags (y el SHA es de 40 hex); (b) lo publicado en
// `dist/cdn/plugins.json` (si existe) sale del registro; (c) si se pasa `--plugin`, sus tags están
// en el registro y coinciden con los de su `plugin.json`.
//
// Salida: JSON { ok, plugins: [...], publicados, falta: [...] }. Códigos: 0 ok · 1 falta algo · 2 datos inválidos.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((s) => { const [k, ...v] = s.split(/\s+/); return [k, v.join(' ')]; }));
if (!args.base) {
  console.error('uso: registry.mjs --base <iswc-base> [--plugin <carpeta>] [--repo <nombre>]');
  process.exit(2);
}
const BASE = args.base.replace(/\\/g, '/');
const ROUTE_REG = join(BASE, 'agents', 'scripts', 'quality', 'plugins.json');
if (!existsSync(ROUTE_REG)) {
  console.error(JSON.stringify({ ok: false, error: `no existe ${ROUTE_REG}` }));
  process.exit(2);
}
const reg = JSON.parse(readFileSync(ROUTE_REG, 'utf8'));
const plugins = Array.isArray(reg.plugins) ? reg.plugins : [];
const falta = [];
for (const p of plugins) {
  if (!p.sha) continue;
  if (!/^[0-9a-f]{40}$/.test(p.sha)) falta.push(`${p.app}: el sha «${p.sha}» no es de 40 hex`);
  if (!Array.isArray(p.tags) || !p.tags.length) falta.push(`${p.app}: no declara sus tags (el loader los necesita para saber a qué plugin pide el tag)`);
  if (!/^[a-z][a-z0-9]*-$/.test(p.prefijo ?? '')) falta.push(`${p.app}: el prefijo «${p.prefijo}» no lleva guion final`);
}

// Lo publicado (dist/cdn/plugins.json) tiene que salir del registro.
let publicados = null;
const routePublic = join(BASE, 'dist', 'cdn', 'plugins.json');
if (existsSync(routePublic)) {
  publicados = JSON.parse(readFileSync(routePublic, 'utf8'));
  for (const p of publicados.plugins ?? []) {
    const origen = plugins.find((x) => x.app === p.app);
    if (!origen) { falta.push(`${p.app}: está publicado pero no en agents/scripts/quality/plugins.json`); continue; }
    if (p.sha !== origen.sha) falta.push(`${p.app}: el sha publicado no es el del registro`);
    if (JSON.stringify(p.tags) !== JSON.stringify(origen.tags)) falta.push(`${p.app}: los tags publicados no son los del registro`);
  }
}

// El plugin que se está creando: sus tags (los de su plugin.json) tienen que estar en el registro.
const pedido = [];
if (args.plugin) {
  const repoPedido = (args.repo ?? '').toLowerCase();
  // `--repo` admite el nombre completo (`Jeff-Aporta/iswc-ui`) o solo el del repo (`iswc-ui`).
  const namePedido = repoPedido.includes('/') ? repoPedido.split('/')[1] : repoPedido;
  const entrada = plugins.find((p) =>
    p.app === repoPedido || p.app === namePedido ||
    namePedido === String(p.repo).split('/')[1].toLowerCase()
  );
  if (!entrada) falta.push(`${args.repo ?? args.plugin}: no está en agents/scripts/quality/plugins.json (añade app, repo, rama, prefijo, sha y tags)`);
  else {
    const manifiesto = join(args.plugin, 'dist', 'cdn', 'plugin.json');
    if (existsSync(manifiesto)) {
      const m = JSON.parse(readFileSync(manifiesto, 'utf8'));
      const tags = Object.keys(m.tags ?? {});
      pedido.push({ app: entrada.app, tags: tags.length, inRegistry: tags.filter((t) => (entrada.tags ?? []).includes(t)).length });
      for (const t of tags) if (!(entrada.tags ?? []).includes(t)) falta.push(`${entrada.app}: el tag «${t}» no está en el registro (el loader no lo encontraría)`);
    }
  }
}

console.log(JSON.stringify({ ok: falta.length === 0, plugins: plugins.map((p) => ({ app: p.app, repo: p.repo, sha: p.sha ?? null, prefijo: p.prefijo ?? null, tags: (p.tags ?? []).length })), publicados: publicados ? publicados.plugins.length : null, pedido, falta }, null, 2));
process.exit(falta.length ? 1 : 0);
