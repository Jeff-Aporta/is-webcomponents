// @vendor 2026-10-14T16:13:19.844Z Jeff-Aporta/is-webcomponents@main skills/iswc-foundation/templates/view/demo/components/__PREFIJO__-galeria.ts
// @contexto INDICE.md · skills/iswc-foundation/SKILL.md
/**
 * Galería de componentes `__PREFIJO__-*` (estándar iswc-foundation).
 *
 * Esto NO es una galería propia: es el PUENTE al armazón compartido del kit. La demo se monta con el
 * shell `<iswc-doc-demo>` y la galería del kit (`montarDemoCompartida`); este módulo solo valida el
 * catálogo de la app y le dice cómo se agrupan sus categorías en el nav.
 *
 *   demo: view/demo/index.html · catálogo: view/demo/manifest.json · armazón: el kit (iswc-base)
 *
 * El módulo del kit se pide por la ruta publicada del propio loader (`L.selfBase`), así que va al
 * MISMO pin que el resto del kit y no hay ninguna URL escrita a mano.
 */
import { type LoaderGaleria, ManifestDemoSchema } from '../../../src/js/consts/schemas/demo.schemas.js';

const L = (globalThis as { iswcLoader?: LoaderGaleria }).iswcLoader;
if (!L) throw new Error('galería: falta iswcLoader');
// …/dist/cdn/ del kit (el mismo pin que el loader).
const kit = new URL('../', L.selfBase).href;
type ModuloDemo = {
  montarDemoCompartida(opts: { manifest: URL; categorias?: Record<string, string> }): Promise<void>;
};
const modulo: ModuloDemo = await import(new URL('preview/demo-compartida.min.mjs', kit).href);

// El catálogo de la app: una línea por componente (los que valen también se muestran).
const indice = ManifestDemoSchema.parse(
  await fetch(new URL('./manifest.json', document.baseURI)).then((r) => r.json()),
);
console.info(`[galería] ${indice.length} componente(s) en el catálogo`);

await modulo.montarDemoCompartida({
  manifest: new URL('./manifest.json', document.baseURI),
  // id de categoría → rótulo del grupo en el nav; el orden de las claves es el del nav.
  categorias: { shell: 'Shell', hola: 'Hola' },
});
