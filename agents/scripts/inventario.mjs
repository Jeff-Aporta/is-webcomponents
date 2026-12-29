// @contexto INDICE.md · agents/skills/iswc-base/inventario.md
/**
 * Escribe `agents/skills/iswc-base/inventario.md`: todas las piezas del kit base y de los plugins del registro.
 *
 *   node agents/scripts/inventario.mjs [carpeta…]   lo regenera; las carpetas son donde están los repos
 *                                                   (por defecto, la vecina del kit y la de Muéstralo)
 *   node agents/scripts/inventario.mjs --comprobar              falla si falta o sobra una pieza; no usa la red
 *
 * Qué piezas hay lo dicen `src/manifest.ts` (las del kit) y `agents/scripts/plugins.json` (las de los plugins).
 * Para qué sirve cada una lo dice su `.json`; de un repo que no esté descargado se conserva lo ya escrito.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..', '..');
const FILE = join(ROOT, 'agents', 'skills', 'iswc-base', 'inventario.md');
const KIT = 'Jeff-Aporta/is-webcomponents';
const ROW = /^\| `([a-z0-9-]+)` \| (.*?) \| (?:\[ficha\]\((.*?)\)|—) \|$/gm;

/** Las piezas que existen, por repo: `[{ repo, privado, tags }]`. */
export function expected(root = ROOT) {
  const manifest = readFileSync(join(root, 'src', 'manifest.ts'), 'utf8');
  const { plugins } = JSON.parse(readFileSync(join(root, 'agents', 'scripts', 'plugins.json'), 'utf8'));
  const own = manifest.split('\n').filter((l) => !l.includes('plugin:')).flatMap((l) => l.match(/tag:\s*'([a-z0-9-]+)'/)?.[1] ?? []);
  const groups = [{ repo: KIT, privado: false, tags: own }, ...plugins.map((p) => ({ repo: p.repo, privado: !!p.privado, tags: p.tags ?? [] }))];
  return groups.map((g) => ({ ...g, tags: [...new Set(g.tags)].sort() })).filter((g) => g.tags.length);
}

/** Las piezas escritas en el inventario, por repo. */
export function written(text) {
  const groups = {};
  for (const part of text.split(/^## /m).slice(1)) {
    const repo = part.slice(0, part.indexOf(' ('));
    groups[repo] = [...part.matchAll(/^(?:\| |- )`([a-z0-9-]+)`/gm)].map((m) => m[1]).sort();
  }
  return groups;
}

/** Lo que falta o sobra en el inventario frente al registro. */
export function differences(text, groups = expected()) {
  const have = written(text);
  const out = [];
  for (const { repo, tags } of groups) {
    const listed = have[repo] ?? [];
    for (const t of tags) if (!listed.includes(t)) out.push(`falta ${t} (${repo})`);
    for (const t of listed) if (!tags.includes(t)) out.push(`sobra ${t} (${repo})`);
  }
  for (const repo of Object.keys(have)) if (!groups.some((g) => g.repo === repo)) out.push(`sobra el repo ${repo}`);
  return out;
}

/** Una descripción en texto: de `<iswc-x>` queda el nombre; del resto del HTML, nada. */
function plain(text) {
  return String(text ?? '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replace(/<\/?([a-z][\w-]*)[^>]*>/gi, (m, tag) => (tag.includes('-') && m[1] !== '/' ? tag : ''))
    .replace(/\s+/g, ' ').replaceAll('|', '/').trim();
}

/** Para qué sirve cada pieza de un repo descargado, y su ficha: `tag -> { use, doc }`. */
function cards(dir, repo) {
  const found = new Map();
  if (!existsSync(join(dir, '.git'))) return found;
  const files = execFileSync('git', ['-C', dir, 'ls-files', '*.json'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n');
  const docs = new Set(execFileSync('git', ['-C', dir, 'ls-files', '*.md'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n'));
  for (const file of files.filter((f) => /(^|\/)components\//.test(f) && !/(^|\/)(dist|vendor)/.test(f))) {
    let card;
    try { card = JSON.parse(readFileSync(join(dir, file), 'utf8')); } catch { continue; }
    if (typeof card?.tag !== 'string' || found.has(card.tag)) continue;
    const md = file.replace(/\.json$/, '.md');
    const use = plain(card.description);
    found.set(card.tag, { use, doc: docs.has(md) ? `https://github.com/${repo}/blob/main/${md}` : '' });
  }
  return found;
}

/** El inventario entero. `previous` conserva lo escrito de los repos que no están descargados. */
export function render(groups, folders, previous = '') {
  const before = new Map([...previous.matchAll(ROW)].map((m) => [m[1], { use: m[2], doc: m[3] ?? '' }]));
  const total = groups.reduce((n, g) => n + g.tags.length, 0);
  const parts = groups.map(({ repo, privado, tags }) => {
    const known = privado ? new Map() : cards(repo === KIT ? ROOT : folders.map((f) => join(f, basename(repo))).find(existsSync) ?? '', repo);
    const info = (t) => (privado ? undefined : known.get(t) ?? before.get(t));
    const full = tags.filter((t) => info(t)?.use);
    const bare = tags.filter((t) => !info(t)?.use);
    const table = full.length ? ['| Pieza | Para qué | Ficha |', '| --- | --- | --- |', ...full.map((t) => `| \`${t}\` | ${info(t).use} | ${info(t).doc ? `[ficha](${info(t).doc})` : '—'} |`), ''] : [];
    const list = bare.length ? [privado ? 'Repo privado: solo los nombres.' : 'Sin descripción propia (piezas internas o de una app):', '', ...bare.map((t) => `- \`${t}\``), ''] : [];
    return [`## ${repo} (${tags.length})`, '', ...table, ...list].join('\n');
  });
  return `---
title: Inventario de componentes ISWC
tags: [iswc-base, skills]
aliases: [inventario]
---

# Inventario de componentes ISWC

Antes de crear una pieza, búscala aquí: kit base y plugins, ${total} en total. Se genera con
\`node agents/scripts/inventario.mjs\`; no lo edites a mano. Cómo se usa cada una está en su ficha.

${parts.join('\n')}`.trimEnd() + '\n';
}

/** Vuelve a escribir el inventario con lo que dicen hoy el manifest y el registro. Devuelve cuántas piezas lista. */
export function update(folders = [join(ROOT, '..'), join(ROOT, '..', '..', '..', 'muestralo-full', 'base')]) {
  const groups = expected();
  writeFileSync(FILE, render(groups, folders, existsSync(FILE) ? readFileSync(FILE, 'utf8') : ''));
  return groups.reduce((n, g) => n + g.tags.length, 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--comprobar')) {
    const wrong = differences(readFileSync(FILE, 'utf8'));
    if (wrong.length) console.error(`Inventario desactualizado. Corre: node agents/scripts/inventario.mjs\n${wrong.join('\n')}`);
    process.exit(wrong.length ? 1 : 0);
  }
  const folders = process.argv.slice(2);
  console.log(`inventario: ${update(folders.length ? folders : undefined)} piezas`);
}
