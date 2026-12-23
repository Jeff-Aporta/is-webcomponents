// @contexto INDICE.md · agents/scripts/README.md
// index-md.mjs — genera INDICE.md: el indice de TODOS los md del repo.
//
//   deno task indice
//
// Recorre los md versionados (fuera de node_modules, dist y .tmp*), los agrupa por dominio en un
// orden fijo y escribe una fila por documento: el titulo (el primer #), la ruta relativa como
// enlace y la URL raw. Es idempotente: correrlo dos veces da el mismo archivo.
//
// El indice es la bisagra de la jerarquia para agentes:
//   AGENTS.md (~150 lineas) -> INDICE.md -> agents/specs/constitution.md -> skill principal -> md del dominio
//
// Y cada fuente lleva la cabecera `// @contexto INDICE.md · <md del dominio>`: las dos rutas que
// hay que leer antes de tocar ese archivo.
//
// Ademas del inventario de md, el indice lleva el MAPA DEL ECOSISTEMA (que skill cubre cada
// componente, que LIBs y que APPs hay y donde vive cada una). El mapa sale de
// `agents/scripts/quality/ecosistema.json`: una sola fuente, para que el indice y las skills no se separen.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = process.cwd();

/**
 * Plugins del ecosistema (`agents/scripts/quality/plugins.json`): los componentes que viven en otra LIB. Se listan aquí
 * para que un agente sepa que el tag NO es del kit (y de qué repo sale).
 */
function pluginsDelEcosistema() {
  const route = join(RAIZ, 'agents', 'scripts', 'quality', 'plugins.json');
  if (!existsSync(route)) return [];
  try {
    const cfg = JSON.parse(readFileSync(route, 'utf8'));
    return (cfg.plugins ?? [])
      .filter((p) => p && typeof p.repo === 'string' && Array.isArray(p.tags) && p.tags.length)
      .map((p) => ({ app: String(p.app ?? p.repo), repo: String(p.repo), tags: p.tags.map(String) }));
  } catch {
    return [];
  }
}

/**
 * Los componentes que viven en un PLUGIN, con su `.md` en el repo del plugin: salen del catálogo de la skill
 * (`agents/skills/iswc-base/catalog.md`, la fuente viva del inventario), donde cada fila de un componente de plugin
 * es `[<ficha>.md](<url del repo del plugin>) · plugin `<repo>``. El indice los marca igual, para que un agente
 * sepa de qué repo sale cada tag y dónde está su ficha.
 */
function componentsOfPlugin() {
  const route = join(RAIZ, 'agents', 'skills', 'iswc-base', 'catalog.md');
  const porRepo = new Map();
  if (!existsSync(route)) return porRepo;
  let txt = '';
  try { txt = readFileSync(route, 'utf8'); } catch { return porRepo; }
  for (const m of txt.matchAll(/^\|\s*\[([^\]]+)\]\((https:\/\/github\.com\/[^)]+)\)\s*·\s*plugin\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|$/gm)) {
    const [, ficha, url, repo, tag] = m;
    if (!porRepo.has(repo)) porRepo.set(repo, []);
    porRepo.get(repo).push({ ficha, url, tag });
  }
  return porRepo;
}

/** Repo de GitHub: se lee del fuente, nunca a mano. */
const REPO = 'Jeff-Aporta/is-webcomponents';
/** Prefijo de las URL raw de un md del repo. */
const URL_RAW = 'https://raw.githubusercontent.com/' + REPO + '/main/';

/** Md que el indice no indexa (el indice se indexa a si mismo). */
const EXCLUIDOS = new Set(['INDICE.md']);

