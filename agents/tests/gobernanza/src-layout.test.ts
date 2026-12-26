// @contexto INDICE.md · agents/tests/README.md
// tests/src-layout.test.ts
//
// Guardián del layout post-move: fuente bajo src/, dist/ y agents/scripts/ en raíz.
// Si alguien vuelve a crear components/ o styles/ en la raíz, o rompe la
// profundidad de scripts/dist en previews, este test falla.
//
// Uso: node tests/src-layout.test.ts

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/src-layout', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(dirname(here)));
  const failures = [];
  
  const mustExist = [
    'src/components',
    'src/styles',
    'src/previews',
    // Las pruebas volvieron de src/utils/health/ a agents/tests/ (e2e incluido).
    'agents/tests/e2e',
    // 'agents/skills/' es la fuente canónica (consolidada desde src/skills/).
    'agents/skills',
    // `dist/assets/` es el material estático (favicon, playlist, PDF); los íconos que usa el kit
    // viven en `src/assets/iconify/` (deno task icons; regla R1 del autor, 11-dic-2026).
    // Ninguna colección completa viaja (4-nov-2026).
    'dist/assets',
    'src/assets/iconify',
    // Consolidación 2026-09-07: LLM.md (root + per-componente) eliminado;
    // el contenido vive en agents/specs/lessons.md + agents/specs/constraints.md +
    // agents/specs/componentes.md.
    'agents/specs/lessons.md',
    'src/styles/is-base.scss',
    'agents/scripts/build.mjs',
    'dist/cdn',
    'src/manifest.ts',
    'index.html',
    'robots.txt',
    // `sitemap.xml` se retiro el 31-ago-2026 junto con `docs/`: con una sola URL
    // no aporta nada que el enlace raiz no de ya.
  ];
  
  for (const rel of mustExist) {
    if (!existsSync(join(root, rel))) failures.push(`falta ${rel}`);
  }
  
  const forbiddenAtRoot = ['components', 'styles', 'previews', 'assets'];
  for (const name of forbiddenAtRoot) {
    if (existsSync(join(root, name))) {
      failures.push(`NO debe existir ${name}/ en la raíz — vive en src/${name}/`);
    }
  }
  
  // Íconos: solo `src/assets/iconify/` (los usados). Ni `src/assets/icons/` ni `dist/assets/icons/`
  // (colecciones completas).
  for (const viejo of ['src/assets/icons', 'dist/assets/icons']) {
    if (existsSync(join(root, viejo))) {
      failures.push(`NO debe existir ${viejo}/ — los íconos usados van en src/assets/iconify/ y el resto lo sirve la API`);
    }
  }
  
  const build = readFileSync(join(root, 'agents', 'scripts', 'build.mjs'), 'utf8');
  if (!/join\(root,\s*'src',\s*'components'\)/.test(build) && !/join\(root,\s*"src",\s*"components"\)/.test(build)) {
    failures.push("agents/scripts/build.mjs: compRoot debe ser join(root, 'src', 'components')");
  }
  
  function walkHtml(dir, out = []) {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, name.name);
      if (name.isDirectory()) walkHtml(p, out);
      else if (name.name.endsWith('.html')) out.push(p);
    }
    return out;
  }
  
  const previewRoot = join(root, 'src', 'previews');
  const shell = join(previewRoot, '_shell.html');
  if (!existsSync(shell)) failures.push('falta src/previews/_shell.html (único HTML permitido)');
  // La página y los scripts que carga de su carpeta.
  const shellHtml = readFileSync(shell, 'utf8');
  const shellBody = [shellHtml, ...[...shellHtml.matchAll(/src="\.\/(_[\w-]+\.js)"/g)].map((m) => readFileSync(join(previewRoot, m[1]!), 'utf8'))].join(' ');
  // _shell vive en src/previews/ (depth 1) → ../../scripts y ../../dist
  if (!/src=["']\.\.\/\.\.\/agents\/scripts\//.test(shellBody)) {
    failures.push('_shell.html: scripts debe ser ../../agents/scripts/');
  }
  if (!/from\s+['"]\.\.\/\.\.\/dist\//.test(shellBody) && !/src=["']\.\.\/\.\.\/dist\//.test(shellBody)) {
    failures.push('_shell.html: dist debe ser ../../dist/');
  }
  if (!/\.\.\/styles\//.test(shellBody)) {
    failures.push('_shell.html: styles debe ser ../styles/ (src/styles)');
  }
  
  if (failures.length) {
    console.error(`src-layout.test.ts: FAIL — ${failures.length}\n`);
    for (const f of failures.slice(0, 40)) console.error(`  - ${f}`);
    if (failures.length > 40) console.error(`  ... y ${failures.length - 40} más`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log('src-layout.test.ts: PASS — layout src/ + profundidad de previews OK');
});

export default lista();
