// @contexto INDICE.md · agents/tests/README.md
// S-K1: requisito de agents/specs/componentes.md (WHAT-first, ver agents/specs/testing.md S-T6)
// tests/manifest-paths.test.ts
//
// Verifica que el manifest.js no apunta a archivos que no existen.
//
// Consolidación 2026-09-07: los paths del manifest (`script`, `style`, `page`)
// son RELATIVOS a src/ (no a previews/). Los previews viven junto al
// componente en src/components/<cat>/; las pages en src/pages/.
//   - `script: 'components/actions/button.js'` resuelve a
//     `<root>/src/components/actions/button.ts` (se acepta .ts por .js).
//   - `page: 'components/actions/button.json'` resuelve a
//     `<root>/src/components/actions/button.json`.
//
// Reglas:
//   1. Cada item del manifest con `page` debe apuntar a un JSON que existe
//      en src/.
//   2. Cada `script` debe apuntar a un JS que existe (relativo a src/).
//   3. Cada `style` debe apuntar a un CSS que existe (relativo a src/),
//      o no estar.
//   4. Los tags duplicados fallan.
//
// Uso:  node tests/manifest-paths.test.ts

import { stat } from 'node:fs/promises';
import { join, dirname, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionTests } from '../../../../src/vendor-distributions/shared/testing/tests.ts';

const { test, list } = coleccionTests({ categoria: 'how' });

test('gobernanza/manifest-paths', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(dirname(here)));
  const srcRoot = join(root, 'src');
  const previewsRoot = join(srcRoot, 'previews');
  
  assert(Array.isArray((await import('../../../../src/manifest.js')).default), 'manifest.js debe exportar un array');
  const manifest = (await import('../../../../src/manifest.js')).default;
  
  const seenTags = new Map();
  let ok = 0;
  const failures = [];
  
  for (const item of manifest) {
    if (!item || typeof item !== 'object') {
      failures.push(`item invalido en manifest: ${JSON.stringify(item)}`);
      continue;
    }
    // El inventario del kit lleva los tags de TODAS sus LIBs: el prefijo no es solo `iswc-` (los
    // diagramas son `iswd-`, el panel `iswdt-`, los medios `iswm-`). Solo se exige un nombre de
    // custom element válido.
    if (!item.tag || !/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(item.tag)) {
      failures.push(`tag invalido: ${item.tag}`);
      continue;
    }
    if (!item.category) {
      failures.push(`falta category en ${item.tag}`);
      continue;
    }
    // Un componente con la marca «Plugin» vive en OTRO repo (una LIB del ecosistema): sus ficheros no están
    // en el kit, así que no hay rutas locales que validar. La galería lo marca y lleva a su repo.
    if (item.plugin) {
      if (!item.plugin.repo) failures.push(`${item.tag}: plugin sin repo`);
      if (seenTags.has(item.tag)) failures.push(`tag duplicado en manifest: ${item.tag} (plugin)`);
      else seenTags.set(item.tag, item.script ?? '');
      ok++;
      continue;
    }

    if (!item.script) {
      failures.push(`falta script en ${item.tag}`);
      continue;
    }

    // Consolidación 2026-09-07: los paths del manifest (`script`, `style`) son
    // relativos a <root>/src/previews/<categoria>/ (antes) — tras la consolidación
    // los previews viven en components/ y pages/. `page` es relativo a src/.
    // Para validar, resolvemos los recursos desde la raiz del proyecto (src/),
    // y `page` directamente contra srcRoot (components/... o pages/...).
    const baseDir = srcRoot;
    const fromPreview = (rel) => resolvePath(baseDir, rel);
  
    /**
     * El manifiesto nombra los módulos con `.js` porque son especificadores de
     * import, pero en disco el fuente es `.ts` (agents/specs/typescript/spec.md, S-TS2).
     * Comprobar la ruta tal cual daría falso negativo en los 178 componentes, así
     * que se acepta cualquiera de las dos: lo que este guardián vigila es que el
     * módulo exista, no con qué extensión se le nombre.
     */
    const existe = async (rel) => {
      // rel puede ser relativo a src/ o tener ./ para src/
      const base = rel.startsWith('./') ? srcRoot : baseDir;
      const candidatos = [resolvePath(base, rel)];
      if (rel.endsWith('.js')) candidatos.push(resolvePath(base, rel.replace(/\.js$/, '.ts')));
      // Igual con `style`: el manifiesto nombra el `.css` que se sirve, pero en
      // src/ solo vive la fuente `.scss` (el `.css` lo emite build:scss a
      // .tmp-scss/src/ y está en .gitignore). Se exige la fuente.
      if (rel.endsWith('.css')) candidatos.push(resolvePath(base, rel.replace(/\.css$/, '.scss')));
      for (const route of candidatos) {
        try {
          await stat(route);
          return true;
        } catch { /* siguiente candidato */ }
      }
      return false;
    };
  
    if (!(await existe(item.script))) {
      failures.push(`${item.tag}: script no existe -> ${item.script} (desde ${baseDir.replace(root + '\\', '').replace(/\\/g, '/')})`);
    }
  
    if (item.style && !(await existe(item.style))) {
      failures.push(`${item.tag}: style no existe -> ${item.style} (desde ${baseDir.replace(root + '\\', '').replace(/\\/g, '/')})`);
    }
  
    if (item.page) {
      // page es relativo a src/ (components/<cat>/<tag>.json o pages/<tag>.json).
      const pagePath = join(srcRoot, item.page);
      try {
        await stat(pagePath);
      } catch {
        failures.push(`${item.tag}: page no existe -> ${item.page} (src/${item.page})`);
      }
    } else {
      // Sub-componentes sin preview propio: permitido, pero verifica que el
      // padre (mismo script) si tenga page. Esto evita el bug "sub-componente
      // huérfano sin padre".
      // Como no podemos saber quién es el padre, solo avisamos en debug.
      // (No es fallo.)
    }
  
    if (seenTags.has(item.tag)) {
      failures.push(`tag duplicado en manifest: ${item.tag} (definido en script="${seenTags.get(item.tag)}" y en script="${item.script}")`);
    } else {
      seenTags.set(item.tag, item.script);
    }
  
    ok++;
  }
  
  console.log(`componentes en manifest: ${ok}`);
  
  if (failures.length) {
    console.log('\nFAIL:');
    for (const f of failures.slice(0, 20)) console.log(`  - ${f}`);
    if (failures.length > 20) console.log(`  ... y ${failures.length - 20} mas`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log(`manifest-paths.test.ts: PASS — ${ok} componentes, paths validos`);
  
  function assert(cond, msg) {
    if (!cond) {
      console.error(`assert failed: ${msg}`);
      { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
    }
  }
});

export default list();