/** Dominios, en orden. Cada uno es una carpeta (o un grupo de rutas) con su propio md. */
const DOMINIOS = [
  { clave: 'contexto', titulo: 'Contexto general', raiz: '' },
  { clave: 'specs', titulo: 'Specs', raiz: 'agents/specs/' },
  { clave: 'core', titulo: 'Core', raiz: 'src/core/' },
  { clave: 'cdn', titulo: 'CDN', raiz: 'src/cdn/' },
  { clave: 'componentes', titulo: 'Componentes', raiz: 'src/components/' },
  { clave: 'app', titulo: 'App y galeria', raiz: 'src/app/' },
  { clave: 'pages', titulo: 'Pages', raiz: 'src/pages/' },
  { clave: 'previews', titulo: 'Previews', raiz: 'src/previews/' },
  { clave: 'styles', titulo: 'Estilos', raiz: 'src/styles/' },
  { clave: 'utils', titulo: 'Utils', raiz: 'src/utils/' },
  { clave: 'ai', titulo: 'IA', raiz: 'src/ai/' },
  { clave: 'src', titulo: 'Src', raiz: 'src/README.md' },
  { clave: 'scripts', titulo: 'Scripts', raiz: 'agents/scripts/' },
  { clave: 'tests', titulo: 'Tests', raiz: 'agents/tests/' },
  { clave: 'skills', titulo: 'Skills', raiz: 'agents/skills/' },
  { clave: 'demos', titulo: 'Demos', raiz: 'demos/' },
  { clave: 'assets', titulo: 'Assets', raiz: 'src/assets/' },
  { clave: 'runbooks', titulo: 'Runbooks', raiz: 'agents/runbooks/' },
  { clave: 'historicos', titulo: 'Historicos', raiz: '' },
];

/** Los md versionados. */
function mdsVersionados() {
  return execFileSync('git', ['ls-files', '*.md'], { encoding: 'utf8' })
    .split('\n').map((s) => s.trim()).filter(Boolean)
    .filter((r) => !r.startsWith('dist/') && !r.startsWith('.tmp') && !r.includes('node_modules/'))
    .filter((r) => !EXCLUIDOS.has(r));
}

/** Las demos versionadas. */
function demosVersionadas() {
  return execFileSync('git', ['ls-files', 'demos/*.html'], { encoding: 'utf8' })
    .split('\n').map((s) => s.trim()).filter(Boolean);
}

/** El mapa del ecosistema: la fuente unica (agents/scripts/quality/ecosistema.json). */
export function readEcosistema() {
  const route = join(RAIZ, 'agents', 'scripts', 'quality', 'ecosistema.json');
  if (!existsSync(route)) return null;
  return JSON.parse(readFileSync(route, 'utf8'));
}

