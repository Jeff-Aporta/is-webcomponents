// @contexto INDICE.md · tests/gobernanza/README.md
// vistas-y-demo.test.ts — la regla de vistas y demo (autor, 10-dic-2026), vigilada en la plantilla.
//
// La regla: `view/` contiene SOLO vistas (cada carpeta, un `index.html`; ni componentes ni `utils/`),
// y el playground de TODO (componentes y vistas) vive en `demo/`, en la RAÍZ del repo.
//
//   W-VD-01  toda carpeta de `view/` tiene `index.html`
//   W-VD-02  en `view/` no hay componentes: ni `.ts`/`.scss` de componente, ni `components/`, ni `utils/`
//   W-VD-03  `demo/` existe en la raíz, con `index.html` y `manifest.json`
//   W-VD-04  el catálogo de `demo/` lista todos los tags registrados
//   W-VD-05  el playground presenta las vistas (`demo/<vista>/index.html` y sus tags en el catálogo)
//
// La plantilla del kit es la que siembran las apps con `create-iswc-app`: si la plantilla no cumple la
// regla, todas las apps nuevas nacen rotas.
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { coleccionPruebas } from '../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, '..', '..');
const PLANTILLA = join(ROOT, 'agents', 'skills', 'iswc-foundation', 'templates');

/** Las carpetas de `view/` de la plantilla (cada una es una vista). */
const vistas = (): string[] =>
  existsSync(join(PLANTILLA, 'view'))
    ? readdirSync(join(PLANTILLA, 'view'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];

test('gobernanza/vistas-y-demo: W-VD-01 toda carpeta de view/ tiene index.html', () => {
  const listaVistas = vistas();
  assert.ok(listaVistas.length > 0, 'la plantilla debe traer al menos una vista');
  for (const vista of listaVistas) {
    assert.ok(existsSync(join(PLANTILLA, 'view', vista, 'index.html')), `view/${vista}/index.html no existe`);
  }
});

test('gobernanza/vistas-y-demo: W-VD-02 en view/ no se define ningún componente', () => {
  for (const vista of vistas()) {
    const carpeta = join(PLANTILLA, 'view', vista);
    for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
      assert.notEqual(entrada.name, 'components', 'los componentes no viven en view/');
      assert.notEqual(entrada.name, 'utils', 'la lógica sin DOM vive en src/js/');
      if (!entrada.isFile()) continue;
      assert.ok(!/\.(ts|scss)$/.test(entrada.name), `view/${vista}/${entrada.name}: un componente no se define en view/`);
    }
  }
});

test('gobernanza/vistas-y-demo: W-VD-03 el playground está en la raíz con index.html y manifest.json', () => {
  assert.ok(existsSync(join(PLANTILLA, 'demo', 'index.html')), 'demo/index.html no existe');
  assert.ok(existsSync(join(PLANTILLA, 'demo', 'manifest.json')), 'demo/manifest.json no existe');
});

test('gobernanza/vistas-y-demo: W-VD-04 el catálogo lista todos los tags registrados', async () => {
  const { APP_TAGS, VIEW_TAGS } = await import(
    new URL('../../agents/skills/iswc-foundation/templates/src/js/kit-tags.ts', import.meta.url).href
  );
  const catalogo = JSON.parse(
    await Deno.readTextFile(join(PLANTILLA, 'demo', 'manifest.json')),
  ) as { tag: string }[];
  const enCatalogo = new Set(catalogo.map((c) => c.tag));
  for (const tag of [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()]) {
    assert.ok(enCatalogo.has(tag), `${tag} no está en demo/manifest.json`);
  }
});

test('gobernanza/vistas-y-demo: W-VD-05 el playground presenta las vistas', async () => {
  const { VIEW_TAGS } = await import(
    new URL('../../agents/skills/iswc-foundation/templates/src/js/kit-tags.ts', import.meta.url).href
  );
  const catalogo = JSON.parse(
    await Deno.readTextFile(join(PLANTILLA, 'demo', 'manifest.json')),
  ) as { tag: string }[];
  const enCatalogo = new Set(catalogo.map((c) => c.tag));
  for (const [vista, tags] of Object.entries(VIEW_TAGS)) {
    assert.ok(existsSync(join(PLANTILLA, 'demo', vista, 'index.html')), `demo/${vista}/index.html no existe`);
    for (const tag of tags) {
      assert.ok(enCatalogo.has(tag), `la vista ${vista} no se presenta en el playground (falta ${tag})`);
    }
  }
});

export default lista();
