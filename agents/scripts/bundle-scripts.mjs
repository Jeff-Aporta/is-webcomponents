// @contexto INDICE.md · agents/scripts/README.md
// bundle-scripts.mjs — bundlea los gallery scripts (../scripts/*.js),
// las pages (../src/pages/*.ts) Y los *.preview.ts de cada componente
// a ../dist/{scripts,pages,previews}/*.min.js. Necesario porque los
// originales hacen `import '../src/...` (TypeScript source paths)
// que NO se sirven en GitHub Pages. Tras esto, los pages y previews
// del registry cargan rutas dist/... que sí están publicadas.
import { build } from 'esbuild';
import { aliasKit } from '@jeff-aporta/iswc-base/cdn/build/alias.ts';
import { cssVirtual } from '@jeff-aporta/iswc-base/cdn/build/css-virtual.ts';
import { writeJson, minificarCarpetaJson } from '@jeff-aporta/iswc-base/cdn/build/json.ts';
import { mkdir, copyFile, readdir, writeFile, cp, rm } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve, relative, basename, sep } from 'node:path';
import { readFileSync } from 'node:fs';
import manifest from '@jeff-aporta/iswc-base/manifest.js';

let ok = 0;
let failed = 0;

const scripts = [
  'highlight-pre',
  'demo-code',
  'docs-chrome',
  'cdn-panel',
  'view-sources',
  'demo-file-meta',
];

const pages = [
  'home',
  'icons',
  'theming',
  'ecosystem',
];

// Pages SOLO de datos (sin .ts que bundlear): su JSON también se publica, minificado, para que
// el catálogo las pida desde dist/ y no desde src/.
const pagesSoloJson = ['phase7'];

await mkdir('dist/scripts', { recursive: true });
await mkdir('dist/pages', { recursive: true });

// ── Componentes externos: un bundle de galeria NO puede llevar dentro un
// componente: duplicaria su clase y, como este bundle suele registrar el tag
// primero, `customElements.define` deja esa copia y el CDN ya no puede pisarla
// (version vieja, estado partido entre dos clases: <dialog> del UA, menu sin panel).
// Cada componente se importa externo desde su módulo publicado `dist/cdn/<cat>/<tag>.min.mjs` (build único con
// splitting, F3): ese módulo trae los chunks del kit, los mismos que pide el loader. Con el `?v=` de
// asset-hashes.json: la galería corre en un origen mutable (Pages/local), donde el loader de F4 también lo pone
// (lo lee de deps.json); dos URLs del mismo módulo lo evaluarían dos veces.
const componentesRoot = resolve('src/components');
const cdnRoot = resolve('dist/cdn');
const hashesCdn = (() => {
  try {
    return JSON.parse(readFileSync(join(cdnRoot, 'asset-hashes.json'), 'utf8')).files ?? {};
  } catch { return {}; }
})();
const conV = (abs, ruta) => {
  const hash = hashesCdn[relative(cdnRoot, abs).replaceAll(sep, '/')];
  return hash ? `${ruta}?v=${hash}` : ruta;
};
const categoriaPorTag = new Map(manifest.map((m) => [m.tag.replace(/^iswc-/, ''), m.category]));
const registraElemento = new Map();
const esComponente = (ts) => {
  if (!registraElemento.has(ts)) {
    const fuente = existsSync(ts) ? readFileSync(ts, 'utf8') : '';
    registraElemento.set(ts, /\b(?:defineElement|customElements\.define)\(|\bdefine\([A-Z]\w*[,)]/.test(fuente));
  }
  return registraElemento.get(ts);
};
const componentesExternos = (outfile) => ({
  name: 'componentes-externos',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /\.(ts|m?js)$/ }, (args) => {
      if (args.kind === 'entry-point') return null;
      const abs = resolve(args.resolveDir, args.path);
      if (abs.startsWith(cdnRoot + sep)) return { path: conV(abs, relative(dirname(outfile), abs).replaceAll(sep, '/')), external: true };
      if (!abs.startsWith(componentesRoot + sep)) return null;
      const ts = abs.replace(/\.js$/, '.ts');
      if (!esComponente(ts)) return null;
      const nombre = basename(ts, '.ts');
      const carpeta = categoriaPorTag.get(nombre) ?? relative(componentesRoot, ts).split(sep)[0];
      const destino = join('dist', 'cdn', carpeta, `${nombre}.min.mjs`);
      return { path: conV(resolve(destino), relative(dirname(outfile), destino).replaceAll(sep, '/')), external: true };
    });
  },
});

