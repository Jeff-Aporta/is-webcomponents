// @contexto INDICE.md · tests/componentes/README.md
// tests/no-iconify.test.ts
//
// El proyecto NO depende del web component `<iconify-icon>` ni de scripts o
// endpoints de Iconify en runtime. La unica API de iconos es <iswc-icon>, que
// resuelve el SVG con core/icon-loader (localStorage → assets/iconify publicado → API).
//
// Falla si aparece:
//   - el tag <iconify-icon> (markup, template o selector CSS)
//   - el script code.iconify.design
//   - una llamada a api.iconify.design en codigo ejecutable
//     (los .md y los comentarios que explican la migracion sí pueden citarla)
//
// download-iconify.ts SÍ usa la API: es la herramienta offline (`deno task icons`) que
// puebla assets/iconify/, no corre en el navegador.
//
// Uso:  node tests/no-iconify.test.ts

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('componentes/no-iconify', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));

  const SCAN_DIRS = ['components', 'scripts', 'previews', 'styles'];
  const SCAN_EXT = /\.(js|mjs|css|html)$/;
  // Herramientas de build/CLI (descargan los SVG desde la API para poblar assets/iconify): se
  // ejecutan a mano, nunca en el navegador. La regla es sobre RUNTIME.
  const ALLOWED_API_FILES = new Set([
    // Respaldo de runtime para lo que no está en assets/iconify y catálogo del explorador (familias,
    // nombres, búsqueda y SVG por lotes): ninguna colección completa viaja en el repo (4-nov-2026).
    // El web component y el script de iconify siguen prohibidos.
    'src/core/icon-loader.ts',
    'scripts/download-iconify.ts',
    // Herramienta de las apps (assets/dl.js): descarga en build, no en runtime.
    'src/vendor-distributions/client/tools/download-iconify.ts',
    // HTML para correo: se abre fuera de la app, sin sus assets.
    'src/core/tk-text.ts',
  ]);

  const walk = (dir: string, out: string[] = []): string[] => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full, out);
      else if (SCAN_EXT.test(name)) out.push(full);
    }
    return out;
  };

  const files: string[] = [];
  for (const d of SCAN_DIRS) {
    try { walk(join(root, d), files); } catch { /* carpeta ausente */ }
  }
  files.push(join(root, 'index.html'));

  /** Quita comentarios de bloque, de linea y JSDoc para no leer prosa. */
  const stripComments = (src: string): string => src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const failures: string[] = [];

  for (const file of files) {
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    const rel = relative(root, file).replaceAll('\\', '/');
    const code = stripComments(src);

    if (/<iconify-icon|iconify-icon['"\s.,)>]|customElements\.get\(\s*['"]iconify-icon/.test(code)) {
      failures.push(`${rel}: usa el web component <iconify-icon> — el kit usa <iswc-icon>`);
    }
    if (/code\.iconify\.design/.test(code)) {
      failures.push(`${rel}: carga el script de iconify desde CDN — eliminado del proyecto`);
    }
    if (/api\.iconify\.design/.test(code) && !ALLOWED_API_FILES.has(rel)) {
      failures.push(`${rel}: pega a api.iconify.design en runtime — usa el sistema propio de iconos`);
    }
  }

  // El loader debe seguir exponiendo la resolucion propia.
  const loader = readFileSync(join(root, 'src/core/icon-loader.ts'), 'utf8');
  if (!/export async function resolveIconRaw/.test(loader)) {
    failures.push('icon-loader.ts: falta resolveIconRaw (iswc-icon depende de él)');
  }
  if (/export function ensureIconify/.test(loader)) {
    failures.push('icon-loader.ts: ensureIconify debe estar eliminado (cargaba el CDN de iconify)');
  }


  // Nomenclatura: los modulos y exports ya no se llaman "iconify". Se permite la
  // palabra solo en prosa (comentarios/md) y en el alias legacy del token
  // `{{iconify:}}`, que sigue aceptandose por compatibilidad de specs.
  const BANNED_IDENTIFIERS = [
    'iconify-loader.js',
    'tk-iconify-inline.js',
    'iconifyApiPath',
    'iconifyInlineHtmlWeb',
    'replaceIconifyTokens',
    'hasIconifyJsonSugar',
    'tk-inline-iconify',
    'ensureIconify',
  ];
  for (const file of files) {
    let src;
    try { src = readFileSync(file, 'utf8'); } catch { continue; }
    const rel = relative(root, file).split(sep).join('/');
    if (rel === 'tests/no-iconify.test.ts') continue;
    for (const id of BANNED_IDENTIFIERS) {
      if (src.includes(id)) {
        failures.push(`${rel}: referencia el identificador obsoleto "${id}"`);
      }
    }
  }

  if (failures.length) {
    console.log('FAIL:');
    for (const f of failures) console.log(`  - ${f}`);
    const salida = 1;
    if (salida) throw new Error(`salida ${salida}`);
    return;
  }

  console.log(`no-iconify.test.ts: PASS — ${files.length} archivos sin <iconify-icon> ni CDN de Iconify en runtime`);
  return;
});

export default lista();
