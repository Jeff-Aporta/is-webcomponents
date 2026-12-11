// @vendor 2026-10-14T01:16:34.698Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/tests/vistas/demo-compartida.test.ts
// @contexto INDICE.md · agents/skills/README.md
// demo-compartida.test.ts — guardián de la demo de la app: tiene que estar armada con los componentes
// COMPARTIDOS de iswc-base (el shell `<iswc-doc-demo>` y la galería del kit), y su catálogo tiene que
// cubrir TODOS sus componentes, cada uno con su playground (definición `iswc-preview/v1`).
//
//   W-DEMO-01  la demo se monta con el armazón compartido del kit (nada de galería propia)
//   W-DEMO-02  el catálogo de la demo es [{ tag, file }]
//   (el playground vive en la RAÍZ: `demo/index.html` y `demo/manifest.json`)
//   W-DEMO-03  todo componente registrado está en el catálogo
//   W-DEMO-04  cada entrada apunta a una definición iswc-preview/v1 con su bloque demo
//
// La misma comprobación, en línea de comandos: `deno run -A src/vendor/iswc-base/tools/demo-compartida.ts`.
import { definirPruebas } from '../../src/vendor/iswc-base/tools/pruebas.ts';
import { verificarDemoCompartida } from '../../src/vendor/iswc-base/tools/demo-compartida.ts';

const RAIZ = Deno.cwd();

export default definirPruebas([
  {
    nombre: 'demo W-DEMO-01..04 la demo usa el armazón del kit y su catálogo está completo',
    categoria: 'what',
    async correr({ expect }) {
      const r = await verificarDemoCompartida({ raiz: RAIZ, html: 'demo/index.html', manifest: 'demo/manifest.json' });
      for (const aviso of r.avisos) console.warn(`[demo] ${aviso}`);
      expect('la demo está armada como la del kit y su catálogo cubre sus componentes', r.ok, r.fallas.join(' | '));
    },
  },
]);
