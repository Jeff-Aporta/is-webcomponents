#!/usr/bin/env node
// @contexto INDICE.md · agents/runbooks/README.md
// cruces.mjs — los CRUCES del núcleo: qué archivos del núcleo importan un dominio que se va a un plugin.
// (Protocolo 17, sección 2: el núcleo nunca importa un plugin; el cruce se pide por tag al loader.)
//
//   node cruces.mjs --base <iswc-base> [--dominios charts,data-viz,data,files,media]
//
// Salida: JSON { ok, dominios, cruces: [{archivo, dominio, import}], excepciones }.
// Códigos: 0 = no hay cruces (listo para el plugin) · 1 = quedan cruces · 2 = datos inválidos.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map((s) => { const [k, ...v] = s.split(/\s+/); return [k, v.join(' ')]; }));
if (!args.base) {
  console.error('uso: cruces.mjs --base <iswc-base> [--dominios charts,data-viz,data,files,media]');
  process.exit(2);
}
const BASE = args.base.replace(/\\/g, '/');
const COMPONENTES = join(BASE, 'src', 'components');
if (!existsSync(COMPONENTES)) {
  console.error(JSON.stringify({ ok: false, error: `no existe ${COMPONENTES}` }));
  process.exit(2);
}
const DOMINIOS = (args.dominios ?? 'charts,data-viz,data,files,media').split(',').map((s) => s.trim()).filter(Boolean);
/** Lo que se queda en el núcleo de `media`: el ícono. */
const SE_QUEDAN = ['media/icon'];
/** Archivos que se van ENTEROS a un plugin (con el dominio que usan): no son frontera del núcleo. */
const SE_VAN_ENTEROS = ['overlays/pdf-viewer'];

const archivos = [];
const visitar = (dir) => {
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = join(dir, e.name);
    if (e.isDirectory()) visitar(p);
    else if (p.endsWith('.ts')) archivos.push(p);
  }
};
visitar(COMPONENTES);

const cruces = [];
const excepciones = [];
for (const abs of archivos) {
  const rel = relative(COMPONENTES, abs).split('\\').join('/');
  const dominioArchivo = rel.split('/')[0];
  if (DOMINIOS.includes(dominioArchivo)) continue; // el dominio entero se va
  const txt = readFileSync(abs, 'utf8');
  for (const m of txt.matchAll(/@jeff-aporta\/iswc-base\/components\/([^'"\s]+)/g)) {
    const destino = m[1].replace(/\.js$/, '');
    const dominio = destino.split('/')[0];
    if (!DOMINIOS.includes(dominio)) continue;
    if (SE_QUEDAN.some((s) => destino === s || destino.startsWith(`${s}/`))) {
      excepciones.push({ archivo: rel, import: destino, motivo: 'se queda en el núcleo' });
      continue;
    }
    if (SE_VAN_ENTEROS.some((s) => rel.startsWith(s))) {
      excepciones.push({ archivo: rel, import: destino, motivo: 'se va entero con su dominio' });
      continue;
    }
    cruces.push({ archivo: rel, dominio, import: destino });
  }
}

console.log(JSON.stringify({ ok: cruces.length === 0, dominios: DOMINIOS, cruces, excepciones }, null, 2));
process.exit(cruces.length ? 1 : 0);
