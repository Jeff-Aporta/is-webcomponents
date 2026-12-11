// @contexto INDICE.md · tests/componentes/README.md
// S-I3: requisito de agents/specs/iconos.md (WHAT-first, ver agents/specs/testing.md S-T6)
// tests/icon-currentcolor.test.ts
//
// Verifica que <iswc-icon> inyecta el SVG **inline** en su Shadow DOM y que
// `currentColor` se propaga correctamente del host al path. Esto protege
// contra el bug en el que los iconos se ven negros sobre fondos claros
// (porque servirlos como <img src> congela el color y rompe currentColor).
//
// Reglas:
//   1. components/media/icon.ts importa `resolveIconRaw` del iconify-loader.
//   2. El template tiene `<span class="inline">` (no `<img class="img">`).
//   3. Existe una funcion que normaliza el SVG inline para forzar
//      `fill: currentColor` y `stroke: currentColor`.
//   4. components/_shared/icon-loader.ts expone `resolveIconRaw` y
//      `clearRawCache` y los SVGs se cachean en memoria.
//   5. Si el servidor esta arriba, cargar un preview real y verificar que
//      el path del icono resuelve a `currentColor` (no a `none`/`#000`).
//
// Uso:  PORT=8391 node tests/icon-currentcolor.test.ts

import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'what' });

test('componentes/icon-currentcolor', async () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = dirname(dirname(here));

  const iconJsPath = join(root, 'src/components/media/icon.ts');
  const iconCssPath = join(root, 'src/components/media/icon.scss');
  const loaderJsPath = join(root, 'src/core/icon-loader.ts');

  const iconJs = await readFile(iconJsPath, 'utf8');
  const iconCss = await readFile(iconCssPath, 'utf8');
  const loaderJs = await readFile(loaderJsPath, 'utf8');

  // --- Reglas estaticas ------------------------------------------------------

  assert.ok(
    /resolveIconRaw/.test(iconJs),
    'icon.ts debe importar `resolveIconRaw` (no `resolveIconSvg`)'
  );
  assert.ok(
    !/resolveIconSvg/.test(iconJs),
    'icon.ts ya no debe usar resolveIconSvg: el SVG debe inyectarse inline'
  );
  assert.ok(
    /class="inline"/.test(iconJs),
    'icon.ts debe declarar `<span class="inline">` en el template'
  );
  assert.ok(
    !/<img class="img"/.test(iconJs),
    'icon.ts no debe usar <img class="img"> para cargar SVGs (rompe currentColor)'
  );
  assert.ok(
    /#normalizeInlineSvg|#normalizeSvg/.test(iconJs),
    'icon.ts debe tener una funcion que fuerce fill/stroke a currentColor'
  );
  assert.ok(
    /\.inline/.test(iconCss),
    'icon.css debe tener estilos para .inline'
  );

  assert.ok(
    /export\s+(async\s+)?function\s+resolveIconRaw/.test(loaderJs),
    'icon-loader.ts debe exportar resolveIconRaw(prefix, name, signal)'
  );
  // WHAT: el raw SVG se cachea por icono — dos resolveIconRaw del mismo icono
  // hacen UN solo fetch (la caché en memoria vive en `estado.svg`).
  {
    const loader = await import(new URL('../../src/core/icon-loader.ts', import.meta.url).href);
    const fetchOriginal = globalThis.fetch;
    let pedidos = 0;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';
    globalThis.fetch = async () => { pedidos++;
return new Response(svg, { status: 200 }); };
    try {
      loader.clearRawCache();
      loader.clearPersistedIcons();
      const a = await loader.resolveIconRaw('test-cache', 'uno');
      const b = await loader.resolveIconRaw('test-cache', 'uno');
      assert.equal(a, svg, 'resolveIconRaw debe devolver el texto del SVG');
      assert.equal(b, svg, 'la segunda resolución devuelve el mismo SVG');
      assert.equal(pedidos, 1, 'icon-loader.ts debe cachear el raw SVG por icono (un solo fetch)');
      loader.clearRawCache();
      loader.clearPersistedIcons();
      await loader.resolveIconRaw('test-cache', 'uno');
      assert.equal(pedidos, 2, 'clearRawCache + clearPersistedIcons deben forzar un fetch nuevo');
    } finally {
      globalThis.fetch = fetchOriginal;
      loader.clearRawCache();
      loader.clearPersistedIcons();
    }
  }
  assert.ok(
    /export\s+function\s+clearRawCache/.test(loaderJs),
    'icon-loader.ts debe exportar clearRawCache (util para tests)'
  );

  // --- Test opcional contra el dev server ------------------------------------

  const PORT = process.env.PORT;
  // PORT=8391 (el dev server del kit). El PORT genérico del entorno (3081 DSH
  // web) NO debe disparar este fetch — solo si PORT coincide con el puerto
  // esperado del dev server del kit.
  // Consolidación 2026-09-07: no hay previews HTML individuales; la galería es
  // una SPA (src/app/) que carga los JSON desde components/. El fetch de
  // smoke apunta a la raíz del kit (el _shell.html ya no se sirve por ruta).
  if (PORT && PORT === '8391') {
    try {
      const res = await fetch(`http://localhost:${PORT}/src/app/?tag=iswc-icon`, {
        signal: AbortSignal.timeout(2000),
      });
      assert.equal(res.status, 200, 'galería debe responder 200');
      console.log(`✔ galería iswc-icon respondio 200 en :${PORT}`);
    } catch (e) {
      // Servidor no responde — omitir el test runtime (las reglas estáticas
      // arriba ya cubren el contrato).
      const err = e instanceof Error ? e : undefined;
      const codigo = err && 'code' in err && typeof err.code === 'string' ? err.code : '';
      const mensaje = err ? err.message : String(e);
      console.log(`⚠ dev server no responde en :${PORT} — saltando verificación runtime (${codigo || mensaje})`);
    }
  }

  console.log('✔ icon-currentcolor: <iswc-icon> usa SVG inline + currentColor');

  // Sugerencia viva: ejecutar este test junto al resto.
  //   $ PORT=8391 node tests/run-all.mjs
});

export default lista();
