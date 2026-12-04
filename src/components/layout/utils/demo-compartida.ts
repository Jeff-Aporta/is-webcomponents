// @contexto INDICE.md · src/components/layout/README.md
/**
 * demo-compartida.ts — la demo de una app, armada con los componentes COMPARTIDOS del kit.
 *
 * Es el punto de entrada único (lo publica el build en `dist/cdn/preview/demo-compartida.min.mjs`):
 * una app que lo importa tiene la MISMA demo que la del kit (iswc-base/index.html) — el mismo shell
 * `<iswc-doc-demo>`, el mismo layout, la misma navegación, el mismo playground `iswc-preview/v1` — y
 * lo único que aporta es su catálogo de componentes (`view/demo/manifest.json`).
 *
 *   <script type="module">
 *     // ALIAS = '@jeff-aporta/iswc-base/' (el build lo apunta al pin de la app).
 *     const { montarDemoCompartida } = await import(ALIAS + 'preview/demo-compartida.min.mjs');
 *     await montarDemoCompartida({ manifest: new URL('./manifest.json', location.href) });
 *   </script>
 *
 * Qué hace, por orden:
 *   1. arranca el host del kit (loader, tema/paleta y el shell `<iswc-doc-demo>`);
 *   2. precarga en paralelo los tags de la app que declara el manifiesto (los `iswd-`, `paty-`…);
 *   3. monta la galería compartida (`montarGaleria`) con ese catálogo.
 *
 * Nada de esto es UI de la app: la app no pinta nav, ni layout, ni playground. Solo su catálogo.
 * Contrato y ejemplo: agents/skills/iswc-foundation/references/17-demo-compartida.md.
 */
import { montarGaleria } from './doc-demo-galeria.js';
import type { LoaderLike, OpcionesDemoCompartida } from './demo-compartida.schemas.js';

/** El loader del kit, desde el mismo origen que este módulo (dist/cdn/core/loader.min.mjs). */
async function loader(): Promise<LoaderLike> {
  const href = new URL('../core/loader.min.mjs', import.meta.url).href;
  const mod = await import(/* @vite-ignore */ href) as { iswcLoader?: LoaderLike };
  const L = mod.iswcLoader ?? (globalThis as unknown as { iswcLoader?: LoaderLike }).iswcLoader;
  if (!L) throw new Error('[demo-compartida] el loader del kit no está disponible');
  return L;
}

/** Tags que declara el manifiesto: `{ tag, file }[]`. Si el manifiesto no se puede leer, se avisa y se sigue. */
async function tagsDelManifiesto(manifest: URL): Promise<string[]> {
  try {
    const indice = await fetch(manifest).then((r) => r.json()) as Array<{ tag?: string }>;
    if (!Array.isArray(indice)) return [];
    return indice.map((i) => String(i?.tag ?? '')).filter(Boolean);
  } catch (err) {
    console.warn('[demo-compartida] no se pudo leer el manifiesto', err);
    return [];
  }
}

/**
 * Precarga los tags de la app en paralelo. Un tag que el loader no conoce (la app todavía no lo
 * registró) se avisa una vez y se sigue: la galería lo vuelve a pedir cuando lo selecciona.
 */
async function precargar(L: LoaderLike, manifest: URL): Promise<void> {
  const tags = await tagsDelManifiesto(manifest);
  const fallos: string[] = [];
  await Promise.all(tags.map(async (tag) => {
    try {
      await L.load(tag);
    } catch {
      fallos.push(tag);
    }
  }));
  if (fallos.length) {
    console.warn(`[demo-compartida] sin precargar (el loader aún no los conoce): ${fallos.join(', ')}`);
  }
}

/**
 * Monta la demo compartida de una app.
 *
 * @param opciones.manifest URL de `[{ tag, file }]` (puede estar en otro origen).
 * @param opciones.categorias id de categoría → rótulo; el orden de las claves es el del nav.
 * @param opciones.prefijo si se da, solo se listan los tags que empiezan por él.
 */
export async function montarDemoCompartida(opciones: OpcionesDemoCompartida): Promise<void> {
  const manifest = new URL(opciones.manifest, location.href);
  // 1. Host del kit: loader + tema/paleta + shell <iswc-doc-demo> (lo pinta el propio componente).
  const host = new URL('./doc-demo-host.min.mjs', import.meta.url).href;
  await import(/* @vite-ignore */ host);
  const L = await loader();
  // 2. Precarga de los tags de la app (en paralelo; no bloquea el montaje).
  const precarga = opciones.precargar === false ? Promise.resolve() : precargar(L, manifest);
  // 3. La galería compartida, con el catálogo de la app.
  await montarGaleria({ ...opciones, manifest });
  await precarga;
}

export default montarDemoCompartida;
