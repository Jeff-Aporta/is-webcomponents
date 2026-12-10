// @contexto INDICE.md · agents/tests/README.md
// S-C1: requisito de agents/specs/cdn.md (WHAT-first, ver agents/specs/testing.md S-T6)
// tests/dist-cdn-layout.test.ts
//
// Congela el error del `dist/ag-grid.ts` huérfano: el build publica SOLO bajo
// dist/cdn/. Cualquier .js/.css/.map suelto en dist/ raíz confunde (parece CDN
// y no lo es) y el build actual no lo limpia.
//
// Uso: node tests/dist-cdn-layout.test.ts

import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

test('gobernanza/dist-cdn-layout', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const dist = join(root, 'dist');
  const failures = [];
  
  if (!existsSync(join(dist, 'cdn'))) {
    failures.push('falta dist/cdn/ — el build debe emitir ahí');
  }
  
  const allowedRootFiles = new Set(['.gitignore', 'gallery-app.min.js']);
  // cdn/ (build.mjs) + assets/ (iconos) + lo que emite `deno task bundle`
  // (agents/scripts/bundle-scripts.mjs): previews/ (catalog.ts los carga de
  // ../../dist/previews/), pages/, agents/scripts/ y skills/ (hermanos de cdn-panel).
  // vendor/ (el módulo compartido `deno-utils`, pinado por SHA): se publica al mismo
  // nivel que en el source (`vendor/deno-utils/`) para que la ruta del import sea la misma.
  // Cualquier otra carpeta (p. ej. temporales de render como .render-tmp/)
  // sigue siendo un huérfano.
  const allowedRootDirs = new Set(['cdn', 'assets', 'previews', 'pages', 'scripts', 'skills', 'vendor']);
  
  if (existsSync(dist)) {
    for (const name of readdirSync(dist)) {
      const p = join(dist, name);
      const isDir = statSync(p).isDirectory();
      if (isDir) {
        if (!allowedRootDirs.has(name)) {
          failures.push(`dist/${name}/ no permitido — solo dist/cdn/`);
        }
      } else if (!allowedRootFiles.has(name)) {
        failures.push(
          `dist/${name} suelto — artefactos van en dist/cdn/ (error histórico: dist/ag-grid.ts)`,
        );
      }
    }
  }
  
  // Smoke: un componente vive en CDN, no en raíz (iswc-ag-grid se fue a la LIB iswc-datos: se mira otro)
  // (El dominio `forms` se fue a la LIB `iswc-ui`: en el nucleo el smoke es `media/icon`.)
  if (existsSync(join(dist, 'icon.ts'))) {
    failures.push('dist/icon.ts huérfano — usar dist/cdn/media/icon.min.mjs');
  }
  if (!existsSync(join(dist, 'cdn', 'media', 'icon.min.mjs'))) {
    failures.push('falta dist/cdn/media/icon.min.mjs (rebuild si acabas de clonar)');
  }
  
  if (failures.length) {
    console.error(`dist-cdn-layout.test.ts: FAIL — ${failures.length}\n`);
    for (const f of failures) console.error(`  - ${f}`);
    { const salida = 1; if (salida) throw new Error(`salida ${salida}`); return; }
  }
  
  console.log('dist-cdn-layout.test.ts: PASS — dist/ solo cdn/ + assets/ + salidas de bundle (+ .gitignore)');
});

export default lista();