// ── CSS sibling files: los bundles JS usan `import './foo.css'` para resolver
// `host-base.css` y `scrollbars.css`. Si no existen en dist/scripts/,
// el browser hace 404 en runtime. Copiamos desde src/components/_shared/.
// Antes: invisible el 404 (solo HEAD checks no los capturaban). Stagehand
// lo descubrió.
for (const css of ['host-base.css', 'scrollbars.css']) {
  const src = join('.tmp-scss/src/core', css);
  const dst = join('dist/scripts', css);
  try {
    await copyFile(src, dst);
    ok++;
  } catch {
    // ignore — el archivo puede no existir
  }
}

// ── Skills siblings: el bundled cdn-panel.min.js (lives at dist/scripts/)
// tiene un fallback de 4 paths para resolver PROMPT.md:
//   1) ../skills/...        — relativo: apunta a dist/skills/ (id)
//   2) ./skills/...         — relativo: apunta a dist/scripts/skills/ (id)
//   3) ${origin}/agents/skills/... — SÍ funciona (Pages sirve la raíz del repo)
//   4) ${origin}/dist/cdn/skills/... — SÍ funciona
// Para que SOLO las que funcionan existan (reduce 404s en stagehand),
// copiamos agents/skills/iswc-base a:
//   - dist/scripts/skills/  (satisface #2)
//   - dist/skills/          (satisface #1: ../skills desde dist/scripts)
try {
  await mkdir(join('dist', 'skills'), { recursive: true });
  await mkdir(join('dist', 'scripts', 'skills'), { recursive: true });
  const srcSkillsDir = join('agents', 'skills');
  const skillsDirs = readdirSync(srcSkillsDir, { withFileTypes: true }).filter(e => e.isDirectory());
  for (const skillDir of skillsDirs) {
    const skillName = skillDir.name;
    // La copia es UNA COPIA, no una superposición: se borra el destino antes de copiar.
    // Con `cp` encima, lo que ya no existe en el origen se queda (p. ej. la carpeta `schemas/`
    // de la plantilla cuando sus tipos se fundieron en `schemas.ts`): el dist publicaba rutas
    // muertas y el repo versionaba carpetas `schemas/` que ya nadie producía.
    const destinos = [join('dist', 'skills', skillName), join('dist', 'scripts', 'skills', skillName)];
    for (const destino of destinos) {
      await rm(destino, { recursive: true, force: true });
      await cp(join(srcSkillsDir, skillName), destino, { recursive: true, force: true });
    }
    ok += 2;
  }
  console.log(`  ✓ skills siblings copiados a dist/skills/, dist/scripts/skills/`);
} catch (err) {
  console.warn(`  ⚠ no se pudieron copiar skills siblings: ${err}`);
}

// ── Stub CSS files alongside bundles: cada `.min.js` adopta CSS via
// `siblingCssHref(importMetaUrl)` que resuelve `<bundle>.min.css`. Como
// los gallery scripts no tienen CSS propio (manipulan DOM y solo heredan
// el CSS global de la página), creamos stubs vacíos para que el browser
// reciba 200 en vez de 404 cuando los busque. Sin CSS propio — evita
// 404 silencioso que stagehand captura.
for (const name of scripts) {
  const stub = join('dist/scripts', `${name}.min.css`);
  try { await writeFile(stub, '/* stub: no CSS propio, globales ya inyectados */\n'); } catch { /* ignore */ }
}
for (const name of scripts) {
  try {
    await build({
      entryPoints: [`agents/scripts/${name}.js`],
      outfile: `dist/scripts/${name}.min.js`,
      plugins: [aliasKit(), cssVirtual(), componentesExternos(`dist/scripts/${name}.min.js`)],
      bundle: true,
      minify: true,
      format: 'esm',
      // es2022: los scripts del chrome piden sus componentes al loader (top-level await) cuando viven en un plugin.
      target: 'es2022',
      legalComments: 'none',
      sourcemap: false,
      treeShaking: true,
      resolveExtensions: ['.ts', '.js', '.tsx', '.mjs'],
      loader: { '.ts': 'ts', '.js': 'js' },
    });
    console.log(`  ✓ dist/scripts/${name}.min.js`);
    ok++;
  } catch (err) {
    console.error(`  ✗ dist/scripts/${name}.min.js — ${err}`);
    failed++;
  }
}

