// @contexto INDICE.md · tests/gobernanza/README.md
// demo-compartida.test.ts — guardián del armado COMPARTIDO de la demo de una app.
//
// La demo de toda app ISWC se forma con los componentes de iswc-base (el shell `<iswc-doc-demo>` y la
// galería del kit); lo único que cambia es el catálogo de la app. La herramienta compartida
// (`src/vendor-distributions/shared/tools/demo-compartida.ts`, que las apps vendorizan) lo verifica:
//
//   W-DEMO-01  la demo se monta con el armazón compartido del kit (nada de galería propia)
//   W-DEMO-02  el catálogo de la demo es [{ tag, file }]
//   W-DEMO-03  todo componente registrado está en el catálogo
//   W-DEMO-04  cada entrada apunta a una definición iswc-preview/v1 con su bloque demo
//
// Aquí se prueba el guardián: que la plantilla del kit lo pasa y que DETECTA una demo rearmada por
// la app (el caso que se quiere cazar: `view/demo/` con su propia galería).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';
import { verificarDemoCompartida } from '../../src/vendor-distributions/shared/tools/demo-compartida.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..');

/** App de mentira: `demo` con el armazón del kit o con una galería propia. */
function appDePrueba(compartida: boolean): string {
  const raiz = mkdtempSync(join(tmpdir(), 'iswc-demo-'));
  mkdirSync(join(raiz, 'view', 'demo'), { recursive: true });
  mkdirSync(join(raiz, 'src', 'js'), { recursive: true });
  const html = compartida
    ? `<!doctype html><html><body>
  <iswc-doc-demo brand="App"></iswc-doc-demo>
  <script type="module">
    const { montarDemoCompartida } = await import('@jeff-aporta/iswc-base/preview/demo-compartida.min.mjs');
    await montarDemoCompartida({ manifest: new URL('./manifest.json', location.href) });
  </script>
</body></html>`
    : `<!doctype html><html><body>
  <div class="galeria"><nav id="nav"></nav><iswc-preview-component id="preview"></iswc-preview-component></div>
  <script type="module" src="../../dist/cdn/view/demo/components/miapp-galeria.min.mjs"></script>
</body></html>`;
  writeFileSync(join(raiz, 'view', 'demo', 'index.html'), html);
  writeFileSync(
    join(raiz, 'view', 'demo', 'manifest.json'),
    JSON.stringify([{ tag: 'miapp-x', file: '../x/miapp-x.json' }], null, 2),
  );
  mkdirSync(join(raiz, 'view', 'x'), { recursive: true });
  writeFileSync(
    join(raiz, 'view', 'x', 'miapp-x.json'),
    JSON.stringify({
      $schema: 'iswc-preview/v1',
      tag: 'miapp-x',
      category: 'x',
      navTitle: 'X',
      title: '<miapp-x>',
      storageKey: 'docs-miapp-x',
      sections: [{ id: 'intro', blocks: [{ kind: 'demo', html: '<miapp-x></miapp-x>', target: '#x' }] }],
    }, null, 2),
  );
  writeFileSync(
    join(raiz, 'src', 'js', 'kit-tags.ts'),
    `export const APP_TAGS = ['miapp-x'] as const;\nexport const VIEW_TAGS = {} as const;\n`,
  );
  return raiz;
}

test('gobernanza/demo-compartida: la plantilla del kit pasa el guardián de la demo compartida', async () => {
  // El playground vive en la RAÍZ del repo (`demo/`): se le pasan sus rutas (las de por defecto son
  // las de la regla vieja, `view/demo/`).
  const r = await verificarDemoCompartida({
    raiz: join(ROOT, 'agents', 'skills', 'iswc-foundation', 'templates'),
    html: 'demo/index.html',
    manifest: 'demo/manifest.json',
  });
  assert.deepEqual(r.fallas, [], 'la plantilla debe armar la demo con el kit');
});

test('gobernanza/demo-compartida: el guardián pasa una app con el armazón compartido', async () => {
  const raiz = appDePrueba(true);
  try {
    const r = await verificarDemoCompartida({ raiz });
    assert.deepEqual(r.fallas, [], `no debería fallar: ${r.fallas.join(' | ')}`);
    assert.equal(r.ok, true);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('gobernanza/demo-compartida: el guardián detecta una demo con galería propia', async () => {
  const raiz = appDePrueba(false);
  try {
    const r = await verificarDemoCompartida({ raiz });
    assert.equal(r.ok, false, 'una demo rearmada por la app tiene que fallar');
    assert.ok(
      r.fallas.some((f) => f.includes('W-DEMO-01')),
      `faltaría el aviso de W-DEMO-01: ${r.fallas.join(' | ')}`,
    );
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('gobernanza/demo-compartida: el guardián detecta un componente sin demo en el catálogo', async () => {
  const raiz = appDePrueba(true);
  try {
    // El registro declara un componente que el catálogo no lista.
    writeFileSync(
      join(raiz, 'src', 'js', 'kit-tags.ts'),
      `export const APP_TAGS = ['miapp-x', 'miapp-y'] as const;\nexport const VIEW_TAGS = {} as const;\n`,
    );
    const r = await verificarDemoCompartida({ raiz });
    assert.equal(r.ok, false);
    assert.ok(
      r.fallas.some((f) => f.includes('W-DEMO-03') && f.includes('miapp-y')),
      `faltaría el aviso de W-DEMO-03: ${r.fallas.join(' | ')}`,
    );
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

test('gobernanza/demo-compartida: el guardián detecta una definición sin bloque demo', async () => {
  const raiz = appDePrueba(true);
  try {
    const ruta = join(raiz, 'view', 'x', 'miapp-x.json');
    writeFileSync(
      ruta,
      JSON.stringify({
        $schema: 'iswc-preview/v1',
        tag: 'miapp-x',
        category: 'x',
        navTitle: 'X',
        title: '<miapp-x>',
        storageKey: 'docs-miapp-x',
        sections: [{ id: 'intro', blocks: [{ kind: 'html', html: '<p>sin playground</p>' }] }],
      }, null, 2),
    );
    const r = await verificarDemoCompartida({ raiz });
    assert.equal(r.ok, false);
    assert.ok(
      r.fallas.some((f) => f.includes('W-DEMO-04')),
      `faltaría el aviso de W-DEMO-04: ${r.fallas.join(' | ')}`,
    );
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

export default lista();
