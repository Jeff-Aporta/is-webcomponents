// @contexto INDICE.md · agents/skills/README.md
// vistas-y-demo.test.ts — el guardián de la regla de vistas y demo (autor, 10-dic-2026).
//
//   W-VD-01  toda carpeta de `view/` tiene `index.html` (en `view/` solo hay vistas)
//   W-VD-02  en `view/` no se define ningún componente: ni `.ts`/`.scss` de componente, ni `components/`, ni `utils/`
//   W-VD-03  el playground vive en la RAÍZ del repo: `demo/index.html` y `demo/manifest.json`
//   W-VD-04  el catálogo de `demo/` lista TODOS los tags registrados (transversales y de vistas)
//   W-VD-05  el playground presenta las vistas: `demo/<vista>/index.html` y sus tags en el catálogo
//
// Los componentes de una vista viven en `src/js/components/<prefijo>/<vista>/` y su lógica sin DOM en `src/js/`.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
import { APP_TAGS, VIEW_TAGS } from '../../src/js/kit-tags.ts';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const leer = (rel: string): string => Deno.readTextFileSync(join(raiz, rel));

/** Las carpetas de `view/` (cada una es una vista). */
const vistas = (): string[] =>
  existsSync(join(raiz, 'view'))
    ? readdirSync(join(raiz, 'view'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];

export default definirPruebas([
  {
    nombre: 'vistas W-VD-01 toda carpeta de view/ tiene index.html',
    categoria: 'what',
    correr({ expect }) {
      for (const vista of vistas()) {
        expect(`${vista}/index.html`, existsSync(join(raiz, 'view', vista, 'index.html')), 'no existe');
      }
    },
  },
  {
    nombre: 'vistas W-VD-02 en view/ no se define ningún componente',
    categoria: 'what',
    correr({ expect }) {
      for (const vista of vistas()) {
        const carpeta = join(raiz, 'view', vista);
        for (const entrada of readdirSync(carpeta, { withFileTypes: true })) {
          expect(`view/${vista}/${entrada.name}`, entrada.name !== 'components', 'los componentes no viven en view/');
          expect(`view/${vista}/${entrada.name}`, entrada.name !== 'utils', 'la lógica sin DOM vive en src/js/');
          if (!entrada.isFile()) continue;
          expect(`view/${vista}/${entrada.name}`, !/\.(ts|scss)$/.test(entrada.name), 'un componente no se define en view/');
        }
      }
    },
  },
  {
    nombre: 'vistas W-VD-03 el playground está en la raíz con index.html y manifest.json',
    categoria: 'what',
    correr({ expect }) {
      expect('demo/index.html', existsSync(join(raiz, 'demo', 'index.html')), 'no existe');
      expect('demo/manifest.json', existsSync(join(raiz, 'demo', 'manifest.json')), 'no existe');
    },
  },
  {
    nombre: 'vistas W-VD-04 el catálogo lista todos los tags registrados',
    categoria: 'what',
    correr({ expect }) {
      const catalogo = JSON.parse(leer('demo/manifest.json')) as { tag: string }[];
      const enCatalogo = new Set(catalogo.map((c) => c.tag));
      for (const tag of [...APP_TAGS, ...Object.values(VIEW_TAGS).flat()]) {
        expect(`${tag} en el catálogo`, enCatalogo.has(tag), 'falta en demo/manifest.json');
      }
    },
  },
  {
    nombre: 'vistas W-VD-05 el playground presenta las vistas',
    categoria: 'what',
    correr({ expect }) {
      const catalogo = JSON.parse(leer('demo/manifest.json')) as { tag: string }[];
      const enCatalogo = new Set(catalogo.map((c) => c.tag));
      for (const [vista, tags] of Object.entries(VIEW_TAGS)) {
        expect(`demo/${vista}/index.html`, existsSync(join(raiz, 'demo', vista, 'index.html')), 'la vista aislada no está en el playground');
        for (const tag of tags) {
          expect(`${vista}: ${tag} en el catálogo`, enCatalogo.has(tag), 'la vista no se presenta en el playground');
        }
      }
    },
  },
]);