// Page behaviors: ../src/pages/*.ts → ../dist/pages/*.min.js
// + JSON definitions: ../src/pages/*.json → ../dist/pages/*.json (copia).
for (const name of pages) {
  try {
    await build({
      entryPoints: [`src/pages/${name}.ts`],
      outfile: `dist/pages/${name}.min.js`,
      plugins: [aliasKit(), cssVirtual(), componentesExternos(`dist/pages/${name}.min.js`)],
      bundle: true,
      minify: true,
      format: 'esm',
      target: 'es2020',
      legalComments: 'none',
      sourcemap: false,
      treeShaking: true,
      resolveExtensions: ['.ts', '.js', '.tsx', '.mjs'],
      loader: { '.ts': 'ts', '.js': 'js' },
    });
    console.log(`  ✓ dist/pages/${name}.min.js`);
    ok++;
  } catch (err) {
    console.error(`  ✗ dist/pages/${name}.min.js — ${err}`);
    failed++;
  }
  // Copiar el JSON al dist para que el registry pueda fetcharlo.
  try {
    // La fuente (src/pages/…) queda legible; la copia que se publica va minificada.
    await writeJson(`dist/pages/${name}.json`, JSON.parse(readFileSync(`src/pages/${name}.json`, 'utf8')));
    console.log(`  ✓ dist/pages/${name}.json`);
    ok++;
  } catch (err) {
    console.error(`  ✗ dist/pages/${name}.json — ${err}`);
    failed++;
  }
}

// ── Componentes: bundlear todos los *.preview.ts a dist/previews/ ───────
// El catalog.ts referencia '../components/<cat>/<tag>.preview.js' (TS
// source) para los behaviors. Bundleamos uno por uno al deployable path.
const componentsRoot = 'src/components';
const previewsOut = 'dist/previews';
await mkdir(previewsOut, { recursive: true });

