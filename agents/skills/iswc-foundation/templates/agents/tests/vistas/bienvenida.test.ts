// @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/iswc-foundation/templates/tests/vistas/bienvenida.test.ts
// @contexto INDICE.md · agents/skills/README.md
// bienvenida.test.ts — dominio de la vista `hola` (sin navegador), sobre lo PUBLICADO en dist/cdn.
//
//   W-CAT-02   la portada presenta 4 piezas del estándar, cada una con icono, título y texto
//   W-CAT-03   el modal lista los comandos para empezar en orden, con su propósito alineado
import { defineTests } from '../../../src/vendor/iswc-base/tools/tests.ts';

const { caracteristicas, stepsInicio, guionInicio } = await import('../../../dist/cdn/view/hola/utils/bienvenida.min.mjs');

export default defineTests([
  {
    nombre: 'bienvenida W-CAT-02 cuatro piezas con icono, título y texto',
    categoria: 'what',
    correr({ eq, expect }) {
      const list = caracteristicas();
      eq('títulos', list.map((c: { titulo: string }) => c.titulo), ['Componentes', 'Vistas', 'Tipos', 'Pruebas']);
      expect('todas completas', list.every((c: { icono: string; text: string }) => c.icono.includes(':') && c.text.length > 0));
    },
  },
  {
    nombre: 'bienvenida W-CAT-03 comandos para empezar en orden y alineados',
    categoria: 'what',
    correr({ eq, expect }) {
      eq('orden', stepsInicio().map((p: { comando: string }) => p.comando), ['deno install', 'deno task build', 'deno task serve', 'deno task test:all']);
      const lineas = guionInicio().split('\n');
      expect('un comando por línea', lineas.length === 4);
      expect('comentarios alineados', new Set(lineas.map((l: string) => l.indexOf('#'))).size === 1);
    },
  },
]);
