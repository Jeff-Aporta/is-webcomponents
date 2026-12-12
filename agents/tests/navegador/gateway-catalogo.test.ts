// @contexto INDICE.md · agents/tests/README.md
/**
 * gateway-catalogo.test.ts — el GATEWAY enruta una vista de una app piloto (Chromium headless, sin red).
 *
 * Qué afirma (caja negra, con navegador real):
 *   G1. La página lee el CATÁLOGO AGLOMERADO publicado por el kit (`dist/cdn/catalogo.json`).
 *   G2. `gateway.resolve('/panel')` dice qué app sirve la ruta, qué vista abre y qué tags necesita.
 *   G3. `gateway.load('/panel')` registra el plugin de la app (con su repo y su SHA) y carga sus tags: el tag
 *       de la vista queda DEFINIDO en el navegador.
 *   G4. La vista se monta y pinta (el shadow del shell de la app tiene contenido).
 *   G5. El mapa de rutas del ecosistema incluye la ruta de la app piloto.
 *
 * La app piloto es `iswc-data-kit` (el panel de datos): la registra el kit como plugin con vistas, layout y rutas.
 *
 * HERMÉTICO: el plugin NO se baja de jsDelivr (la red no es del test): el servidor de la prueba hace de CDN del
 * plugin con un loader de mentira que registra EXACTAMENTE los tags que el registro del kit le atribuye (se leen
 * de `dist/cdn/plugins.json`). El kit sí se sirve de verdad, desde `dist/cdn/`.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { definirPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';
import { cerrarChromium, lanzarChromium } from '../_shared/navegador.ts';

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const DIST = join(RAIZ, 'dist', 'cdn');
const APP = 'iswc-data-kit';

/** MIME por extensión (lo mínimo para servir el CDN del kit). */
const MIME: Record<string, string> = {
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

/** La página de la prueba: pide el catálogo, resuelve la ruta, la carga y monta la vista. */
const PAGINA = (hostPlugin: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>gateway</title></head>
<body><div id="caja"></div>
<script type="module" src="/kit/core/loader.min.mjs"></script>
<script type="module">
const salida = { error: null, app: null, vista: null, tags: [], definido: false, pintado: 0, rutas: [], catalogo: 0 };
try {
  const L = globalThis.iswcLoader;
  const catalogo = await L.gateway.catalogo();
  salida.catalogo = catalogo.plugins.length;
  salida.rutas = (await L.gateway.routes()).map((r) => r.ruta);
  const res = await L.gateway.resolve('/panel');
  salida.app = res ? res.app : null;
  salida.vista = res ? res.vista : null;
  salida.tags = res ? res.tags : [];
  const carga = await L.gateway.load('/panel', { hosts: { '${APP}': '${hostPlugin}' } });
  salida.appCarga = carga.app;
  salida.definido = Boolean(customElements.get('iswdt-panel'));
  const el = document.createElement('iswdt-panel');
  document.getElementById('caja').appendChild(el);
  await new Promise((r) => setTimeout(r, 400));
  salida.pintado = el.shadowRoot ? el.shadowRoot.childElementCount : 0;
} catch (e) {
  salida.error = String(e && e.message ? e.message : e);
}
globalThis.__resultado = salida;
</script>
</body></html>`;

/** Los tags que el registro del kit atribuye al plugin de la app piloto (los tiene que registrar su loader). */
async function tagsDelPlugin(): Promise<string[]> {
  const registro = JSON.parse(await readFile(join(DIST, 'plugins.json'), 'utf8')) as {
    plugins?: { app: string; tags?: string[] }[];
  };
  const entrada = (registro.plugins ?? []).find((p) => p.app === APP);
  return entrada?.tags ?? [];
}

/** El loader de mentira del plugin: registra los tags del registro y cada uno es un módulo que los define. */
function loaderDeMentira(tags: string[]): string {
  const lista = JSON.stringify(tags);
  return `const tags = ${lista};
const href = new URL('./stub.min.mjs', import.meta.url).href;
globalThis.iswcLoader.registerApp(Object.fromEntries(tags.map((t) => [t, { href, type: 'module' }])), { installSheets: false });
`;
}

/** El módulo de mentira: define un custom element por cada tag (con un shadow pintado). */
function stubDeMentira(tags: string[]): string {
  const lista = JSON.stringify(tags);
  return `const tags = ${lista};
for (const tag of tags) {
  if (customElements.get(tag)) continue;
  customElements.define(tag, class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = '<p>pintado</p>';
    }
  });
}
`;
}

/** Servidor efímero: el CDN del kit en `/kit/`, el plugin de mentira en `/plugin/` y la página en `/`. */
function servidor(tags: string[]): { base: string; cerrar: () => Promise<void> } {
  const pagina = PAGINA('__HOST_PLUGIN__');
  const srv = Deno.serve({ port: 0, hostname: '127.0.0.1', onListen() {} }, async (req) => {
    const url = new URL(req.url);
    const base = `http://127.0.0.1:${srv.addr.port}`;
    if (url.pathname === '/' || url.pathname === '/pagina.html') {
      return new Response(pagina.replaceAll('__HOST_PLUGIN__', `${base}/plugin/`), {
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    if (url.pathname === '/plugin/iswdtLoader.min.mjs') {
      return new Response(loaderDeMentira(tags), { headers: { 'Content-Type': MIME['.mjs'] } });
    }
    if (url.pathname === '/plugin/stub.min.mjs') {
      return new Response(stubDeMentira(tags), { headers: { 'Content-Type': MIME['.mjs'] } });
    }
    if (!url.pathname.startsWith('/kit/')) return new Response('no', { status: 404 });
    const rel = decodeURIComponent(url.pathname.slice('/kit/'.length));
    if (rel.includes('..')) return new Response('no', { status: 404 });
    try {
      const cuerpo = await readFile(join(DIST, rel));
      const ext = rel.slice(rel.lastIndexOf('.'));
      return new Response(cuerpo, { headers: { 'Content-Type': MIME[ext] ?? 'application/octet-stream' } });
    } catch {
      return new Response('no', { status: 404 });
    }
  });
  return { base: `http://127.0.0.1:${srv.addr.port}`, cerrar: () => srv.shutdown() };
}