/** La skill que cubre un componente del kit: la del componente, la de su categoria o la principal. */
function skillOfComponent(eco, md) {
  if (eco.skillsPorComponent?.[md]) return eco.skillsPorComponent[md];
  const rel = md.replace(/^src\/components\//, '');
  const categoria = rel.split('/')[0];
  if (eco.skillsPorCategory?.[categoria]) return eco.skillsPorCategory[categoria];
  return eco.principal ?? 'agents/skills/iswc-base/SKILL.md';
}

/** La demo de un componente del kit (`demos/<categoria>/<carpeta>/<nombre>.html`), o null. */
function demoOfComponent(demos, md) {
  const rel = md.replace(/^src\/components\//, '');
  const partes = rel.split('/');
  if (partes.length !== 2) return null;
  const categoria = partes[0];
  const nombre = partes[1].replace(/\.md$/, '');
  const candidatas = demos.filter(
    (d) => d.startsWith('demos/' + categoria + '/') && d.split('/').pop() === nombre + '.html',
  );
  return candidatas.length ? candidatas[0] : null;
}

/** El titulo de un md: el primer encabezado de nivel 1. */
function tituloOf(route) {
  const text = readFileSync(join(RAIZ, route), 'utf8');
  const m = text.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : route;
}

/** La categoria de un md: la carpeta de primer nivel, o el dominio que lo contiene. */
function dominioOf(route) {
  if (route === 'AGENTS.md' || route === 'README.md' || route === 'PROMPT.md' || route === 'reference.md' || route === 'CONTRIBUTING.md') return 'contexto';
  if (route.startsWith('agents/specs/')) return 'specs';
  if (route.startsWith('src/components/')) return 'componentes';
  if (route.startsWith('src/core/')) return 'core';
  if (route.startsWith('src/cdn/')) return 'cdn';
  if (route.startsWith('src/app/')) return 'app';
  if (route.startsWith('src/pages/')) return 'pages';
  if (route.startsWith('src/previews/')) return 'previews';
  if (route.startsWith('src/styles/')) return 'styles';
  if (route.startsWith('src/utils/')) return 'utils';
  if (route.startsWith('src/ai/')) return 'ai';
  if (route === 'src/README.md') return 'src';
  if (route.startsWith('agents/scripts/')) return 'scripts';
  if (route.startsWith('agents/tests/')) return 'tests';
  if (route.startsWith('agents/skills/')) return 'skills';
  if (route.startsWith('demos/')) return 'demos';
  if (route.startsWith('src/assets/')) return 'assets';
  if (route.startsWith('agents/runbooks/')) return 'runbooks';
  return 'historicos';
}

/** La URL de un fichero de otro repo del ecosistema (raw si es publico, blob si es privado). */
function urlOf(g, route) {
  return g.raw
    ? 'https://raw.githubusercontent.com/' + g.repo + '/' + g.rama + '/' + route
    : 'https://github.com/' + g.repo + '/blob/' + g.rama + '/' + route;
}

/** Una lista de enlaces de md o de html de otro repo (el texto es la ruta completa: no se ambigua). */
function enlacesOf(g, routes) {
  return routes.map((r) => '[' + r + '](' + urlOf(g, r) + ')').join(' · ');
}

/** El mapa del ecosistema: una fila por LIB y por APP. */
function seccionMapa(eco, salida) {
  salida.push('## Mapa del ecosistema');
  salida.push('');
  salida.push('El kit (esta LIB) es el nucleo. Alrededor hay dos tipos de proyecto, con folderizacion distinta:');
  salida.push('');
  salida.push('- **LIB** (libreria de componentes): `iswc-base`, `iswc-diagrams` y los repos de dominio que salgan de `iswc-base`. Se distribuyen por **loader plugin** (`iswcLoader.loadPlugin`).');
  salida.push('- **APP** (aplicativo funcional): `crm`, `muestralo`. Tambien se distribuyen por **loader plugin** y llevan la demo estandarizada (`iswc-doc-demo` + `montarGaleria` con el manifiesto de la app).');
  salida.push('');
  salida.push('Las reglas (que se reusa, que no se redefine, como se distribuye y como se documenta): [agents/specs/ecosistema/spec.md](agents/specs/ecosistema/spec.md).');
  salida.push('');
  salida.push('| Tipo | Proyecto | Repo | Prefijo | Componentes | Skill que lo cubre | Distribucion |');
  salida.push('|---|---|---|---|---|---|---|');
  for (const g of [...eco.libs, ...eco.apps]) {
    salida.push('| ' + g.tipo + ' | ' + g.nombre + ' | [' + g.repo + '](' + g.url + ') | `' + g.prefijo + '` | ' + g.componentes.length + ' | [' + g.skill.split('/')[1] + '](' + g.skill + ') | loader plugin |');
  }
  salida.push('');
}

/** El detalle de cada LIB del ecosistema. */
function seccionLibs(eco, salida) {
  salida.push('## Librerias del ecosistema (LIB)');
  salida.push('');
  for (const g of eco.libs) {
    salida.push('### ' + g.nombre + ' (`' + g.prefijo + '`)');
    salida.push('');
    salida.push('- **Repo**: [' + g.repo + '](' + g.url + ') · rama `' + g.rama + '`');
    salida.push('- **Distribucion**: ' + g.distribucion + (g.sha ? ' · pin en el registro del kit: `' + g.sha + '`' : ''));
    salida.push('- **Skill que lo cubre**: [' + g.skill.split('/')[1] + '](' + g.skill + ')');
    if (g.nota) salida.push('- **Nota**: ' + g.nota);
    salida.push('- **Componentes (' + g.componentes.length + ')**: ' + enlacesOf(g, g.componentes));
    salida.push('- **Md (' + g.md.length + ')**: ' + enlacesOf(g, g.md));
    salida.push('- **Demos (' + g.demos.length + ')**: ' + enlacesOf(g, g.demos));
    salida.push('');
  }
}

/** El detalle de cada APP del ecosistema. */
function seccionApps(eco, salida) {
  salida.push('## Aplicaciones del ecosistema (APP)');
  salida.push('');
  for (const g of eco.apps) {
    salida.push('### ' + g.nombre + ' (`' + g.prefijo + '`)');
    salida.push('');
    salida.push('- **Repo**: [' + g.repo + '](' + g.url + ') · rama `' + g.rama + '`');
    salida.push('- **Distribucion**: ' + g.distribucion);
    salida.push('- **Skill que lo cubre**: [' + g.skill.split('/')[1] + '](' + g.skill + ')');
    if (g.nota) salida.push('- **Nota**: ' + g.nota);
    salida.push('- **Componentes (' + g.componentes.length + ')**: ' + enlacesOf(g, g.componentes));
    salida.push('- **Md (' + g.md.length + ')**: ' + enlacesOf(g, g.md));
    salida.push('- **Demos (' + g.demos.length + ')**: ' + enlacesOf(g, g.demos));
    salida.push('');
  }
}

/** Que md cubre cada skill: las vinetas con sus enlaces (las usa el indice y la propia skill). */
export function bulletsMdOfSkill(eco, nombre, base = '') {
  const d = eco.skills?.[nombre];
  if (!d) return [];
  const projects = new Map([...eco.libs, ...eco.apps].map((g) => [g.id, g]));
  const lineas = [];
  if (d.md.length) {
    lineas.push('- **En este repo**: ' + d.md.map((m) => '[' + m + '](' + base + m + ')').join(' · '));
  }
  for (const ext of d.mdExternos ?? []) {
    const g = projects.get(ext.project);
    if (!g) continue;
    lineas.push('- **En el repo de ' + g.nombre + '**: ' + ext.routes.map((r) => '[' + r + '](' + urlOf(g, r) + ')').join(' · '));
  }
  if (d.componentes === 'todas') {
    lineas.push('- **Las fichas de cada componente** (`src/components/<categoria>/<tag>.md`): las lista una a una el [catalogo](' + base + 'agents/skills/iswc-base/catalog.md).');
  }
  if (d.nota) lineas.push('- ' + d.nota);
  return lineas;
}

/** Que md cubre cada skill: el indice de las skills hacia los documentos de su dominio. */
function seccionSkills(eco, salida) {
  salida.push('### Los md que cubre cada skill');
  salida.push('');
  salida.push('Si el encargo es de un dominio, su skill es la primera que se lee. El mapa sale de `agents/scripts/quality/ecosistema.json`.');
  salida.push('');
  for (const [nombre, d] of Object.entries(eco.skills)) {
    salida.push('- **[' + nombre + '](agents/skills/' + nombre + '/SKILL.md)** — ' + d.titulo);
    for (const l of bulletsMdOfSkill(eco, nombre)) salida.push('  ' + l);
    salida.push('');
  }
}

/** El contenido que tendria INDICE.md (sin escribirlo): el indice se compara con el. */
export function contentIndex() {
  const routes = mdsVersionados().sort();
  const demos = demosVersionadas();
  const eco = readEcosistema();
  const grupos = new Map();
  for (const r of routes) {
    const d = dominioOf(r);
    if (!grupos.has(d)) grupos.set(d, []);
    grupos.get(d).push(r);
  }
  const salida = [];
  salida.push('# INDICE — todos los documentos del kit');
  salida.push('');
  salida.push('<!-- generado por agents/scripts/quality/index-md.mjs (`deno task indice`). NO editar a mano: el build lo regenera. -->');
  salida.push('');
  salida.push('El indice de todo lo que hay que leer. La jerarquia para un agente es:');
  salida.push('');
  salida.push('1. `AGENTS.md` — las reglas vigentes, en corto.');
  salida.push('2. este `INDICE.md` — el mapa de los documentos.');
  salida.push('3. `agents/specs/constitution.md` — lo que no se negocia.');
  salida.push('4. `agents/skills/iswc-base/SKILL.md` — la skill principal.');
  salida.push('5. el md del dominio (seccion de abajo).');
  salida.push('');
  salida.push('Cada fuente del repo lleva en su cabecera las dos rutas que hay que leer antes de editarla:');
  salida.push('');
  salida.push('```');
  salida.push('// @contexto INDICE.md · src/components/forms/input.md');
  salida.push('```');
  salida.push('');
  if (eco) {
    seccionMapa(eco, salida);
    seccionLibs(eco, salida);
    seccionApps(eco, salida);
  }
  for (const d of DOMINIOS) {
    const items = grupos.get(d.clave);
    if (!items || !items.length) continue;
    salida.push('## ' + d.titulo);
    salida.push('');
    if (d.clave === 'componentes' && eco) {
      // Cada componente: su ficha, la skill que lo cubre y su demo.
      salida.push('| Componente | Ficha (.md) | Skill que lo cubre | Demo | URL |');
      salida.push('|---|---|---|---|---|');
      for (const r of items) {
        const t = tituloOf(r).replace(/\|/g, '\\|');
        const skill = skillOfComponent(eco, r);
        const demo = demoOfComponent(demos, r);
        salida.push('| ' + t + ' | [' + r + '](' + r + ') | [' + skill.split('/')[1] + '](' + skill + ') | ' + (demo ? '[' + demo + '](' + demo + ')' : '—') + ' | ' + URL_RAW + r + ' |');
      }
      salida.push('');
      continue;
    }
    salida.push('| Documento | Ruta | URL |');
    salida.push('|---|---|---|');
    for (const r of items) {
      const t = tituloOf(r).replace(/\|/g, '\\|');
      salida.push('| ' + t + ' | [' + r + '](' + r + ') | ' + URL_RAW + r + ' |');
    }
    salida.push('');
    if (d.clave === 'skills' && eco) seccionSkills(eco, salida);
  }
  // Plugins del ecosistema: los componentes que viven en OTRO repo (una LIB). El kit los carga por el loader
  // y el REGISTRO (agents/scripts/quality/plugins.json) dice de qué repo y SHA sale cada tag.
  const plugins = pluginsDelEcosistema();
  if (plugins.length) {
    salida.push('## Plugins del ecosistema');
    salida.push('');
    salida.push('Componentes que ya NO viven en el kit: los publica otra LIB (el kit los carga por el loader).');
    salida.push('');
    salida.push('| Plugin | Repo | Tags |');
    salida.push('|---|---|---|');
    for (const p of plugins) {
      salida.push(`| \`${p.app}\` | [${p.repo}](https://github.com/${p.repo}) | ${p.tags.map((t) => `\`${t}\``).join(', ')} |`);
    }
    salida.push('');
    // La ficha de cada componente movido vive en el repo del plugin: se enlaza aquí (mismo formato que el catálogo
    // de la skill, que es la fuente viva).
    const porRepo = componentsOfPlugin();
    for (const p of plugins) {
      const filas = porRepo.get(p.repo);
      if (!filas || !filas.length) continue;
      salida.push(`### Componentes de \`${p.app}\` (ficha en el repo del plugin)`);
      salida.push('');
      salida.push('| Doc | Tags |');
      salida.push('|---|---|');
      for (const f of filas) {
        salida.push(`| [${f.ficha}](${f.url}) · plugin \`${p.repo}\` | \`${f.tag}\` |`);
      }
      salida.push('');
    }
  }
  return salida.join('\n');
}

/** Escribe INDICE.md. Devuelve true si el archivo cambio. */
export function writeIndex() {
  const text = contentIndex();
  const route = join(RAIZ, 'INDICE.md');
  const antes = existsSync(route) ? readFileSync(route, 'utf8') : '';
  if (antes === text) return false;
  writeFileSync(route, text, 'utf8');
  return true;
}

if (import.meta.main ?? (process.argv[1] && process.argv[1].endsWith('index-md.mjs'))) {
  const cambio = writeIndex();
  console.log(cambio ? 'INDICE.md escrito' : 'INDICE.md al día');
}
