// @contexto INDICE.md · agents/scripts/README.md
// Regenera el índice de la skill general y completa guías o páginas que falten.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const root = join(import.meta.dirname, '..', '..', '..');
const comp = join(root, 'src', 'components');
const gh = 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/components';

/**
 * Plugins del ecosistema (`agents/scripts/plugins.json`): los componentes que viven en otra LIB (no en el kit).
 * El REGISTRO dice qué tags publica cada plugin y de qué repo sale cada uno.
 */
function pluginsDelEcosistema() {
  const ruta = join(root, 'agents', 'scripts', 'plugins.json');
  if (!existsSync(ruta)) return [];
  try {
    const cfg = JSON.parse(readFileSync(ruta, 'utf8'));
    return (cfg.plugins ?? [])
      .filter((p) => p && typeof p.repo === 'string' && Array.isArray(p.tags) && p.tags.length)
      .map((p) => ({ app: String(p.app ?? p.repo), repo: String(p.repo), docs: p.docs ? String(p.docs) : '', tags: p.tags.map(String) }));
  } catch {
    return [];
  }
}

const faltantes = [
  ['actions/speed-dial-action.md', 'iswc-speed-dial-action', 'actions', 'Acción hija de `<iswc-speed-dial>`. No se usa sola: vive dentro del speed dial y dispara su comando.'],
  ['data/kanban-column.md', 'iswc-kanban-column', 'data', 'Columna de `<iswc-kanban>`. Declara el estado del tablero; las tarjetas van dentro.'],
  ['data/kanban-card.md', 'iswc-kanban-card', 'data', 'Tarjeta de `<iswc-kanban>`. Representa un ítem movible dentro de una columna.'],
  ['data/transfer-item.md', 'iswc-transfer-item', 'data', 'Ítem de `<iswc-transfer>`. Es una opción de la lista origen o destino, no un control suelto.'],
  ['layout/dock-item.md', 'iswc-dock-item', 'layout', 'Ítem de `<iswc-dock>`. Un acceso del dock, con icono y acción.'],
  ['layout/demo.md', 'iswc-demo', 'layout', 'Caja de demostración de la galería. Envuelve un ejemplo y ofrece ver código y fuentes.'],
  ['layout/preview-component.md', 'iswc-preview-component', 'preview', 'Shell de la galería. Pinta una definición JSON de preview; no es un control de producto.'],
  ['layout/preview-controls.md', 'iswc-preview-controls', 'preview', 'Panel de controles del playground. Aplica props de la definición JSON al ejemplo activo.'],
  ['navigation/carousel-item.md', 'iswc-carousel-item', 'navigation', 'Lámina de `<iswc-carousel>`. Un paso del carrusel; el grupo controla el avance.'],
  ['navigation/stepper-step.md', 'iswc-stepper-step', 'navigation', 'Paso de `<iswc-stepper>`. Marca una etapa; el stepper lleva el estado activo.'],
  ['navigation/tab.md', 'iswc-tab', 'navigation', 'Pestaña de `<iswc-tab-group>`. Elige el panel; no sustituye al grupo.'],
  ['navigation/tab-panel.md', 'iswc-tab-panel', 'navigation', 'Panel de `<iswc-tab-group>`. El contenido que se muestra al activar su `<iswc-tab>`.'],
  ['navigation/tree-item.md', 'iswc-tree-item', 'navigation', 'Nodo de `<iswc-tree>`. Puede tener hijos y se expande dentro del árbol.'],
  ['helpers/floating.md', 'iswc-floating', 'helpers', 'Posicionamiento anclado interno. No es API de producto: en apps se usa `<iswc-popover>` o `<iswc-tooltip>`.'],
];

// Los tags que ya publica un PLUGIN (otra LIB) no se crean aqui: su ficha esta en el repo del plugin.
const tagsDePlugin = new Set(pluginsDelEcosistema().flatMap((p) => p.tags));
for (const [rel, tag, category, resumen] of faltantes) {
  if (tagsDePlugin.has(tag)) continue;
  const file = join(comp, rel);
  if (existsSync(file)) continue;
  mkdirSync(dirname(file), { recursive: true });
  const interno = tag === 'iswc-floating' ? 'internal' : 'public';
  writeFileSync(file, `---
tag: ${tag}
tags:
  - ${tag}
category: ${category}
status: ${interno}
---
# \`<${tag}>\`

## Propósito

${resumen}

## Cuándo usarlo

Cuando el componente padre ya está en la pantalla y este tag es la pieza que le falta.

## Cuándo no usarlo

No lo reimplementes ni lo uses para sustituir al padre. La guía del padre documenta el conjunto.

## Ejemplo mínimo

\`\`\`html
<${tag}></${tag}>
\`\`\`
`, 'utf8');
  console.log('md', rel);
}