export default definirPruebas([
  {
    nombre: 'gateway: el catálogo enruta la vista de la app piloto y la carga (navegador real)',
    categoria: 'what',
    factorCooldown: 5,
    async correr({ expect, eq }) {
      const tags = await tagsDelPlugin();
      expect('el registro del kit atribuye tags a la app piloto', tags.length > 0);
      const srv = servidor(tags);
      const navegador = await lanzarChromium();
      try {
        const pagina = await navegador.newPage();
        const errores: string[] = [];
        pagina.on('pageerror', (e) => errores.push(String(e.message)));
        await pagina.goto(`${srv.base}/pagina.html`, { waitUntil: 'load' });
        await pagina.waitForFunction(() => Boolean((globalThis as unknown as { __resultado?: unknown }).__resultado), undefined, { timeout: 120_000 });
        const salida = await pagina.evaluate(() => (globalThis as unknown as {
          __resultado: {
            error: string | null;
            app: string | null;
            vista: string | null;
            tags: string[];
            definido: boolean;
            pintado: number;
            rutas: string[];
            catalogo: number;
          };
        }).__resultado);
        eq('la página no debe fallar', salida.error, null);
        expect('el catálogo tiene plugins', salida.catalogo > 0);
        eq('la ruta la sirve la app piloto', salida.app, APP);
        eq('la vista es la del panel', salida.vista, 'panel');
        expect('la vista pide el tag del shell', salida.tags.includes('iswdt-panel'));
        eq('el tag de la vista queda definido', salida.definido, true);
        expect('la vista se pinta', salida.pintado > 0);
        expect('el mapa de rutas trae la ruta de la app', salida.rutas.includes('/panel'));
        eq(`errores de página: ${errores.join(' | ')}`, errores.length, 0);
      } finally {
        await cerrarChromium(navegador);
        await srv.cerrar();
      }
    },
  },
]);