const allPreviews = [];
for (const cat of await readdir(componentsRoot, { withFileTypes: true })) {
  if (!cat.isDirectory() || cat.name.startsWith('_')) continue;
  // Los *.preview.ts viven en <grupo>/utils/ (no son parte del componente).
  const catDir = join(componentsRoot, cat.name, 'utils');
  if (!existsSync(catDir)) continue;
  for (const entry of await readdir(catDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.preview.ts')) continue;
    const name = entry.name.replace(/\.preview\.ts$/, '');
    allPreviews.push({ category: cat.name, name });
  }
}

console.log(`\n${allPreviews.length} componentes con *.preview.ts detectados:`);

for (const { category, name } of allPreviews) {
  const src = join(componentsRoot, category, 'utils', `${name}.preview.ts`);
  const dstFolder = join(previewsOut, category);
  const dstFile = join(dstFolder, `${name}.preview.min.js`);
  try {
    await mkdir(dstFolder, { recursive: true });
    await build({
      entryPoints: [src],
      outfile: dstFile,
      plugins: [aliasKit(), cssVirtual(), componentesExternos(dstFile)],
      bundle: true,
      minify: true,
      format: 'esm',
      target: 'es2020',
      legalComments: 'none',
      sourcemap: false,
      treeShaking: true,
      resolveExtensions: ['.ts', '.js', '.tsx', '.mjs'],
      loader: { '.ts': 'ts', '.js': 'js' },
    });
    ok++;
  } catch (err) {
    // Capture but don't abort: si 1 preview falla, los demás siguen.
    console.warn(`  ⚠ ${category}/${name}.preview.min.js — ${String(err).slice(0, 90)}`);
  }
}

// ── JSONs de definitions: copiar TODOS los src/components/<cat>/<name>.json
// a dist/previews/<cat>/<name>.json. Cubrimos tanto los que tienen preview
// como los que NO (masked-input, mention, etc.).
let jsonCount = 0;
for (const cat of await readdir(componentsRoot, { withFileTypes: true })) {
  if (!cat.isDirectory() || cat.name.startsWith('_')) continue;
  const catDir = join(componentsRoot, cat.name);
  for (const entry of await readdir(catDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const name = entry.name.replace(/\.json$/, '');
    const jsonSrc = join(catDir, entry.name);
    const jsonDst = join(previewsOut, cat.name, entry.name);
    try {
      await mkdir(dirname(jsonDst), { recursive: true });
      // La ficha (src/components/…) queda legible; la copia que se publica va minificada.
      await writeJson(jsonDst, JSON.parse(readFileSync(jsonSrc, 'utf8')));
      jsonCount++;
    } catch (err) {
      // ignore
    }
  }
}
ok += jsonCount;

// ── SCSS de cada carpeta: la pestaña SCSS de la Anatomía los pide junto a su
// .json. Sin copiarlos, cada demo daba 404 y la pestaña no aparecía.
let scssCount = 0;
for (const cat of await readdir(componentsRoot, { withFileTypes: true })) {
  if (!cat.isDirectory() || cat.name.startsWith('_')) continue;
  const catDir = join(componentsRoot, cat.name);
  for (const entry of await readdir(catDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.scss')) continue;
    await mkdir(join(previewsOut, cat.name), { recursive: true });
    await copyFile(join(catDir, entry.name), join(previewsOut, cat.name, entry.name));
    scssCount++;
  }
}
ok += scssCount;

// ── CSS siblings para los preview bundles: los bundles en dist/previews/<cat>/
// resuelven `import './host-base.css'` y `import './scrollbars.css'` contra
// su propia carpeta. Sin esos CSS en dist/previews/<cat>/ el browser hace 2×
// 404 por preview que los importe (tree-view, modal-verificacion, etc.).
// Lo más simple: copiar los 2 CSS compartidos a cada carpeta de preview.
// Además: cada bundle adopta CSS via `siblingCssHref(import.meta.url)` que
// resuelve `<bundle>.preview.min.css` — si no existe, 404 adicional. Stubs
// vacíos satisfacen al browser (los componentes traen su CSS dentro, por
// `import css from 'iswc:css'`).
const sharedCss = ['host-base.css', 'scrollbars.css'];
for (const cat of await readdir(previewsOut, { withFileTypes: true })) {
  if (!cat.isDirectory()) continue;
  for (const css of sharedCss) {
    const src = join('.tmp-scss/src/core', css);
    const dst = join(previewsOut, cat.name, css);
    try {
      await copyFile(src, dst);
    } catch { /* ignore — puede no existir */ }
  }
}

// Stub .preview.min.css junto a cada preview bundle: evita el 404 que lanza
// `siblingCssHref(import.meta.url)` cuando un preview no trae CSS inline.
for (const cat of await readdir(previewsOut, { withFileTypes: true })) {
  if (!cat.isDirectory()) continue;
  const catDir = join(previewsOut, cat.name);
  for (const f of await readdir(catDir)) {
    if (!f.endsWith('.preview.min.js')) continue;
    const stub = join(catDir, f.replace(/\.js$/, '.css'));
    try {
      await writeFile(stub, '/* stub: CSS del preview bundle inline en .min.js */\n');
    } catch { /* ignore */ }
  }
}

// NOTA: _shell.html NO se copia a dist/previews/. El iframe embebido desde
// icon.preview.ts apunta a /src/previews/_shell.html (servido por serve.mjs
// desde el repo root). Copiarlo a dist/ haría que sus paths internos
// (`../styles/...`, `./registry.js`, `../../src/cdn/...`) se resuelvan
// contra dist/ en vez de src/ → 404 en styles/presentation.css y registry.js.

// Las pages solo de datos: JSON minificado en dist/pages/ (la fuente sigue legible en src/pages/).
for (const name of pagesSoloJson) {
  try {
    await writeJson(`dist/pages/${name}.json`, JSON.parse(readFileSync(`src/pages/${name}.json`, 'utf8')));
    console.log(`  ✓ dist/pages/${name}.json`);
    ok++;
  } catch (err) {
    console.error(`  ✗ dist/pages/${name}.json — ${err}`);
    failed++;
  }
}

// ── Skills: agents/skills/** ya está copiado por build.mjs → dist/cdn/skills/.
// Aquí evitamos duplicar; el build principal es quien lo hace. Solo
// verificamos.
try {
  const skillsList = await readdir('dist/cdn/skills');
  console.log(`\nskills/ ${skillsList.length} → dist/cdn/skills/ (verificado)`);
} catch {
  console.error('  ⚠ dist/cdn/skills no existe — ¿corrió `deno task build`?');
}

// Invariante B.3: todo .json de dist/ es exactamente JSON.stringify(JSON.parse(x)).
// Las fichas, las pages, los temas y las plantillas que se copiaron arriba quedan minificados aquí.
await minificarCarpetaJson('dist');

console.log(`\nOK ${ok} bundleados/copiados (${failed} fallaron) en total.`);
console.log(`  - ${scripts.length} scripts → dist/scripts/`);
console.log(`  - ${pages.length * 2} pages → dist/pages/`);
console.log(`  - ${allPreviews.length} previews → dist/previews/`);
console.log(`  - ${jsonCount} JSONs → dist/previews/`);
console.log(`  - ${scssCount} SCSS → dist/previews/`);