/** Tags CE en títulos → entidades (el H2 usa textContent y las decodifica). */
function escapeTitleCe(title) {
  return String(title).replace(/<\/?([a-zA-Z][\w]*-[\w.-]*)\b[^>]*>/g, (m) =>
    m.includes('&lt;') ? m : m.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
}

function preview(tag, category, title, lede, html) {
  const safeTitle = escapeTitleCe(title);
  return {
    $schema: 'iswc-preview/v1',
    tag,
    category,
    title: safeTitle,
    titleHtml: false,
    description: lede,
    sections: [{
      id: 'intro',
      title: safeTitle,
      lede,
      blocks: [{ kind: 'demo', html }],
    }],
  };
}

const pages = [
  ['layout/demo.json', preview(
    'iswc-demo', 'layout', '<iswc-demo>',
    'Caja de los ejemplos de la galería.',
    '<iswc-demo heading="Ejemplo"><p>El contenido del ejemplo va en light DOM.</p></iswc-demo>',
  )],
  ['helpers/floating.json', preview(
    'iswc-floating', 'helpers', '<iswc-floating> (interno)',
    'Building block interno. En producto usa iswc-popover o iswc-tooltip.',
    '<iswc-floating placement="bottom" active><button slot="anchor" type="button">Ancla</button><div>Contenido anclado. No usar este tag en apps.</div></iswc-floating>',
  )],
  ['layout/preview-component.json', preview(
    'iswc-preview-component', 'preview', '<iswc-preview-component>',
    'Shell que monta una definición JSON de la galería. La propia galería es el ejemplo vivo.',
    '<p>La galería asigna la propiedad <code>preview</code> y este tag pinta el documento, el índice y los demos. No evalúa código de comportamiento.</p>',
  )],
  ['layout/preview-controls.json', preview(
    'iswc-preview-controls', 'preview', '<iswc-preview-controls>',
    'Panel de knobs del playground. La galería le pasa spec y escucha iswc-controls-change.',
    '<iswc-preview-controls label="Controles"></iswc-preview-controls>',
  )],
];

for (const [rel, data] of pages) {
  // Los componentes que publica un PLUGIN (otra LIB) no tienen su ficha en el kit: no se crean ni se copian.
  if (tagsDePlugin.has(data.tag)) {
    console.log('page', rel, '(plugin: no está en el kit)');
    continue;
  }
  const file = join(comp, rel);
  // Si la ficha ya existe NO se pisa: la escribe una persona (los eventos, por ejemplo) y este
  // guion solo COMPLETA las que faltan.
  if (existsSync(file)) continue;
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  const dist = join(root, 'dist', 'previews', rel);
  mkdirSync(dirname(dist), { recursive: true });
  // Lo que se publica va MINIFICADO (el guardián `json-minificado` lo exige).
  writeFileSync(dist, JSON.stringify(JSON.parse(readFileSync(file, 'utf8'))), 'utf8');
  console.log('page', rel);
}

function resumenDe(md, fallback) {
  const cuando = md.match(/## Cuándo usarlo\s*\r?\n+([^\r\n#].+)/);
  const prop = md.match(/## Propósito\s*\r?\n+([\s\S]*?)(?:\r?\n## |\r?\n# |$)/);
  let text = '';
  if (prop) {
    text = prop[1].replace(/\[(.*?)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
    if (/accesible y personalizable|Este módulo registra/.test(text) && cuando) {
      text = cuando[1].replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
    }
  }
  if (!text && cuando) text = cuando[1].replace(/[`*]/g, '').replace(/\s+/g, ' ').trim();
  if (!text) text = fallback;
  const frase = text.split(/(?<=\.)\s/)[0];
  return (frase || text).slice(0, 220);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    if (name.isDirectory()) {
      if (name.name === '_shared' || name.name.startsWith('.')) continue;
      walk(p, out);
    } else if (name.name.endsWith('.md')) out.push(p);
  }
  return out;
}

const porTag = new Map();
for (const file of walk(comp)) {
  const md = readFileSync(file, 'utf8');
  const rel = file.slice(comp.length + 1).replace(/\\/g, '/');
  const folder = rel.split('/')[0];
  const tagRaw = (md.match(/^tag:\s*(\S+)/m) || [])[1];
  const tag = tagRaw && tagRaw !== '—' && tagRaw !== '-' ? tagRaw : null;
  const tags = [...md.matchAll(/^ {2}- (iswc-[\w-]+)/gm)].map((m) => m[1]);
  const lista = tags.length ? tags : (tag?.startsWith('iswc-') ? [tag] : []);
  const resumen = resumenDe(md, rel);
  const status = (md.match(/^status:\s*(\S+)/m) || [])[1] || 'public';
  for (const t of lista) {
    if (!porTag.has(t)) porTag.set(t, { rel, folder, resumen, status });
  }
  if (!lista.length) porTag.set(rel, { rel, folder, resumen, status });
}

const manifest = readFileSync(join(root, 'src', 'manifest.ts'), 'utf8');
// El inventario del kit (src/manifest.ts) trae los tags de TODOS los plugins (los del kit y los de sus
// LIBs): el prefijo no es solo `iswc-` (los diagramas son `iswd-`, el panel `iswdt-`, los medios `iswm-`).
const orden = [...manifest.matchAll(/tag:\s*'([\w-]+)'[\s\S]*?category:\s*'([^']+)'/g)].map((m) => ({
  tag: m[1],
  category: m[2],
}));

const grupos = new Map();
for (const item of orden) {
  if (!grupos.has(item.category)) grupos.set(item.category, []);
  const info = porTag.get(item.tag) || { rel: '', folder: item.category, resumen: 'Ver la guía del módulo antes de crear otro control.' };
  grupos.get(item.category).push({ ...item, ...info });
}

// Los componentes de un PLUGIN (otra LIB) no tienen su .md en el kit: su fila, con la URL a la ficha de su
// repo, se CONSERVA (es a mano: el kit no sabe el nombre del fichero dentro del plugin).
const pluginsRegistro = pluginsDelEcosistema();
const skillPrevio = readFileSync(join(root, 'agents', 'skills', 'iswc-base', 'SKILL.md'), 'utf8');
const bloquePrevio = skillPrevio.match(/<!-- catalogo:inicio -->([\s\S]*)<!-- catalogo:fin -->/)?.[1] ?? '';
const filaPrevia = new Map([...bloquePrevio.matchAll(/^\| \`<([\w-]+)>\` \| .*$/gm)].map((m) => [m[1], m[0]]));

const lineas = ['', 'Cada `.min.js` enlaza la guía de su fila y esta skill.', ''];
for (const [category, items] of grupos) {
  lineas.push(`### ${category}`, '', '| Tag | Resumen | Guía |', '| --- | --- | --- |');
  for (const item of items) {
    if (tagsDePlugin.has(item.tag)) {
      const previa = filaPrevia.get(item.tag);
      if (previa) {
        lineas.push(previa);
        continue;
      }
    }
    const guia = item.rel
      ? `[${item.rel}](${gh}/${item.rel})`
      : '—';
    const resumen = String(item.resumen).replace(/\|/g, '/');
    lineas.push(`| \`<${item.tag}>\` | ${resumen} | ${guia} |`);
  }
  lineas.push('');
}

/** Módulos / APIs públicas que no son custom elements (contexto obligatorio para agentes). */
const API_MODULES = [
  {
    id: 'iswcLoader',
    cdn: 'core/loader.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/cdn/loader.md',
    resumen: 'Entry CDN: loadCSS*, load/ensure/has, pin, configure, espejos jsDelivr -> githack -> Pages, sheets, registerApp, SHA quemado.',
  },
  {
    id: 'IswcUi / Ui',
    cdn: 'helpers/ui.min.mjs',
    guia: `${gh}/helpers/ui.md`,
    resumen: 'html, adoptCss, define, css, el: primitivas de apps dominio. No es CE.',
  },
  {
    id: 'mdToHtml',
    cdn: 'helpers/md-lite.min.mjs',
    guia: `${gh}/helpers/utils/md-lite.md`,
    resumen: 'Markdown -> HTML sin npm; fences codigo e iswc-* (y los diagramas del plugin `iswd-`).',
  },
  {
    id: 'resolveIswcFenceTag',
    cdn: 'helpers/md-iswc-fences.min.mjs',
    guia: `${gh}/helpers/utils/md-iswc-fences.md`,
    resumen: 'Lang fence iswc-<kind> -> tag del diagrama del plugin (iswd-flowchart, iswd-er-diagram, ...).',
  },
  {
    id: 'hydrateMdEmbeds',
    cdn: 'helpers/md-hydrate.min.mjs',
    guia: `${gh}/helpers/utils/md-hydrate.md`,
    resumen: 'Carga perezosa de los iswc-* que pusieron los renders por defecto del markdown.',
  },
  {
    id: 'md-editor-api',
    cdn: 'helpers/md-editor-api.min.mjs',
    guia: `${gh}/helpers/utils/md-editor-api.md`,
    resumen: 'CRUD/normalizacion para iswc-md-editor (endpoints, fieldMap, token).',
  },
  {
    id: 'IswcResponseCache',
    cdn: 'helpers/response-cache.min.mjs',
    guia: `${gh}/helpers/utils/response-cache.md`,
    resumen: 'SWR IndexedDB: vivo/leer/guardar/invalidar; no bloquea el pintado.',
  },
  {
    id: 'ai/motores',
    cdn: 'lib/ai/motores.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md',
    resumen: 'IA en el navegador sin UI: ejecutar(herramienta, entrada); 13 motores runonweb fuera de los barriles.',
  },
  {
    id: 'ai/descarga',
    cdn: 'lib/ai/descarga.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md',
    resumen: 'conDescarga: regla única para bajar un modelo (hasta 20 MB toast; más, modal); pospuesta, medidor.',
  },
  {
    id: 'ai/vector-local',
    cdn: 'lib/ai/vector-local.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md',
    resumen: 'vectorLocal, cargarCorpus, ordenarPorSentido: buscar por significado con el modelo multilingüe; null si no está.',
  },
  {
    id: 'ai/orden',
    cdn: 'lib/ai/orden.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md',
    resumen: 'ordenarAplanado: exactas primero, luego embeddings y léxico tolerante. Puro.',
  },
  {
    id: 'ai/aplanado',
    cdn: 'lib/ai/aplanado.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/src/ai/ai.md',
    resumen: 'Reducción de vectores: aplanar, abrirCorpus, empacar; ajustar (PCA/LDA) en aplanado-ajuste para el build.',
  },
  {
    id: 'url-corta',
    cdn: 'core/url-corta.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/urls-cortas/spec.md',
    resumen: 'initUrlCorta, detectarUrlCorta, resolverUrlCorta: al abrir la app con un enlace corto (#u-<codigo>), pregunta al server de la app y lleva al destino; si no sirve, muestra el estado con <iswc-empty-state>.',
  },
  {
    id: 'cargar-controllers',
    cdn: 'core/cargar-controllers.min.mjs',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/agents/specs/public-controllers/spec.md',
    resumen: 'cargarControllers(api, opciones): carga los controllers de cliente que sirve el API (GET {api}/public-controllers), los cachea por version y avisa cuando la version cambia en caliente.',
  },
  {
    id: 'sync-pins',
    cdn: 'agents/scripts/sync-pins.mjs (repo)',
    guia: 'https://raw.githubusercontent.com/Jeff-Aporta/is-webcomponents/main/scripts/sync-pins.mjs',
    resumen: 'Tras commit del kit: propaga SHA a kit-pin / ISS / PIN (deno task sync:pins).',
  },
];

const apisLineas = [
  '',
  'APIs y módulos **sin** tag `iswc-*`. Misma obligación de reuso que el catálogo de componentes.',
  'Detalle operativo: [`tools/runtime.md`](tools/runtime.md).',
  '',
  '| API / módulo | CDN o ruta | Resumen | Guía |',
  '| --- | --- | --- | --- |',
];
for (const m of API_MODULES) {
  const guia = m.guia.startsWith('http') ? `[docs](${m.guia})` : m.guia;
  apisLineas.push(`| \`${m.id}\` | \`${m.cdn}\` | ${m.resumen.replace(/\|/g, '/')} | ${guia} |`);
}
apisLineas.push('');

const skillPath = join(root, 'agents', 'skills', 'iswc-base', 'SKILL.md');
let skill = readFileSync(skillPath, 'utf8');
if (!/<!-- apis:inicio -->/.test(skill)) {
  skill = skill.replace(
    /## Catálogo de componentes/,
    `## Módulos API (sin custom element)\n\n<!-- apis:inicio -->\n<!-- apis:fin -->\n\n## Catálogo de componentes`,
  );
}
skill = skill.replace(
  /<!-- apis:inicio -->[\s\S]*<!-- apis:fin -->/,
  `<!-- apis:inicio -->\n${apisLineas.join('\n')}\n<!-- apis:fin -->`,
);
skill = skill.replace(
  /<!-- catalogo:inicio -->[\s\S]*<!-- catalogo:fin -->/,
  `<!-- catalogo:inicio -->\n${lineas.join('\n')}\n<!-- catalogo:fin -->`,
);
writeFileSync(skillPath, skill, 'utf8');
console.log('catalogo', orden.length, 'tags;', API_MODULES.length, 'apis');

// catalog.md — inventario completo (tags + APIs) para agentes
const catPath = join(root, 'agents', 'skills', 'iswc-base', 'catalog.md');
const catOut = [
  '# Catálogo iswc-* (inventario completo)',
  '',
  'Fuente viva: regenerar con `node agents/scripts/sondas/sync-skill-catalog.mjs`.',
  'Skill general: [SKILL.md](SKILL.md) · Runtime sin tag: [tools/runtime.md](tools/runtime.md).',
  '',
  '## Categorías',
  '',
  '| Carpeta | Propósito |',
  '| --- | --- |',
  '| `actions` | Acciones, comandos, menús |',
  '| `charts` / `data-viz` | Series, distribuciones, mapas |',
  '| `code` | Editor / visor de código |',
  '| `data` | Grid, stats, transfer, kanban, pivot |',
  '| `feedback` | Toast, tag, skeleton, progress, CDN snippet |',
  '| `forms` | Captura y validación |',
  '| `helpers` | Formato, observers, MD, popover, APIs módulo |',
  '| `layout` | Regiones, dialog, drawer, demo, dock |',
  '| `media` | Iconos, avatar, video |',
  '| `navigation` | Tabs, tree, stepper, breadcrumb, carousel |',
  '| `overlays` | Command palette, PDF, window |',
  '| `preview` | Shell de galería (no producto) |',
  '| `cdn` / `core` | Loader y base CE (sin tag de producto) |',
  '',
  '## Módulos API (sin custom element)',
  '',
  '| API / módulo | CDN o ruta | Resumen | Guía |',
  '| --- | --- | --- | --- |',
];
for (const m of API_MODULES) {
  const guia = m.guia.startsWith('http') ? `[docs](${m.guia})` : m.guia;
  catOut.push(`| \`${m.id}\` | \`${m.cdn}\` | ${m.resumen.replace(/\|/g, '/')} | ${guia} |`);
}
catOut.push('', '## Tags por categoría', '');
// Los componentes de un PLUGIN (otra LIB) no tienen su .md en el kit: su fila, con el enlace a la ficha de su
// repo, se CONSERVA (es a mano: el kit no sabe el nombre del fichero dentro del plugin).
const catPrevio = existsSync(catPath) ? readFileSync(catPath, 'utf8') : '';
const filaCatPrevia = new Map([...catPrevio.matchAll(/^\| .*· plugin .*\| .*<([\w-]+)>`.*\|$/gm)].map((m) => [m[1], m[0]]));
for (const [category, items] of grupos) {
  catOut.push(`### ${category}`, '', '| Doc | Tags |', '| --- | --- |');
  const byRel = new Map();
  for (const item of items) {
    // Un componente de PLUGIN no genera fila propia: su .md no esta en el kit (la fila es la del plugin).
    if (tagsDePlugin.has(item.tag)) continue;
    const key = item.rel || item.tag;
    if (!byRel.has(key)) byRel.set(key, []);
    byRel.get(key).push(`\`<${item.tag}>\``);
  }
  for (const [rel, tags] of byRel) {
    catOut.push(`| \`${rel || '—'}\` | ${tags.join(', ')} |`);
  }
  // Las filas de los componentes de plugin de esta categoría (las del catálogo anterior).
  for (const item of items) {
    const previa = filaCatPrevia.get(item.tag);
    if (previa) catOut.push(previa);
  }
  catOut.push('');
}
// Plugins del ecosistema: los componentes que viven en OTRA LIB (no en el kit). El REGISTRO
// (agents/scripts/plugins.json) dice qué tags publica cada plugin; su .md, en el repo del plugin.
const plugins = pluginsDelEcosistema();
if (plugins.length) {
  catOut.push('## Plugins del ecosistema', '');
  catOut.push('Componentes que ya NO viven en el kit: los publica otra LIB y el kit los carga por el loader.');
  catOut.push('');
  catOut.push('| Plugin | Repo | Tags |');
  catOut.push('| --- | --- | --- |');
  for (const p of plugins) {
    const docs = p.docs ? ` ([docs](https://github.com/${p.repo}/tree/main/${p.docs}))` : '';
    catOut.push(`| \`${p.app}\` | [${p.repo}](https://github.com/${p.repo})${docs} | ${p.tags.map((t) => `\`${t}\``).join(', ')} |`);
  }
  catOut.push('');
}

writeFileSync(catPath, `${catOut.join('\n')}\n`, 'utf8');
console.log('catalog.md', orden.length, 'tags');
